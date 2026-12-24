import type {Page} from 'playwright-core';

/** Runtime checks shared by full-file, scoped and plugin acceptance. These never
 * modify authored HTML: diagnostics feed the existing candidate repair loop. */
export async function checkPrototypeBackdrops(page:Page):Promise<string[]> {
 const inspect=()=>page.evaluate(()=>{
  // Array-held callbacks avoid build-tool name helpers in serialized browser code.
  const visible=[(el:Element)=>{
   const r=el.getBoundingClientRect();
   if(r.width<1||r.height<1)return false;
   for(let n:Element|null=el;n;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;}
   return true;
  }][0];
  const name=[(el:Element)=>el.id||el.getAttribute('aria-label')||el.className.toString().slice(0,80)||el.tagName][0];
  const surfaceSelector='.screen,[data-pm-independent-page],[data-pm-dialog-panel],.modal,.drawer,.dialog,[role="dialog"],dialog,.modal-content,.modal-panel,.dialog-panel,.drawer-content,.drawer-panel';
  const surfaces=Array.from(document.querySelectorAll(surfaceSelector)).filter(visible);
  const isPage=[(el:Element)=>el.matches('.screen,[data-pm-independent-page]')&&!el.matches('[role="dialog"],[data-pm-dialog-panel]')][0];
  const panels=surfaces.filter(el=>!isPage(el));
  // A backdrop wrapper may contain its actual panel. Keep the inner panel so
  // hit testing the wrapper does not mistake the mask for usable dialog content.
  const leafPanels=panels.filter(el=>!panels.some(other=>other!==el&&el.contains(other)));
  const masks=Array.from(document.querySelectorAll('[class],[id],[data-pm-dialog-backdrop]')).filter(el=>{
   const tokens=(el.id+' '+el.getAttribute('class')).toLowerCase();
   if(!/(?:overlay|backdrop|mask)/.test(tokens)&&!el.hasAttribute('data-pm-dialog-backdrop'))return false;
   if(!visible(el)||isPage(el)||leafPanels.includes(el))return false;
   const s=getComputedStyle(el),r=el.getBoundingClientRect();
   return (s.position==='fixed'||s.position==='absolute')&&r.width>=innerWidth*.45&&r.height>=innerHeight*.45;
  });
  const paired=[(mask:Element,surface:Element)=>{
   if(!surface.id)return false;
   const id=surface.id.toLowerCase(),mid=mask.id.toLowerCase();
   const stem=[(v:string)=>v.replace(/[-_]?((modal|dialog|drawer|screen|page)?[-_]?(overlay|backdrop|mask)|modal|dialog|drawer)$/,'')][0];
   return mid===id+'overlay'||mid===id+'backdrop'||mid===id+'mask'||!!mid&&stem(mid)===stem(id)||
    ['data-for','data-target','data-pm-surface-id','aria-controls'].some(a=>mask.getAttribute(a)===surface.id);
  }][0];
  const associatedPanels=[(mask:Element)=>leafPanels.filter(panel=>mask.contains(panel)||paired(mask,panel))][0];
  const backdropPaint=[(el:Element)=>{
   const s=getComputedStyle(el),r=el.getBoundingClientRect();
   const color=s.backgroundColor;
   return r.width>=innerWidth*.45&&r.height>=innerHeight*.45&&
    (color!=='transparent'&&color!=='rgba(0, 0, 0, 0)'||s.backdropFilter!=='none');
  }][0];
  const issue=[(message:string)=>({issue:message,visibleIds:[] as string[]})][0];
  for(const mask of masks){
   // A visible, explicit dialog takes precedence over its dimmed host page.
   // The page conversion bug leaves a same-ID mask with no corresponding dialog.
   const page=surfaces.find(surface=>isPage(surface)&&paired(mask,surface));
   if(page&&!associatedPanels(mask).length)return issue(`整页 ${name(page)} 遗留对应弹窗遮罩 ${name(mask)}；请修复打开/返回逻辑，整页不应显示该遮罩，保留其他弹窗和抽屉的合法遮罩`);
   const owned=Array.from(document.querySelectorAll(surfaceSelector)).filter(surface=>paired(mask,surface)&&!mask.contains(surface)&&surface!==mask);
   if(owned.length&&!owned.some(visible)&&!associatedPanels(mask).length)return issue(`关闭后遗留遮罩 ${name(mask)}，对应面板已隐藏；请在关闭或返回时同步清理遮罩`);
  }
  for(const panel of leafPanels){
   // Explicit non-modal drawers/popovers remain allowed. A modal wrapper may
   // itself supply the painted backdrop, with no separate mask DOM node.
   if(panel.closest('[aria-modal="false"],[data-pm-modal="false"]'))continue;
   const modal=panel.closest('.modal,.drawer,[role="dialog"],dialog,[aria-modal="true"],[data-pm-dialog-panel]');
   if(!modal)continue;
   const hasMask=masks.some(mask=>backdropPaint(mask)&&associatedPanels(mask).includes(panel));
   const nativeDialog=panel.closest('dialog');
   const nativeMask=!!nativeDialog&&nativeDialog.matches(':modal')&&getComputedStyle(nativeDialog,'::backdrop').backgroundColor!=='rgba(0, 0, 0, 0)';
   const wrapperMask=panels.some(p=>p!==panel&&p.contains(panel)&&backdropPaint(p));
   // Unlabelled sibling masks are valid when the panel is on top of them.
   const r=panel.getBoundingClientRect(),x=Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),y=Math.min(innerHeight-1,Math.max(0,r.top+r.height/2));
   const top=document.elementFromPoint(x,y);
   if(!hasMask&&!wrapperMask&&!nativeMask&&!(top&&panel.contains(top)&&masks.some(backdropPaint)))return issue(`模态弹窗或抽屉 ${name(panel)} 未显示背景遮罩；请在打开时显示遮罩，关闭时同步清理，并让面板位于遮罩上方`);
  }
  const blocked=[(el:Element)=>{
   const r=el.getBoundingClientRect(),left=Math.max(0,r.left),right=Math.min(innerWidth,r.right),top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);
   if(right<=left||bottom<=top)return null; // Offscreen content is not an obstruction.
   const x=(left+right)/2,y=(top+bottom)/2,hit=document.elementFromPoint(x,y);
   if(!hit||el.contains(hit))return null;
   const mask=masks.find(mask=>mask===hit||mask.contains(hit)&&!associatedPanels(mask).some(p=>p===hit||p.contains(hit)));
   if(!mask)return null;
   // An active higher dialog may legitimately block its host page or drawer.
   // It must itself be above the mask and operable; every leaf panel is checked.
   const higherPanel=leafPanels.some(panel=>{
    if(panel===el||panel.contains(el)||el.contains(panel))return false;
    const b=panel.getBoundingClientRect(),px=Math.max(0,Math.min(innerWidth-1,b.left+b.width/2)),py=Math.max(0,Math.min(innerHeight-1,b.top+b.height/2));
    const h=document.elementFromPoint(px,py);
    return !!h&&panel.contains(h)&&!paired(mask,el)&&!associatedPanels(mask).some(p=>p===el||p.contains(el));
   });
   return higherPanel?null:mask;
  }][0];
  for(const panel of leafPanels){const mask=blocked(panel);if(mask)return issue(`遮罩 ${name(mask)} 覆盖弹窗或抽屉 ${name(panel)}；请使面板位于遮罩上方并可操作`);}
  const controls=Array.from(document.querySelectorAll('button,a[href],[role="button"],input,select,textarea,[onclick]')).filter(el=>visible(el)&&!el.matches(':disabled,[aria-disabled="true"]'));
  for(const control of controls){const mask=blocked(control);if(mask)return issue(`遮罩 ${name(mask)} 阻挡操作「${(control.getAttribute('aria-label')||control.textContent||name(control)).trim().slice(0,70)}」；请修复遮罩层级及关闭清理，保证操作可点击`);}
  return {issue:null,visibleIds:surfaces.filter(el=>el.id&&!masks.includes(el)).map(el=>el.id)};
 });
 let result=await inspect();
 // Allow a short authored fade/close transition to finish before rejecting.
 for(let attempt=0;result.issue&&attempt<5;attempt++){await page.waitForTimeout(100);result=await inspect();}
 if(result.issue)throw new Error('预览交互验收失败：'+result.issue);
 return [...new Set(result.visibleIds)];
}
