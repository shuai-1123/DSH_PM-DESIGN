import type {Page} from 'playwright-core';
/** Validate only declared modality using browser geometry/paint. Business class,
 * ID and function names never establish a dialog or a backdrop. No DOM writes. */
export async function checkAuthoredPrototypeBackdrops(page:Page):Promise<string[]>{
 const result=await page.evaluate(()=>{
  const visible=[(node:Element)=>{const r=node.getBoundingClientRect(),s=getComputedStyle(node);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)!==0;}][0];
  const declared=Array.from(document.querySelectorAll('dialog:modal,[aria-modal="true"],[data-pm-modal="true"]')).filter(visible);
  const panels=declared.filter(node=>!declared.some(other=>other!==node&&node.contains(other)));
  const opaque=[(style:CSSStyleDeclaration)=>style.backgroundColor!=='transparent'&&style.backgroundColor!=='rgba(0, 0, 0, 0)'||style.backgroundImage!=='none'||style.backdropFilter!=='none'][0];
  const coverage=[(node:Element)=>{const r=node.getBoundingClientRect();return r.left<=2&&r.top<=2&&r.right>=innerWidth-2&&r.bottom>=innerHeight-2;}][0];
  const config=(window as typeof window&{__pmAuthorPreviewConfig?:{pageIds:string[]}}).__pmAuthorPreviewConfig;
  const layers=Array.from(document.querySelectorAll('*')).filter(node=>{
   if(!visible(node)||panels.includes(node)||(config?.pageIds||[]).includes(node.id))return false;
   if(Array.from(node.querySelectorAll('button,input,select,textarea,a[href]')).some(control=>!panels.some(panel=>panel===control||panel.contains(control))))return false;
   const style=getComputedStyle(node);return ['fixed','absolute'].includes(style.position)&&coverage(node)&&opaque(style);
  });
  for(const panel of panels){
   if(panel.closest('[aria-modal="false"],[data-pm-modal="false"]'))continue;
   const native=panel.closest('dialog');
   if(native?.matches(':modal')&&opaque(getComputedStyle(native,'::backdrop')))continue;
   // An authored full-viewport dialog owns that presentation. Do not invent a
   // smaller card, a gray theme, or a new layout in order to validate it.
   if(coverage(panel))continue;
   const rect=panel.getBoundingClientRect(),x=Math.max(0,Math.min(innerWidth-1,rect.left+rect.width/2)),y=Math.max(0,Math.min(innerHeight-1,rect.top+rect.height/2));
   const top=document.elementFromPoint(x,y);
   const usable=Boolean(top&&(panel===top||panel.contains(top)||panels.some(other=>other!==panel&&(other===top||other.contains(top)))));
   const pseudo=Array.from(document.querySelectorAll('*')).some(node=>['::before','::after'].some(part=>{
    const style=getComputedStyle(node,part);return style.content!=='none'&&style.content!=='normal'&&style.position==='fixed'&&parseFloat(style.width)>=innerWidth-2&&parseFloat(style.height)>=innerHeight-2&&opaque(style);
   }));
   if(!layers.length&&!pseudo)return {issue:'已声明的模态对话框未显示覆盖预览区的背景层',ids:[] as string[]};
   if(!usable)return {issue:'已声明的模态对话框被背景层覆盖，操作不可达',ids:[] as string[]};
  }
  const targets=Array.from(document.querySelectorAll('[data-pm-target],[aria-controls],a[href^="#"]')).flatMap(node=>[node.getAttribute('data-pm-target')||'',...(node.getAttribute('aria-controls')||'').split(/\s+/),node.getAttribute('href')?.slice(1)||'']);
  return {issue:'',ids:[...new Set([...panels.map(node=>node.id),...[...(config?.pageIds||[]),...targets].filter(id=>{const node=document.getElementById(id);return node&&visible(node);})].filter(Boolean))]};
 });
 if(result.issue)throw new Error('预览交互验收失败：'+result.issue);
 return result.ids;
}
