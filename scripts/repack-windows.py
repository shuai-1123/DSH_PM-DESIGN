"""Refresh application files while preserving audited Windows native dependencies."""
import pathlib,sys,zipfile,json,hashlib,stat,datetime
root=pathlib.Path(sys.argv[1]);base=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);prefix='pm-design-harness-win-x64/'
pkg=json.loads((root/'package.json').read_text());version=pkg['version'];out.parent.mkdir(parents=True,exist_ok=True)
replace=['update-source.json','package.json','src','dist','locale','icon.svg','cordis.patch.yml','skills','runtime/server','runtime/web','runtime/mcp','runtime/skills']
with zipfile.ZipFile(base) as old,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for entry in old.infolist():
  rel=entry.filename.removeprefix(prefix)
  if any(rel==p or rel.startswith(p+'/') for p in replace) or rel in ['README.md','Windows-installation.md','runtime/platform.json']:continue
  z.writestr(entry,old.read(entry))
 for rel in replace:
  source=root/rel
  for p in ([source] if source.is_file() else sorted(source.rglob('*'))):
   if p.is_file():z.write(p,prefix+p.relative_to(root).as_posix())
 for rel in ['README.md','Windows-installation.md']:z.writestr(prefix+rel,(root/'docs/WINDOWS.md').read_bytes())
 platform=json.loads(old.read(prefix+'runtime/platform.json'));platform.update(pluginVersion=version,builtAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),windowsExecutionVerified=False);z.writestr(prefix+'runtime/platform.json',json.dumps(platform,indent=2))
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None
 names=z.namelist();assert len(names)==len(set(names))
 for entry in z.infolist():
  assert not stat.S_ISLNK(entry.external_attr>>16),entry.filename
  assert not entry.filename.endswith(('.sqlite','.env'))
 assert json.loads(z.read(prefix+'package.json'))['version']==version
 assert ("CLIENT_VERSION='"+version+"'").encode() in z.read(prefix+'dist/client.js')
 for rel in replace:
  source=root/rel
  for p in ([source] if source.is_file() else sorted(source.rglob('*'))):
   if p.is_file():assert z.read(prefix+p.relative_to(root).as_posix())==p.read_bytes()
 with zipfile.ZipFile(base) as old:
  preserved=[n for n in names if n.startswith(prefix+'runtime/node_modules/') or n.startswith(prefix+'runtime/bin/')]
  assert preserved
  for n in preserved:assert z.read(n)==old.read(n),n
 report={'version':version,'files':len(names),'crcVerified':True,'sourceBytesVerified':True,'nativeDependenciesUnchanged':True,'symlinks':0,'windowsExecutionVerified':False}
sha=hashlib.sha256(out.read_bytes()).hexdigest();pathlib.Path(str(out)+'.sha256').write_text(sha+'  '+out.name+'\n');report.update(zip=str(out),sha256=sha,bytes=out.stat().st_size)
(root/f'artifacts/windows-{version}-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
