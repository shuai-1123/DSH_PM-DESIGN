"""Create an audited file-level delta between two complete Windows ZIPs."""
import pathlib,json,hashlib,zipfile,sys,re
base,target=map(pathlib.Path,sys.argv[1:3]);prefix='pm-design-harness-win-x64/'
def contents(archive):
 with zipfile.ZipFile(archive)as z:
  bodies={};entries=[];names=set()
  for item in z.infolist():
   if item.is_dir():continue
   assert item.filename.startswith(prefix);name=item.filename[len(prefix):];assert name and not name.startswith('/')and '\\'not in name and not any(p in ['..','.','']for p in name.split('/'))
   assert name.lower()not in names,'Case-insensitive collision: '+name;names.add(name.lower());assert ((item.external_attr>>16)&0o170000)!=0o120000
   data=z.read(item);bodies[name]=data;entries.append({'path':name,'sha256':hashlib.sha256(data).hexdigest(),'size':len(data),'mode':'executable'if(item.external_attr>>16)&0o111 or name.endswith(('.exe','.cmd'))else'file'})
  pkg=json.loads(bodies['package.json']);assert pkg['name']=='@pm-design/harness-app';return pkg,entries,bodies
old,base_entries,base_bodies=contents(base);new,target_entries,target_bodies=contents(target)
assert all(re.fullmatch(r'\d+\.\d+\.\d+',p['version'])for p in [old,new]);assert tuple(map(int,old['version'].split('.')))<tuple(map(int,new['version'].split('.')))
base_map={e['path']:e for e in base_entries};changed=[e['path']for e in target_entries if base_map.get(e['path'],{}).get('sha256')!=e['sha256']or base_map.get(e['path'],{}).get('mode')!=e['mode']]
name=f'pm-design-harness-{old["version"]}-to-{new["version"]}-win32-x64.delta.zip';out=target.parent/name
meta={'schemaVersion':1,'packageName':new['name'],'fromVersion':old['version'],'toVersion':new['version'],'basePackage':base_bodies['package.json'].decode('utf-8'),'baseFiles':base_entries,'targetFiles':target_entries}
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 z.writestr('delta.json',json.dumps(meta,separators=(',',':'),ensure_ascii=False).encode())
 for name in changed:z.writestr('files/'+name,target_bodies[name])
entry={'fromVersion':old['version'],'platform':'win32','arch':'x64','name':out.name,'url':'https://pmhub.fun/dsh/install/'+new['version']+'/'+out.name,'size':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
(out.parent/'incremental-package.json').write_text(json.dumps({'entry':entry,'changedFiles':len(changed),'reusedFiles':len(target_entries)-len(changed),'fullZipBytes':target.stat().st_size,'deltaZipBytes':out.stat().st_size,'reductionPercent':round((1-out.stat().st_size/target.stat().st_size)*100,2)},indent=2)+'\n');print(json.dumps(entry))
