import fs from 'node:fs';import path from 'node:path';import{fileURLToPath,pathToFileURL}from'node:url';
const root=fileURLToPath(new URL('../apps/',import.meta.url));
export async function resolve(id,context,next){if(context.parentURL?.startsWith('file:')&&/^\.{1,2}\//.test(id)){
 const p=fileURLToPath(new URL(id,context.parentURL));if(p.startsWith(root)&&!p.includes('/node_modules/')){
 const candidates=id.endsWith('.js')?[p.slice(0,-3)+'.ts',p.slice(0,-3)+'.tsx']:!path.extname(p)?[p+'.ts',p+'.tsx',path.join(p,'index.ts')]:[];
 for(const file of candidates)if(fs.existsSync(file))return next(pathToFileURL(file).href,context);
 }}return next(id,context)}

// JSX follows the same automatic runtime as Vite, even when a Node test imports
// a TSX component through a TS-only entry file.
export async function load(url,context,next){
 if(url.startsWith('file:')){
  const file=fileURLToPath(url);
  if(file.startsWith(root)&&!file.includes('/node_modules/')&&file.endsWith('.tsx')){
   const {createRequire}=await import('node:module');
   const require=createRequire(new URL('../apps/server/package.json',import.meta.url));
   const {code}=await require('esbuild').transform(fs.readFileSync(file,'utf8'),{loader:'tsx',jsx:'automatic',format:'esm',target:'node20',sourcefile:file,sourcemap:'inline'});
   return {format:'module',source:code,shortCircuit:true};
  }
 }
 return next(url,context);
}
