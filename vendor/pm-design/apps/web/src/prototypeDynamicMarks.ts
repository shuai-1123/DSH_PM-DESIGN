/** Source-backed page roots supported by both the picker and mark persistence. */
export const MARK_SURFACE_SELECTOR = '.screen,[data-screen],.modal,.drawer,dialog[id],[role="dialog"],main[id],[data-scope-id][id],[data-scope][id],[data-pm-surface-kind][id]';

export type DynamicMarkTarget = {
  nodeId: string;
  path: number[];
  tag: string;
  text: string;
};

export const DYNAMIC_MARK_RUNTIME = `(function(){
  if(window.__pmDynamicMarksInstalled)return;
  window.__pmDynamicMarksInstalled=true;
  function apply(){
    document.querySelectorAll('[data-pm-dynamic-marks]').forEach(function(root){
      var rules;try{rules=JSON.parse(root.getAttribute('data-pm-dynamic-marks')||'[]');}catch(e){return;}
      if(!Array.isArray(rules))return;
      rules.forEach(function(rule){
        var el=root;
        for(var i=0;i<rule.path.length&&el;i++)el=el.children[rule.path[i]];
        if(!el||el.tagName.toLowerCase()!==rule.tag)return;
        var text=el.textContent||'', allowed=text===rule.text;
        if(!allowed){
          try{allowed=JSON.parse(root.getAttribute('data-pm-text-overrides')||'[]').some(function(edit){return JSON.stringify(edit.path)===JSON.stringify(rule.path)&&(text===edit.text||text===edit.originalText);});}catch(e){}
        }
        if(!allowed)return;
        el.setAttribute('data-pm-mark','1');
        el.setAttribute('data-pm-mark-id',rule.markId);
      });
    });
  }
  window.__pmApplyDynamicMarks=apply;
  new MutationObserver(apply).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-pm-dynamic-marks','data-pm-text-overrides']});
  apply();
})();`;

/** Persist metadata on the existing source ancestor; never freeze a rendered table. */
export function setDynamicPrototypeMark(
  doc: Document, target: DynamicMarkTarget, marked: boolean, markId: string,
  surfaceId?: string,
): boolean {
  if (!target.path.length || target.path.length > 40 ||
      !target.path.every(i => Number.isInteger(i) && i >= 0 && i < 10000)) return false;
  const root = Array.from(doc.querySelectorAll('[data-pm-node-id]')).find(el =>
    el.getAttribute('data-pm-node-id') === target.nodeId);
  if (!root || (surfaceId && root.closest(MARK_SURFACE_SELECTOR)?.id !== surfaceId)) return false;
  let rules: Array<DynamicMarkTarget & { markId: string }>;
  try { rules = JSON.parse(root.getAttribute('data-pm-dynamic-marks') || '[]'); }
  catch { return false; }
  if (!Array.isArray(rules)) return false;
  rules = rules.filter(rule => JSON.stringify(rule.path) !== JSON.stringify(target.path));
  if (marked) rules.push({ ...target, markId });
  if (rules.length) root.setAttribute('data-pm-dynamic-marks', JSON.stringify(rules));
  else root.removeAttribute('data-pm-dynamic-marks');
  if (marked && !doc.getElementById('pm-dynamic-mark-runtime')) {
    const script = doc.createElement('script');
    script.id = 'pm-dynamic-mark-runtime';
    script.textContent = DYNAMIC_MARK_RUNTIME;
    doc.body.appendChild(script);
  }
  return true;
}
