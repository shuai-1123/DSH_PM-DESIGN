/** New prototypes may stream; an existing formal prototype stays stable during edits. */
export function canStreamNewPrototype(existingHtml:string|null|undefined):boolean{return !String(existingHtml||'').trim();}
