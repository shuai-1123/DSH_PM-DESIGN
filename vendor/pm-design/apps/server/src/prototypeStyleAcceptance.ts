import {parseFragment} from 'parse5';
import type {Page} from 'playwright-core';
import {listPrototypeSurfacesDeep,type PrototypeSurface} from './prototypeSafety.js';

export type StyleExpectation = {
 screenId:string; surfaceId:string; id?:string; nodeId?:string; tag:string; label:string;
 property:'color'|'backgroundColor'|'opacity'|'fontSize'|'width'|'height'|'horizontalCenter'|'verticalCenter'|'textAlign';
 expected:string|number;
};
const compact=(s:string)=>s.replace(/\s+/g,'').trim();
const colorNames:Record<string,string>={'蓝色':'blue','红色':'red','绿色':'green','黑色':'black','白色':'white'};

export function resolveStyleScreen(surface:PrototypeSurface,surfaces:PrototypeSurface[]):string{
 let current=surface;const visited=new Set<string>();
 while(current.parentScreenId&&!visited.has(current.parentScreenId)){
  visited.add(current.parentScreenId);const parent=surfaces.find(s=>s.id===current.parentScreenId);if(!parent)break;current=parent;
 }
 if(current.kind==='screen')return current.id||'';
 return surfaces.filter(s=>s.kind==='screen'&&s.id&&s.html.includes(current.html)).sort((a,b)=>b.html.length-a.html.length)[0]?.id||current.parentScreenId||current.id||'';
}

/** Deliberately narrow: current user change request only, never PRD, Skill or AI prose.
 * An explicit measurable change AND an identifiable authorized element are required. */
