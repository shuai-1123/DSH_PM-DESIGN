import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {preferSourceTypescriptEsbuild} from './source-resolution.mjs';
const require=createRequire(new URL('../apps/server/package.json',import.meta.url));
const {build}=require('esbuild');
export async function buildPrototypeParser(write=true){
 const result=await build({plugins:[preferSourceTypescriptEsbuild()],entryPoints:[fileURLToPath(new URL('../apps/web/src/prototypePages.ts',import.meta.url))],outfile:fileURLToPath(new URL('../plugins/pm-design-codex/mcp/prototypePages.generated.mjs',import.meta.url)),bundle:true,write:false,format:'esm',platform:'neutral',target:'es2022',minify:true,legalComments:'eof'});
 if(write){
  const output=new URL('../plugins/pm-design-codex/mcp/prototypePages.generated.mjs',import.meta.url);const staged=fileURLToPath(output)+'.tmp-'+process.pid;await writeFile(staged,result.outputFiles[0].contents);await rename(staged,output);
  const parser=require.resolve('parse5');const entities=createRequire(parser).resolve('entities/decode');
  const notices=await Promise.all([['parse5',parser],['entities',entities],['acorn',require.resolve('acorn')]].map(async([name,entry])=>{let dir=path.dirname(entry);while(true){try{return name+'\n'+await readFile(path.join(dir,'LICENSE'),'utf8');}catch{const parent=path.dirname(dir);if(parent===dir)throw new Error('Missing dependency license: '+name);dir=parent;}}}));
  await writeFile(new URL('../plugins/pm-design-codex/mcp/THIRD-PARTY-NOTICES.txt',import.meta.url),notices.join('\n\n'));
 }
 return result;
}
if(process.argv[1]===fileURLToPath(import.meta.url))await buildPrototypeParser();
