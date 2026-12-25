"""Publish site binaries before the update manifest, using cached dependency deltas."""
import pathlib,json,subprocess,base64,gzip,zipfile,hashlib,struct,time,shlex,sys
root=pathlib.Path(__file__).resolve().parent.parent;version=json.loads((root/'package.json').read_text())['version'];directory=root/'release';name=f'pm-design-harness-{version}-win32-x64';archive=directory/(name+'.zip');tgz=directory/(name+'.tgz');host='pmhub.fun';base='/opt/pm-design-dsh-distribution'
remote='''import pathlib,zipfile,gzip,json,base64
b=pathlib.Path('/opt/pm-design-dsh-distribution');rows=[]
for p in sorted((b/'public/install').glob('*/*.zip'))[-3:]+list((b/'staging/archive').glob('before-cdn-*.zip')):
 with zipfile.ZipFile(p) as z:
  rows.extend([(e.filename,e.file_size,e.CRC) for e in z.infolist()])
print(base64.b64encode(gzip.compress(json.dumps(rows).encode())).decode())
'''
encoded=subprocess.check_output(['ssh','-o','BatchMode=yes',host,'python3 -'],input=remote.encode());cached={tuple(row) for row in json.loads(gzip.decompress(base64.b64decode(encoded)))}
work=root/'artifacts'/('site-publish-'+version);work.mkdir(parents=True,exist_ok=True);entries=[]
with zipfile.ZipFile(archive) as z,zipfile.ZipFile(work/'delta.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as delta:
 comment=base64.b64encode(z.comment).decode()
 for e in z.infolist():
  row={'name':e.filename,'size':e.file_size,'crc':e.CRC,'date_time':e.date_time,'extra':base64.b64encode(e.extra).decode(),'comment':base64.b64encode(e.comment).decode()}
  for k in ['create_system','create_version','extract_version','reserved','flag_bits','volume','internal_attr','external_attr','compress_type']:row[k]=getattr(e,k)
  entries.append(row)
  if (e.filename,e.file_size,e.CRC) not in cached:delta.writestr(e.filename,z.read(e))
meta={'version':version,'entries':entries,'zip':{'name':archive.name,'size':archive.stat().st_size,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'comment':comment},'tgz':{'name':tgz.name,'size':tgz.stat().st_size,'sha256':hashlib.sha256(tgz.read_bytes()).hexdigest(),'mtime':struct.unpack('<I',tgz.read_bytes()[4:8])[0]},'manifest':json.loads((directory/'site-update.json').read_text())}
with gzip.open(work/'recipe.json.gz','wt') as f:json.dump(meta,f)
job=base+'/staging/publish-'+version+'-'+str(int(time.time()));subprocess.run(['ssh',host,'mkdir -p '+shlex.quote(job)],check=True)
subprocess.run(['scp','-q',str(work/'delta.zip'),str(work/'recipe.json.gz'),str(root/'ops/assemble-site-release.py'),host+':'+job+'/'],check=True)
print(json.dumps({'deltaBytes':(work/'delta.zip').stat().st_size,'fullBytes':archive.stat().st_size,'version':version}),flush=True)
subprocess.run(['ssh',host,'python3 '+shlex.quote(job+'/assemble-site-release.py')+' '+shlex.quote(job)],check=True)
