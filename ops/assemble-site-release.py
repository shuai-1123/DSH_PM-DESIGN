"""Assemble a checksum-pinned independent plugin release from cached ZIPs + delta."""
import pathlib,sys,json,gzip,zipfile,base64,hashlib,tarfile,io,os,time,re,shutil
base=pathlib.Path('/opt/pm-design-dsh-distribution');job=pathlib.Path(sys.argv[1]);meta=json.load(gzip.open(job/'recipe.json.gz','rt'));version=meta['version'];assert re.fullmatch(r'\d+\.\d+\.\d+',version)
cache_paths=sorted((base/'public/install').glob('*/*.zip'))[-3:]+list((base/'staging/archive').glob('before-cdn-*.zip'))
caches=[zipfile.ZipFile(p) for p in cache_paths];delta=zipfile.ZipFile(job/'delta.zip');out=job/'assembled';out.mkdir(exist_ok=True)
def source(entry):
 name=entry['name']
 if name in delta.namelist():return delta.read(name)
 for cache in caches:
  try:info=cache.getinfo(name)
  except KeyError:continue
  if info.file_size==entry['size'] and info.CRC==entry['crc']:return cache.read(info)
 raise RuntimeError('Cached dependency missing: '+name)
zip_path=out/meta['zip']['name']
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 z.comment=base64.b64decode(meta['zip']['comment'])
 for entry in meta['entries']:
  assert entry['name'].startswith('pm-design-harness-win-x64/') and '..' not in pathlib.PurePosixPath(entry['name']).parts
  info=zipfile.ZipInfo(entry['name'],tuple(entry['date_time']))
  for key in ['create_system','create_version','extract_version','reserved','flag_bits','volume','internal_attr','external_attr','compress_type']:setattr(info,key,entry[key])
  info.extra=base64.b64decode(entry['extra']);info.comment=base64.b64decode(entry['comment']);z.writestr(info,source(entry))
actual=hashlib.sha256(zip_path.read_bytes()).hexdigest();assert actual==meta['zip']['sha256'],f'ZIP bytes differ: {actual}'
tgz_path=out/meta['tgz']['name']
with zipfile.ZipFile(zip_path) as z,tgz_path.open('wb') as file,gzip.GzipFile(filename=meta['tgz']['name'],mode='wb',fileobj=file,compresslevel=6,mtime=meta['tgz']['mtime']) as gz,tarfile.open(fileobj=gz,mode='w') as tar:
 for entry in z.infolist():
  if entry.is_dir():continue
  rel=entry.filename.removeprefix('pm-design-harness-win-x64/');data=z.read(entry)
  if rel=='package.json':
   pkg=json.loads(data);pkg['os']=['win32'];pkg['cpu']=['x64'];data=(json.dumps(pkg,ensure_ascii=False,indent=2)+'\n').encode()
  info=tarfile.TarInfo('package/'+rel);info.size=len(data);info.mode=0o755 if rel.endswith(('.exe','.cmd')) else 0o644;info.mtime=0;tar.addfile(info,io.BytesIO(data))
actual=hashlib.sha256(tgz_path.read_bytes()).hexdigest();assert actual==meta['tgz']['sha256'],f'TGZ bytes differ: {actual}'
for item in [meta['zip'],meta['tgz']]:
 path=out/item['name'];assert path.stat().st_size==item['size'];os.chmod(path,0o644);(out/(path.name+'.sha256')).write_text(item['sha256']+'  '+path.name+'\n')
manifest=meta['manifest'];assert manifest['version']==version and manifest['assets'][0]['url']=='https://pmhub.fun/dsh/install/'+version+'/'+meta['zip']['name'];assert manifest['assets'][0]['sha256']==meta['zip']['sha256']
target=base/'public/install'/version;target.parent.mkdir(parents=True,exist_ok=True)
if target.exists():os.replace(target,base/'staging'/('previous-'+version+'-'+str(int(time.time()))))
os.replace(out,target)
updates=base/'public/updates';updates.mkdir(exist_ok=True);pending=updates/'stable.json.next';pending.write_text(json.dumps(manifest,indent=2)+'\n');os.chmod(pending,0o644);os.replace(pending,updates/'stable.json')
for c in caches:c.close()
delta.close();print(json.dumps({'published':True,'version':version,'zipSHA256':meta['zip']['sha256'],'tgzSHA256':meta['tgz']['sha256'],'newServiceCreated':False}),flush=True)
