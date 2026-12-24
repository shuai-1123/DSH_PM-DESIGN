import {type PlatformBinding} from '../../shared/prototypePlatformSource';
import {assertAcceptedPrototype} from './prototypeAcceptedContent';
export function platformBindingsFromJson(source:string):PlatformBinding[]{
 try{const data=JSON.parse(source||'[]');const rows=Array.isArray(data)?data:data&&Array.isArray(data.bindings)?data.bindings:[];return rows.filter((row:unknown)=>Boolean(row)&&typeof row==='object');}catch{return [];}
}
/** Platform identity lives in scope bindings. Saving must not rewrite AI attributes. */
export function prepareHostPlatformWrite(content:string,digest:string|undefined,_bindings:PlatformBinding[]){
 assertAcceptedPrototype(content,digest);return {content,acceptedPrototypeDigest:digest};
}
