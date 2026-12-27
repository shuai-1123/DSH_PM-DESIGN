window.__ModuleLoader__.load({id:'@pm-design/harness-app',factory:(require)=>{
  const React=require('react');const h=React.createElement;
  const CLIENT_VERSION='0.1.26';
  async function waitForRuntimeInfo({timeoutMs=8000,pollMs=100,signal}={}){
    const deadline=Date.now()+timeoutMs;
    while(true){
      signal?.throwIfAborted();
      const value=window.__PM_DESIGN_RUNTIME__;
      if(value){
        if(value.version!==CLIENT_VERSION)throw new Error('插件界面与后台版本不一致。请完全退出 DSH 后重新打开，再进入 PM Design。');
        if(value.state==='failed')throw new Error('PM Design 后台启动失败：'+(value.error||'未知错误')+'。请运行 Windows-self-check.cmd；日志位置：'+(value.logPath||'插件数据目录中的 service.log'));
        if(!value.state||value.state==='ready'){
        let target;try{target=new URL(value.url);}catch{throw new Error('PM Design 启动地址无效。请重启 DSH；仍失败时运行 Windows-self-check.cmd。');}
        if(target.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(target.hostname)||target.username||target.password||typeof value.workspacePath!=='string'||!value.workspacePath)throw new Error('PM Design 启动信息不完整。请重启 DSH；仍失败时运行 Windows-self-check.cmd。');
        return value;
        }
      }
      const remaining=deadline-Date.now();
      if(remaining<=0)throw new Error('未收到 DSH 的插件启动信息。安装或更新插件后，请完全退出 DSH 再重新打开；仍失败时运行插件目录中的 Windows-self-check.cmd。');
      await new Promise((resolve,reject)=>{const finish=()=>{signal?.removeEventListener('abort',abort);resolve();};const timer=setTimeout(finish,Math.min(pollMs,remaining));const abort=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);reject(signal.reason||new Error('已取消启动等待'));};signal?.addEventListener('abort',abort,{once:true});});
    }
  }
  const PREF_KEY='pm-design-harness-panel';
  let preference={open:false,width:66};try{const saved=JSON.parse(localStorage.getItem(PREF_KEY)||'null');if(saved&&typeof saved.open==='boolean')preference.open=saved.open;if(Number.isFinite(saved?.width))preference.width=Math.max(40,Math.min(85,saved.width));}catch{}
  const persist=()=>{try{localStorage.setItem(PREF_KEY,JSON.stringify(preference));}catch{}};
  let visible=preference.open,workspaceView='projects',listeners=new Set(),runtimeInfo=null;
  const notify=()=>listeners.forEach(fn=>fn());
  const setVisible=(value,remember=true)=>{visible=value;if(remember){preference.open=value;persist();}document.body.classList.toggle('pm-design-panel-open',value);document.body.classList.toggle('pm-design-project-list-open',value&&workspaceView==='projects');notify();};
  const setWorkspaceView=value=>{workspaceView=value;document.body.classList.toggle('pm-design-project-list-open',visible&&value==='projects');notify();};
  function createUpdateController(getManager,github){
    const subscribers=new Set();let state={open:false,busy:false,message:'',target:null,registry:null,installed:CLIENT_VERSION,available:false,availableVersion:null};let lastProbeAt=0,checking=null;
    const siteCheck=()=>{if(!checking)checking=Promise.resolve().then(()=>github('check')).finally(()=>{checking=null;});return checking;};
    const patch=value=>{state={...state,...value};subscribers.forEach(fn=>fn());};
    const unwrap=answer=>{if(!answer?.ok)throw new Error(answer?.error?.message||'DSH 更新服务未返回有效结果');return answer.value;};
    const controller={probe:async({force=false}={})=>{if(!github||state.busy||(!force&&Date.now()-lastProbeAt<60000))return;lastProbeAt=Date.now();try{const result=await siteCheck();if(result)patch({available:Boolean(result.target),availableVersion:result.target||null});}catch{/* Background checks never interrupt editing or erase the last known update. */}},subscribe:fn=>{subscribers.add(fn);return()=>subscribers.delete(fn);},snapshot:()=>state,close:()=>{if(!state.busy)patch({open:false});},
      check:async()=>{
        if(state.busy)return;patch({open:true,busy:true,target:null,message:'正在检查更新…'});
        try{if(github){const result=await siteCheck();if(result){patch({available:Boolean(result.target),availableVersion:result.target||null,target:result.target||null,installed:result.version||CLIENT_VERSION,github:true,message:result.message});return;}}const manager=getManager();if(!manager)throw new Error('当前 DSH 未提供在线更新服务，请使用支持插件管理的 DSH 版本。');
          const bundles=unwrap(await manager.listBundles());const bundle=bundles.find(item=>item.name==='@pm-design/harness-app');
          if(!bundle?.updatable){patch({message:'当前为本地目录或 ZIP 安装，尚未连接正式发布源。发布源启用后需先通过 DSH 插件管理安装仓库版本，后续即可在线更新；本地项目数据会保留。'});return;}
          const list=unwrap(await manager.listVersions(bundle.name,{}));if(list.status!=='listed')throw new Error(list.reason||'无法读取更新版本');
          const candidates=list.versions.filter(item=>item.bundle&&!item.prerelease&&!item.deprecated&&!item.incompatible);
          const target=candidates[0]?.version||null;patch({installed:list.installed,registry:list.registry,target,available:Boolean(target),availableVersion:target,message:target?'发现新版本，安装前请先保存正在编辑的内容。更新可能需要重新启动 DSH。':list.versions.length?'暂无兼容的稳定更新版本。':'已经是最新版本。'});
        }catch(error){patch({message:'检查失败：'+error.message});}finally{patch({busy:false});}
      },
      install:async()=>{
        if(state.busy||!state.target)return;const target=state.target,registry=state.registry;patch({busy:true,message:'正在从原站点下载并校验更新，请勿关闭 DSH…'});
        try{if(state.github){const result=await github('stage');patch({target:null,message:result.message});return;}const manager=getManager();if(!manager)throw new Error('DSH 更新服务不可用');const value=unwrap(await manager.updateBundle('@pm-design/harness-app',target,{registry,requestId:crypto.randomUUID()}));const result=value.result;
          if(value.step!=='install'||!result?.changed||!['applied','restart-required','overridden'].includes(result.application)){const restored=value.restore?.changed?'，已恢复原版本':'';throw new Error((result?.error?.diagnostic||result?.error?.code||result?.packageResult?.kind||'更新未完成')+restored);}
          patch({target:null,message:result.application==='applied'?'更新已安装。请完全退出并重新打开 DSH，使界面与后台统一加载新版本。':'更新已下载。请完全退出并重新打开 DSH 后生效。本地项目数据保留。'});
        }catch(error){patch({target:null,message:'更新失败：'+error.message+'。请在 DSH 插件管理中查看当前版本及安装日志。'});}finally{patch({busy:false});}
      }
    };return controller;
  }
  function createFrameUpdateTransport({getRuntime,getFrame,channel,timeoutMs}){
    const requests=new Map();
    return {
      async request(action){
        if(!['check','stage','status'].includes(action))throw new Error('无效更新操作');
        const runtime=await getRuntime(),source=getFrame()?.contentWindow;let target;try{target=new URL(runtime.url);}catch{throw new Error('工作区连接无效，请重启 DSH');}
        if(target.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(target.hostname)||target.username||target.password||!/^[a-f0-9]{64}$/.test(runtime.updater?.token||''))throw new Error('本机更新授权未就绪，请完全退出 DSH 后重新打开');
        if(!source)throw new Error('工作区正在连接，请稍后再检查更新');
        return new Promise((resolve,reject)=>{const id=crypto.randomUUID();const timer=setTimeout(()=>{requests.delete(id);reject(new Error('工作区更新响应超时，请重新打开设计工作区后重试'));},timeoutMs??(action==='stage'?1250000:33000));requests.set(id,{source,origin:target.origin,resolve,reject,timer});try{source.postMessage({type:'pm-design:update-request',channel,id,action,capability:runtime.updater.token},target.origin);}catch(error){clearTimeout(timer);requests.delete(id);reject(error);}});
      },
      receive(event){if(event.data?.type!=='pm-design:update-result'||event.data.channel!==channel)return false;const request=requests.get(event.data.id);if(!request||event.source!==request.source||event.origin!==request.origin)return false;clearTimeout(request.timer);requests.delete(event.data.id);event.data.error?request.reject(new Error(String(event.data.error))):request.resolve(event.data.result);return true;},
      dispose(){for(const request of requests.values()){clearTimeout(request.timer);request.reject(new Error('设计工作区已关闭'));}requests.clear();}
    };
  }
  const inject=['slots','sessions','uiWorkspace'];
  function apply(ctx){
    const channel=crypto.randomUUID();let frame=null;setVisible(visible,false);
    let manager=null;ctx.inject?.(['remote.pluginManager'],child=>{manager=child.remote.pluginManager;return()=>{manager=null;};});
    const updateTransport=createFrameUpdateTransport({getRuntime:()=>info(),getFrame:()=>frame,channel});
    ctx.effect(()=>()=>updateTransport.dispose());
    const updater=createUpdateController(()=>manager,action=>updateTransport.request(action));
let restored=[];try{restored=JSON.parse(localStorage.getItem('pm-design-harness-session-bindings')||'[]');}catch{}const sessionsByProject=new Map(Array.isArray(restored)?restored:[]);const deliveries=new Map();
    const stylesheet=document.createElement('style');stylesheet.dataset.plugin='@pm-design/harness-app';
    stylesheet.textContent=`body.pm-design-panel-open #root{width:calc(100vw - var(--pm-design-width,66vw));min-width:0}.pm-harness-panel{visibility:visible;position:fixed;inset:0 0 0 auto;width:var(--pm-design-width,66vw);z-index:90;display:flex;flex-direction:column;background:#fff;color:#172137;border-left:1px solid #dce3ed;pointer-events:auto;box-shadow:-8px 0 28px #1426440a}.pm-harness-panel>header{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:48px;padding:8px 156px 8px 16px;border-bottom:1px solid #e5eaf1;font:14px system-ui}.pm-harness-panel>header strong{margin-right:auto;white-space:nowrap}.pm-harness-toolbar-actions{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:8px;max-width:100%}.pm-harness-toolbar-actions label{display:flex;align-items:center;gap:4px;white-space:nowrap}.pm-harness-toolbar-actions button{white-space:nowrap;-webkit-app-region:no-drag}.pm-harness-toolbar-actions input{-webkit-app-region:no-drag}.pm-harness-panel button,.pm-harness-launch{cursor:pointer;border:1px solid #dce3ed;border-radius:7px;padding:7px 12px;background:#fff;color:#24354e;font:13px system-ui}.pm-harness-panel button:focus-visible,.pm-harness-launch:focus-visible{outline:2px solid #2467e9;outline-offset:2px}.pm-harness-panel iframe{border:0;flex:1;width:100%;min-height:0}.pm-harness-error{margin:24px;font:14px/1.7 system-ui}.pm-harness-launch{margin:8px;white-space:nowrap}.pm-harness-update-check{position:relative}.pm-harness-update-dot{position:absolute;right:-3px;top:-3px;width:8px;height:8px;border-radius:50%;background:#ef4444;border:2px solid #fff;pointer-events:none}.pm-harness-panel input{width:70px}.pm-harness-fallback{position:fixed;top:8px;right:16px;z-index:89;pointer-events:auto}body:has(.pm-harness-native-launch) .pm-harness-fallback{display:none}.pm-harness-edge{position:fixed;right:0;top:44%;z-index:89;pointer-events:auto;border:1px solid #cdd9ed;border-right:0;border-radius:10px 0 0 10px;background:#eff5ff;color:#2057a7;padding:16px 8px;writing-mode:vertical-rl;letter-spacing:4px;cursor:pointer}.pm-harness-update{position:fixed;inset:0;z-index:110;background:#15274255;display:grid;place-items:center;pointer-events:auto}.pm-harness-update article{width:min(450px,90vw);padding:24px;border-radius:14px;background:#fff;color:#172137;font:14px/1.8 system-ui;box-shadow:0 16px 64px #14264444}.pm-harness-update button{padding:7px 14px;margin:8px 8px 0 0;cursor:pointer}.pm-harness-launch[aria-expanded=true]{background:#edf4ff;color:#2057a7}`;
    ctx.effect(()=>{document.head.append(stylesheet);return()=>{stylesheet.remove();document.body.classList.remove('pm-design-panel-open','pm-design-project-list-open');};});
    async function info(options){if(!runtimeInfo)runtimeInfo=await waitForRuntimeInfo(options);return runtimeInfo;}
    async function sendTask(task){
      const key=[task.workspaceKey||'personal',task.projectId||'new',task.drawingId||''].join(':');
      let id=task.action==='new'?null:sessionsByProject.get(key);
      if(task.action==='attach'){if(typeof task.sessionId!=='string'||!Array.from(sessionsByProject.values()).includes(task.sessionId))throw new Error('未知的新建会话');id=task.sessionId;sessionsByProject.set(key,id);localStorage.setItem('pm-design-harness-session-bindings',JSON.stringify([...sessionsByProject]));}
      if(id&&!ctx.sessions.retain&&!ctx.sessions.binding(id))id=null;
      if(!id){const runtime=await info();id=await ctx.sessions.create({cwd:runtime.workspacePath});sessionsByProject.set(key,id);try{localStorage.setItem('pm-design-harness-session-bindings',JSON.stringify([...sessionsByProject]));}catch{}}
      let reference,binding;
      if(typeof ctx.sessions.retain==='function'){
        reference=ctx.sessions.retain(id,{source:'workspaceOperation'});
        try{await reference.ready;binding=reference.binding;if(ctx.uiWorkspace?.openSession)ctx.uiWorkspace.openSession(id);else throw new Error('Harness 工作区导航尚未就绪，请重试');}catch(error){reference.release();throw error;}
      }else{ctx.sessions.open(id);binding=ctx.sessions.binding(id);}
      if(!binding)throw new Error('Harness 会话尚未就绪，请重试');
      setWorkspaceView('design');
      const context={projectId:task.projectId||null,projectName:task.projectName||null,workspaceKey:task.workspaceKey||null,focusScopeId:task.focusScopeId||null,focusScopeTitle:task.focusScopeTitle||null,scopeTitles:task.scopeTitles||null,drawingId:task.drawingId||null,kind:task.kind||null,attachments:task.attachments||[],source:task.source||null};
      const text=`${task.message}\n\nPM Design 项目上下文（插件附加）：${JSON.stringify(context)}\n\n请先读取对应项目的正式资料，并使用 PM Design 工作流处理。只讨论时不要保存；修改以本次授权的项目和影响范围为准。`;
      try{
        if(task.projectName&&typeof binding.session.rename==='function'){const renamed=await binding.session.rename(String(task.projectName).trim().slice(0,160));if(renamed?.ok===false)throw new Error(renamed.error?.message||'无法设置设计对话标题');}
        if(task.action==='new'){setVisible(false,false);return {sessionId:id,accepted:true,opened:true};}
        if(task.action==='open'||task.action==='attach'){if(task.action==='attach')setVisible(true);return {sessionId:id,accepted:true,opened:true};}
        if(task.action==='open')return {sessionId:id,accepted:true,opened:true};
        const submission=binding.session.beginSubmission({text,mode:'queue',attachments:[]});
        // Let the native conversation mount before its first optimistic echo.
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const result=await binding.session.prompt([{type:'text',text}],'queue',undefined,submission.requestId);
        if(result?.ok===false)throw new Error(result.error?.message||'Harness 未接受任务');
        return {sessionId:id,accepted:true};
      }finally{reference?.release();}
    }
    const receive=async event=>{
      if(updateTransport.receive(event))return;
      if(!frame||event.source!==frame.contentWindow||!runtimeInfo||event.origin!==new URL(runtimeInfo.url).origin)return;
      const message=event.data;if(message?.channel===channel&&message?.type==='pm-design:view'&&(message.projectId===null||typeof message.projectId==='string'&&message.projectId.length>0&&message.projectId.length<=200)){setWorkspaceView(message.projectId?'design':'projects');return;}if(message?.channel!==channel||message?.type!=='pm-design:task'||typeof message.id!=='string')return;
      const reply=value=>frame?.contentWindow?.postMessage({type:'pm-design:task-result',channel,id:message.id,...value},event.origin);
      if(deliveries.has(message.id)){try{reply({result:await deliveries.get(message.id)});}catch(error){reply({error:error.message});}return;}
      if(typeof message.task?.message!=='string'||message.task.message.length>2_000_000){reply({error:'任务内容无效或过长'});return;}
      const operation=sendTask(message.task);deliveries.set(message.id,operation);
      try{reply({result:await operation});}catch(error){reply({error:error.message});}
      if(deliveries.size>100)deliveries.delete(deliveries.keys().next().value);
    };
    ctx.effect(()=>{window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive);});
    function Launcher({fallback=false}={}){const open=React.useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn);},()=>visible);return h('button',{className:'pm-harness-launch '+(fallback?'pm-harness-fallback':'pm-harness-native-launch'),'aria-label':'设计','aria-expanded':open,onClick:()=>setVisible(!visible),title:open?'收起设计工作区':'打开设计工作区'},'设计');}
    function Chrome(){
      const open=React.useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn);},()=>visible);
      const update=React.useSyncExternalStore(updater.subscribe,updater.snapshot);
      return h(React.Fragment,{},h(Launcher,{fallback:true}),!open?h('button',{className:'pm-harness-edge','aria-label':'展开设计工作区',onClick:()=>setVisible(true)},'设计'):null,h(Panel,{}),update.open?h('div',{className:'pm-harness-update',onClick:event=>{if(event.target===event.currentTarget&&!update.busy)updater.close();}},h('article',{role:'dialog','aria-modal':true,'aria-label':'PM Design 在线更新'},h('h3',{},'PM Design 在线更新'),h('p',{},'当前界面版本 '+CLIENT_VERSION),h('p',{role:'status'},update.message),update.target?h('p',{},update.installed+' → '+update.target):null,update.target&&!update.busy?h('button',{onClick:updater.install},'下载并更新'):null,!update.busy?h('button',{onClick:updater.check},'重新检查'):null,h('button',{disabled:update.busy,onClick:updater.close},'关闭'))):null);
    }
    function Panel(){
      const open=React.useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn);},()=>visible);
      const view=React.useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn);},()=>workspaceView);
      const [url,setUrl]=React.useState(''),[error,setError]=React.useState(''),[width,setWidth]=React.useState(preference.width),[attempt,setAttempt]=React.useState(0),[frameLoading,setFrameLoading]=React.useState(false);
      const updateState=React.useSyncExternalStore(updater.subscribe,updater.snapshot);
      React.useEffect(()=>{if(!url||frameLoading||error)return;void updater.probe();const refresh=()=>void updater.probe(),timer=setInterval(refresh,15*60*1000);window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);};},[url,frameLoading,error]);
      const loadTimer=React.useRef(null);
      React.useEffect(()=>{if(!open||url||error)return;let active=true;const controller=new AbortController();info({signal:controller.signal}).then(value=>{if(active){setFrameLoading(true);setUrl(value.url+'/?harnessChannel='+encodeURIComponent(channel)+'&harnessParent='+encodeURIComponent(location.origin));}}).catch(error=>{if(active)setError(error.message);});return()=>{active=false;controller.abort();};},[open,url,error,attempt]);
      React.useEffect(()=>{if(!url)return;loadTimer.current=setTimeout(()=>{setFrameLoading(false);setError('PM Design 页面加载超时。请先运行插件目录中的 Windows-self-check.cmd，检查业务服务是否启动。');},20000);return()=>clearTimeout(loadTimer.current);},[url,attempt]);
      React.useEffect(()=>{document.documentElement.style.setProperty('--pm-design-width',width+'vw');return()=>document.documentElement.style.removeProperty('--pm-design-width');},[width]);
      // Retain editor memory while collapsed; it is destroyed only when the plugin unloads.
      if(!url&&!open)return null;
      return h('section',{className:'pm-harness-panel',style:{display:open?'flex':'none'},'aria-label':'PM Design 工作区'},h('header',{className:'pm-harness-toolbar'},h('strong',{},'PM Design '+CLIENT_VERSION),h('div',{className:'pm-harness-toolbar-actions'},h('label',{},'宽度 ',h('input',{type:'range',min:40,max:85,value:width,'aria-label':'工作区宽度',onChange:event=>{const value=Number(event.target.value);if(Number.isFinite(value)){preference.width=Math.max(40,Math.min(85,value));persist();setWidth(preference.width);}}})),h('button',{className:'pm-harness-update-check','aria-label':'检查更新',title:updateState.available?'发现新版本 '+updateState.availableVersion:'检查更新',disabled:!url||frameLoading||Boolean(error),onClick:updater.check},'检查更新',updateState.available?h('span',{className:'pm-harness-update-dot','aria-hidden':true}):null),h('button',{'aria-label':'收起设计工作区',onClick:()=>setVisible(false)},'收起'))),error?h('div',{className:'pm-harness-error',role:'alert'},error,h('button',{onClick:()=>{clearTimeout(loadTimer.current);runtimeInfo=null;setUrl('');setError('');setFrameLoading(false);setAttempt(value=>value+1);}},'重新检查')):null,!error&&(!url||frameLoading)?h('p',{className:'pm-harness-error',role:'status'},url?'正在加载 PM Design 工作区…':'正在启动 PM Design…'):null,url?h('iframe',{ref:value=>{frame=value;},src:url,title:'PM Design',onLoad:()=>{clearTimeout(loadTimer.current);setFrameLoading(false);},onError:()=>{clearTimeout(loadTimer.current);setFrameLoading(false);setError('无法连接 PM Design 页面，请运行 Windows-self-check.cmd 检查启动日志。');},allow:'clipboard-read; clipboard-write',sandbox:'allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox allow-modals'}):null);
    }
    ctx.effect(()=>ctx.slots.inject('conversation.session.header.utilities',()=>ctx.slots.register({name:'conversation.session.header.utilities',id:'pm-design-launcher'},Launcher)));
    ctx.effect(()=>ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:'pm-design-workspace'},Chrome)));
  }
  return {inject,apply,waitForRuntimeInfo,createUpdateController,createFrameUpdateTransport};
}});
