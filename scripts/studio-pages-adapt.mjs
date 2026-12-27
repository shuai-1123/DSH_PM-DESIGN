import fs from 'node:fs';import path from 'node:path';
export function adaptStudioPages(root){
 const dir=path.join(root,'vendor/pm-design/plugins/pm-design-codex/mcp');fs.copyFileSync(path.join(root,'src/studio-pages.mjs'),path.join(dir,'studio-pages.mjs'));const file=path.join(dir,'server.mjs');let text=fs.readFileSync(file,'utf8');if(!text.includes('HARNESS_STUDIO_PAGE_TOOLS')){text="// HARNESS_STUDIO_PAGE_TOOLS\nimport {studioPageTools,saveStudioPage} from './studio-pages.mjs';\n"+text.replace('const tools = [','const tools = [\n  ...studioPageTools,');text=text.replace('async function callTool(name, args = {}) {',"async function callTool(name, args = {}) {\n  if(studioPageTools.some(tool=>tool.name===name)){await discoverConnection(!useConfiguredToken);return result(await saveStudioPage(name,args,{request,uuid:randomUUID}));}");}
 const shebang=text.match(/^#![^\n]*\n/m);if(shebang){text=text.replace(shebang[0],'');text=shebang[0]+text;}fs.writeFileSync(file,text);
}
