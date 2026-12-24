"""Patch Hermes Chat Completions to carry model overrides per request, never via shared globals."""
import ast,pathlib,sys
p=pathlib.Path(sys.argv[1]);s=p.read_text()
if 'PM_DESIGN_REQUEST_MODEL_V1' not in s:
 def replace(old,new):
  global s
  assert s.count(old)==1,old[:120];s=s.replace(old,new)
 replace('        gateway_session_key: Optional[str] = None,\n    ) -> Any:', '        gateway_session_key: Optional[str] = None,\n        model_override: Optional[str] = None,\n    ) -> Any:')
 replace('        model = _resolve_gateway_model()\n', '        # PM_DESIGN_REQUEST_MODEL_V1: per-agent override; no cross-request mutation.\n        model = model_override if model_override and model_override not in (self._model_name, "hermes-agent") else _resolve_gateway_model()\n')
 replace('        gateway_session_key: Optional[str] = None,\n    ) -> tuple:', '        gateway_session_key: Optional[str] = None,\n        model_override: Optional[str] = None,\n    ) -> tuple:')
 replace('                    tool_complete_callback=tool_complete_callback,\n                    gateway_session_key=gateway_session_key,', '                    tool_complete_callback=tool_complete_callback,\n                    gateway_session_key=gateway_session_key,\n                    model_override=model_override,')
 # Only the Chat Completions handler sees this body; other protocols remain unchanged.
 start=s.index('    async def _handle_chat_completions(');end=s.index('\n    async def ',start+10)
 block=s[start:end];assert block.count('self._run_agent(')==2
 block=block.replace('self._run_agent(\n', 'self._run_agent(\n                model_override=body.get("model"),\n')
 s=s[:start]+block+s[end:];ast.parse(s);p.write_text(s)
print('Request-scoped model patch verified')
