import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

export function supportsPlatform(pkg,platform,arch){
 const matches=(values,target)=>!values||(!values.includes('!'+target)&&(!values.some(value=>!value.startsWith('!'))||values.includes(target)));
 return matches(pkg.os,platform)&&matches(pkg.cpu,arch);
}
export function resolvePackage(name,from){
 const req=createRequire(path.join(from,'package.json'));
 for(const directory of req.resolve.paths(name+'/package.json')||[]){const candidate=path.join(directory,name,'package.json');if(fs.existsSync(candidate))return fs.realpathSync(path.dirname(candidate));}
 throw Object.assign(new Error(`Missing dependency ${name} from ${from}`),{code:'MODULE_NOT_FOUND'});
}

/** Recreate the exact installed dependency graph without symlinks or host-only packages. */
export function collectPortableDependencies({sourceRoot,outputRoot,names,platform,arch,overrides={}}){
 const installed=new Map(),queue=[],inventory=[];
 function install(name,from,parent,top=false){
  const source=overrides[name]||resolvePackage(name,from);
  const pkg=JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8'));
  if(!supportsPlatform(pkg,platform,arch))return false;
  const identity=pkg.name+'@'+pkg.version;
  const search=createRequire(path.join(parent,'package.json')).resolve.paths(name+'/package.json')||[];
  if(!top&&search.some(directory=>installed.get(path.join(directory,name))===identity))return true;
  const hoisted=path.join(outputRoot,'node_modules',name);
  const target=top||!installed.has(hoisted)?hoisted:path.join(parent,'node_modules',name);
  if(installed.has(target)){if(installed.get(target)===identity)return true;throw new Error('Dependency placement conflict: '+target);}
  installed.set(target,identity);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.cpSync(source,target,{recursive:true,dereference:true,filter:entry=>!path.relative(source,entry).split(path.sep).includes('node_modules')&&!entry.endsWith('.node')});
  queue.push({source,target,pkg});
  inventory.push({name:pkg.name,version:pkg.version,path:path.relative(outputRoot,target).split(path.sep).join('/'),license:pkg.license||'See package license'});
  return true;
 }
 for(const name of names){if(!install(name,sourceRoot,outputRoot,true))throw new Error('Top-level dependency is incompatible: '+name);}
 for(let i=0;i<queue.length;i++){
  const {source,target,pkg}=queue[i];
  for(const name of Object.keys(pkg.dependencies||{})){
   if(name in (pkg.optionalDependencies||{}))continue;
   if(!install(name,source,target))throw new Error(`Required dependency ${name} is incompatible with ${platform}/${arch}`);
  }
  for(const name of Object.keys(pkg.optionalDependencies||{})){
   // Native optional packages are selected explicitly for the target OS/architecture.
   if(name.startsWith('@napi-rs/canvas-')&&!name.includes(platform+'-'+arch))continue;
   try{install(name,source,target);}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}
  }
 }
 return inventory;
}

export function portablePathErrors(relative){
 const errors=[];
 for(const part of relative.split(/[\\/]/)){
  if(/[<>:"|?*\x00-\x1f]/.test(part)||/[. ]$/.test(part)||/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(part))errors.push(part);
 }
 return errors;
}

export function peInfo(file){
 const data=fs.readFileSync(file);
 if(data.toString('ascii',0,2)!=='MZ')throw new Error('Not a Windows PE binary: '+file);
 const offset=data.readUInt32LE(0x3c);
 if(data.toString('ascii',offset,offset+4)!=='PE\0\0')throw new Error('Invalid PE header: '+file);
 return {machine:data.readUInt16LE(offset+4),bits:data.readUInt16LE(offset+24)===0x20b?64:32};
}
