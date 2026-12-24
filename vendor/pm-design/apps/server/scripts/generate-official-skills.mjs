// Package the same editable official Skill files for desktop and independent team services.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {transformSync} from 'esbuild';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const shared=transformSync(fs.readFileSync(path.join(root,'apps/shared/skillPackageFiles.ts'),'utf8'),{loader:'ts',format:'esm',target:'es2022'}).code;
const {compileSkillPackage,validateSkillPackageFiles}=await import('data:text/javascript;base64,'+Buffer.from(shared).toString('base64'));
const legacy=JSON.parse(fs.readFileSync(path.join(root,'skills/official-legacy-seeds.json'),'utf8'));
const historyPath=path.join(root,'skills/official-package-history.json');
const history=fs.existsSync(historyPath)?JSON.parse(fs.readFileSync(historyPath,'utf8')):{};
const previousFile=path.join(root,'apps/server/src/team-storage/officialSkills.generated.ts');
let previousSeeds=[];if(fs.existsSync(previousFile)){const text=fs.readFileSync(previousFile,'utf8');const start=text.indexOf('export const officialSkills=');if(start>=0)previousSeeds=JSON.parse(text.slice(start+'export const officialSkills='.length).replace(/ as const;\s*$/,''));}
const kinds={requirements:'需求分析',prd:'PRD',prototype:'PM Design 官方 Skill',prd_review:'需求评审'};
const seeds=Object.entries(kinds).map(([kind,name])=>{const folder=path.join(root,'skills',kind),files={};function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(entry.isFile()&&/\.(md|txt|json|ya?ml)$/i.test(file))files[path.relative(folder,file).replaceAll('\\','/')]={encoding:'utf8',content:fs.readFileSync(file,'utf8')};}}walk(folder);const packageFiles=validateSkillPackageFiles(files);return {kind,name,previousContents:[...new Set([...(history[kind]||[]),...(previousSeeds.find(s=>s.kind===kind)?.previousContents||[]),...(kind==='prototype'?JSON.parse(fs.readFileSync(path.join(root,'skills/official-prototype-package-history.json'),'utf8')):[]),...previousSeeds.filter(s=>s.kind===kind&&s.content!==compileSkillPackage(packageFiles)).map(s=>s.content)])].filter(text=>text!==compileSkillPackage(packageFiles)),content:compileSkillPackage(packageFiles),packageFiles,legacyContent:legacy[kind]};});
const target=path.join(root,'apps/server/src/team-storage/officialSkills.generated.ts');const content='// Official package seeds; migrate only exact, untouched legacy content.\nexport const officialSkills='+JSON.stringify(seeds)+' as const;\n';if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==content)fs.writeFileSync(target,content);

const nextHistory=JSON.stringify(Object.fromEntries(seeds.map(seed=>[seed.kind,seed.previousContents])),null,2)+'\n';if(!fs.existsSync(historyPath)||fs.readFileSync(historyPath,'utf8')!==nextHistory)fs.writeFileSync(historyPath,nextHistory);
