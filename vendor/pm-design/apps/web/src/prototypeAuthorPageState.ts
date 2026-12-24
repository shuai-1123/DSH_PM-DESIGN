/** Recover a bound legacy page's CSS-declared visibility state. Candidate
 * states come from authored selectors; an inert shadow tree evaluates the
 * real cascade at the preview viewport. No business handler is executed. */
export function recoverAuthoredPageState(doc:Document,target:HTMLElement){
 const win=doc.defaultView!;
 const rules:CSSStyleRule[]=[];const styles:string[]=[];
 // Selector lists are separate alternatives; commas inside :is(), attribute
 // values and escaped identifiers must not introduce unrelated page peers.
 const selectors=(text:string)=>{const result:string[]=[];let start=0,depth=0,quote='';for(let i=0;i<text.length;i++){const c=text[i];if(c==='\\'){i++;continue;}if(quote){if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;else if(c===','&&depth===0){result.push(text.slice(start,i));start=i+1;}}result.push(text.slice(start));return result;};
 const visibilityCss=(style:CSSStyleDeclaration)=>Array.from(style).filter(name=>name==='display'||name==='visibility'||name==='all'||name.startsWith('--')).map(name=>name+':'+style.getPropertyValue(name)+(style.getPropertyPriority(name)?'!important':'')+';').join('');
 const collect=(list:CSSRuleList):string=>Array.from(list).map(rule=>{
  if(rule instanceof win.CSSStyleRule){rules.push(rule);const declarations=visibilityCss(rule.style);return declarations?rule.selectorText+'{'+declarations+'}':'';}
  if(rule instanceof win.CSSMediaRule&&!win.matchMedia(rule.conditionText).matches)return '';
  if(rule instanceof win.CSSSupportsRule&&!win.CSS.supports(rule.conditionText))return '';
  if('cssRules' in rule)try{const children=collect((rule as CSSGroupingRule).cssRules);return children?rule.cssText.slice(0,rule.cssText.indexOf('{')+1)+children+'}':'';}catch{}
  return rule.cssText.startsWith('@layer ')?rule.cssText:'';
 }).join('');
 for(const sheet of Array.from(doc.styleSheets)){if(sheet.disabled||sheet.ownerNode instanceof Element&&(sheet.ownerNode.hasAttribute('data-pm-directory-isolation')||sheet.ownerNode.hasAttribute('data-pm-directory-layout')||sheet.ownerNode.hasAttribute('data-pm-legacy-navigation')))continue;try{const css=collect(sheet.cssRules);styles.push(sheet.media.mediaText?'@media '+sheet.media.mediaText+'{'+css+'}':css);}catch{}}
 // No nested browsing context: a sandboxed srcdoc has an opaque origin and
 // cannot inspect another iframe's document. Shadow DOM keeps the browser's
 // cascade and viewport media queries without weakening the iframe sandbox.
 const host=doc.createElement('div');host.setAttribute('data-pm-author-state-probe','');host.setAttribute('aria-hidden','true');host.inert=true;host.style.cssText=`all:initial!important;position:fixed!important;left:-100000px!important;top:0!important;width:${win.innerWidth}px!important;height:${win.innerHeight}px!important;opacity:0!important;pointer-events:none!important`;
 for(const name of Array.from(win.getComputedStyle(doc.documentElement)))if(name.startsWith('--'))host.style.setProperty(name,win.getComputedStyle(doc.documentElement).getPropertyValue(name));
 const shadow=host.attachShadow({mode:'closed'});doc.documentElement.append(host);
 try{
  const css=doc.createElement('style');css.textContent=styles.join('\n');shadow.append(css);
  const html=doc.createElement('html'),body=doc.createElement('body');shadow.append(html);html.append(body);
  const copy=(from:Element,to:HTMLElement)=>{for(const attr of Array.from(from.attributes))if(!/^on/i.test(attr.name)&&!['src','srcdoc','href'].includes(attr.name)&&!(from.hasAttribute('data-pm-legacy-inactive')&&['hidden','data-pm-legacy-inactive'].includes(attr.name))){if(attr.name==='style')to.style.cssText=visibilityCss((from as HTMLElement).style);else to.setAttribute(attr.name,attr.value);}};
  copy(doc.documentElement,html);copy(doc.body,body);
  const chain:Element[]=[];for(let el:Element|null=target;el&&el!==doc.body&&el!==doc.documentElement;el=el.parentElement)chain.unshift(el);
  let parent:HTMLElement=body,probe:HTMLElement=parent;for(const el of chain){probe=doc.createElement(el.tagName);copy(el,probe);parent.append(probe);parent=probe;}
  const original=new Map(Array.from(probe.attributes).map(a=>[a.name,a.value]));
  type Change={name:string;value:string|null;familySelectors:string[]};const candidates=new Map<string,Change>();
  const unescape=(s:string)=>s.replace(/\\([\da-fA-F]{1,6}\s?|.)/g,(_,c:string)=>/^[\da-fA-F]/.test(c)?String.fromCodePoint(parseInt(c.trim(),16)):c);
  const matches=(selector:string)=>{try{return probe.matches(selector);}catch{return false;}};
  const describesRoot=(selector:string)=>{try{return Boolean(selector.trim())&&target.matches(selector)&&matches(selector);}catch{return false;}};
  const reset=()=>{for(const a of Array.from(probe.attributes))probe.removeAttribute(a.name);for(const [k,v] of original)probe.setAttribute(k,v);};
  for(const rule of rules){const display=rule.style.getPropertyValue('display'),visibility=rule.style.getPropertyValue('visibility');if(!display&&!visibility)continue;const hiding=display==='none'||visibility==='hidden'||visibility==='collapse';
   for(const selector of selectors(rule.selectorText)){
   for(const match of selector.matchAll(/\.((?:\\[\da-fA-F]{1,6}\s?|\\.|[-\w\u0080-\uffff])+)/g)){
    const token=unescape(match[1]);if(!token||/\s/.test(token))continue;reset();
    // The rest of the author's selector must already describe this root. A
    // standalone component class cannot be borrowed as a visibility state.
    const start=match.index!,end=start+match[0].length;const negated=selector.slice(Math.max(0,start-5),start)===':not('&&selector[end]===')';const base=selector.slice(0,negated?start-5:start)+selector.slice(negated?end+1:end);if(!describesRoot(base))continue;
    probe.classList.toggle(token);if(probe.classList.length===0)continue;if(hiding?matches(selector):!matches(selector))continue;const value=probe.getAttribute('class'),key='class:'+value;const old=candidates.get(key);candidates.set(key,{name:'class',value,familySelectors:[...(old?.familySelectors||[]),base]});
   }
   if(!hiding)for(const match of selector.matchAll(/\[([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([\w-]+))\s*\]/g)){
    const name=match[1];if(name==='class'||name==='id'||name==='style'||/^on/i.test(name))continue;reset();const value=match[2]??match[3]??match[4];if(probe.getAttribute(name)===value)continue;const base=selector.slice(0,match.index)+selector.slice(match.index!+match[0].length);if(!describesRoot(base))continue;probe.setAttribute(name,value);if(matches(selector)){const key=name+':'+value,old=candidates.get(key);candidates.set(key,{name,value,familySelectors:[...(old?.familySelectors||[]),base]});}
   }
  }
  }
  const valid:Change[]=[];for(const change of candidates.values()){reset();if(change.value===null)probe.removeAttribute(change.name);else probe.setAttribute(change.name,change.value);const style=win.getComputedStyle(probe);if(style.display!=='none'&&!['hidden','collapse'].includes(style.visibility))valid.push(change);}
  // Ambiguous authored states need their original control; never guess one.
  return valid.length===1?valid[0]:null;
 }finally{host.remove();}
}
