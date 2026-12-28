window.__ModuleLoader__.load({id:'@pm-design/harness-app',factory:(require)=>{
  const React=require('react');const h=React.createElement;
  const CLIENT_VERSION='0.1.32';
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
  function createUpdateController(getManager,github,{pollMs=750}={}){
    const subscribers=new Set();let state={open:false,busy:false,phase:'idle',progress:null,message:'',releaseNotes:[],target:null,registry:null,installed:CLIENT_VERSION,available:false,availableVersion:null,downloadVersion:null,size:null,fullSize:null,transferMode:'full',connectionWarning:null};let lastProbeAt=0,checking=null,serial=0,pollTimer;
    const siteCheck=()=>{if(!checking)checking=Promise.resolve().then(()=>github('check')).finally(()=>{checking=null;});return checking;};
    const patch=value=>{state={...state,...value};subscribers.forEach(fn=>fn());};
    const unwrap=answer=>{if(!answer?.ok)throw new Error(answer?.error?.message||'DSH 更新服务未返回有效结果');return answer.value;};
    const phaseMessage={downloading:'正在从原站点下载更新包',assembling:'下载完成，正在合并文件',verifying:'正在校验更新包',extracting:'正在解包更新文件',preparing:'正在准备安装',waiting:'更新已准备好，请保存工作并完全退出 DSH（包括托盘），随后自动安装。',applying:'正在安装更新',repairing:'正在修复文件占用并重试安装',applied:'更新已完成'};
    const resumeProgress=version=>{const run=++serial;const poll=async()=>{if(run!==serial)return;try{const value=await github('status');if(run!==serial)return;if(value?.progress?.version===version){patch({phase:value.progress.phase,progress:value.progress,connectionWarning:null,message:phaseMessage[value.progress.phase]||value.error||state.message});if(!value.busy&&['waiting','applied','failed'].includes(value.status)){serial++;patch({busy:false,message:value.status==='failed'?'更新失败：'+(value.error||'请重新检查后重试'):phaseMessage[value.status]});return;}}}catch{if(run===serial)patch({connectionWarning:'进度连接暂时中断，正在重新连接。'});}if(run===serial){pollTimer=setTimeout(poll,pollMs);pollTimer.unref?.();}};void poll();};
    const controller={
      probe:async({force=false}={})=>{if(!github||state.busy||(!force&&Date.now()-lastProbeAt<60000))return;lastProbeAt=Date.now();try{const result=await siteCheck();if(result)patch({available:Boolean(result.target),availableVersion:result.target||null});}catch{}},
      subscribe:fn=>{subscribers.add(fn);return()=>subscribers.delete(fn);},snapshot:()=>state,
      close:({background=false}={})=>{if(!state.busy||background)patch({open:false});},
      dispose:()=>{serial++;clearTimeout(pollTimer);subscribers.clear();},
      check:async()=>{
        if(state.busy){patch({open:true});return;}
        let recovering=false;patch({open:true,busy:true,phase:'checking',progress:null,releaseNotes:[],target:null,connectionWarning:null,message:'正在检查更新…'});
        try{if(github){const result=await siteCheck();if(result){const pending=result.lastUpdate,phase=pending?.busy&&pending.progress?pending.progress.phase:pending&&['waiting','applying','repairing'].includes(pending.status)?pending.status:result.target?'available':pending?.status==='applied'?'applied':result.status||'current';patch({available:Boolean(result.target),availableVersion:result.target||null,target:pending?.busy||['waiting','applying','repairing'].includes(phase)?null:result.target||null,installed:result.version||CLIENT_VERSION,github:true,size:result.size||null,fullSize:result.fullSize||result.size||null,transferMode:result.transferMode||'full',releaseNotes:(Array.isArray(result.releaseNotes)?result.releaseNotes:[]).filter(note=>typeof note==='string'&&note.trim()).slice(0,20).map(note=>note.slice(0,500)),phase,progress:pending?.progress||null,downloadVersion:pending?.busy||['waiting','applying','repairing','applied'].includes(phase)?pending?.progress?.version||pending?.version||result.target||null:result.target||null,message:pending?.busy||['waiting','applying','repairing'].includes(phase)?phaseMessage[phase]||result.message:result.message});if(pending?.busy&&pending.progress?.version){recovering=true;resumeProgress(pending.progress.version);}return;}}
          const manager=getManager();if(!manager)throw new Error('当前 DSH 未提供在线更新服务，请使用支持插件管理的 DSH 版本。');
          const bundles=unwrap(await manager.listBundles()),bundle=bundles.find(item=>item.name==='@pm-design/harness-app');
          if(!bundle?.updatable){patch({phase:'unconfigured',message:'当前为本地目录或 ZIP 安装，尚未连接正式发布源。发布源启用后需先通过 DSH 插件管理安装仓库版本，后续即可在线更新；本地项目数据会保留。'});return;}
          const list=unwrap(await manager.listVersions(bundle.name,{}));if(list.status!=='listed')throw new Error(list.reason||'无法读取更新版本');
          const candidates=list.versions.filter(item=>item.bundle&&!item.prerelease&&!item.deprecated&&!item.incompatible),target=candidates[0]?.version||null;
          patch({installed:list.installed,registry:list.registry,target,available:Boolean(target),availableVersion:target,downloadVersion:target,phase:target?'available':'current',message:target?'发现新版本，安装前请先保存正在编辑的内容。更新可能需要重新启动 DSH。':list.versions.length?'暂无兼容的稳定更新版本。':'已经是最新版本。'});
        }catch(error){patch({phase:'failed',message:'检查失败：'+error.message});}finally{if(!recovering)patch({busy:false});}
      },
      install:async()=>{
        if(state.busy||!state.target)return;const target=state.target,registry=state.registry,run=++serial;
        patch({busy:true,phase:'downloading',downloadVersion:target,progress:{phase:'downloading',version:target,percent:null,totalBytes:state.size,transferMode:state.transferMode,fullSize:state.fullSize},connectionWarning:null,message:'正在从原站点下载更新包'});
        const poll=async()=>{if(run!==serial)return;try{const value=await github('status');if(run!==serial)return;if(value?.progress?.version===target){const progress=value.progress;patch({phase:progress.phase,progress,connectionWarning:null,message:phaseMessage[progress.phase]||state.message});}}catch{if(run===serial)patch({connectionWarning:'进度连接暂时中断，正在重新连接。'});}if(run===serial){pollTimer=setTimeout(poll,pollMs);pollTimer.unref?.();}};
        try{if(state.github){const operation=github('stage');void poll();const result=await operation;if(run!==serial)return;patch({target:null,phase:result.status||'waiting',progress:result.progress||{phase:'waiting',version:target,percent:null},connectionWarning:null,message:phaseMessage[result.status]||result.message});return;}
          const manager=getManager();if(!manager)throw new Error('DSH 更新服务不可用');patch({phase:'applying',progress:null,message:'正在安装更新'});
          const value=unwrap(await manager.updateBundle('@pm-design/harness-app',target,{registry,requestId:crypto.randomUUID()})),result=value.result;
          if(value.step!=='install'||!result?.changed||!['applied','restart-required','overridden'].includes(result.application)){const restored=value.restore?.changed?'，已恢复原版本':'';throw new Error((result?.error?.diagnostic||result?.error?.code||result?.packageResult?.kind||'更新未完成')+restored);}
          patch({target:null,phase:result.application==='applied'?'applied':'waiting',progress:null,message:result.application==='applied'?'更新已安装。请完全退出并重新打开 DSH，使界面与后台统一加载新版本。':'更新已下载。请完全退出并重新打开 DSH 后生效。本地项目数据保留。'});
        }catch(error){if(run===serial)patch({target:null,phase:'failed',connectionWarning:null,message:'更新失败：'+error.message+'。旧版本和本地项目数据会保留，可重新检查后重试。'});}finally{if(run===serial){serial++;clearTimeout(pollTimer);patch({busy:false});}}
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
    ctx.effect(()=>()=>updater.dispose());
let restored=[];try{restored=JSON.parse(localStorage.getItem('pm-design-harness-session-bindings')||'[]');}catch{}const sessionsByProject=new Map(Array.isArray(restored)?restored:[]);const deliveries=new Map();
    const stylesheet=document.createElement('style');stylesheet.dataset.plugin='@pm-design/harness-app';
    stylesheet.textContent=`body.pm-design-panel-open #root{width:calc(100vw - var(--pm-design-width,66vw));min-width:0}.pm-harness-panel{visibility:visible;position:fixed;inset:0 0 0 auto;width:var(--pm-design-width,66vw);z-index:90;display:flex;flex-direction:column;background:#fff;color:#172137;border-left:1px solid #dce3ed;pointer-events:auto;box-shadow:-8px 0 28px #1426440a}.pm-harness-panel>header{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:48px;padding:8px 156px 8px 16px;border-bottom:1px solid #e5eaf1;font:14px system-ui}.pm-harness-panel>header strong{margin-right:auto;white-space:nowrap}.pm-harness-toolbar-actions{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:8px;max-width:100%}.pm-harness-toolbar-actions label{display:flex;align-items:center;gap:4px;white-space:nowrap}.pm-harness-toolbar-actions button{white-space:nowrap;-webkit-app-region:no-drag}.pm-harness-toolbar-actions input{-webkit-app-region:no-drag}.pm-harness-panel button,.pm-harness-launch{cursor:pointer;border:1px solid #dce3ed;border-radius:7px;padding:7px 12px;background:#fff;color:#24354e;font:13px system-ui}.pm-harness-panel button:focus-visible,.pm-harness-launch:focus-visible{outline:2px solid #2467e9;outline-offset:2px}.pm-harness-panel iframe{border:0;flex:1;width:100%;min-height:0}.pm-harness-error{margin:24px;font:14px/1.7 system-ui}.pm-harness-launch{margin:8px;white-space:nowrap}.pm-harness-update-check{position:relative}.pm-harness-update-dot{position:absolute;right:-3px;top:-3px;width:8px;height:8px;border-radius:50%;background:#ef4444;border:2px solid #fff;pointer-events:none}.pm-harness-panel input{width:70px}.pm-harness-fallback{position:fixed;top:8px;right:16px;z-index:89;pointer-events:auto}body:has(.pm-harness-native-launch) .pm-harness-fallback{display:none}.pm-harness-edge{position:fixed;right:0;top:44%;z-index:89;pointer-events:auto;border:1px solid #cdd9ed;border-right:0;border-radius:10px 0 0 10px;background:#eff5ff;color:#2057a7;padding:16px 8px;writing-mode:vertical-rl;letter-spacing:4px;cursor:pointer}.pm-harness-update{position:fixed;inset:0;z-index:110;background:#15274255;display:grid;place-items:center;pointer-events:auto}.pm-harness-update article{width:min(450px,90vw);padding:24px;border-radius:14px;background:#fff;color:#172137;font:14px/1.8 system-ui;box-shadow:0 16px 64px #14264444}.pm-harness-update button{padding:7px 14px;margin:8px 8px 0 0;cursor:pointer}.pm-harness-launch[aria-expanded=true]{background:#edf4ff;color:#2057a7}`;
    stylesheet.textContent+=`.pm-harness-update{padding:24px;box-sizing:border-box;background:rgba(17,30,49,.32)}
.pm-harness-update article.pm-update-dialog{box-sizing:border-box;width:min(540px,100%);max-height:calc(100dvh - 48px);overflow:auto;padding:0;border:1px solid #dde5ef;border-radius:16px;background:#fff;box-shadow:0 20px 72px #10233b30;font:14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;color:#172137}
.pm-update-heading{display:flex;align-items:center;gap:13px;padding:26px 28px 22px}.pm-update-mark{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:12px;background:#edf3ff;color:#2467e9}.pm-update-heading h2{margin:0;font-size:19px;font-weight:600;line-height:1.4;letter-spacing:-.2px}.pm-update-heading p{margin:3px 0 0;color:#7a8798;font-size:12px}
.pm-harness-update button{box-sizing:border-box;margin:0;font-family:inherit;font-size:13px;line-height:1.5;font-weight:500;border:1px solid transparent;border-radius:7px;cursor:pointer}.pm-harness-update button:focus-visible{outline:2px solid #2467e9;outline-offset:3px}.pm-harness-update button:disabled{opacity:.55;cursor:wait}.pm-harness-update .pm-update-close{display:grid;place-items:center;margin-left:auto;align-self:center;width:32px;height:32px;padding:4px;background:transparent;color:#64748b}.pm-update-close:hover{background:#f0f4f9}
.pm-update-versions{display:flex;align-items:center;gap:28px;margin:0 28px;padding:16px 20px;background:#f6f8fb;border-radius:9px}.pm-update-versions>div{flex:1;display:grid;gap:3px}.pm-update-versions div>span{font-size:12px;color:#64748b}.pm-update-versions strong{font-size:20px;line-height:1.5;font-weight:600;font-variant-numeric:tabular-nums}.pm-update-version-arrow{color:#a5b0be;font-size:20px}.pm-update-state{padding:25px 28px 21px}.pm-update-state-heading{display:flex;align-items:center;gap:15px;justify-content:space-between;min-height:36px}.pm-update-state h3{margin:0;font-size:16px;font-weight:600}.pm-update-state p{margin:8px 0 0;color:#526178;font-size:14px;line-height:1.65;overflow-wrap:anywhere}.pm-update-percentage{font-size:28px;line-height:1.15;letter-spacing:-.7px;color:#2467e9;font-weight:600;font-variant-numeric:tabular-nums}.pm-update-percentage small{font-size:15px;margin-left:2px;letter-spacing:0}.pm-update-progress{height:7px;margin-top:19px;overflow:hidden;border-radius:8px;background:#edf1f7}.pm-update-progress>span{display:block;height:100%;border-radius:8px;background:#2467e9;transition:width .25s ease}.pm-update-progress.is-indeterminate>span{width:28%;animation:pm-update-travel 1.5s ease-in-out infinite}.pm-update-transfer{display:flex;justify-content:space-between;gap:12px;margin-top:9px;color:#64748b;font-size:12px;font-variant-numeric:tabular-nums}.pm-update-spinner{width:17px;height:17px;border:2px solid #e1e9f5;border-top-color:#2467e9;border-radius:50%;animation:pm-update-spin .9s linear infinite}.pm-update-restart-note{margin-top:15px;padding:12px 14px;border-left:3px solid #2467e9;background:#f1f6ff;display:grid;gap:3px;font-size:12px;color:#64748b}.pm-update-restart-note strong{font-size:13px;color:#2454a0}.pm-update-warning{color:#a16207!important}
.pm-update-steps{display:flex;list-style:none;gap:13px;margin:0 28px 24px;padding:16px 0 0;border-top:1px solid #edf0f5}.pm-update-steps li{display:flex;align-items:center;gap:7px;flex:1;color:#64748b;font-size:12px}.pm-update-steps li>span:first-child{display:grid;place-items:center;width:20px;height:20px;flex:none;border:1px solid #dfe5ed;border-radius:50%;font-size:10px}.pm-update-steps .is-done{color:#526984}.pm-update-steps .is-done>span:first-child{border-color:#dbe8de;background:#f1f8f3;color:#15803d}.pm-update-steps .is-active{color:#2467e9}.pm-update-steps .is-active>span:first-child{border-color:#b8cff6;background:#edf4ff}.pm-update-footer{display:flex;align-items:center;justify-content:flex-end;gap:16px;padding:20px 28px;border-top:1px solid #edf0f5}.pm-update-actions{display:flex;align-items:center;gap:10px}.pm-harness-update .pm-update-actions>button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;min-width:96px;padding:0 16px;border-radius:8px;font-size:14px;font-weight:600;line-height:20px;white-space:nowrap;transition:background-color .15s,border-color .15s}.pm-harness-update .pm-update-secondary{background:#fff;border-color:#d7e0ec;color:#46566d}.pm-harness-update .pm-update-secondary:hover{background:#f4f7fb;border-color:#bdcbe0}.pm-harness-update .pm-update-primary{background:#2467e9;border-color:#2467e9;color:#fff;box-shadow:0 1px 2px #1c4f9c1a}.pm-harness-update .pm-update-primary:hover{background:#1958cd;border-color:#1958cd}.pm-update-dialog.is-error .pm-update-mark{background:#fff1ee;color:#c54834}.pm-update-dialog.is-error .pm-update-state h3{color:#b53b2d}.pm-update-dialog.is-complete .pm-update-mark{background:#edf8f0;color:#15803d}.pm-update-dialog.is-complete .pm-update-percentage{color:#15803d}.pm-update-dialog.is-complete .pm-update-progress>span{background:#15803d}
.pm-update-release-notes{margin-top:14px;max-height:240px;overflow-y:auto;overflow-wrap:anywhere}.pm-update-state .pm-update-notes-label{margin:0 0 10px;font-size:13px;font-weight:600;color:#64748b}.pm-update-release-notes ul{margin:0;padding-left:20px;color:#334155;font-size:14px;line-height:1.8}.pm-update-release-notes li+li{margin-top:7px}.pm-update-state .pm-update-notes-empty{margin:0;color:#64748b}
@keyframes pm-update-spin{to{transform:rotate(360deg)}}@keyframes pm-update-travel{0%{transform:translateX(-100%)}100%{transform:translateX(420%)}}@media(max-width:520px){.pm-harness-update{padding:14px}.pm-update-heading{padding:22px 20px 18px}.pm-update-versions{margin-inline:20px}.pm-update-state{padding:21px 20px}.pm-update-steps{margin-inline:20px;gap:8px}.pm-update-steps li{gap:5px;font-size:11px}.pm-update-footer{padding:18px 20px;flex-wrap:wrap}.pm-update-heading h2{font-size:18px}.pm-harness-update .pm-update-actions>button{min-height:44px}.pm-harness-update .pm-update-close{width:36px;height:36px}.pm-update-actions{margin-left:auto}}@media(prefers-reduced-motion:reduce){.pm-update-spinner,.pm-update-progress.is-indeterminate>span{animation:none}.pm-update-progress>span,.pm-harness-update .pm-update-actions>button{transition:none}}
`;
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
    function UpdateDialog({update}){
      const dialogRef=React.useRef(null);
      React.useEffect(()=>{const previous=document.activeElement,dialog=dialogRef.current;dialog?.querySelector('button')?.focus();const key=event=>{if(event.key==='Escape'){event.preventDefault();updater.close({background:true});}if(event.key==='Tab'){const buttons=Array.from(dialog?.querySelectorAll('button:not(:disabled),[tabindex="0"]')||[]);if(!buttons.length)return;const first=buttons[0],last=buttons[buttons.length-1];if(!dialog.contains(document.activeElement)){event.preventDefault();(event.shiftKey?last:first).focus();}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);previous?.focus?.();};},[]);
      const phase=update.phase,progress=update.progress||{},measured=['downloading','verifying','extracting'].includes(phase),active=['downloading','assembling','verifying','extracting','preparing','applying','repairing'].includes(phase),waiting=phase==='waiting',done=phase==='applied',failed=phase==='failed';
      const titles={checking:'正在检查更新',available:'发现新版本',current:'已是最新版本',unsupported:'在线更新',unconfigured:'连接更新源',downloading:'正在下载',assembling:'正在整理文件',verifying:'正在校验',extracting:'正在准备文件',preparing:'正在准备安装',waiting:'等待安装',applying:'正在安装',repairing:'正在处理文件占用',applied:'更新完成',failed:'更新未完成'};
      const descriptions={available:'请先保存当前编辑内容，再下载更新。',downloading:'可收起进度窗口，继续使用工作区。',assembling:'下载完成，正在整理更新文件。',verifying:'正在检查文件是否完整。',extracting:'正在展开更新文件。',preparing:'正在准备自动安装。',waiting:'更新文件已就绪，退出 DSH 后即可安装。',applying:'正在安装新版本，请稍候。',repairing:'正在检查并处理占用问题。'};
      const percentage=done?100:measured&&Number.isFinite(progress.percent)?Math.max(0,Math.min(100,progress.percent)):null;
      const index={downloading:0,assembling:1,verifying:1,extracting:1,preparing:1,waiting:2,applying:2,repairing:2,applied:3}[phase];
      const bytes=value=>{if(!Number.isFinite(value)||value<0)return'—';if(value>=1024*1024)return(value/(1024*1024)).toFixed(1)+' MB';if(value>=1024)return(value/1024).toFixed(0)+' KB';return value+' B';};
      const detail=phase==='downloading'?bytes(progress.receivedBytes||0)+' / '+bytes(progress.totalBytes||update.size):phase==='verifying'?bytes(progress.processedBytes||0)+' / '+bytes(progress.totalBytes):phase==='extracting'&&Number.isFinite(progress.totalFiles)?(progress.completedFiles||0)+' / '+progress.totalFiles+' 个文件':null;
      const icon=h('svg',{viewBox:'0 0 24 24',width:24,height:24,fill:'none',stroke:'currentColor',strokeWidth:1.8,'aria-hidden':true},h('path',{d:done?'m5 12 4 4L19 6':failed?'m7 7 10 10M17 7 7 17':waiting?'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0':'M12 3v12m-5-5 5 5 5-5M5 15v5h14v-5',strokeLinecap:'round',strokeLinejoin:'round'}));
      return h('div',{className:'pm-harness-update',onClick:event=>{if(event.target===event.currentTarget)updater.close({background:true});}},h('article',{ref:dialogRef,className:'pm-update-dialog'+(failed?' is-error':done?' is-complete':''),role:'dialog','aria-modal':true,'aria-label':'PM Design 在线更新','aria-describedby':'pm-update-message'},
        h('header',{className:'pm-update-heading'},h('div',{className:'pm-update-mark'},icon),h('h2',{},'PM Design 更新'),h('button',{type:'button',className:'pm-update-close','aria-label':'关闭',title:update.busy?'收起进度':'关闭',onClick:()=>updater.close({background:true})},h('svg',{viewBox:'0 0 20 20',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.6,'aria-hidden':true},h('path',{d:'m5 5 10 10M15 5 5 15'})))),
        h('div',{className:'pm-update-versions'},h('div',{},h('span',{},'当前版本'),h('strong',{},update.installed||CLIENT_VERSION)),(update.target||update.downloadVersion)&&(update.target||update.downloadVersion)!==(update.installed||CLIENT_VERSION)?h(React.Fragment,{},h('span',{className:'pm-update-version-arrow','aria-hidden':true},'→'),h('div',{},h('span',{},'更新版本'),h('strong',{},update.target||update.downloadVersion))):null),
        h('section',{className:'pm-update-state'},h('div',{className:'pm-update-state-heading'},h('h3',{},titles[phase]||'在线更新'),percentage!==null?h('strong',{className:'pm-update-percentage'},percentage,h('small',{},'%')):active||phase==='checking'?h('span',{className:'pm-update-spinner','aria-hidden':true}):null),
          h('div',{id:'pm-update-message',role:'status','aria-live':'polite'},phase==='available'?h('div',{className:'pm-update-release-notes'},h('p',{className:'pm-update-notes-label'},'更新内容'),update.releaseNotes?.length?h('ul',{},update.releaseNotes.map((note,index)=>h('li',{key:index},note))):h('p',{className:'pm-update-notes-empty'},'该版本暂未提供更新说明。')):h('p',{},descriptions[phase]||update.message)),
          phase==='available'&&update.size?h('p',{className:'pm-update-download-plan'},(update.transferMode==='delta'?'增量更新':'完整更新')+' · 下载 '+bytes(update.size)+(update.transferMode==='delta'?'，完整包 '+bytes(update.fullSize):'')):null,
          done&&progress.transferMode==='delta'&&Number.isFinite(progress.downloadedBytes)&&Number.isFinite(progress.fullSize)?h('p',{className:'pm-update-download-plan'},'本次增量下载 '+bytes(progress.downloadedBytes)+'，较整包减少 '+bytes(Math.max(0,progress.fullSize-progress.downloadedBytes))):null,
          progress.fallbackUsed?h('p',{className:'pm-update-warning',role:'status'},progress.fallbackReason||'已自动改用完整包'):null,
          active||done?h('div',{className:'pm-update-progress'+(percentage===null?' is-indeterminate':''),role:'progressbar','aria-label':phase==='downloading'?'下载进度':phase==='verifying'?'校验进度':phase==='extracting'?'解包进度':'安装进度','aria-valuemin':0,'aria-valuemax':100,...(percentage===null?{}:{'aria-valuenow':percentage})},h('span',{style:percentage===null?undefined:{width:percentage+'%'}})):null,
          detail?h('div',{className:'pm-update-transfer'},h('span',{},(progress.transferMode==='delta'?'增量包 · ':progress.fallbackUsed?'完整包 · ':'')+detail),phase==='downloading'&&Number.isFinite(progress.rateBytesPerSecond)?h('span',{},bytes(progress.rateBytesPerSecond)+'/s'):null):null,
          waiting?h('div',{className:'pm-update-restart-note'},h('strong',{},'下一步：保存工作并退出 DSH'),h('span',{},'请同时关闭托盘图标，安装完成后重新打开。')):null,
          update.connectionWarning?h('p',{className:'pm-update-warning',role:'alert'},update.connectionWarning):null),
        index!==undefined?h('ol',{className:'pm-update-steps','aria-label':'更新阶段'},['下载','校验与准备','安装'].map((label,i)=>h('li',{key:label,className:i<index?'is-done':i===index&&!waiting?'is-active':'','aria-current':i===index?'step':undefined},h('span',{'aria-hidden':true},i<index?'✓':String(i+1)),h('span',{},waiting&&i===2?'等待退出后安装':label)))):null,
        h('footer',{className:'pm-update-footer'},h('div',{className:'pm-update-actions'},update.busy?h('button',{className:'pm-update-secondary',onClick:()=>updater.close({background:true})},'收起进度'):h(React.Fragment,{},update.target?h('button',{className:'pm-update-secondary',onClick:()=>updater.close()},'暂不更新'):!waiting?h('button',{className:'pm-update-secondary',onClick:failed?()=>updater.close():updater.check},failed?'暂时关闭':'重新检查'):null,update.target?h('button',{className:'pm-update-primary',onClick:updater.install},'下载更新'):failed?h('button',{className:'pm-update-primary',onClick:updater.check},'重新检查'):h('button',{className:'pm-update-primary',onClick:()=>updater.close()},waiting?'关闭提示':'完成'))))));
    }
    function Chrome(){
      const open=React.useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn);},()=>visible);
      const update=React.useSyncExternalStore(updater.subscribe,updater.snapshot);
      return h(React.Fragment,{},h(Launcher,{fallback:true}),!open?h('button',{className:'pm-harness-edge','aria-label':'展开设计工作区',onClick:()=>setVisible(true)},'设计'):null,h(Panel,{}),update.open?h(UpdateDialog,{update}):null);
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
