import fs from 'node:fs/promises';
import path from 'node:path';
import type {ResearchTools,ResearchFile} from './knowledgeResearch.js';
export function folderResearchTools(rootPath:string,signal:AbortSignal):ResearchTools{
 const root=fs.realpath(rootPath);let files:Promise<string[]>|undefined;
 const permitted=(name:string)=>/\.(?:md|markdown|txt|json|ya?ml|sql|csv|xml|html?|ts|tsx|js|jsx|java|py|go|rs|vue)$/i.test(name)&&!/(?:^|\/)(?:\.env(?:\.|$)|.*\.(?:pem|key))/.test(name);
 async function read(name:string):Promise<ResearchFile|null>{
  signal.throwIfAborted();const base=await root;const rel=name.replace(/^\.\//,'').split('#')[0];if(!permitted(rel)||rel.split(/[\\/]/).some(x=>x==='..'))return null;
  try{const full=await fs.realpath(path.resolve(base,rel));if(!full.startsWith(base+path.sep))return null;const stat=await fs.stat(full);if(!stat.isFile()||stat.size>8*1024*1024)return null;const content=await fs.readFile(full,'utf8');if(content.includes('\0'))return null;return {id:rel,path:rel,title:path.basename(rel),content};}catch{return null;}
 }
 async function list(){const found:string[]=[];let entries=0;const base=await root;async function walk(dir:string){signal.throwIfAborted();for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(++entries>12000)return;if(entry.isSymbolicLink()||['.git','node_modules','dist','build','.venv'].includes(entry.name))continue;const full=path.join(dir,entry.name);if(entry.isDirectory())await walk(full);else if(permitted(entry.name))found.push(path.relative(base,full).split(path.sep).join('/'));}}await walk(base);return found.sort();}
 return {read:(id,p)=>read(p||id),async search(terms){files??=list();const results:ResearchFile[]=[];let bytes=0;for(const rel of await files){const doc=await read(rel);if(!doc?.content)continue;bytes+=Buffer.byteLength(doc.content);if(bytes>128*1024*1024)break;const body=(doc.path+' '+doc.content).toLowerCase();if(terms.every(term=>body.includes(term.toLowerCase()))){results.push({id:doc.id,path:doc.path,title:doc.title,excerpt:doc.content.slice(0,300)});if(results.length>=20)break;}}return results;}};
}
