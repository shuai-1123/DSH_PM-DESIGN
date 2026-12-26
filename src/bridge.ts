type HarnessTask={message:string;action?:'send'|'open'|'new'|'attach';sessionId?:string;projectId?:string;projectName?:string;kind?:string;focusScopeId?:string|null;focusScopeTitle?:string|null;scopeTitles?:string[];drawingId?:string;source?:string;attachments?:unknown[]};
let channel='',parentOrigin='';
const pending=new Map<string,{resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
export function workspaceKey(){let team:any={},userId='';try{team=JSON.parse(sessionStorage.getItem('pm-design-team-data-session')||localStorage.getItem('pm-design-team-data-session')||'{}');}catch{}try{const token=localStorage.getItem('pm-design-token')||'';const payload=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));userId=String(payload.id||payload.sub||'');}catch{}return JSON.stringify({userId,edition:localStorage.getItem('pm-design-account-edition')||'personal',teamId:team.teamId||null,serverId:team.serverId||null,baseUrl:team.baseUrl||null});}
export function installHarnessBridge(){
 localStorage.setItem('pm-design-account-edition','personal');localStorage.setItem('pm-design-workspace-mode','personal');sessionStorage.removeItem('pm-design-session-edition');sessionStorage.removeItem('pm-design-team-data-session');localStorage.removeItem('pm-design-team-data-session');
 const query=new URLSearchParams(location.search);channel=query.get('harnessChannel')||sessionStorage.getItem('pm-harness-channel')||'';parentOrigin=query.get('harnessParent')||sessionStorage.getItem('pm-harness-parent')||'';
 // Desktop file:// pages have an opaque "null" origin. Keep exact source + channel checks.
 if(parentOrigin&&parentOrigin!=='null'){try{parentOrigin=new URL(parentOrigin).origin;}catch{parentOrigin='';}}
 if(channel&&parentOrigin){sessionStorage.setItem('pm-harness-channel',channel);sessionStorage.setItem('pm-harness-parent',parentOrigin);}
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.origin!==parentOrigin||event.data?.channel!==channel)return;
  if(event.data.type==='pm-design:update-request'){
   const {id,action,capability}=event.data;if(typeof id!=='string'||id.length>100||!['check','stage','status'].includes(action)||!/^[a-f0-9]{64}$/.test(capability||''))return;
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),action==='stage'?1240000:31000);
   void fetch('/api/harness-updates/'+action,{method:'POST',headers:{Authorization:'Bearer '+capability},redirect:'error',signal:controller.signal}).then(async response=>{const value=await response.json();if(!response.ok)throw Error(value.error||'更新服务请求失败');window.parent.postMessage({type:'pm-design:update-result',channel,id,result:value},parentOrigin==='null'?'*':parentOrigin);}).catch(error=>{window.parent.postMessage({type:'pm-design:update-result',channel,id,error:error instanceof Error?error.message:'更新请求失败'},parentOrigin==='null'?'*':parentOrigin);}).finally(()=>clearTimeout(timer));return;
  }
  if(event.data.type==='pm-design:refresh'){void import('../vendor/pm-design/apps/web/src/projectNavigationGuard').then(async({allowProjectNavigation})=>{if(await allowProjectNavigation(null))location.reload();});return;}
  if(event.data.type!=='pm-design:task-result')return;
  const request=pending.get(event.data.id);if(!request)return;pending.delete(event.data.id);clearTimeout(request.timer);
  event.data.error?request.reject(new Error(event.data.error)):request.resolve(event.data.result);
 });
 // Existing generation entry points hand off to Harness; no provider request is sent.
 const original=window.fetch.bind(window);
 window.fetch=async(input,init)=>{
  const request=input instanceof Request?input:null;const url=new URL(request?.url||String(input),location.origin);const method=String(init?.method||request?.method||'GET').toUpperCase();
  const aiPath=/^\/api\/(?:xiaop(?:\/|$)|xiaop-gateway(?:\/|$)|agents\/(?:run|test|execute)|drawings\/chat|knowledge\/ask|style-templates\/(?:analyze|preview))/.test(url.pathname)||/^\/api\/projects\/[^/]+\/(?:generate|image-to-prototype|chat(?:\/|$)|knowledge\/ask|advice-documents\/generate|prd-review\/spaces)/.test(url.pathname)||/\/skill-templates\/(?:[^/]+\/)?test$/.test(url.pathname);
  if(method==='POST'&&aiPath){
   let body:any={};try{body=JSON.parse(typeof init?.body==='string'?init.body:request?await request.clone().text():'{}');}catch{}
   const projectId=url.pathname.match(/^\/api\/projects\/([^/]+)/)?.[1]||body.projectId;
   const message=body.message||body.brief||body.prompt||body.query||body.text||'请根据当前项目资料完成此操作';
   await sendHarnessTask({projectId,kind:body.kind,message:String(message)+'\n操作参数：'+JSON.stringify(body)});
   const notice='任务已交给 Harness，请在 Harness 对话中查看进度；正式保存后原型和 PRD 会自动更新。';
   window.dispatchEvent(new CustomEvent('pm-harness-notice',{detail:notice}));
   if(/generate|image-to-prototype|chat|\/test$/.test(url.pathname))return new Response('data: '+JSON.stringify({type:'error',code:'HARNESS_DELEGATED',message:notice})+'\n\n',{status:200,headers:{'Content-Type':'text/event-stream'}});
   return new Response(JSON.stringify({delegated:true,message:notice}),{status:202,headers:{'Content-Type':'application/json'}});
  }
  if(url.origin===location.origin&&url.pathname==='/api/agents/status')return new Response(JSON.stringify({agents:[{id:'harness',label:'DeepSeek Harness',available:true,authOk:true,currentModel:null,models:[]}],settings:{defaultAgent:'harness'}}),{headers:{'Content-Type':'application/json'}});
  return original(input,init);
 };
}
export async function sendHarnessTask(task:HarnessTask){
 if(!channel||!parentOrigin||window.parent===window)throw new Error('请从 DeepSeek Harness 的 PM Design 入口打开工作区');
 return new Promise<any>((resolve,reject)=>{const id=crypto.randomUUID();const timer=setTimeout(()=>{pending.delete(id);reject(new Error('Harness 尚未确认接收任务，请检查对话后再试，避免重复执行'));},45000);pending.set(id,{resolve,reject,timer});window.parent.postMessage({type:'pm-design:task',id,channel,task:{...task,workspaceKey:workspaceKey()}},parentOrigin==='null'?'*':parentOrigin);});
}

export function notifyHarnessView(projectId:string|null){
 if(!channel||!parentOrigin||window.parent===window)return;
 window.parent.postMessage({type:'pm-design:view',channel,projectId},parentOrigin==='null'?'*':parentOrigin);
}
