import {SUBVIEW_FOLLOW_RUNTIME} from './prototypeSubviewFollowing';
import {buildProgressivePrototypeDocument} from '../../shared/prototypeProgressivePreview';
/** Only this host-owned DOM patcher executes; generated business scripts wait
 * for the final, saved preview. No component protocol or invented UI. */
export function canvasDraftDocument(source:string,config:{pageId:string;version:number;token:string;surfaceId:string;scopeId:string;title:string;animateDrawing?:boolean}){
 // Each generation workspace contains exactly one assigned page. Preview its
 // authored document even if the model has not emitted the assigned ID yet.
 const html=buildProgressivePrototypeDocument(source,{completeRegions:true});
 if(!html)return '';
 const data=JSON.stringify(config).replace(/</g,'\\u003c');
 const script=`(function(){
 const c=${data},els=new Map();const root=document.body;
 const hash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return String(h)};
 let sent=false;const revealed=new WeakSet();const pendingAttr='data-pm-canvas-draw-pending';
 ${SUBVIEW_FOLLOW_RUNTIME}
 function ready(){
  if(sent)return;sent=true;
  const selector='[data-pm-render-region],header,aside,nav,form,fieldset,table,label,h1,h2,p,button,input,select,textarea';
  const candidates=[...root.querySelectorAll(selector)].filter(n=>{
   const parent=n.parentElement?.closest('[data-pm-render-region],header,aside,nav,form,fieldset,table,label');
   return !parent||parent===root;
  });
  const units=[];
  units.push({id:'root',signature:'layout',label:'基础布局与样式',rect:{x:0,y:0,width:innerWidth,height:innerHeight}});
  for(const n of candidates){
   const r=n.getBoundingClientRect();if(!r.width||!r.height||r.y>innerHeight||r.y+r.height<0)continue;
   const rawId=n.getAttribute('data-pm-render-region')||n.getAttribute('data-pm-block-id')||n.id||'region-'+candidates.indexOf(n);
   const id=activeSubview?activeSubview+'::'+rawId:rawId;
   if(id==='root')continue;
   if(c.animateDrawing&&!revealed.has(n))n.setAttribute(pendingAttr,'');
   const label=n.getAttribute('aria-label')||n.textContent||n.getAttribute('placeholder')||'页面区域';
   units.push({id,signature:hash(n.outerHTML.replace(/ data-pm-canvas-draw-pending=""/g,'')),label:label.trim().slice(0,18),rect:{x:r.x,y:r.y,width:r.width,height:r.height}});els.set(id,n);
   if(units.length>=200)break;
  }
  const layout=units.filter(u=>u.id==='root'),regions=units.filter(u=>u.id!=='root').sort((a,b)=>a.rect.y-b.rect.y||a.rect.x-b.rect.x);
  parent.postMessage({type:'pm-canvas-ready',...c,subviewId:activeSubview,units:[...layout,...regions]},'*');
 }
 function morph(a,b){
  if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b.cloneNode(true));return;}
  if(a.nodeType===1&&a.tagName==='TEMPLATE'){if(a.innerHTML!==b.innerHTML)a.innerHTML=b.innerHTML;return;}
  if(a.nodeType===3){if(a.textContent!==b.textContent)a.textContent=b.textContent;return;}if(a.nodeType!==1)return;
  for(const at of [...a.attributes])if(at.name!==pendingAttr&&!b.hasAttribute(at.name))a.removeAttribute(at.name);
  for(const at of [...b.attributes])if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);
  const keyed=new Map([...a.children].filter(n=>n.id).map(n=>[n.id,n]));let cursor=a.firstChild;
  for(const child of [...b.childNodes]){
   let match=cursor;if(child.nodeType===1&&child.id){match=keyed.get(child.id)||null;if(match&&match!==cursor)a.insertBefore(match,cursor);}
   if(!match){a.insertBefore(child.cloneNode(true),cursor);continue;}
   if(child.nodeType===1&&match.nodeType===1&&match.id&&match.id!==child.id){a.insertBefore(child.cloneNode(true),cursor);continue;}
   const next=match.nextSibling;morph(match,child);cursor=next;
  }
  if(b.getAttribute('data-pm-stream-open')!=='1')while(cursor){const next=cursor.nextSibling;cursor.remove();cursor=next;}
 }
 window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='pm-canvas-request-ready'&&e.data.token===c.token){sent=false;ready();}});
 window.addEventListener('message',e=>{
  const d=e.data;if(e.source!==parent||d?.type!=='pm-canvas-patch'||d.token!==c.token||d.pageId!==c.pageId||d.version<=c.version)return;
  const doc=new DOMParser().parseFromString(d.html,'text/html');
  const target=doc.body;
  if(c.animateDrawing)captureSubviews(target);
  for(const a of [...document.documentElement.attributes])if(!doc.documentElement.hasAttribute(a.name))document.documentElement.removeAttribute(a.name);
  for(const a of [...doc.documentElement.attributes])document.documentElement.setAttribute(a.name,a.value);
  // Apply the actual head in its authored order. Flattening CSS into a new
  // trailing sheet changes cascade order, linked stylesheet priority and scope.
  const drawStyle=document.querySelector('style[data-pm-canvas-draw-style]');
  morph(document.head,doc.head);morph(root,target);
  if(drawStyle)document.head.append(drawStyle);
  if(c.animateDrawing)applySubviewFocus();
  c.version=d.version;sent=false;els.clear();ready();
 });
 window.addEventListener('message',e=>{if(e.source!==parent||e.data?.type!=='pm-canvas-reveal'||e.data.token!==c.token||e.data.version!==c.version)return;if(e.data.subviewId!==undefined&&e.data.subviewId!==activeSubview)return;for(const id of e.data.units||[]){const n=els.get(id);if(n){revealed.add(n);n.removeAttribute(pendingAttr);}}if(e.data.complete)completeSubview();});
 if(c.animateDrawing){const style=document.createElement('style');style.setAttribute('data-pm-canvas-draw-style','');style.textContent='[data-pm-canvas-draw-pending]{visibility:hidden!important}';document.head.append(style);}
 if(c.animateDrawing){captureSubviews(root);applySubviewFocus();}
 ready();sent=false;requestAnimationFrame(()=>requestAnimationFrame(ready));
})();`;
 return html.replace("script-src 'none'",`script-src 'nonce-${config.token}'`).replace(/<\/body>/i,`<script nonce="${config.token}">${script}</script></body>`);
}
