import {randomUUID} from 'node:crypto';
import {runGeneration} from './agents/runner.js';
import {loadAgentSettings} from './agents/settings.js';
import {getDb} from './db.js';
import {XiaopUsageStore} from './xiaopUsage.js';
import {meteredGeneration} from './meteredGeneration.js';

export function runMeteredAgent(options:Parameters<typeof runGeneration>[0],userId:string,runId:string=randomUUID()) {
 let store:XiaopUsageStore;
 try { store=new XiaopUsageStore(getDb()); }
 catch { console.warn('[usage] ledger unavailable; generation continues');return runGeneration(options); }
 return meteredGeneration({store,userId,runId,
  model:options.agent==='demo'?'demo':(options.model||loadAgentSettings()[options.agent]?.model||`${options.agent}（未报告模型）`),
  prompt:options.prompt,signal:options.signal,generate:()=>runGeneration(options),
 });
}
