"""Forward reasoning progress counts from the isolated Hermes API, never reasoning text."""
import ast
from pathlib import Path
import argparse

CALLBACK = '''            # PM_DESIGN_REASONING_PROGRESS_V1: counts only, no private reasoning text.
            _pm_reasoning_state = {"characters": 0, "at": None}

            def _on_reasoning(text):
                if not isinstance(text, str) or not text:
                    return
                _pm_reasoning_state["characters"] += len(text)
                now = time.monotonic()
                previous = _pm_reasoning_state["at"]
                if previous is None or now - previous >= 0.7:
                    _pm_reasoning_state["at"] = now
                    _stream_q.put(("__pm_reasoning_progress__", {
                        "stage": "reasoning",
                        "characters": _pm_reasoning_state["characters"],
                    }))

'''

def patched(source):
    if 'PM_DESIGN_REASONING_PROGRESS_V1' in source and 'PM_DESIGN_REQUEST_REASONING_V1' in source:
        return source.replace('reasoning_effort_override in ("low", "medium")', 'reasoning_effort_override in ("none", "low", "medium")')
    def replace(old, new, count=1):
        nonlocal source
        if source.count(old) != count:
            raise ValueError('Unsupported Hermes source layout: ' + old[:70])
        source = source.replace(old, new)
    replace('        stream_delta_callback=None,\n', '        stream_delta_callback=None,\n        reasoning_callback=None,\n', 2)
    replace('            stream_delta_callback=stream_delta_callback,\n', '            stream_delta_callback=stream_delta_callback,\n            reasoning_callback=reasoning_callback,\n', 2)
    replace('            # Track which tool_call_ids', CALLBACK + '            # Track which tool_call_ids')
    replace('                stream_delta_callback=_on_delta,\n                tool_start_callback=_on_tool_start,', '                stream_delta_callback=_on_delta,\n                reasoning_callback=_on_reasoning,\n                tool_start_callback=_on_tool_start,')
    anchor = '                if isinstance(item, tuple) and len(item) == 2 and item[0] == "__tool_progress__":'
    replacement = '''                if isinstance(item, tuple) and len(item) == 2 and item[0] == "__pm_reasoning_progress__":
                    # Private reasoning stays inside Hermes; only counts cross this interface.
                    await response.write(f"data: {json.dumps({'pm_progress': item[1]})}\\n\\n".encode())
                elif isinstance(item, tuple) and len(item) == 2 and item[0] == "__tool_progress__":'''
    replace(anchor, replacement)
    replace('        model_override: Optional[str] = None,\n', '        model_override: Optional[str] = None,\n        reasoning_effort_override: Optional[str] = None,\n', 2)
    replace('        reasoning_config = GatewayRunner._load_reasoning_config()\n', '        reasoning_config = GatewayRunner._load_reasoning_config()\n        # PM_DESIGN_REQUEST_REASONING_V1: isolate effort by request.\n        if reasoning_effort_override in ("none", "low", "medium"):\n            from hermes_constants import parse_reasoning_effort\n            reasoning_config = parse_reasoning_effort(reasoning_effort_override)\n')
    replace('                    model_override=model_override,\n', '                    model_override=model_override,\n                    reasoning_effort_override=reasoning_effort_override,\n')
    replace('                model_override=body.get("model"),\n', '                model_override=body.get("model"),\n                reasoning_effort_override=body.get("reasoning_effort"),\n', 2)
    ast.parse(source)
    return source

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source')
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    Path(args.output).write_text(patched(Path(args.source).read_text()))
    print('Prepared reasoning progress patch; source service unchanged')
