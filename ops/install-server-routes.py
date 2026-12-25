#!/usr/bin/env python3
"""Add only DSH routes to the existing Caddy configuration. Never print secrets."""
import os,json,shutil,subprocess,pathlib,grp,time,hashlib,re,urllib.request,urllib.error
main=pathlib.Path('/etc/caddy/Caddyfile');snippet=pathlib.Path('/etc/caddy/dsh-plugin.caddy');source=pathlib.Path('/home/ubuntu/pm-design-share-host/.env')
config={}
for line in source.read_text().splitlines():
 line=line.strip().removeprefix('export ')
 if not line or line.startswith('#') or '=' not in line:continue
 key,value=line.split('=',1);config[key.strip()]=value.strip().strip('\"\'')
key=config.get('SHARE_PUBLISH_SECRET') or config.get('SHARE_PUBLISH_KEY')
if not key:raise SystemExit('Original share publisher credential not found; no changes made')
for endpoint,method in [('publish','POST'),('assets','POST'),('dsh-probe-no-user','DELETE')]:
 request=urllib.request.Request('http://127.0.0.1:7460/api/share/'+endpoint,data=b'{}' if method=='POST' else None,headers={'Content-Type':'application/json','X-Share-Publish-Key':key},method=method)
 try:response=urllib.request.urlopen(request);code=response.status;body=json.load(response)
 except urllib.error.HTTPError as error:code=error.code;body=json.load(error)
 if code!=401 or not body.get('error'):raise SystemExit('Upstream did not enforce user login; no routes installed')
secret=json.dumps(key)
block=r'''(dsh_plugin_routes) {
 handle /api/dsh-share/* {
  request_body {
   max_size 96MB
  }
  route {
   @dsh_publish {
    method POST
    path /api/dsh-share/publish /api/dsh-share/assets
   }
   handle @dsh_publish {
    uri replace /api/dsh-share /api/share
    reverse_proxy 127.0.0.1:7460 {
     header_up X-Share-Publish-Key CREDENTIAL
    }
   }
   @dsh_revoke {
    method DELETE
    path_regexp dsh_revoke ^/api/dsh-share/[A-Za-z0-9_-]{8,120}$
   }
   handle @dsh_revoke {
    uri replace /api/dsh-share /api/share
    reverse_proxy 127.0.0.1:7460 {
     header_up X-Share-Publish-Key CREDENTIAL
    }
   }
   handle {
    respond 404
   }
  }
 }
 handle /dsh/* {
  route {
   @dsh_binary path_regexp dsh_binary ^/dsh/downloads/([0-9]+\.[0-9]+\.[0-9]+)/([A-Za-z0-9._-]+)$
   handle @dsh_binary {
    route {
     rewrite * /install/{re.dsh_binary.1}/{re.dsh_binary.2}
     root * /opt/pm-design-dsh-distribution/public
     @dsh_cached file
     handle @dsh_cached {
      file_server
     }
     handle {
      redir https://github.com/shuai-1123/DSH_PM-DESIGN-releases/releases/download/v{re.dsh_binary.1}/{re.dsh_binary.2} 302
     }
    }
   }
   handle {
    uri strip_prefix /dsh
    root * /opt/pm-design-dsh-distribution/public
    header Cache-Control "no-cache"
    file_server
   }
  }
 }
}
'''.replace('CREDENTIAL',secret)
prior=main.read_bytes();old_snippet=snippet.read_bytes() if snippet.exists() else None
text=prior.decode();include='import /etc/caddy/dsh-plugin.caddy\n'
if include not in text:text=include+text
if '\timport dsh_plugin_routes\n' not in text:
 if len(re.findall(r'(?m)^pmhub\.fun \{\n',text))!=1:raise SystemExit('Unexpected Caddy host boundary; no changes made')
 text=re.sub(r'(?m)^pmhub\.fun \{\n','pmhub.fun {\n\timport dsh_plugin_routes\n',text,count=1)
stamp=str(int(time.time()));backup=main.with_name('Caddyfile.before-dsh-'+stamp);shutil.copy2(main,backup)
try:
 snippet.write_text(block);os.chown(snippet,0,grp.getgrnam('caddy').gr_gid);os.chmod(snippet,0o640)
 main.write_text(text)
 result=subprocess.run(['caddy','validate','--config',str(main)],capture_output=True,text=True)
 if result.returncode:raise RuntimeError('Caddy validation refused new routes')
 result=subprocess.run(['systemctl','reload','caddy'],capture_output=True,text=True)
 if result.returncode:raise RuntimeError('Caddy reload refused new routes')
 print(json.dumps({'installed':True,'newServiceCreated':False,'backup':str(backup),'originalConfigSha256':hashlib.sha256(prior).hexdigest(),'credentialPrinted':False}))
except Exception as error:
 main.write_bytes(prior)
 if old_snippet is None:snippet.unlink(missing_ok=True)
 else:snippet.write_bytes(old_snippet)
 raise SystemExit(str(error)+'; original configuration restored')
