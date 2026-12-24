"""Run on the Linux host as the Hermes owner. No secrets are printed.
Creates a NEW private runtime; never rewrites the owner's Hermes profile.
"""
import os, pathlib, secrets, yaml
from dotenv import dotenv_values
source = pathlib.Path('/home/ubuntu/.hermes')
target = pathlib.Path('/home/ubuntu/pm-design-xiaop-runtime')
if target.exists():
    raise SystemExit('Runtime already exists; inspect before replacing')
target.mkdir(mode=0o700)
config = yaml.safe_load((source/'config.yaml').read_text())
clean = {key:config[key] for key in ['model','providers','compression','prompt_caching'] if key in config}
clean.update(memory={'memory_enabled':False,'user_profile_enabled':False,'provider':'none'},
 platform_toolsets={'api_server':[]},mcp_servers={},plugins={'enabled':[]},
 platforms={'api_server':{'enabled':True}},agent={'max_turns':8},
 terminal={'cwd':str(target/'workspace')})
(target/'config.yaml').write_text(yaml.safe_dump(clean,allow_unicode=True));os.chmod(target/'config.yaml',0o600)
for name in ['workspace','skills','memories','.learnings']:(target/name).mkdir(mode=0o700)
(target/'SOUL.md').write_text('你是 PM Design 的小P，帮助用户完成产品设计工作。只使用当前请求提供的上下文，不声称拥有其他用户的记忆。\n')
old=dotenv_values(source/'.env')
env={key:value for key,value in old.items() if key in ['DEEPSEEK_API_KEY','OPENAI_API_KEY','OPENAI_BASE_URL','OPENAI_API_BASE','OPENAI_MODEL'] and value}
env.update(HERMES_HOME=str(target),API_SERVER_ENABLED='true',API_SERVER_HOST='127.0.0.1',API_SERVER_PORT='8643',API_SERVER_KEY=secrets.token_urlsafe(48))
# JSON string quoting is accepted by dotenv and systemd EnvironmentFile for these values.
import json
(target/'runtime.env').write_text(''.join(key+'='+json.dumps(value)+'\n' for key,value in env.items()));os.chmod(target/'runtime.env',0o600)
print('Prepared private runtime; memory off, API toolsets empty, loopback port 8643')
