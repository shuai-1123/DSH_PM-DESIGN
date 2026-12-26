"""Reuse the unchanged audited Windows runtime; overlay independent plugin code."""
import pathlib,json,zipfile,hashlib,copy,datetime,sys
root=pathlib.Path(__file__).resolve().parent.parent
pkg=json.loads((root/'package.json').read_text(encoding='utf-8'));version=pkg['version']
base=pathlib.Path(sys.argv[1])
assert hashlib.sha256(base.read_bytes()).hexdigest()=='1bda7101ef7b55638231c79fa48c145956afcb337e9e0769cd7d6491bf7f6e33','Unverified Windows baseline'
helper=root/'src/repair/PMDesign-DSH-Maintenance.exe';assert helper.read_bytes()[:2]==b'MZ','Missing Windows-verified embedded maintenance EXE'
assert (root/'runtime/web/index.html').is_file(),'Missing rebuilt candidate web UI'
prefix='pm-design-harness-win-x64/'
overlay={}
for rel in ['package.json','update-source.json','cordis.patch.yml','icon.svg','src','dist','locale','skills','runtime/web','runtime/server','runtime/mcp']:
 p=root/rel
 for file in sorted(p.rglob('*')) if p.is_dir() else [p]:
  if file.is_file():
   assert not file.is_symlink();overlay[file.relative_to(root).as_posix()]=file.read_bytes()
doc=(root/'docs/WINDOWS.md').read_bytes()
overlay.update({'README.md':doc,'Windows-installation.md':doc,'Install-PMDesign.cmd':b'@echo off\r\nsetlocal\r\nchcp 65001 >nul\r\necho Save your work and completely exit DSH, including the tray icon.\r\n"%~dp0runtime\\bin\\node.exe" "%~dp0src\\installer.mjs"\r\nset "PM_DSH_INSTALL_EXIT=%ERRORLEVEL%"\r\necho.\r\npause\r\nexit /b %PM_DSH_INSTALL_EXIT%\r\n'})
out=root/'release'/f'pm-design-harness-{version}-win32-x64.zip';out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(base) as source,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as dest:
 for entry in source.infolist():
  if any(entry.filename.startswith(prefix+folder+'/') for folder in ['runtime/web','runtime/server','runtime/mcp']):continue
  assert entry.filename.startswith(prefix)
  rel=entry.filename[len(prefix):]
  data=overlay.pop(rel,None)
  dest.writestr(copy.copy(entry),source.read(entry) if data is None else data)
 for rel,data in sorted(overlay.items()):
  info=zipfile.ZipInfo(prefix+rel,datetime.datetime.now().timetuple()[:6]);info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=(0o100755 if rel.endswith(('.exe','.cmd')) else 0o100644)<<16;dest.writestr(info,data)
sha=hashlib.sha256(out.read_bytes()).hexdigest();pathlib.Path(str(out)+'.sha256').write_text(sha+'  '+out.name+'\n')
print(json.dumps({'version':version,'bytes':out.stat().st_size,'sha256':sha,'nativeRuntimeUnchangedFromVerified019':True,'rebuiltWebIncluded':True,'embeddedMaintenanceBytes':helper.stat().st_size}))
