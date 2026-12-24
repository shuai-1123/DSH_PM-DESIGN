import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(root,'vendor/pm-design/apps/server');
const output=path.join(root,'runtime/node_modules');
fs.mkdirSync(output,{recursive:true});
const seen=new Map();const licenses=[];
function resolvePackage(name,from){
 const req=createRequire(path.join(from,'package.json'));
 for(const base of req.resolve.paths(name)||[]){const candidate=path.join(base,name,'package.json');if(fs.existsSync(candidate))return path.dirname(candidate);}
 try{return path.dirname(req.resolve(name+'/package.json'));}catch{
  let cursor=path.dirname(req.resolve(name));
  while(cursor!==path.dirname(cursor)){if(fs.existsSync(path.join(cursor,'package.json'))){const data=JSON.parse(fs.readFileSync(path.join(cursor,'package.json'),'utf8'));if(data.name===name)return cursor;}cursor=path.dirname(cursor);}
  throw new Error('Cannot resolve production dependency '+name);
 }
}
function link(from,to){fs.mkdirSync(path.dirname(to),{recursive:true});try{fs.symlinkSync(path.relative(path.dirname(to),from),to,'dir');}catch(error){if(error.code!=='EEXIST')throw error;}}
function collect(name,from,linkRoot){
 const real=fs.realpathSync(resolvePackage(name,from));let target=seen.get(real);
 if(!target){
  const pkg=JSON.parse(fs.readFileSync(path.join(real,'package.json'),'utf8'));
  const id=pkg.name.replaceAll('/','+').replace('@','')+'@'+pkg.version+'-'+createHash('sha256').update(real).digest('hex').slice(0,8);
  target=path.join(output,'.store',id);seen.set(real,target);
  fs.cpSync(real,target,{recursive:true,dereference:false,filter:entry=>!path.relative(real,entry).split(path.sep).includes('node_modules')});
  licenses.push({name:pkg.name,version:pkg.version,license:pkg.license||'See package license'});
  for(const dependency of Object.keys(pkg.dependencies||{}))collect(dependency,real,path.join(target,'node_modules'));
  for(const dependency of Object.keys(pkg.optionalDependencies||{})){try{collect(dependency,real,path.join(target,'node_modules'));}catch(error){if(!/MODULE_NOT_FOUND|Cannot find module|ERR_PACKAGE_PATH_NOT_EXPORTED/.test(error.code+' '+error.message))throw error;}}
 }
 link(target,path.join(linkRoot,name));
}
const pkg=JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8'));
for(const name of Object.keys(pkg.dependencies))collect(name,source,output);
fs.writeFileSync(path.join(root,'THIRD-PARTY-NOTICES.md'),'# Runtime dependencies\n\nThis independent plugin includes a PM Design source snapshot and the following dependencies. Each package retains its original license files.\n\n'+licenses.map(item=>`- ${item.name} ${item.version}: ${typeof item.license==='string'?item.license:JSON.stringify(item.license)}`).join('\n')+'\n');
console.log('Collected '+seen.size+' production packages without external symlinks.');
