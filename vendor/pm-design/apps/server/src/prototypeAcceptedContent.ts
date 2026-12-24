import {createHash} from 'node:crypto';
/** Content integrity only; never an authorization or permission token. */
const sealPattern=/\n?<!--pm-preview-accepted:v([12]):([a-f0-9]{64})-->/g;
export function stripAcceptedSeal(content:string){return content.replace(sealPattern,'');}
export function hasAcceptedPrototypeSeal(content:string){const hits=[...content.matchAll(sealPattern)];return hits.length===1&&hits[0][2]===prototypeContentDigest(stripAcceptedSeal(content));}
export function prototypeContentDigest(content:string){return createHash('sha256').update(content).digest('hex');}
export function assertAcceptedPrototype(content:string,digest?:string){
 if(digest&&prototypeContentDigest(content)!==digest)throw new Error('原型在交互验收后发生变化，需要重新验收，正式原型保持不变');
}
/** Stamp already prepared source without running AI-output styling/repair again.
 * Callers must validate this exact candidate before committing it. */
export function sealPrototypeSource(content:string,options:{navigationVersion?:1|2}={}){
 const clean=stripAcceptedSeal(content);
 return clean+'\n<!--pm-preview-accepted:v'+(options.navigationVersion||2)+':'+prototypeContentDigest(clean)+'-->';
}
/** Delivery seals establish byte integrity; they do not repair or enrich HTML. */
export function normalizePrototypeForAcceptance(content:string,_base=''){return sealPrototypeSource(content);}
/** Version/CAS and binding protection run at commit, without restoring former DOM. */
export function preparePrototypeForPersistence(_before:string,content:string,digest?:string):string {
 assertAcceptedPrototype(content,digest);return content;
}
