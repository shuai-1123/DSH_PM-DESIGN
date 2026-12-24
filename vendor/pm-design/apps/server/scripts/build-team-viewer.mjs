import {preferSourceTypescriptEsbuild} from '../../../scripts/source-resolution.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const web=path.join(root,'apps/web');
const target=path.join(root,'deploy/team-server/runtime/viewer');
const apiPath=path.join(web,'src/api.ts');
const result=await build({absWorkingDir:web,entryPoints:{main:'src/team-viewer/main.tsx'},outdir:path.join(target,'viewer-assets'),bundle:true,write:false,platform:'browser',format:'esm',splitting:true,target:'es2022',minify:true,sourcemap:false,metafile:true,jsx:'automatic',resolveExtensions:['.ts','.tsx','.mjs','.js','.json'],legalComments:'eof',define:{'process.env.NODE_ENV':'"production"','import.meta.env.MODE':'"production"','import.meta.env.DEV':'false','import.meta.env.PROD':'true'},loader:{'.woff':'file','.woff2':'file','.ttf':'file'},plugins:[preferSourceTypescriptEsbuild(),{name:'viewer-readonly-api',setup(b){b.onResolve({filter:/(?:^|\/)api(?:\.ts)?$/},args=>{const candidate=path.resolve(args.resolveDir,args.path.replace(/\.ts$/,''))+'.ts';if(candidate===apiPath)return {path:path.join(web,'src/team-viewer/api.ts')};});}}]});
for(const source of Object.keys(result.metafile.inputs)){
 const file=path.resolve(web,source).replaceAll('\\','/');
 if(!file.includes('/node_modules/')&&(file.includes('/apps/server/')||file.includes('/skills/')||file.endsWith('/src/api.ts')||file.endsWith('/src/auth.tsx')||file.includes('shareBuiltinConfig')))throw new Error('Forbidden application module in viewer: '+source);
}
fs.mkdirSync(target,{recursive:true});
const manifest={files:{}};
for(const output of result.outputFiles){fs.mkdirSync(path.dirname(output.path),{recursive:true});fs.writeFileSync(output.path,output.contents);manifest.files[path.relative(target,output.path).replaceAll('\\','/')]=createHash('sha256').update(output.contents).digest('hex');}
for(const name of ['favicon.ico','favicon-32.png','apple-touch-icon.png']){
 const content=fs.readFileSync(path.join(web,'public',name));
 const asset='viewer-assets/'+name;
 fs.writeFileSync(path.join(target,asset),content);
 manifest.files[asset]=createHash('sha256').update(content).digest('hex');
}
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>团队需求查看</title><link rel="icon" sizes="any" href="/viewer-assets/favicon.ico?v=${manifest.files['viewer-assets/favicon.ico'].slice(0,12)}"><link rel="icon" type="image/png" sizes="32x32" href="/viewer-assets/favicon-32.png?v=${manifest.files['viewer-assets/favicon-32.png'].slice(0,12)}"><link rel="apple-touch-icon" sizes="180x180" href="/viewer-assets/apple-touch-icon.png?v=${manifest.files['viewer-assets/apple-touch-icon.png'].slice(0,12)}"><link rel="stylesheet" href="/viewer-assets/main.css?v=${manifest.files['viewer-assets/main.css'].slice(0,12)}"></head><body><div id="root"></div><script type="module" src="/viewer-assets/main.js?v=${manifest.files['viewer-assets/main.js'].slice(0,12)}"></script></body></html>`;
fs.writeFileSync(path.join(target,'index.html'),html);manifest.files['index.html']=createHash('sha256').update(html).digest('hex');
fs.writeFileSync(path.join(root,'deploy/team-server/runtime/viewer-audit.json'),JSON.stringify({...manifest,inputs:Object.keys(result.metafile.inputs)},null,2));
console.log('Built compatible team viewer: '+Object.keys(manifest.files).length+' audited static assets');
