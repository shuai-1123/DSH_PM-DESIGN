import {mapCssRuleSelectors} from './cssScopeRules.js';
const stateKey=(selector:string)=>[...selector.matchAll(/:(?:hover|focus-visible|focus-within|focus|active|checked|disabled|enabled|target)\b|\.(?:show|active|open|visible|is-open|is-visible|is-active|current|selected|has-error)\b|\[(?:hidden|open)(?:[\s=\]])/g)].map(m=>m[0]).sort().join('|');
const selectorKey=(selector:string)=>selector.replace(/\s+/g,' ').trim();
/** Scoping a copied public rule must not promote it above explicit component
 * rules. Only byte-equivalent public copies are lowered; custom component rules,
 * unmatched interaction states and other components keep their precedence. */
export function prioritizePrototypeComponentCss(source:string):string{
 const blocks=[...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
 if(!blocks.length)return source;
 const publicRules=new Set<string>();
 const key=(selector:string,context:string,body:string)=>JSON.stringify([selectorKey(selector),context,body.trim()]);
 for(const block of blocks)mapCssRuleSelectors(block[1],(selector,context,body)=>{
  if(!selector.includes('#')){
   publicRules.add(key(selector,context,body));
   // Surface isolation replaces `.app .screen...` with the stable root ID.
   // Remember that equivalent public selector too; it is still fallback CSS.
   const local=selector.replace(/^(?:(?:html|body)(?:\.[\w-]+)?\s*(?:>\s*)?)+/i,'');
   const screen=local.match(/(?:^|[\s>+~])\.screen(?=[.#[:\s>+~]|$)/i);
   if(screen&&screen.index!==undefined)publicRules.add(key(local.slice(screen.index+screen[0].length),context,body));
  }
  return selector;
 });
 const scoped=(selector:string,context:string,body:string)=>{
  const root=selector.match(/^#([^\s.#:[>+~()]+)(.*)$/s);
  if(!root)return null;
  const rest=root[2],global=rest.trim();
  return {id:root[1],rest,copied:publicRules.has(key(global,context,body))};
 };
 const explicitStates=new Set<string>();
 for(const block of blocks)mapCssRuleSelectors(block[1],(selector,context,body)=>{
  const info=scoped(selector,context,body);
  if(info&&!info.copied)explicitStates.add(JSON.stringify([info.id,stateKey(selector)]));
  return selector;
 });
 return source.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,(full,open,css,close)=>{
  let changed=false;
  const normalized=mapCssRuleSelectors(css,(selector,context,body)=>{
   const info=scoped(selector,context,body);
   if(!info?.copied||!explicitStates.has(JSON.stringify([info.id,stateKey(selector)])))return selector;
   changed=true;return `:where(#${info.id})${info.rest}`;
  });
  return changed?open+normalized+close:full;
 });
}
