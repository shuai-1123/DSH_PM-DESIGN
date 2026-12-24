/** A path is relative to a persisted source node, never to the preview document. */
export type DynamicTextTarget = {
  path: number[];
  tag: string;
  originalText: string;
  /** Exact text node within a compound element; path uses childNodes. */
  textPath?: number[];
};

export type PrototypeTextTarget = { path: number[]; originalText: string };

export const DYNAMIC_TEXT_RUNTIME = `(function(){
  if(window.__pmDynamicTextVersion===2)return;
  window.__pmDynamicTextVersion=2;
  window.__pmDynamicTextInstalled=true;
  function apply(){
    document.querySelectorAll('[data-pm-text-overrides]').forEach(function(root){
      var rules;try{rules=JSON.parse(root.getAttribute('data-pm-text-overrides')||'[]');}catch(e){return;}
      if(!Array.isArray(rules))return;
      rules.forEach(function(rule){
        var el=root;
        for(var i=0;i<rule.path.length&&el;i++)el=el.children[rule.path[i]];
        if(!el||el.tagName.toLowerCase()!==rule.tag||el.isContentEditable)return;
        var textNode=el;
        if(rule.textPath){
          for(var j=0;j<rule.textPath.length&&textNode;j++){
            if(/^(script|style|template|noscript)$/i.test(textNode.tagName||''))return;
            textNode=textNode.childNodes[rule.textPath[j]];
          }
          if(!textNode||textNode.nodeType!==3)return;
        }else if(el.children.length)return;
        if(textNode.textContent!==rule.originalText&&textNode.textContent!==rule.text)return;
        if(textNode.textContent!==rule.text)textNode.textContent=rule.text;
        if(rule.text.indexOf('\\n')>=0)el.style.setProperty('white-space','pre-wrap','important');
      });
    });
  }
  window.__pmApplyDynamicText=apply;
  new MutationObserver(apply).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-pm-text-overrides']});
  apply();
})();`;
