import type {Page} from 'playwright-core';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
import {resolveStyleScreen} from './prototypeStyleAcceptance.js';
export type OverlayExpectation={screenId:string;surfaceId:string;fields:string[];replaceOldFields:boolean};
export function buildOverlayExpectations(source:string,intent:string,options:{surfaceIds?:string[];scopes?:string[]}={}):OverlayExpectation[]{
 if(!/(?:弹窗|抽屉)/.test(intent)||!/(?:列表|表格)/.test(intent))return [];
 const fields=intent.match(/(?:列表|表格)字段(?:如下|为|是)?\s*[:：]\s*([^。\n]+)/)?.[1].split(/[、，,；;]/).map(s=>s.trim()).filter(Boolean)||[];
 if(!fields.length)return [];
 const surfaces=listPrototypeSurfacesDeep(source);
 const selected=surfaces.filter(s=>s.id&&s.kind!=='screen'&&(options.surfaceIds?.length?options.surfaceIds.includes(s.id):options.scopes?.includes(s.scope||'')));
 // A single explicitly selected overlay is a reliable target; ambiguous edits
 // must not assert the same replacement against every dialog in a page.
 if(selected.length!==1)return [];
 const surface=selected[0];return [{screenId:resolveStyleScreen(surface,surfaces),surfaceId:surface.id!,fields,replaceOldFields:/(?:现在|原有|原来|旧|现有)的?字段.*(?:去掉|删除|移除)|(?:去掉|删除|移除).*(?:现在|原有|原来|旧|现有)的?字段/.test(intent)}];
}
export async function checkVisibleOverlayExpectations(page:Page,checks:OverlayExpectation[]):Promise<number[]>{
 if(!checks.length)return [];
 const results=await page.evaluate(items=>items.map((item,index)=>{
  const root=document.getElementById(item.surfaceId);
  if(!root?.getClientRects().length||getComputedStyle(root).visibility==='hidden')return {index,visible:false};
  const tables=Array.from(root.querySelectorAll('table')).filter(table=>table.getClientRects().length&&getComputedStyle(table).visibility!=='hidden'&&table.closest('[role="dialog"],.modal,.drawer')===root);
  const matched=tables.some(table=>{const headers=Array.from(table.querySelectorAll('thead th')).map(n=>(n.textContent||'').replace(/\s+/g,'').toLowerCase());return item.fields.every(field=>headers.includes(field.replace(/\s+/g,'').toLowerCase()))});
  const oldFields=item.replaceOldFields&&Array.from(root.querySelectorAll('dl,.pm-detail-grid')).some(n=>n.getClientRects().length>0);
  return {index,visible:true,ok:matched&&!oldFields,oldFields};
 }),checks);
 const failed=results.find(item=>item.visible&&!item.ok);
 if(failed)throw new Error(`弹窗内容验收失败：${checks[failed.index].surfaceId} 打开后${failed.oldFields?'仍保留要求移除的旧详情字段':'没有直接显示包含全部指定字段的列表'}。必须修改原入口打开的容器，不能只在旧抽屉中另加隐藏弹窗。请保留原容器 ID 和入口，替换内容并复验。`);
 return results.filter(item=>item.visible&&item.ok).map(item=>item.index);
}
