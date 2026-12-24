/** Generation-only navigation state. Never serialized into the saved prototype. */
export const SUBVIEW_FOLLOW_RUNTIME=String.raw`
 let subviewSignatures=new Map(),subviewIds=[],activeSubview='',subviewInitialized=false,subviewChanged=false,subviewDrawingComplete=false;
 let pendingSubviews=[],closedSubviews=new Set();
 const subviewCurrent='data-pm-live-subview-current',subviewHidden='data-pm-live-subview-hidden';
 function captureSubviews(body){
  const candidates=[...body.querySelectorAll('[data-pm-preview-page][id],[data-pm-subpage][id],.page[id],.screen[id],[data-page-id][id]')];
  for(const link of body.querySelectorAll('a[href^="#"],[data-pm-page-target],[data-page-target],[data-screen-target],[data-target],[onclick]')){
   const call=link.getAttribute('onclick')||'',match=call.match(/(?:showPage|openPage|switchPage|navigateTo|showScreen|switchScreen)\s*\(\s*['"]([^'"]+)['"]/);
   const target=link.getAttribute('href')||link.getAttribute('data-pm-page-target')||link.getAttribute('data-page-target')||link.getAttribute('data-screen-target')||link.getAttribute('data-target')||(match&&match[1])||'';
   const id=target.startsWith('#')?target.slice(1):match?match[1]:target;
   const node=id&&body.querySelector('#'+CSS.escape(id));
   const isPage=node&&(node.matches('main,section,article,.page,.screen,[data-pm-preview-page]')||node.hidden||/display\s*:\s*none/.test(node.getAttribute('style')||'')||match||link.hasAttribute('data-page-target')||link.hasAttribute('data-screen-target')||link.hasAttribute('data-pm-page-target'));
   if(isPage&&!node.matches('dialog,[role="dialog"],.modal,.drawer,template,script,style')&&!candidates.includes(node)){candidates.push(node);const origin=link.closest('main[id],section[id],article[id],div[id]');if(match&&origin&&origin.parentElement===node.parentElement&&!candidates.includes(origin))candidates.push(origin);}
  }
  candidates.sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
  const next=new Map(),changed=[];closedSubviews=new Set();
  for(const node of candidates){
   const copy=node.cloneNode(true);for(const n of copy.querySelectorAll('script,style'))n.remove();
   for(const child of candidates)if(child!==node&&node.contains(child))copy.querySelector('#'+CSS.escape(child.id))?.remove();
   if(!copy.textContent.trim()&&!copy.querySelector('input,select,textarea,table,img,canvas'))continue;
   const signature=hash(copy.innerHTML);next.set(node.id,signature);
   if(node.getAttribute('data-pm-stream-open')!=='1'&&!node.querySelector('[data-pm-stream-open="1"]'))closedSubviews.add(node.id);
   if(subviewSignatures.get(node.id)!==signature)changed.push(node);
  }
  // A batch page receives the shared system HTML, but owns one surface.
  // Keep sibling screens out of its playback queue instead of replaying the
  // whole system every time another screen finishes streaming.
  const assigned=c.surfaceId&&body.querySelector('#'+CSS.escape(c.surfaceId));
  const assignedId=assigned&&next.has(assigned.id)?assigned.id:'';
  if(assignedId){
   subviewChanged=activeSubview!==assignedId;
   if(subviewChanged||subviewSignatures.get(assignedId)!==next.get(assignedId))subviewDrawingComplete=false;
   activeSubview=assignedId;pendingSubviews=[];subviewIds=[...next.keys()];
   subviewSignatures=next;subviewInitialized=true;return;
  }
  if(!subviewInitialized||!next.has(activeSubview)){
   const target=candidates.find(node=>next.has(node.id)&&!node.hidden&&node.getAttribute('aria-hidden')!=='true'&&!/display\s*:\s*none/.test(node.getAttribute('style')||'')&&node.getClientRects().length)||candidates.find(node=>next.has(node.id));
   activeSubview=target?.id||'';subviewDrawingComplete=false;subviewChanged=true;
  }else if(changed.some(node=>node.id===activeSubview))subviewDrawingComplete=false;
  pendingSubviews=pendingSubviews.filter(id=>next.has(id)&&id!==activeSubview);
  for(const node of changed)if(node.id!==activeSubview&&!pendingSubviews.includes(node.id))pendingSubviews.push(node.id);
  subviewIds=[...next.keys()];subviewSignatures=next;subviewInitialized=true;
  advanceSubview();
 }
 function advanceSubview(){
  if(!subviewDrawingComplete||!closedSubviews.has(activeSubview)||!pendingSubviews.length)return false;
  activeSubview=pendingSubviews.shift();subviewDrawingComplete=false;subviewChanged=true;return true;
 }
 function completeSubview(){
  subviewDrawingComplete=true;
  if(!advanceSubview())return;
  applySubviewFocus();sent=false;els.clear();ready();
 }
 function subviewDisplay(node){
  const hint=node.getAttribute('data-pm-preview-display');if(['block','flex','grid','inline-block','inline-flex','inline-grid'].includes(hint))return hint;
  let display=getComputedStyle(node).display;if(display!=='none')return display;
  function inspect(rules){for(const rule of rules||[]){if(rule.selectorText&&rule.style?.display&&rule.style.display!=='none'){try{if(node.matches(rule.selectorText))display=rule.style.display;}catch{}}if(rule.cssRules)inspect(rule.cssRules);}}
  for(const sheet of document.styleSheets)try{inspect(sheet.cssRules);}catch{}
  return display==='none'?'revert':display;
 }
 function applySubviewFocus(){
  if(!activeSubview||!subviewIds.length)return;
  const current=document.getElementById(activeSubview);if(!current)return;
  for(const node of root.querySelectorAll('['+subviewCurrent+'],['+subviewHidden+']')){node.removeAttribute(subviewCurrent);node.removeAttribute(subviewHidden);}
  let css='['+subviewHidden+']{display:none!important}';
  for(const id of subviewIds){const node=document.getElementById(id);if(!node)continue;if(node===current||node.contains(current)){const display=subviewDisplay(node);node.setAttribute(subviewCurrent,'');css+='#'+CSS.escape(id)+'['+subviewCurrent+']{display:'+display+'!important;visibility:visible!important}';}else if(!current.contains(node))node.setAttribute(subviewHidden,'');}
  let style=document.querySelector('style[data-pm-live-subview-style]');if(!style){style=document.createElement('style');style.setAttribute('data-pm-live-subview-style','');document.head.append(style);}style.textContent=css;
  if(subviewChanged){window.scrollTo(0,0);subviewChanged=false;}
 }
`;
