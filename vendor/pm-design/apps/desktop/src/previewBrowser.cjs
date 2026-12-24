const {MAX_PREVIEW_DOCUMENT_BYTES,MAX_PREVIEW_OPERATION_BYTES}=require('./contentLimits.cjs');
const {BrowserWindow}=require('electron');
const {randomUUID}=require('node:crypto');
/** Private child-process IPC only. Every window uses a disposable sandbox and denies external I/O. */
function attachPreviewBrowser(child){
 const windows=new Map();
 const close=id=>{const entry=windows.get(id);if(!entry)return;windows.delete(id);clearTimeout(entry.timer);if(!entry.win.isDestroyed()){const session=entry.win.webContents.session;entry.win.destroy();void session.clearStorageData().catch(()=>{});void session.clearCache().catch(()=>{});}};
 const receive=async message=>{
  if(message?.type!=='pm-preview-request')return;
  const {id,windowId,op,args=[]}=message;
  if(typeof id!=='string'||id.length>80)return;
  try{
   let value;
   if(op==='open'){
    if(windows.size>=2)throw new Error('预览验收繁忙，请稍后重试');
    const key=typeof windowId==='string'&&/^[a-f0-9-]{36}$/.test(windowId)?windowId:randomUUID();
    if(windows.has(key))throw new Error('预览验收窗口已存在');
    const win=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{offscreen:true,sandbox:true,contextIsolation:true,nodeIntegration:false,disableDialogs:true,backgroundThrottling:false,partition:'pm-preview-'+key}});
    const entry={win,errors:[],timer:setTimeout(()=>close(key),35000)};windows.set(key,entry);
    const session=win.webContents.session;
    session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
    session.setPermissionCheckHandler(()=>false);
    session.on('will-download',(event,item)=>{event.preventDefault();item.cancel();});
    session.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!/^about:blank$|^data:|^blob:/.test(details.url)}));
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    win.webContents.on('will-navigate',event=>event.preventDefault());
    win.webContents.on('will-redirect',event=>event.preventDefault());
    win.webContents.debugger.on('message',(_event,method,params)=>{if(method==='Runtime.exceptionThrown')entry.errors.push(params.exceptionDetails.exception?.description||params.exceptionDetails.text||'Script error');});
    try{await win.loadURL('about:blank');win.webContents.debugger.attach('1.3');await win.webContents.debugger.sendCommand('Runtime.enable');value=key;}catch(error){close(key);throw error;}
   }else if(op==='close'){close(windowId);}
   else{
    const entry=windows.get(windowId);if(!entry||entry.win.isDestroyed())throw new Error('预览验收已结束');
    const {win}=entry;
    if(op==='reset'){
     if(typeof args[0]!=='string'||Buffer.byteLength(args[0])>MAX_PREVIEW_DOCUMENT_BYTES)throw new Error('预览文档超过 16MiB');
     await win.loadURL('about:blank');entry.errors.length=0;
     // Large legitimate prototypes can exceed Chromium's data-URL limit after
     // percent encoding. Keep the disposable opaque page and supply HTML via CDP.
     const {frameTree}=await win.webContents.debugger.sendCommand('Page.getFrameTree');
     await win.webContents.debugger.sendCommand('Page.setDocumentContent',{frameId:frameTree.frame.id,html:args[0]});
    }else if(op==='evaluate'){
     // This code executes exclusively inside the unprivileged disposable renderer.
     if(typeof args[0]!=='string'||Buffer.byteLength(args[0])>MAX_PREVIEW_OPERATION_BYTES)throw new Error('预览操作超过 48MiB');
     value=await win.webContents.executeJavaScript(args[0]);
    }else if(op==='viewport'){
     const {width,height}=args[0];if(!Number.isInteger(width)||!Number.isInteger(height)||width<200||width>2000||height<200||height>2000)throw new Error('无效的预览尺寸');
     win.setContentSize(width,height);
     await win.webContents.debugger.sendCommand('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    }else if(op==='click'){
     const {x,y}=args[0];if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error('无效的点击坐标');
     for(const type of ['mousePressed','mouseReleased'])await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
    }else if(op==='hover'){
     const {x,y}=args[0];if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error('无效的悬浮坐标');
     await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
    }else if(op==='press'){
     const codes={Enter:13,Tab:9,Escape:27,ArrowDown:40,ArrowUp:38,ArrowLeft:37,ArrowRight:39,Space:32};const key=args[0]?.key;if(!Object.hasOwn(codes,key))throw Error('不支持的按键');
     await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:key==='Space'?' ':key,windowsVirtualKeyCode:codes[key],...(key==='Enter'?{text:'\r'}:key==='Space'?{text:' '}:{})});
     await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',key:key==='Space'?' ':key,windowsVirtualKeyCode:codes[key]});
    }else if(op==='screenshot'){
     const picture=await win.webContents.capturePage();value=picture.toJPEG(40).toString('base64');if(value.length>1400000)throw Error('截图过大');
    }else if(op==='errors'){value=entry.errors.splice(0);}
    else throw new Error('不支持的预览操作');
   }
   if(child.connected)child.send({type:'pm-preview-response',id,value},()=>{});
  }catch(error){if(child.connected)child.send({type:'pm-preview-response',id,error:error.message},()=>{});}
 };
 child.on('message',receive);
 const dispose=()=>{child.removeListener('message',receive);for(const id of windows.keys())close(id);};
 child.once('exit',dispose);child.once('disconnect',dispose);
 return dispose;
}
module.exports={attachPreviewBrowser};
