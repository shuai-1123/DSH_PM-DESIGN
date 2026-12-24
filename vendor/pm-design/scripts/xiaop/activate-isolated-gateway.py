"""Run only after tests, with the gateway stopped. Credentials stay on the host."""
import datetime, json, os, pathlib, shutil
from dotenv import dotenv_values
root=pathlib.Path('/home/ubuntu/pm-design-xiaop-gateway')
runtime=pathlib.Path('/home/ubuntu/pm-design-xiaop-runtime')
candidate=root/'xiaop-gateway.mjs'
assert candidate.is_file() and 'stateless-tools-off-v1' in candidate.read_text()
env=dotenv_values(runtime/'runtime.env')
assert env['API_SERVER_HOST']=='127.0.0.1' and env['API_SERVER_PORT']=='8643'
config_path=root/'data/hermes-cloud.json'
config=json.loads(config_path.read_text())
backup=root/('backup-isolation-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ'))
backup.mkdir(mode=0o700)
for source in [config_path,root/'gateway.mjs']:
    shutil.copy2(source,backup/source.name)
    os.chmod(backup/source.name,0o600)
config.update(baseUrl='http://127.0.0.1:8643/v1',apiKey=env['API_SERVER_KEY'],isolationPolicy='stateless-tools-off-v1')
temporary=config_path.with_suffix('.new')
with open(temporary,'w',opener=lambda path,flags:os.open(path,flags,0o600)) as stream:
    json.dump(config,stream)
os.replace(temporary,config_path)
shutil.copyfile(candidate,root/'gateway.new.mjs')
os.chmod(root/'gateway.new.mjs',0o600)
os.replace(root/'gateway.new.mjs',root/'gateway.mjs')
print('Activated isolated gateway; backup:',backup.name)
