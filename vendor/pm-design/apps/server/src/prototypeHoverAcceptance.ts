import {parseFragment} from 'parse5';
import type {Page} from 'playwright-core';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
export type HoverExpectation={screenId:string;column:string;fields:string[]};
const compact=(s:string)=>s.replace(/\s+/g,'').toLowerCase();
// Intent-driven interaction acceptance, never inferred from PRD or styling rules.
export function buildHoverExpectations(source:string,intent:string,options:{surfaceIds?:string[];scopes?:string[]}={}):HoverExpectation[]{
 if(!/(?:悬浮|悬停|hover).*(?:列表|表格)/i.test(intent)||/(?:不要|无需|不用)(?:鼠标)?(?:悬浮|悬停)/.test(intent))return [];
 const fields=intent.match(/(?:列表|表格)?字段(?:为|是)?\s*[:：]\s*([^。\n]+)/)?.[1].split(/[、，,；;]/).map(s=>s.trim()).filter(Boolean)||[];
 if(!fields.length)return [];
 const result:HoverExpectation[]=[];
 for(const surface of listPrototypeSurfacesDeep(source).filter(s=>s.kind==='screen'&&s.id&&(options.surfaceIds?.length?options.surfaceIds.includes(s.id):options.scopes?.includes(s.scope||'')))){
  const visit=(node:any)=>{
   if(node.tagName==='th'){
    const content=(n:any):string=>n.nodeName==='#text'?n.value:(n.childNodes||[]).map(content).join('');
    const column=content(node).trim();
    if(column&&compact(intent.split(/悬浮|悬停|hover/i)[0]).includes(compact(column)))result.push({screenId:surface.id!,column,fields});
   }
   for(const child of node.childNodes||[])visit(child);
  };visit(parseFragment(surface.html));
 }
 return [...new Map(result.map(item=>[item.screenId+item.column,item])).values()];
}
export async function checkHoverExpectations(page:Page,checks:HoverExpectation[]){
 for(const check of checks){
  const scope=page.locator('[id='+JSON.stringify(check.screenId)+']');
  const tables=scope.locator('table');let exercised=false;
  for(let ti=0;ti<await tables.count();ti++){
   const table=tables.nth(ti);if(!await table.isVisible())continue;
   const headers=await table.locator('thead th').allTextContents();
   const column=headers.findIndex(text=>compact(text)===compact(check.column));if(column<0)continue;
   const cells=table.locator('tbody tr > td:nth-child('+(column+1)+')');
   for(let ci=0;ci<await cells.count();ci++){
    const cell=cells.nth(ci);if(!await cell.isVisible()||!await cell.innerText())continue;
    const visibleBefore=await page.locator('table').evaluateAll(nodes=>nodes.flatMap((n,index)=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'?[index]:[]));
    const trigger=cell.locator('a,button,span,[tabindex]').first();
    await (await trigger.count()?trigger:cell).hover();await page.waitForTimeout(350);
    const panel=await page.locator('table').evaluateAll((nodes,args)=>nodes.some((n,index)=>{
     if(args.before.includes(index)||!n.getClientRects().length||getComputedStyle(n).visibility==='hidden')return false;
     const headings=Array.from(n.querySelectorAll('th')).map(el=>(el.textContent||'').replace(/\s+/g,'').toLowerCase());
     const r=n.getBoundingClientRect();
     return args.fields.every(field=>headings.includes(field.replace(/\s+/g,'').toLowerCase()))&&n.querySelectorAll('tbody tr').length>0&&r.left>=-2&&r.right<=innerWidth+2&&r.top>=-2&&r.bottom<=innerHeight+2;
    }),{before:visibleBefore,fields:check.fields});
    if(!panel)throw new Error(`悬浮交互验收失败：「${check.column}」鼠标悬浮后没有显示包含 ${check.fields.join('、')} 的可见表格。title 文本提示不能代替悬浮列表；请补齐浮层内容、悬浮触发和定位，保留其它页面及原交互。`);
    exercised=true;await page.mouse.move(1,1);await page.waitForTimeout(200);break;
   }
   if(exercised)break;
  }
  if(!exercised)throw new Error(`悬浮交互验收失败：无法定位授权页面的「${check.column}」列及可悬浮记录。`);
 }
}
