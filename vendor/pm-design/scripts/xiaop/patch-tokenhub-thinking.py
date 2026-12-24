"""Map Hermes reasoning-off to the documented TokenHub thinking switch."""
import ast
from pathlib import Path
import argparse

HELPER = 'def _pm_tokenhub_thinking_kwargs(api_kwargs, params, model):\n    # PM_DESIGN_TOKENHUB_THINKING_V2: apply after both profile and legacy assembly.\n    from urllib.parse import urlparse\n    tokenhub = params.get("is_tokenhub") or urlparse(params.get("base_url") or "").hostname == "tokenhub.tencentmaas.com"\n    config = params.get("reasoning_config")\n    if not tokenhub or not isinstance(config, dict):\n        return api_kwargs\n    if not model.lower().startswith(("deepseek", "hy3", "hy4", "glm-5.2", "glm-5v")):\n        return api_kwargs\n    body = dict(api_kwargs.get("extra_body") or {})\n    body.pop("reasoning", None)\n    enabled = config.get("enabled") is not False\n    body["thinking"] = {"type": "enabled" if enabled else "disabled"}\n    if enabled:\n        effort = config.get("effort", "high")\n        api_kwargs["reasoning_effort"] = "low" if effort in ("minimal", "low") else "high"\n    else:\n        api_kwargs.pop("reasoning_effort", None)\n    api_kwargs["extra_body"] = body\n    return api_kwargs\n\n\n'

def patched(source):
    if 'PM_DESIGN_TOKENHUB_THINKING_V2' in source:
        return source
    anchor = 'class ChatCompletionsTransport(ProviderTransport):'
    if source.count(anchor) != 1 or source.count('        return api_kwargs\n') != 2:
        raise ValueError('Unsupported TokenHub transport layout')
    source = source.replace('        return api_kwargs\n', '        return _pm_tokenhub_thinking_kwargs(api_kwargs, params, model)\n')
    source = source.replace(anchor, HELPER + anchor)
    ast.parse(source)
    return source

if __name__ == '__main__':
    parser=argparse.ArgumentParser();parser.add_argument('source');parser.add_argument('--output',required=True);args=parser.parse_args()
    Path(args.output).write_text(patched(Path(args.source).read_text()))
    print('Prepared TokenHub thinking switch patch')
