/** Runs only inside the disposable Axure export iframe. Never changes saved HTML. */
export function expandAxureExportLayout(doc: Document) {
 const win=doc.defaultView!;
 const visible=(el:HTMLElement)=>el.getClientRects().length>0&&win.getComputedStyle(el).visibility!=='hidden';
 const nodes=Array.from(doc.body.querySelectorAll<HTMLElement>('*')).filter(el=>el instanceof win.HTMLElement&&visible(el));
 const sidebars=nodes.filter(el=>{
  const rect=el.getBoundingClientRect(),css=win.getComputedStyle(el);
  const semantic=el.matches('aside,nav,[role="navigation"],[role="complementary"],.sidebar,.side-bar,.sider,.layout-sider');
  const viewportRail=css.position==='fixed'||css.position==='absolute';
  return (semantic||viewportRail)&&rect.width>40&&rect.width<win.innerWidth*.35&&rect.left<win.innerWidth*.25&&rect.height>=win.innerHeight*.6;
 }).map(el=>({el,top:el.getBoundingClientRect().top}));
 const fixed=nodes.filter(el=>win.getComputedStyle(el).position==='fixed').map(el=>({el,rect:el.getBoundingClientRect(),bottom:win.getComputedStyle(el).bottom,top:win.getComputedStyle(el).top}));
 // Bottom-up expansion lets flex/grid ancestors grow with their scrolling child.
 for(const el of [...nodes].reverse()){
  const css=win.getComputedStyle(el);
  if(!['auto','scroll'].includes(css.overflowY)||el.scrollHeight<=el.clientHeight+1)continue;
  const full=el.scrollHeight+Math.max(0,el.offsetHeight-el.clientHeight);
  el.style.setProperty('height',full+'px','important');
  el.style.setProperty('max-height','none','important');
  el.style.setProperty('flex-shrink','0','important');
  el.style.setProperty('overflow','visible','important');
  for(let parent=el.parentElement;parent&&parent!==doc.documentElement;parent=parent.parentElement){
   parent.style.setProperty('max-height','none','important');
   parent.style.setProperty('height','auto','important');
   parent.style.setProperty('min-height',parent.scrollHeight+'px','important');
  }
 }
 for(const el of nodes){
  const css=win.getComputedStyle(el);
  if(['auto','scroll'].includes(css.overflowX)&&el.scrollWidth>el.clientWidth+1)
   el.style.setProperty('overflow','visible','important');
 }
 const contentBottom=Math.max(win.innerHeight,doc.body.scrollHeight,...nodes.filter(el=>win.getComputedStyle(el).position!=='fixed').map(el=>el.getBoundingClientRect().bottom+win.scrollY));
 doc.body.style.setProperty('min-height',Math.ceil(contentBottom)+'px','important');
 for(const {el,rect,bottom,top} of fixed){
  // Flatten viewport-anchored chrome into the expanded export canvas.
  el.style.setProperty('position','absolute','important');
  el.style.setProperty('left',rect.left+win.scrollX+'px','important');
  el.style.setProperty('width',rect.width+'px','important');
  el.style.setProperty('right','auto','important');
  el.style.setProperty('bottom','auto','important');
  const fullHeight=sidebars.some(item=>item.el===el)||(top!=='auto'&&bottom!=='auto'&&rect.height>win.innerHeight*.6);
  const footer=bottom!=='auto'&&top==='auto';
  el.style.setProperty('top',(footer?contentBottom-(win.innerHeight-rect.top):rect.top+win.scrollY)+'px','important');
  el.style.setProperty('height',(fullHeight?Math.max(rect.height,contentBottom-rect.top):rect.height)+'px','important');
 }
 // Common sidebars use height:100vh or flex sizing without bottom:0. They
 // still need a full-canvas paint, even when they are not fixed-positioned.
 for(const {el,top} of sidebars){
  const full=Math.ceil(contentBottom-top-win.scrollY);
  el.style.setProperty('height',Math.max(el.getBoundingClientRect().height,full)+'px','important');
  el.style.setProperty('min-height',full+'px','important');
  el.style.setProperty('max-height','none','important');
  el.style.setProperty('flex-shrink','0','important');
 }
 // Sticky headers/footers must occupy their natural flow position in Axure.
 for(const el of nodes)if(win.getComputedStyle(el).position==='sticky'){el.style.setProperty('position','relative','important');el.style.setProperty('top','auto','important');el.style.setProperty('bottom','auto','important');}
 return Math.ceil(Math.max(contentBottom,doc.body.scrollHeight));
}
