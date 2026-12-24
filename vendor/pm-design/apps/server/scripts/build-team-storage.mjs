import './generate-official-skills.mjs';
import {preferSourceTypescriptEsbuild} from '../../../scripts/source-resolution.mjs';
// Private publisher command. Only the independent data-plane code may enter this bundle.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const target=path.join(root,'deploy/team-server/runtime');
fs.mkdirSync(target,{recursive:true});
const result=await build({plugins:[preferSourceTypescriptEsbuild()],absWorkingDir:root,entryPoints:['apps/server/src/team-storage/index.ts'],outfile:path.join(target,'storage.cjs'),bundle:true,write:false,platform:'node',target:'node22',format:'cjs',minify:true,sourcemap:false,metafile:true,legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'}});
// Explicitly audited, pure prototype packaging helpers. No database, auth,
// application routes, AI runners or skills may enter the independent service.
const libraryHelpers=new Set(JSON.parse(fs.readFileSync(path.join(root,'deploy/team-server/library-runtime-inputs.json'),'utf8')));
for(const input of Object.keys(result.metafile.inputs)){
 const relative=path.relative(root,path.resolve(root,input)).replaceAll('\\','/');
 if(!relative.startsWith('apps/server/src/team-storage/')&&!relative.includes('node_modules/')&&!libraryHelpers.has(relative))throw new Error('Blocked application code from storage bundle: '+relative);
}
const compiled=result.outputFiles.find(file=>file.path.endsWith('storage.cjs'));
if(!compiled)throw new Error('Missing compiled storage runtime');
const temporary=path.join(target,'storage.cjs.tmp');
fs.writeFileSync(temporary,compiled.contents);
fs.renameSync(temporary,path.join(target,'storage.cjs'));
fs.writeFileSync(path.join(target,'release.json'),JSON.stringify({version:'1.6.1',sequence:Date.now(),dataSchema:1},null,2));
const runtimeSha256=createHash('sha256').update(compiled.contents).digest('hex');
// Publish the dependency graph privately for review, never include it in the customer ZIP.
fs.writeFileSync(path.join(target,'bundle-audit.json'),JSON.stringify({...result.metafile,runtimeSha256},null,2));
const packageDirs=new Set();
for(const input of Object.keys(result.metafile.inputs)){
 let directory=path.dirname(path.resolve(root,input));
 while(directory!==path.dirname(directory)){
  if(fs.existsSync(path.join(directory,'package.json'))){if(directory.includes('node_modules'))packageDirs.add(directory);break;}
  directory=path.dirname(directory);
 }
}
let notices='PM Design Team Storage\nCompiled independent data-plane runtime. Requires Node.js >=22.13 (node:sqlite).\n\nThird-party notices:\n';
for(const directory of [...packageDirs].sort()){
 const pkg=JSON.parse(fs.readFileSync(path.join(directory,'package.json'),'utf8'));
 notices+=`\n--- ${pkg.name} ${pkg.version} (${typeof pkg.license==='string'?pkg.license:'see notice'}) ---\n`;
 for(const filename of fs.readdirSync(directory).filter(name=>/^(LICENSE|LICENCE|COPYING|NOTICE)(\.|$)/i.test(name))){
  const file=path.join(directory,filename);if(fs.statSync(file).isFile())notices+=fs.readFileSync(file,'utf8')+'\n';
 }
}
fs.writeFileSync(path.join(target,'NOTICE.txt'),notices);
console.log(`Independent storage runtime built: ${target}/storage.cjs (${Object.keys(result.metafile.inputs).length} audited inputs)`);

for(const name of ['supervisor.cjs','update-core.cjs','update-trust.json'])fs.copyFileSync(path.join(root,'deploy/team-server',name),path.join(target,name));
