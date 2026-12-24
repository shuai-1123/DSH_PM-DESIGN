// Only expose the public result's top-level summary, never model reasoning or tool arguments.
export function reviewSummaryPreview(raw:string):string {
 let depth=0;
 for(let i=0;i<raw.length;i++){
  const char=raw[i];
  if(char==='{'||char==='['){depth++;continue;}
  if(char==='}'||char===']'){depth--;continue;}
  if(char!=='"')continue;
  const start=i++;
  for(;i<raw.length;i++){if(raw[i]==='\\'){i++;continue;}if(raw[i]==='"')break;}
  if(i>=raw.length)break;
  if(depth!==1||raw.slice(start,i+1)!=='"summary"')continue;
  const rest=raw.slice(i+1),match=/^\s*:\s*"/.exec(rest);
  if(!match)continue;
  const valueStart=i+1+match[0].length;let end=valueStart;
  for(;end<raw.length;end++){if(raw[end]==='\\'){end++;continue;}if(raw[end]==='"')break;}
  let value=raw.slice(valueStart,Math.min(end,raw.length));
  // A chunk can end inside a JSON escape; wait for the remaining characters.
  for(let trim=0;trim<=6&&trim<=value.length;trim++){
   try{return (JSON.parse('"'+value.slice(0,value.length-trim)+'"') as string).slice(0,1800);}catch{/* incomplete escape */}
  }
  return '';
 }
 return '';
}
export function createReviewLiveProgress(publish:(text:string)=>void,round:number){
 let raw='',summary='',last=0,stage=`第 ${round} 轮 · 正在连接评审服务`;
 const emit=()=>publish(stage+(summary?`\n\n结论摘要（生成中，尚未校验）\n${summary}`:''));
 return {
  stage(text:string){stage=`第 ${round} 轮 · ${text}`;emit();},
  text(chunk:string){raw+=chunk;if(Date.now()-last<250)return;last=Date.now();const next=reviewSummaryPreview(raw);if(next&&next!==summary){summary=next;emit();}},
  finish(content:string){const next=reviewSummaryPreview(content);if(next){summary=next;emit();}},
 };
}

// Coalesce bursts, but retain the last event and stop timers before switching roles.
export function createReviewProgressWriter(write:(text:string)=>void,interval=400){
 let last=0,pending:string|undefined,timer:ReturnType<typeof setTimeout>|undefined;
 const flush=()=>{if(timer)clearTimeout(timer);timer=undefined;if(pending!==undefined){const text=pending;pending=undefined;last=Date.now();write(text);}};
 return {update(text:string){pending=text;if(Date.now()-last>=interval)flush();else if(!timer)timer=setTimeout(flush,interval-(Date.now()-last));},close(){flush();}};
}
