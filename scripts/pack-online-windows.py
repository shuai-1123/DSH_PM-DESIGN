"""Convert the audited Windows distribution into a pnpm/DSH package tarball."""
import pathlib,sys,zipfile,tarfile,io,json,hashlib
root=pathlib.Path(__file__).resolve().parent.parent
version=json.loads((root/'package.json').read_text())['version']
archive=root/'release'/f'pm-design-harness-{version}-win32-x64.zip'
out=root/'release'/f'pm-design-harness-{version}-win32-x64.tgz'
prefix='pm-design-harness-win-x64/'
with zipfile.ZipFile(archive) as z,tarfile.open(out,'w:gz',compresslevel=6) as t:
 seen=set()
 for item in z.infolist():
  assert item.filename.startswith(prefix)
  rel=item.filename[len(prefix):]
  if item.is_dir():continue
  assert rel and not rel.startswith('/') and '..' not in pathlib.PurePosixPath(rel).parts
  assert rel not in seen;seen.add(rel)
  assert not rel.endswith(('.sqlite','.env'))
  data=z.read(item)
  if rel=='package.json':
   pkg=json.loads(data);assert pkg['dsh']['bundle']['patch']=='./cordis.patch.yml'
   pkg['os']=['win32'];pkg['cpu']=['x64']
   data=(json.dumps(pkg,ensure_ascii=False,indent=2)+'\n').encode()
  entry=tarfile.TarInfo('package/'+rel);entry.size=len(data);entry.mode=0o755 if rel.endswith(('.exe','.cmd')) else 0o644;entry.mtime=0;t.addfile(entry,io.BytesIO(data))
with tarfile.open(out) as t:
 assert all(m.name.startswith('package/') and m.isfile() for m in t.getmembers())
 assert json.load(t.extractfile('package/package.json'))['version']==version
 assert t.extractfile('package/runtime/bin/node.exe').read(2)==b'MZ'
 for key in ['src/index.mjs','dist/client.js','runtime/server/index.js','runtime/mcp/pm-design-mcp.mjs']:
  if key.startswith('runtime/mcp'):continue
  assert t.getmember('package/'+key)
sha=hashlib.sha256(out.read_bytes()).hexdigest();pathlib.Path(str(out)+'.sha256').write_text(sha+'  '+out.name+'\n')
print(json.dumps({'file':str(out),'bytes':out.stat().st_size,'sha256':sha,'entries':len(seen),'npmPackageRoot':True,'requiresInstallScripts':False},indent=2))
