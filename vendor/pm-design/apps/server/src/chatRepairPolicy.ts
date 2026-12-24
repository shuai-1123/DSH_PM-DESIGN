import {parseArtifactBlocks,stripArtifactBlocksByType} from './documents.js';
import {parsePrototypeOperationEnvelope} from './prototypeOperations.js';
import type {DeliveryExpectation} from './chatDelivery.js';

/** Authentication, billing, transport and process failures cannot be fixed by forgetting a session. */
export function isExpiredAgentSessionError(error: unknown): boolean {
 const message=error instanceof Error?error.message:String(error);
 if (/401|403|402|429|insufficient.balance|unauthori[sz]ed|rate.limit|timed? ?out|timeout|ECONN|ENOTFOUND|network|余额|超时|限流/i.test(message)) return false;
 return /(?:session|conversation|thread|会话)[^\n]{0,100}(?:expired|not found|does not exist|invalid|unknown|过期|不存在|无效)|(?:invalid|unknown|expired)[ -](?:session|conversation|thread)|no (?:such )?session/i.test(message);
}

/** A correction only owns missing documents; already accepted artifacts survive unchanged. */
export function mergeChatRepairDeliveries(previous:string,repair:string,missing:DeliveryExpectation[]):string {
 const wanted=new Set(missing);
 const preserved=new Map(parseArtifactBlocks(previous).filter(block=>!wanted.has(block.type)).map(block=>[block.type,block]));
 const types=['prototype','prd','requirements','prototype-operations'];
 const allowed=new Set<string>(missing);
 if(wanted.has('prototype')) allowed.add('prototype-operations');
 const fresh=stripArtifactBlocksByType(repair,types.filter(type=>!allowed.has(type))).text;
 const prior=[...preserved.values()].map(block=>`<artifact type="${block.type}">\n${block.content}\n</artifact>`);
 if(!wanted.has('prototype')){
  const operations=parsePrototypeOperationEnvelope(previous);
  if(operations?.ok)prior.push(`<artifact type="prototype-operations">${JSON.stringify(operations.envelope)}</artifact>`);
 }
 return [fresh,...prior].filter(Boolean).join('\n\n');
}
