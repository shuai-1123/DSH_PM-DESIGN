#!/usr/bin/env python3
# coding: utf-8
"""Install only PM Design's application gateway services; leave desktop port 7458 untouched."""
import os,pathlib,plistlib,sqlite3,subprocess,signal,time
root=pathlib.Path(__file__).resolve().parents[1]
data=pathlib.Path.home()/'Library/Application Support/PM-Design/data'
c=sqlite3.connect('file:'+str(data/'pm-design.sqlite')+'?mode=ro',uri=True)
checks=[('requirement_collection_config','busy=1'),('chat_runs',"status NOT IN ('succeeded','failed','cancelled','completed')"),('review_spaces',"json_extract(state,'$.chatBusy')=1 OR json_extract(state,'$.status') IN ('reviewing','running')"),('message_channel_jobs',"status IN ('queued','running','executing')")]
for table,where in checks:
 if c.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",(table,)).fetchone() and c.execute('SELECT count(*) FROM '+table+' WHERE '+where).fetchone()[0]:raise SystemExit('Active work detected: '+table+'; retry when idle')
c.close();uid=str(os.getuid());folder=pathlib.Path.home()/'Library/LaunchAgents';folder.mkdir(parents=True,exist_ok=True)
labels=['com.pm-design.application-server','com.pm-design.application-tunnel']
for label in labels:subprocess.run(['launchctl','bootout','gui/'+uid+'/'+label],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
port=subprocess.run(['lsof','-t','-iTCP:7459','-sTCP:LISTEN'],capture_output=True,text=True)
for raw in port.stdout.split():
 pid=int(raw);command=subprocess.check_output(['ps','-p',str(pid),'-o','command=']).decode()
 if 'apps/server/dist/index.js' not in command:raise SystemExit('Port 7459 belongs to another service; left untouched')
 os.kill(pid,signal.SIGTERM)
time.sleep(1)
node=str(pathlib.Path.home()/'.local/bin/node')
server={'Label':labels[0],'ProgramArguments':[node,str(root/'apps/server/dist/index.js')],'WorkingDirectory':str(root),'EnvironmentVariables':{'PORT':'7459','PM_DESIGN_DATA_DIR':str(data),'PATH':os.environ.get('PATH','/usr/bin:/bin')},'KeepAlive':True,'RunAtLoad':True,'ThrottleInterval':10,'StandardOutPath':'/tmp/pm-application-server.log','StandardErrorPath':'/tmp/pm-application-server.log'}
runtime=pathlib.Path.home()/'.local/share/pm-design/application-gateway';runtime.mkdir(parents=True,exist_ok=True);monitor=runtime/'application-tunnel-monitor.py';monitor.write_bytes((root/'scripts/application-tunnel-monitor.py').read_bytes())
tunnel={'Label':labels[1],'ProgramArguments':['/usr/bin/python3',str(monitor)],'WorkingDirectory':str(runtime),'KeepAlive':True,'RunAtLoad':True,'ThrottleInterval':10,'StandardOutPath':'/tmp/pm-application-tunnel.log','StandardErrorPath':'/tmp/pm-application-tunnel.log'}
for value in [server,tunnel]:
 p=folder/(value['Label']+'.plist')
 if p.exists():p.replace(p.with_suffix('.plist.before-'+str(int(time.time()))))
 p.write_bytes(plistlib.dumps(value));p.chmod(0o600)
 result=subprocess.run(['launchctl','bootstrap','gui/'+uid,str(p)],capture_output=True,text=True)
 if result.returncode:raise SystemExit(value['Label']+' bootstrap failed: '+result.stderr)
 print('started '+value['Label'])
