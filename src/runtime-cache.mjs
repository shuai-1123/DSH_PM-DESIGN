import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {assertNoLinks,digest,inside} from './install-safety.mjs';

export function ensureRuntimeCache(root,dataDir,{platform=process.platform,copy=fs.cpSync}={}){
 if(platform!=='win32')return root;
 if(inside(root,dataDir))throw Error('项目数据目录不能位于插件安装目录内');
 assertNoLinks(root);assertNoLinks(dataDir);
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 const key=createHash('sha256').update(fs.readFileSync(path.join(root,'package.json'))).update(fs.readFileSync(path.join(root,'runtime/platform.json'))).update(fs.readFileSync(path.join(root,'src/service-entry.mjs'))).digest('hex').slice(0,16);
 const directory=path.join(dataDir,'managed-runtime'),target=path.join(directory,pkg.version+'-'+key);assertNoLinks(target);
 const marker=path.join(target,'.runtime-ready.json');
 try{const stored=JSON.parse(fs.readFileSync(marker,'utf8'));if(stored.key===key&&stored.version===pkg.version&&['runtime/bin/node.exe','src/service-entry.mjs','runtime/server/index.js','runtime/mcp/server.mjs'].every(file=>Object.hasOwn(stored.files,file))&&Object.entries(stored.files).every(([file,sha])=>{if(!inside(target,path.join(target,file)))return false;assertNoLinks(path.join(target,file));return digest(path.join(target,file))===sha;}))return target;}catch{}
 fs.mkdirSync(directory,{recursive:true});
 if(fs.existsSync(target))fs.renameSync(target,target+'.backup-'+Date.now());
 const stage=fs.mkdtempSync(path.join(directory,'.stage-'));
 try{
  const files={};
  copy(path.join(root,'runtime'),path.join(stage,'runtime'),{recursive:true,dereference:false});
  fs.mkdirSync(path.join(stage,'src'));fs.copyFileSync(path.join(root,'src/service-entry.mjs'),path.join(stage,'src/service-entry.mjs'));
  fs.copyFileSync(path.join(root,'package.json'),path.join(stage,'package.json'));
  const walk=dir=>{for(const item of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isSymbolicLink())throw Error('Windows 运行时包含链接，无法安全缓存');if(item.isDirectory())walk(file);else if(/\.(exe|dll|node)$/.test(item.name)||['index.js','server.mjs','package.json'].includes(item.name))files[path.relative(stage,file).split(path.sep).join('/')]=digest(file);}};
  walk(path.join(stage,'runtime'));files['src/service-entry.mjs']=digest(path.join(stage,'src/service-entry.mjs'));
  fs.writeFileSync(path.join(stage,'.runtime-ready.json'),JSON.stringify({version:pkg.version,key,files}));
  fs.renameSync(stage,target);return target;
 }catch(error){throw Error('运行时缓存准备失败，项目数据未改动：'+error.message);}
}
