/** A title or hidden identity marker alone is not a PRD body. */
export function isEmptyPrdBody(content:string):boolean{
 return !String(content||'').replace(/<!--[\s\S]*?-->/g,'').replace(/^\s*#{1,6}[^\n]*(?:\n|$)/gm,'').trim();
}
export function wouldErasePrdBody(previous:string,next:string):boolean{
 return !isEmptyPrdBody(previous)&&isEmptyPrdBody(next);
}
/** Background chat hydration must not replace a hand-written editor draft. */
export function keepManualPrdDraft(input:{editing:boolean;draft:string;saved:string;incoming:string}):boolean{
 return (input.editing&&input.draft!==input.saved)||wouldErasePrdBody(input.saved,input.incoming)||(input.editing&&wouldErasePrdBody(input.draft,input.incoming));
}
