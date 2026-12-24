#!/usr/bin/env python3
"""Build the offline MCP installer; official runtimes are verified before packaging."""
import argparse,concurrent.futures,hashlib,io,json,pathlib,shutil,tarfile,tempfile,urllib.request,zipfile
VERSION="v22.23.5"
EXECUTABLE_SHA256={'darwin-x64': '25cc84c694014b6c97991915ce3916c331344d7f8f15f73544ae59c05b0778db', 'darwin-arm64': 'ff9365ccf73e95b7ac69867418124973addde63043650c0db96bd6a722c53cd8', 'win-x64': '247e9693d316da9857e44990e5e11709f596f18112251b8026ec6eed80bdf38a', 'win-arm64': 'c2eaa48231229b966bfef21554df203221862a9fc94ec2a6908aad5eaa6c0ba0'}
root=pathlib.Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--runtime-cache',type=pathlib.Path,default=root/'artifacts/plugin-runtime-cache');parser.add_argument('--output',type=pathlib.Path,default=root/'artifacts/plugin-installers'/('pm-design-plugin-bundled-'+VERSION+'.zip'));args=parser.parse_args()
base='https://nodejs.org/dist/'+VERSION+'/'
def runtime(target):
 folder=args.runtime_cache/target;exe=folder/('node.exe' if target.startswith('win-') else 'node')
 if not exe.exists():
  sums={line.split()[1].lstrip('*'):line.split()[0] for line in urllib.request.urlopen(base+'SHASUMS256.txt',timeout=40).read().decode().splitlines()}
  filename='node-'+VERSION+'-'+target+('.zip' if target.startswith('win-') else '.tar.gz');data=urllib.request.urlopen(base+filename,timeout=240).read()
  if hashlib.sha256(data).hexdigest()!=sums[filename]:raise RuntimeError('Archive checksum mismatch: '+target)
  folder.mkdir(parents=True,exist_ok=True);prefix='node-'+VERSION+'-'+target+'/'
  if target.startswith('win-'):
   with zipfile.ZipFile(io.BytesIO(data)) as z:exe.write_bytes(z.read(prefix+'node.exe'));(folder/'LICENSE').write_bytes(z.read(prefix+'LICENSE'))
  else:
   with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as tar:exe.write_bytes(tar.extractfile(prefix+'bin/node').read());(folder/'LICENSE').write_bytes(tar.extractfile(prefix+'LICENSE').read())
 if hashlib.sha256(exe.read_bytes()).hexdigest()!=EXECUTABLE_SHA256[target]:raise RuntimeError('Executable checksum mismatch: '+target)
 if target.startswith('darwin'):exe.chmod(0o755)
 return target,folder
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:runtimes=list(pool.map(runtime,EXECUTABLE_SHA256))
with tempfile.TemporaryDirectory(prefix='pm-bundled-plugin-') as temporary:
 stage=pathlib.Path(temporary)/'PM-Design-Plugin';shutil.copytree(root/'plugins/pm-design-codex',stage,ignore=shutil.ignore_patterns('*.test.mjs','runtime'))
 for target,folder in runtimes:
  platform,arch=target.split('-');platform='win32' if platform=='win' else platform;dest=stage/'runtime'/(platform+'-'+arch);shutil.copytree(folder,dest)
  (dest/'manifest.json').write_text(json.dumps({'version':VERSION,'platform':platform,'arch':arch,'sha256':EXECUTABLE_SHA256[target]},indent=2))
 (stage/'README.md').write_text((stage/'先看这里.txt').read_text())
 args.output.parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(args.output,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
  for file in sorted(stage.rglob('*')):
   if file.is_file():archive.write(file,pathlib.Path('PM-Design-Plugin')/file.relative_to(stage))
 print(str(args.output)+' ('+str(args.output.stat().st_size)+' bytes)')
