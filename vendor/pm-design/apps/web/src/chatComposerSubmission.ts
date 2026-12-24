/** Requests own immutable arrays; subsequent composer edits belong to the next turn. */
export function snapshotComposerSubmission<T extends {attachments:unknown[];citations:unknown[]}>(context:T,attachments?:T['attachments']):T {
 return {...context,attachments:[...(attachments||context.attachments)],citations:[...context.citations]};
}
export function remainingComposerItems<T extends {id:string}>(current:T[],sent:ReadonlyArray<{id:string}>):T[]{const ids=new Set(sent.map(x=>x.id));return current.filter(x=>!ids.has(x.id));}
function composerBusinessText(text:string){let end=text.length;for(const marker of ['\n【已确认原型页面清单】','\n\n【附件】','\n【附件】']){const at=text.indexOf(marker);if(at>=0)end=Math.min(end,at);}return text.slice(0,end).trim();}
export function shouldClearSubmittedText(current:string,sent:string,restoreText?:string){const draft=current.trim();return draft===sent.trim()||Boolean(restoreText?.trim()&&draft===restoreText.trim())||Boolean(draft&&draft===composerBusinessText(sent));}
/** Recovery may restore unsent confirmation drafts, never an already delivered turn. */
export function composerRequestAlreadySubmitted(request:{text:string;restoreText?:string;createdAt?:number;anchorMessageId?:string},messages:ReadonlyArray<{id?:string;role:string;content:string;createdAt?:string}>){
 const choices=[request.text,request.restoreText||''].map(composerBusinessText).filter(Boolean);const anchor=request.anchorMessageId?messages.findIndex(m=>m.id===request.anchorMessageId):-1;
 return messages.some((m,i)=>{if(m.role!=='user'||i<=anchor||!choices.includes(composerBusinessText(m.content)))return false;if(request.createdAt!==undefined){const at=Date.parse(m.createdAt||'');return Number.isFinite(at)&&at>=request.createdAt;}return true;});
}

export function writePendingComposerSubmission(key:string,value:unknown,storage:Pick<Storage,'setItem'>=localStorage){try{storage.setItem(key,JSON.stringify(value));}catch{}}
export function readPendingComposerSubmission<T>(key:string,storage:Pick<Storage,'getItem'>=localStorage):T|null{try{const value=storage.getItem(key);return value?JSON.parse(value) as T:null;}catch{return null;}}
export function clearPendingComposerSubmission(key:string,storage:Pick<Storage,'removeItem'>=localStorage){try{storage.removeItem(key);}catch{}}
