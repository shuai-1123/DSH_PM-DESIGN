import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from 'esbuild';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const out=path.join(root,'apps/server/dist-review-agents');fs.mkdirSync(out,{recursive:true});
await build({entryPoints:[path.join(root,'apps/server/src/reviewAgentGatewayServer.ts'),path.join(root,'apps/server/src/reviewAgents.ts')],outdir:out,entryNames:'[name]',outExtension:{'.js':'.mjs'},bundle:true,platform:'node',target:'node22',format:'esm',logLevel:'info'});
fs.renameSync(path.join(out,'reviewAgentGatewayServer.mjs'),path.join(out,'review-agent-gateway.mjs'));
const {reviewAgentCatalog}=await import(pathToFileURL(path.join(out,'reviewAgents.mjs')).href);
const agents=reviewAgentCatalog();
fs.writeFileSync(path.join(out,'agents.json'),JSON.stringify({parent:'xiaop',execution:'independent-stateless-turns',order:agents.map(agent=>agent.id),agents},null,2));
for(const agent of agents){const target=path.join(out,'skills',agent.skill);fs.mkdirSync(target,{recursive:true});fs.copyFileSync(path.join(root,'skills',agent.skill,'SKILL.md'),path.join(target,'SKILL.md'));}
for(const name of ['pm-design-xiaop-review-agents.service','deploy-review-agents.py'])fs.copyFileSync(path.join(root,'scripts/xiaop',name),path.join(out,name));
console.log('Review agent deployment bundle:',out);
