import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
import {DATA_DIR} from '../config.js';

/** Subscribe inside the isolated CLI process through OpenClaw's exported SDK. */
export const OPENCLAW_PROGRESS_PRELOAD = `
const main = process.argv[1] || '';
if (process.env.PM_DESIGN_OPENCLAW_PROGRESS_SDK && (main === process.env.PM_DESIGN_OPENCLAW_PROGRESS_ENTRY || main.startsWith(process.env.PM_DESIGN_OPENCLAW_PROGRESS_ROOT))) {
  try {
    const sdk = await import(process.env.PM_DESIGN_OPENCLAW_PROGRESS_SDK);
    if (typeof sdk.onAgentEvent === 'function') {
      let owner;
      sdk.onAgentEvent(event => {
        if (!event || !['tool','assistant','reasoning','lifecycle'].includes(event.stream)) return;
        if (typeof event.runId !== 'string') return;
        owner ||= event.runId;
        if (event.runId !== owner) return;
        const raw = event.data || {};
        const data = event.stream === 'tool'
          ? {phase:raw.phase,name:raw.name,toolCallId:raw.toolCallId,isError:raw.isError}
          : event.stream === 'lifecycle'
            ? {phase:raw.phase}
            : {text:raw.text,delta:raw.delta};
        process.stdout.write(JSON.stringify({stream:event.stream,data}) + '\\n');
      });
    }
  } catch { process.stderr.write('[pm-openclaw-progress] SDK initialization unavailable\\n'); }
}
`;

export function openClawProgressEnv(command:string,args:string[],dataDir=DATA_DIR):Record<string,string>{
 if (!args.includes('exec') && !args.includes('--local')) return {};
 try {
  let dir=path.dirname(fs.realpathSync(command));
  for(let level=0;level<5;level++,dir=path.dirname(dir)){
   const manifest=path.join(dir,'package.json');
   if(!fs.existsSync(manifest))continue;
   const pkg=JSON.parse(fs.readFileSync(manifest,'utf8'));
   if(pkg.name!=='openclaw')continue;
   const entry=pkg.exports?.['./plugin-sdk/agent-harness-runtime'];
   const target=typeof entry==='string'?entry:entry?.default||entry?.import;
   if(typeof target!=='string')return {};
   const sdk=path.resolve(dir,target);
   if(!sdk.startsWith(dir+path.sep)||!fs.existsSync(sdk))return {};
   const root=path.join(dataDir,'runtime-bridges');
   fs.mkdirSync(root,{recursive:true});
   const preload=path.join(root,'openclaw-progress.mjs');
   if(!fs.existsSync(preload)||fs.readFileSync(preload,'utf8')!==OPENCLAW_PROGRESS_PRELOAD)fs.writeFileSync(preload,OPENCLAW_PROGRESS_PRELOAD,{mode:0o600});
   return {
    NODE_OPTIONS:[process.env.NODE_OPTIONS||'', '--import='+pathToFileURL(preload).href].filter(Boolean).join(' '),
    PM_DESIGN_OPENCLAW_PROGRESS_SDK:pathToFileURL(sdk).href,
    PM_DESIGN_OPENCLAW_PROGRESS_ENTRY:command,
    PM_DESIGN_OPENCLAW_PROGRESS_ROOT:dir+path.sep,
   };
  }
 }catch{}
 return {};
}


/** Progress collection must never change execution mode: modern OpenClaw rejects
 * embedded --local while a Gateway owns the same state directory. Preserve explicit
 * user arguments; SDK progress remains available for isolated exec/local runs. */
export function openClawLocalProgressArgs(_command:string,args:string[],_configPath?:string,_dataDir=DATA_DIR):string[]{
 return args;
}
