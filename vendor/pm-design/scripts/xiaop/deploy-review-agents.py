"""Run on the cloud host as ubuntu from the uploaded bundle directory.
Adds stateless review profiles to Xiaop; model credentials stay in its existing gateway.
"""
from pathlib import Path
import datetime,json,os,shutil,socket,subprocess
source=Path(__file__).resolve().parent
home=Path('/home/ubuntu/pm-design-xiaop-review-agents')
home.mkdir(mode=0o700,exist_ok=True)
backup=home/('backup-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ'));backup.mkdir(mode=0o700)
service_name='pm-design-xiaop-review-agents'
existing=subprocess.run(['systemctl','is-active','--quiet',service_name]).returncode==0
if not existing:
 with socket.socket() as sock:
  try:sock.bind(('127.0.0.1',7473))
  except OSError:raise SystemExit('Port 7473 is occupied; inspect before deploying')
catalog=json.loads((source/'agents.json').read_text())
assert catalog['parent']=='xiaop' and catalog['order']==['product','technical','qa']
for name in ['review-agent-gateway.mjs','agents.json']:
 target=home/name
 if target.exists():shutil.copy2(target,backup/name)
 if (source/name).resolve()!=target.resolve():shutil.copy2(source/name,target)
 os.chmod(target,0o600)
for item in catalog['agents']:
 name=item['skill'];assert name in ['review-product-director','review-technical-director','review-qa-director']
 target=Path('/home/ubuntu/pm-design-xiaop-runtime/skills')/name
 if target.exists():shutil.copytree(target,backup/name)
 shutil.copytree(source/'skills'/name,target,dirs_exist_ok=True)
config_path=Path('/etc/caddy/Caddyfile');config=config_path.read_text();shutil.copy2(config_path,backup/'Caddyfile')
block='''\t# BEGIN PM REVIEW AGENTS
\thandle /api/xiaop-gateway/review-agents {
\t\treverse_proxy 127.0.0.1:7473
\t}
\thandle /api/xiaop-gateway/review-turn {
\t\treverse_proxy 127.0.0.1:7473 {
\t\t\tflush_interval -1
\t\t}
\t}
\t# END PM REVIEW AGENTS'''
if '\t# BEGIN PM REVIEW AGENTS' in config:
 start=config.index('\t# BEGIN PM REVIEW AGENTS');end=config.index('\t# END PM REVIEW AGENTS',start)+len('\t# END PM REVIEW AGENTS');config=config[:start]+block+config[end:]
else:
 anchor='work.pmhub.fun {\n';assert config.count(anchor)==1;config=config.replace(anchor,anchor+block+'\n\n',1)
candidate=home/'Caddyfile.candidate';candidate.write_text(config)
subprocess.run(['sudo','caddy','validate','--config',str(candidate),'--adapter','caddyfile'],check=True)
service=Path('/etc/systemd/system/'+service_name+'.service')
if service.exists():shutil.copy2(service,backup/service.name)
subprocess.run(['sudo','install','-m','644',str(source/'pm-design-xiaop-review-agents.service'),str(service)],check=True)
subprocess.run(['sudo','systemctl','daemon-reload'],check=True)
subprocess.run(['sudo','systemctl','enable',service_name],check=True)
try:
 subprocess.run(['sudo','systemctl','restart',service_name],check=True)
 subprocess.run(['sudo','systemctl','is-active','--quiet',service_name],check=True)
 subprocess.run(['sudo','install','-m','644',str(candidate),str(config_path)],check=True)
 subprocess.run(['sudo','systemctl','reload','caddy'],check=True)
except Exception:
 subprocess.run(['sudo','install','-m','644',str(backup/'Caddyfile'),str(config_path)],check=True)
 subprocess.run(['sudo','systemctl','reload','caddy'],check=True)
 if (backup/'review-agent-gateway.mjs').exists():
  shutil.copy2(backup/'review-agent-gateway.mjs',home/'review-agent-gateway.mjs')
  subprocess.run(['sudo','systemctl','restart',service_name])
 raise
print('Registered product, technical and qa review profiles; backup:',backup.name)
