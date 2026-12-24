"""Compatibility patch for Hermes SSE streams that incorrectly finish failed runs with stop."""
from pathlib import Path
import argparse, hashlib, shutil

HELPER = '''def _pm_stream_failure(result):
    """Expose a safe error code; never send provider error bodies to clients."""
    if not isinstance(result, dict):
        return {"code": "agent_error", "message": "Upstream execution failed"}
    error = str(result.get("error") or "").lower()
    failed = result.get("failed") or result.get("partial") or result.get("completed") is False or error
    if not failed:
        return None
    if "insufficient balance" in error or "insufficient_balance" in error or "insufficient_quota" in error or "402" in error:
        return {"code": "insufficient_balance", "message": "Model account balance is insufficient"}
    if "context" in error and ("exceed" in error or "length" in error):
        return {"code": "context_length_exceeded", "message": "Context length exceeded"}
    if "403" in error or "permission_denied" in error or "permission_error" in error or "package is disabled" in error:
        return {"code": "permission_denied", "message": "Model package disabled or invocation permission denied"}
    if "401" in error or "invalid_api_key" in error:
        return {"code": "invalid_api_key", "message": "Model authentication failed"}
    if "429" in error or "rate_limit" in error:
        return {"code": "rate_limit", "message": "Model rate limit exceeded"}
    return {"code": "agent_error", "message": "Upstream execution failed"}


'''

def patched(source):
    if 'def _pm_stream_failure(' in source:
        raise RuntimeError('Patch already present; verify instead of reapplying')
    anchor='def _openai_error('
    assert source.count(anchor)==1
    source=source.replace(anchor, HELPER+anchor, 1)
    old='''            # Get usage from completed agent
            usage = {"input_tokens": 0, "output_tokens": 0, "total_tokens": 0}
            try:
'''
    new=old.replace('            try:\n','            result = {"failed": True, "error": "upstream execution failed"}\n            try:\n')
    assert source.count(old)==1
    source=source.replace(old,new,1)
    old='''            await response.write(f"data: {json.dumps(finish_chunk)}\\n\\n".encode())'''
    new='''            failure = _pm_stream_failure(result)
            if failure:
                finish_chunk["choices"][0]["finish_reason"] = "error"
                finish_chunk["error"] = failure
''' +old
    assert source.count(old)==1
    source=source.replace(old,new,1)
    compile(source,'api_server.py','exec')
    return source

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('source');parser.add_argument('--apply',action='store_true');args=parser.parse_args()
    path=Path(args.source);before=path.read_text();after=patched(before)
    if args.apply:
        backup=path.with_name(path.name+'.before-pm-stream-errors')
        if backup.exists():raise RuntimeError('Backup exists; refusing overwrite')
        shutil.copy2(path,backup);path.write_text(after)
    print('verified' if not args.apply else 'patched',hashlib.sha256(after.encode()).hexdigest())
