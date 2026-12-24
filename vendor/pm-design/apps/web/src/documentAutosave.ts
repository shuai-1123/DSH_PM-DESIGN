export type AutosaveStatus='idle'|'pending'|'saving'|'saved'|'failed';
/** Serialize writes; native edits invalidate a saved receipt before Markdown's debounce. */
export function createDocumentAutosave(input:{content:string;read?:()=>string|undefined;save:(content:string)=>Promise<boolean>;status?:(status:AutosaveStatus)=>void;draft?:(value:{content:string;base:string}|null)=>void;delay?:number}){
 let base=input.content,value=base,timer:ReturnType<typeof setTimeout>|undefined,running:Promise<boolean>|null=null,failed=false,nativePending=false;
 const dirty=()=>nativePending||value!==base;
 const remember=()=>input.draft?.(value!==base?{content:value,base}:null);
 const capture=()=>{const latest=input.read?.();if(latest!==undefined){nativePending=false;if(latest!==value){value=latest;remember();}}};
 const fail=()=>{failed=true;remember();input.status?.('failed');return false;};
 const drain=async()=>{while(dirty()){
  if(nativePending)return fail(); // Never acknowledge an edit that could not be read.
  const submitted=value;input.status?.('saving');let ok=false;try{ok=await input.save(submitted);}catch{/* Caller reports details; retain the draft. */}
  if(!ok)return fail();
  base=submitted;capture();remember();
 }input.status?.('saved');return true;};
 const flush=():Promise<boolean>=>{if(timer)clearTimeout(timer);timer=undefined;const hadNativeEdit=nativePending;capture();if(running)return running;if(!dirty()){if(hadNativeEdit)input.status?.('saved');return Promise.resolve(true);}failed=false;running=drain().finally(()=>{running=null;});return running;};
 const schedule=()=>{if(timer)clearTimeout(timer);input.status?.('pending');timer=setTimeout(()=>{void flush();},input.delay??1000);};
 return {
  touch(){nativePending=true;schedule();},
  edit(next:string){const hadNativeEdit=nativePending;nativePending=false;value=next;remember();if(timer)clearTimeout(timer);if(!dirty()){failed=false;if(hadNativeEdit&&!running)input.status?.('saved');return;}schedule();},
  sync(next:string){if(!dirty()&&!running){base=value=next;return true;}return false;},
  flush,
  get dirty(){return dirty();},get failed(){return failed;},get value(){return value;},
 };
}
