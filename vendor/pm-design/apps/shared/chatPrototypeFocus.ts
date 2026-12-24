/** Current selection is context, never an authorization boundary. Titles are not identities. */
export function resolveChatPrototypeFocus<T extends {scopeId:string;surfaceId?:string|null;title:string}>(bindings:T[],selection:{scopeId?:unknown;surfaceId?:unknown},threadScopeId?:string|null):T|null{
 const scopeId=typeof selection.scopeId==='string'?selection.scopeId.trim():'';
 const surfaceId=typeof selection.surfaceId==='string'?selection.surfaceId.trim():'';
 if(scopeId){const binding=bindings.find(item=>item.scopeId===scopeId);return binding&&(!surfaceId||binding.surfaceId===surfaceId)?binding:null;}
 if(surfaceId){const matches=bindings.filter(item=>item.surfaceId===surfaceId);return matches.length===1?matches[0]:null;}
 return bindings.find(item=>item.scopeId===threadScopeId)||null;
}
/** Keep a selection atomic: never combine one page's ID with another page's title. */
type ChatPrototypeSelection={scopeId?:string|null;surfaceId?:string|null;title?:string|null};
export function chatPrototypeSelection(selected:ChatPrototypeSelection|null,fallback:ChatPrototypeSelection):ChatPrototypeSelection{return selected||fallback;}
