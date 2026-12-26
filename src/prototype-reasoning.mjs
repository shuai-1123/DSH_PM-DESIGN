// Uses the owning Agent's public selection API. Never writes Harness defaults.
const same=(a,b)=>a?.provider===b?.provider&&a?.model===b?.model&&a?.reasoningEffort===b?.reasoningEffort;
export function createPrototypeReasoning({resolveModelInfo,resolveAgent,onDiagnostic=()=>{}}={}){
 const turns=new Map(),handled=new Map(),leases=new Map(),pending=new Map();
 const keyOf=session=>typeof session?.id==='string'?session.id:session;
 const finish=(session,liveAgent)=>{const key=keyOf(session),lease=leases.get(key);if(!lease)return;leases.delete(key);try{const agent=liveAgent||resolveAgent?.(lease.agentId)||lease.agent;if(same(agent.model.current(),lease.applied)){agent.model.select(lease.previous);onDiagnostic({status:'restored',agentId:lease.agentId});}}catch(error){onDiagnostic({status:'restore-unavailable',agentId:lease.agentId,error:String(error?.message||error)});}};
 return {
  event(session,event){if(!session||typeof session!=='object')return;const key=keyOf(session);if(event.type==='turn/start')turns.set(key,event.data.turn);if(event.type==='turn/end'&&turns.get(key)===event.data.turn){turns.delete(key);handled.delete(key);queueMicrotask(()=>{if(!turns.has(key))finish(session);});}},
  stopping(agent){if(agent?.session)finish(agent.session,agent);},
  async apply(agent,signal){
   const session=agent?.session,key=keyOf(session),turn=session&&turns.get(key);
   if(!session||turn===undefined||typeof agent?.model?.current!=='function'||typeof agent?.model?.select!=='function')return {status:'unsupported',message:'当前 DSH 未提供任务级模型选择接口，请升级 DSH 或在模型设置中手动选择轻量思考。'};
   if(signal?.aborted)return {status:'cancelled'};
   if(handled.get(key)===turn)return {status:agent.model.current()?.reasoningEffort==='low'?'low':'user-override',scope:'current-prototype-task'};
   if(pending.get(key)?.turn===turn)return pending.get(key).promise;
   const operation=(async()=>{
    const previous=agent.model.current();
    if(!['deepseek-official','deepseek-account'].includes(previous?.provider))return {status:'unsupported-provider',message:'此任务的模型不是 DSH 内置 DeepSeek 路由，保留当前模式。'};
    if(typeof resolveModelInfo!=='function')return {status:'unsupported',message:'当前 DSH 无法查询模型支持的思考模式，请手动选择轻量思考。'};
    let info;try{info=await resolveModelInfo(agent,previous,signal);}catch{return {status:'unavailable',message:'未能确认该模型支持轻量思考，保留当前模式。'};}
    if(signal?.aborted||turns.get(key)!==turn)return {status:'cancelled'};
    if(!same(agent.model.current(),previous))return {status:'user-override',scope:'current-prototype-task'};
    if(!info?.reasoning?.efforts?.some(e=>e.id==='low'))return {status:'unsupported-model',message:'当前模型不支持 low 思考模式，保留当前模式。'};
    handled.set(key,turn);
    if(previous.reasoningEffort!=='low'){
     const applied={...previous,reasoningEffort:'low'};
     try{agent.model.select(applied);}catch{handled.delete(key);return {status:'unavailable',message:'DSH 未接受任务级轻量模式设置，请手动选择。'};}
     leases.set(key,{agentId:agent.id||session.id,agent,previous:{...previous},applied,turn});
    }
    return {status:'low',scope:'current-prototype-task',restoreAfterTurn:true};
   })();pending.set(key,{turn,promise:operation});try{return await operation;}finally{if(pending.get(key)?.promise===operation)pending.delete(key);}
  },
  dispose(){for(const key of [...leases.keys()])finish(typeof key==='string'?{id:key}:key);turns.clear();handled.clear();}
 };
}
