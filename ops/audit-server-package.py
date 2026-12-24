#!/usr/bin/env python3
import pathlib,sys,zipfile,json
values={}
for line in pathlib.Path('/home/ubuntu/pm-design-share-host/.env').read_text().splitlines():
 line=line.strip().removeprefix('export ')
 if line and not line.startswith('#') and '=' in line:
  k,v=line.split('=',1);values[k.strip()]=v.strip().strip(chr(34)+chr(39))
secret=(values.get('SHARE_PUBLISH_SECRET') or values.get('SHARE_PUBLISH_KEY') or '').encode()
if not secret:raise SystemExit('Missing server credential for package audit')
with zipfile.ZipFile(sys.argv[1]) as archive:
 if archive.testzip() is not None:raise SystemExit('Invalid ZIP')
 for item in archive.infolist():
  tail=b''
  with archive.open(item) as source:
   while True:
    chunk=source.read(1024*1024)
    if not chunk:break
    combined=tail+chunk
    if secret in combined:raise SystemExit('Publisher credential detected; package not published')
    tail=combined[-max(1,len(secret)-1):]
print(json.dumps({'serverCredentialEmbedded':False,'zipCrcVerified':True}))
