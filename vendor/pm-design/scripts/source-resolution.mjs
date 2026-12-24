import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const appRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../apps');
/** Historical emitted JS must never shadow the current source. Restrict this to
 * relative imports inside apps: dependencies and actual JS-only modules stay JS. */
export function sourceTypescriptPath(id,importer,root=appRoot){
 if(!importer||!/^\.{1,2}\//.test(id)||!id.endsWith('.js'))return null;
 const source=path.resolve(path.dirname(importer.split('?')[0]),id);
 if(!source.startsWith(root+path.sep)||source.includes(path.sep+'node_modules'+path.sep))return null;
 for(const extension of ['.ts','.tsx']){const candidate=source.slice(0,-3)+extension;if(fs.existsSync(candidate))return candidate;}
 return null;
}
export function preferSourceTypescriptVite(){
 return {name:'pm-current-typescript-source',enforce:'pre',configureServer(server){server.watcher.add(path.join(appRoot,'shared'));},resolveId(id,importer){return sourceTypescriptPath(id,importer);},
  // Read complete snapshots before caching transforms from cloud-backed files.
  load(id){const file=id.split('?')[0];if(!file.startsWith(appRoot+path.sep)||file.includes(path.sep+'node_modules'+path.sep)||!/\.[cm]?[jt]sx?$/.test(file))return null;
   for(let attempt=0;attempt<3;attempt++){const expected=fs.statSync(file).size,bytes=fs.readFileSync(file);if(bytes.length===expected)return bytes.toString('utf8');}
   throw new Error('Source file is still synchronizing; retry loading: '+file);
  }};
}
export function preferSourceTypescriptEsbuild(){
 return {name:'pm-current-typescript-source',setup(build){build.onResolve({filter:/^\.{1,2}\/.*\.js$/},args=>{
  const found=sourceTypescriptPath(args.path,args.importer);return found?{path:found}:null;
 });build.onLoad({filter:/\.[cm]?[jt]sx?$/},args=>{if(!args.path.startsWith(appRoot+path.sep)||args.path.includes(path.sep+'node_modules'+path.sep))return null;for(let attempt=0;attempt<3;attempt++){const expected=fs.statSync(args.path).size,bytes=fs.readFileSync(args.path);if(bytes.length===expected)return {contents:bytes.toString('utf8'),loader:args.path.endsWith('.tsx')?'tsx':args.path.endsWith('.ts')?'ts':'jsx'};}throw new Error('Source file is still synchronizing: '+args.path);});}};
}
