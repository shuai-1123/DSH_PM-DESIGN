export const CALLOUT_TYPES = ['NOTE','TIP','IMPORTANT','WARNING','CAUTION'] as const;
export function calloutType(text:string):string|null {
  const marker=text.trim().match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/);
  return marker?.[1].toLowerCase() || null;
}
/** Markdown markers persist across editing; only presentation attributes are added. */
export function decorateEditorCallouts(root:HTMLElement) {
  [...(root.matches('blockquote')?[root]:[]),...root.querySelectorAll('blockquote')].forEach(block=>{
    const first=block.querySelector(':scope > p');
    const type=calloutType(first?.textContent || '');
    if(type&&block.getAttribute('data-pm-callout')!==type)block.setAttribute('data-pm-callout',type);
    else if(!type)block.removeAttribute('data-pm-callout');
  });
}
type MdNode = {type:string;value?:string;children?:MdNode[];data?:Record<string,unknown>};
export function remarkNotionCallouts() {
  return (root:MdNode) => {
    const visit=(node:MdNode)=>{
      if(node.type==='blockquote') {
        const first=node.children?.[0];
        const text=first?.type==='paragraph' ? first.children?.map(c=>c.type==='text'?c.value || '':'').join('') || '' : '';
        const type=calloutType(text);
        if(type){node.data={...node.data,hProperties:{className:['pm-notion-callout',`pm-notion-callout-${type}`]}};node.children!.shift();}
      }
      node.children?.forEach(visit);
    };visit(root);
  };
}
