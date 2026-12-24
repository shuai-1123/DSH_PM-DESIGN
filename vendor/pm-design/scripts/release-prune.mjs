/** Executed on the release host only after both live feeds and the website are verified. */
export const pruneReleaseArtifactsProgram=String.raw`
import sys,json,pathlib,re
config=json.load(sys.stdin);root=pathlib.Path(config['root']);keep=set(config['keep']);version=config['version']
assert 1<=len(keep)<=2 and version in keep and all(re.fullmatch(r'\d+\.\d+\.\d+',v) for v in keep)
for manifest in ['latest.yml','latest-mac.yml']:
 text=(root/'updates'/manifest).read_text();m=re.search(r'^version:\s*["\x27]?([0-9.]+)',text,re.M)
 assert m and m.group(1)==version,'Live feed changed; refusing cleanup'
assert json.loads((root/'releases.json').read_text())['version']==version,'Website version changed; refusing cleanup'
pattern=re.compile(r'^PM-Design-(\d+\.\d+\.\d+)-.+\.(?:dmg|zip|exe|blockmap|sha256)$',re.I);removed=[]
for folder in ['downloads','updates','downloads/.pm-upload-partial','updates/.pm-upload-partial']:
 d=root/folder
 if not d.is_dir():continue
 for p in d.iterdir():
  if p.is_symlink() or not p.is_file():continue
  m=pattern.fullmatch(p.name)
  if m and m.group(1) not in keep:
   removed.append({'path':str(p),'bytes':p.stat().st_size});p.unlink()
print(json.dumps({'retained':sorted(keep),'removedFiles':len(removed),'removedLogicalBytes':sum(f['bytes'] for f in removed)}))
`;
