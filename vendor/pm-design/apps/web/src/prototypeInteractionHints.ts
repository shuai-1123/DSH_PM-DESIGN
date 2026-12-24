/** Recognize literal DOM opening actions; never execute prototype code to inspect it. */
export function inlineInteractionTargets(handler: string): string[] {
  const aliases = new Set(['document']);
  for (const match of handler.matchAll(/\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*document\s*;/g)) aliases.add(match[1]);
  const ids: string[] = [];
  const pattern = /\b([A-Za-z_$][\w$]*)\.getElementById\(\s*(['"])([^'"]+)\2\s*\)\s*\.\s*(?:style\.display\s*=\s*(['"])(block|flex|grid|inline-block|inline-flex)\4|classList\.add\(\s*(['"])(?:show|active)\6\s*\))/g;
  for (const match of handler.matchAll(pattern)) {
    if (aliases.has(match[1]) && !ids.includes(match[3])) ids.push(match[3]);
  }
  return ids;
}

/** Preview-only decoration. No attributes or event handlers on prototype controls are changed. */
export function interactionTarget(attributes: { target?: string | null; onclick?: string | null }): string | null {
  const direct = attributes.target?.trim();
  if (direct) return direct;
  return attributes.onclick?.match(/\b(?:pmOpenBoundSurface|openModal|showModal|openDrawer|showDrawer|switchScreen|showScreen|openDetail|showDetail)\s*\(\s*['"]([^'"]+)['"]/)?.[1] || inlineInteractionTargets(attributes.onclick || '').at(-1) || null;
}

export function installInteractionHints(doc: Document, onHint: (text: string) => void, options:{authorMode?:boolean}={}): () => void {
  const style = doc.createElement('style');
  style.id = 'pm-preview-interaction-hints';
  doc.head.appendChild(style);
  let targets = new Map<Element, Element>();
  const selector = (el: Element): string => {
    const parts: string[] = [];
    for (let node: Element | null = el; node && node !== doc.documentElement; node = node.parentElement) {
      const index = node.parentElement ? Array.from(node.parentElement.children).indexOf(node) + 1 : 1;
      parts.unshift(`:nth-child(${index})`);
    }
    return `html > ${parts.join(' > ')}`;
  };
  const rebuild = () => {
    targets = new Map();
    for (const el of doc.querySelectorAll(options.authorMode?'[data-pm-target],[aria-controls],a[href^="#"]':'[onclick], [data-pm-target]')) {
      if (el.matches(':disabled, [aria-disabled="true"]')) continue;
      let target:Element|null|undefined;
      if(options.authorMode){
        const id=el.getAttribute('data-pm-target')||el.getAttribute('aria-controls')?.split(/\s+/)[0]||el.getAttribute('href')?.slice(1);
        target=id?doc.getElementById(id):null;
        if(!target)continue;
      }else{
        // Legacy system-component contracts remain opt-in; never classify AI handlers.
        const id=interactionTarget({target:el.getAttribute('data-pm-target'),onclick:el.getAttribute('onclick')});
        const handler=el.getAttribute('onclick')||'',inlineIds=inlineInteractionTargets(handler);
        target=[id,...inlineIds].filter(Boolean).map(value=>doc.getElementById(value!)).find(node=>node?.matches('.screen,.modal,.drawer,[role="dialog"]'));
        if(!target)continue;
        const name=handler.match(/(?:^|[;\s])(?:return\s+)?([A-Za-z_$][\w$]*)\s*\(/)?.[1];
        if(!inlineIds.includes(target.id)&&!(name&&typeof(doc.defaultView as unknown as Record<string,unknown>|null)?.[name]==='function'))continue;
      }
      targets.set(el, target);
    }
    const selectors = [...targets.keys()].map(selector);
    const css = selectors.length ? `${selectors.join(',')} { outline: 2px dashed #2563eb !important; outline-offset: 2px !important; }` : '';
    if (style.textContent !== css) style.textContent = css;
  };
  const hover = (event: Event) => {
    let el = event.target as Element | null;
    while (el && !targets.has(el)) el = el.parentElement;
    const target = el ? targets.get(el) : null;
    if (!target) { onHint(''); return; }
    const title = target.getAttribute('data-title') || target.getAttribute('aria-label') ||
      target.querySelector(options.authorMode?'h1,h2,h3,[role=heading]':'h1,h2,h3,.modal-header,.drawer-header')?.textContent?.replace(/[×✕]/g, '').trim() || target.id;
    if(options.authorMode){onHint(`关联目标：${title.slice(0,40)}`);return;}
    const kind = target.matches('.screen') ? '页面' : target.matches('.drawer') ? '抽屉' : '弹窗';
    onHint(`打开${kind}：${title.slice(0, 40)}`);
  };
  const leave = () => onHint('');
  rebuild();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const observer = new MutationObserver(records => {
    // Replacing text cannot change target selectors; coalesce structural bursts.
    const structural = records.some(record => record.type === 'attributes' ||
      [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some(node => node.nodeType === 1));
    if (!structural || timer !== undefined) return;
    timer = setTimeout(() => { timer = undefined; rebuild(); }, 100);
  });
  observer.observe(doc.body, {subtree:true, childList:true, attributes:true, attributeFilter:['onclick','data-pm-target','disabled','aria-disabled']});
  doc.addEventListener('pointerover', hover);
  doc.addEventListener('focusin', hover);
  doc.addEventListener('pointerleave', leave);
  doc.addEventListener('focusout', leave);
  return () => { observer.disconnect(); clearTimeout(timer); style.remove(); doc.removeEventListener('pointerover', hover); doc.removeEventListener('focusin', hover); doc.removeEventListener('pointerleave', leave); doc.removeEventListener('focusout', leave); onHint(''); };
}
