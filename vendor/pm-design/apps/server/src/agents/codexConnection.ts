export type AgentConnectionEvent={type:'connection';state:'connected'|'reconnecting'|'recovered'};
/** Read lifecycle markers only; never forward raw stderr, prompts or credentials. */
export class CodexConnectionTracker {
 private stdout=''; private stderr=''; private state='preparing';
 feed(chunk:string,stream:'stdout'|'stderr'):AgentConnectionEvent[]{
  this[stream]+=chunk;const lines=this[stream].split(/\r?\n/);this[stream]=lines.pop()||'';
  const events:AgentConnectionEvent[]=[];
  for(const line of lines){
   let message=line;let response=false;
   if(stream==='stdout'){
    try{const e=JSON.parse(line);message=e.type==='error'?String(e.message||''):'';response=(/^item\.(started|updated|completed)$/.test(e.type)&&e.item?.type!=='error')||e.type==='turn.completed';}catch{response=/^(thinking|codex|exec)\s*$/.test(line.trim());}
   }
   if(/Reconnecting\.\.\.|stream disconnected - retrying sampling request/i.test(message)){
    if(this.state!=='reconnecting')events.push({type:'connection',state:'reconnecting'});
    this.state='reconnecting';
   }else if(response&&this.state!=='connected'){
    events.push({type:'connection',state:this.state==='reconnecting'?'recovered':'connected'});this.state='connected';
   }
  }
  this[stream]=this[stream].slice(-4096);return events;
 }
}