export function buildStyleExpectations(source:string,intent:string,options:{surfaceIds?:string[];scopes?:string[]}={}):StyleExpectation[]{
 if(!intent.trim())return [];
 const surfaces=listPrototypeSurfacesDeep(source);
 const selected=surfaces.filter(s=>s.id&&(options.surfaceIds?.length?options.surfaceIds.includes(s.id):options.scopes?.length?options.scopes.includes(s.scope||''):false));
 if(!selected.length)return [];
 const expectations:StyleExpectation[]=[];
 type Target=Omit<StyleExpectation,'property'|'expected'>;
 const targets:Target[]=[];
 for(const surface of selected){
  const screenId=resolveStyleScreen(surface,surfaces);
  const visit=(node:any)=>{
   const attrs=Object.fromEntries((node.attrs||[]).map((a:any)=>[a.name,a.value]));
   const text=(n:any):string=>n.nodeName==='#text'?n.value:['script','style'].includes(n.tagName)?'':(n.childNodes||[]).map(text).join('');
   const overlay=/(?:^|\s)(?:modal|drawer)(?:\s|$)/.test(attrs.class||'')||attrs.role==='dialog';
   if(node.tagName&&(/^(button|a|label|h[1-6]|span|p|input|select)$/.test(node.tagName)||overlay)){
    const label=compact(attrs['aria-label']||text(node));
    if(label&&label.length<=60||overlay)targets.push({screenId,surfaceId:surface.id!,id:attrs.id,nodeId:attrs['data-pm-node-id'],tag:overlay?'dialog':node.tagName,label:overlay?(compact(text(node)).slice(0,60)||'弹窗'):label});
   }
   for(const child of node.childNodes||[])visit(child);
  };
  visit(parseFragment(surface.html));
 }
 let prior:Target[]=[];
 for(const clause of intent.split(/[，,。；;\n]/).map(s=>s.trim()).filter(Boolean)){
  if(/文案|文字内容|名称|字段值|默认值/.test(clause)&&!/样式|颜色|透明度|字号|字体大小|宽度|高度|居中/.test(clause))continue;
  const props:Array<Pick<StyleExpectation,'property'|'expected'>>=[];
  // Negative changes such as “不要改颜色” must not become positive assertions.
  if(!/(?:不要|不用|无需|不需要)(?:再)?(?:改|调整|设置)(?:.*)(?:颜色|字号|宽度|高度)/.test(clause)){
   const color=clause.match(/(?:改为|改成|设为|设置为|显示为|变为|调整为|为|是)\s*(#[\da-fA-F]{6}\b|#[\da-fA-F]{3}\b|蓝色|红色|绿色|黑色|白色)/);
   if(color)props.push({property:/背景/.test(clause)?'backgroundColor':'color',expected:colorNames[color[1]]||color[1]});
   for(const [label,property] of [['字号','fontSize'],['字体大小','fontSize'],['宽度','width'],['高度','height']] as const){
    const value=clause.match(new RegExp(label+'\\s*(?:改为|改成|设为|设置为|调整为|为|到)?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:px|像素)','i'));
    if(value)props.push({property,expected:Number(value[1])});
   }
  }
  if(/透明度(?:不需要|不用|无需)(?:设置)?|(?:不用|不要|无需)(?:设置)?透明度|取消半透明|完全不透明/.test(clause))props.push({property:'opacity',expected:1});
  else if(!/不要.*透明度/.test(clause)){
   const opacity=clause.match(/透明度\s*(?:改为|设为|设置为|调整为|为)?\s*(\d+(?:\.\d+)?)(%)?/);
   if(opacity){const value=Number(opacity[1])/(opacity[2]?100:1);if(value>=0&&value<=1)props.push({property:'opacity',expected:value});}
  }
  if(/(?:改为|改成|设置|需要|要|应|保持|请|让).*居中|(?:弹窗|对话框|文字|文本).*居中/.test(clause)&&!/不(?:要|用|需要)?居中|取消居中/.test(clause)){
   if(/文字|文本|标题/.test(clause))props.push({property:'textAlign',expected:'center'});
   else if(/弹窗|对话框/.test(clause)){
    if(!/垂直居中/.test(clause))props.push({property:'horizontalCenter',expected:0});
    if(!/水平居中/.test(clause))props.push({property:'verticalCenter',expected:0});
   }
  }
  if(!props.length)continue;
  const body=compact(clause);
  let matched=targets.filter(t=>t.tag!=='dialog'&&body.includes(t.label));
  // Prefer the action container over an identically labelled nested span.
  matched=matched.filter(t=>!matched.some(other=>other.label!==t.label&&other.label.includes(t.label)));
  matched=matched.filter(t=>t.tag!=='span'||!matched.some(other=>['button','a','label'].includes(other.tag)&&other.label===t.label));
  if(/弹窗|对话框/.test(clause)&&!/标题|文字|文本/.test(clause)){
   const allOverlays=targets.filter(t=>t.tag==='dialog');
   const roots=allOverlays.filter(t=>t.id===t.surfaceId);
   const overlays=roots.length?roots:allOverlays;
   const named=overlays.filter(t=>body.includes(t.label));
   matched=named.length?named:overlays.length===1?overlays:[];
  }
  if(!matched.length&&prior.length&&!/(?:按钮|链接|弹窗|对话框|标题)/.test(clause))matched=prior;
  if(!matched.length)continue;
  prior=matched;
  for(const target of matched)for(const prop of props)expectations.push({...target,...prop});
 }
 return [...new Map(expectations.map(e=>[JSON.stringify([e.surfaceId,e.nodeId,e.id,e.tag,e.label,e.property]),e])).values()];
}

/** Called on the already isolated browser after startup and after opening an overlay.
 * Includes disabled controls; their computed styles are part of the visual contract. */
export async function checkVisibleStyleExpectations(page:Page,expectations:StyleExpectation[]):Promise<number[]>{
 if(!expectations.length)return [];
 await page.waitForTimeout(120);
 const results=await page.evaluate((items)=>{
  return items.map((item,index)=>{
   const scope=document.getElementById(item.surfaceId);if(!scope)return {index,visible:false};
   const candidates=[scope,...Array.from(scope.querySelectorAll('*'))];
   const node=candidates.find(el=>item.nodeId?el.getAttribute('data-pm-node-id')===item.nodeId:item.id?el.id===item.id:(item.tag==='dialog'?el.matches('.modal,.drawer,[role=dialog]'):el.tagName.toLowerCase()===item.tag)&&(el.getAttribute('aria-label')||el.textContent||'').replace(/\s+/g,'').slice(0,item.tag==='dialog'?60:undefined)===item.label);
   if(!node)return {index,visible:false};
   const style=getComputedStyle(node),rect=node.getBoundingClientRect();
   if(!node.getClientRects().length||style.visibility==='hidden'||style.display==='none')return {index,visible:false};
   let actual:string|number;
   if(item.property==='opacity'){
    let opacity=1;for(let el:Element|null=node;el;el=el.parentElement)opacity*=Number(getComputedStyle(el).opacity);
    actual=opacity;
   }else if(item.property==='horizontalCenter')actual=Math.abs(rect.left+rect.width/2-innerWidth/2);
   else if(item.property==='verticalCenter')actual=Math.abs(rect.top+rect.height/2-innerHeight/2);
   else actual=style[item.property as 'color'];
   let expected=item.expected,ok=false;
   if(item.property==='color'||item.property==='backgroundColor'){
    const rgb=String(actual).match(/[\d.]+/g)?.map(Number)||[];
    const [r=0,g=0,b=0,a=1]=rgb;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
    let hue=delta===0?0:max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;hue=(hue*60+360)%360;
    const name=String(expected);
    if(name==='blue')ok=a>.95&&delta>50&&hue>=195&&hue<=245;
    else if(name==='red')ok=a>.95&&delta>50&&(hue<=20||hue>=340);
    else if(name==='green')ok=a>.95&&delta>50&&hue>=80&&hue<=165;
    else if(name==='black')ok=a>.95&&max<=45;
    else if(name==='white')ok=a>.95&&min>=240;
    else {const probe=document.createElement('span');probe.style.color=name;document.body.append(probe);expected=getComputedStyle(probe).color;probe.remove();ok=actual===expected;}
   }else if(item.property==='textAlign')ok=actual===expected;
   else if(item.property==='horizontalCenter'||item.property==='verticalCenter')ok=Number(actual)<=4;
   else ok=Math.abs(parseFloat(String(actual))-Number(expected))<=(item.property==='opacity'?.02:1);
   return {index,visible:true,ok,actual,expected};
  });
 },expectations);
 const failed=results.find(r=>r.visible&&!r.ok);
 if(failed){const item=expectations[failed.index];throw new Error(`样式验收失败：「${item.label}」(${item.id||item.nodeId||item.surfaceId}) ${item.property} 期望 ${failed.expected}，运行后实际 ${failed.actual}。请只修复该目标的样式，检查禁用状态、父级透明度及覆盖规则，不要重绘页面或更改业务状态。`);}
 return results.filter(r=>r.visible&&r.ok).map(r=>r.index);
}
