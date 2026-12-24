import { PROTOTYPE_OBSERVER_GUARD } from "../prototypeObserverGuard";
import {useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {api} from '../api';
import {loadStylePreviewAgents} from '../stylePreviewAgents';
import {readStylePreview,writeStylePreview,subscribeStylePreviews} from '../stylePreviewCache';
import type {StyleComponent,StyleTokens} from '../styleTokenSchema';
import {stylePreviewPrompt} from '../styleTokenSchema';

export function GeneratedStylePreview({tokens,component,name,extraCode,cacheKey,autoGenerateId,onAutoHandled,readOnly=false,emptyMessage}:{tokens:StyleTokens;component:StyleComponent;name:string;extraCode:string;cacheKey:string;autoGenerateId?:string;onAutoHandled?:()=>void;readOnly?:boolean;emptyMessage?:string}) {
  const prompt=useMemo(()=>stylePreviewPrompt({tokens,component,name,extraCode}),[tokens,component,name,extraCode]);
  const [copyStatus,setCopyStatus]=useState('');
  useEffect(()=>setCopyStatus(''),[prompt]);
  async function copyPrompt() {
    try {await navigator.clipboard.writeText(prompt);setCopyStatus('已复制');}
    catch {setCopyStatus('复制失败，请选中下方文本手动复制');}
  }
  const [agent,setAgent]=useState('');
  const [agents,setAgents]=useState<Array<{id:string;label:string;available:boolean;authOk:boolean|null}>>([]);
  const [defaultLabel,setDefaultLabel]=useState('默认智能体');
  const [agentError,setAgentError]=useState('');
  useEffect(()=>{
    if(readOnly) return;
    let active=true;
    void loadStylePreviewAgents().then(data=>{
      if(!active) return;
      setAgents(data.agents.filter(item=>item.available && item.authOk!==false && item.id!=='demo'));
      setDefaultLabel(data.agents.find(item=>item.id===data.settings.defaultAgent)?.label || '默认智能体');
    }).catch(()=>{if(active) setAgentError('暂时无法读取智能体列表，可使用默认智能体重试');});
    return ()=>{active=false;};
  },[readOnly]);
  const signature=JSON.stringify({tokens,component,name,extraCode,agent});
  const result=useSyncExternalStore(subscribeStylePreviews,()=>readStylePreview(cacheKey),()=>null);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [conflict,setConflict]=useState(false);
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>{controller.current?.abort();},[]);
  useEffect(()=>{controller.current?.abort();controller.current=null;setBusy(false);setError('');},[signature,cacheKey]);
  async function generate(replaceExisting=false) {
    if(readOnly) return;
    controller.current?.abort();
    const request=new AbortController();controller.current=request;setBusy(true);setError('');setConflict(false);
    const deadline=setTimeout(()=>{if(controller.current===request){request.abort();controller.current=null;setBusy(false);setError('预览请求超时，请重新生成或切换智能体。');setConflict(true);}},310_000);
    try {
      const response=await api<{html:string;agentLabel:string}>('/api/style-templates/preview',{method:'POST',signal:request.signal,body:JSON.stringify({...JSON.parse(signature),replaceExisting})});
      if(!request.signal.aborted) writeStylePreview(cacheKey,{html:response.html,signature,agentLabel:response.agentLabel,frameWidth:tokens.base?.platform==='mobile'?390:1280});
    } catch(err) {if(!request.signal.aborted){setError(err instanceof Error?err.message:'生成预览失败');setConflict((err as {status?:number}).status===429);}}
    finally {clearTimeout(deadline);if(controller.current===request){setBusy(false);controller.current=null;}}
  }
  useEffect(()=>{
    if(readOnly || !autoGenerateId) return;
    // Defer until the committed analysis result is available; StrictMode replay cancels the first timer.
    const timer=setTimeout(()=>{
      if(!readStylePreview(cacheKey) && !controller.current) void generate();
      onAutoHandled?.();
    },0);
    return ()=>clearTimeout(timer);
  },[autoGenerateId,cacheKey,readOnly]);
  const source=useMemo(()=>{
    if(!result) return '';
    const document=new DOMParser().parseFromString(result.html,'text/html');
    document.querySelectorAll('base,meta[http-equiv="refresh" i]').forEach(node=>node.remove());
    const policy=document.createElement('meta');policy.httpEquiv='Content-Security-Policy';
    policy.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'";
    document.head.prepend(policy);
  const observerGuard=document.createElement('script');observerGuard.textContent=PROTOTYPE_OBSERVER_GUARD;policy.after(observerGuard);
    return '<!doctype html>'+document.documentElement.outerHTML;
  },[result]);
  const stale=result?.signature!==signature;
  const viewport=useRef<HTMLDivElement|null>(null);
  const [viewportWidth,setViewportWidth]=useState(600);
  const [manualScale,setManualScale]=useState<number|null>(null);
  const frameWidth=result?.frameWidth ?? (tokens.base?.platform==='mobile'?390:1280);
  const frameHeight=800;
  const fitScale=Math.max(.1,Math.min(1,(viewportWidth-24)/frameWidth));
  const scale=manualScale ?? fitScale;
  useEffect(()=>{
    const node=viewport.current;
    if(!node) return;
    const observer=new ResizeObserver(()=>setViewportWidth(node.clientWidth));
    setViewportWidth(node.clientWidth);observer.observe(node);
    return ()=>observer.disconnect();
  },[result,stale]);
  const zoom=(delta:number)=>setManualScale(Math.max(.1,Math.min(2,Math.round((scale+delta)*100)/100)));

  return <section className="style-generated-preview" aria-label="实际生成预览">
    <header><div><strong>实际生成预览</strong><p className="meta">使用当前样式规则生成，包含结构、状态和补充说明。</p></div>{!readOnly?<button type="button" className="btn btn-primary" disabled={busy} onClick={()=>void generate()}>{busy?'正在生成…':result?'重新生成预览':'生成实际预览'}</button>:null}{busy?<button type="button" className="btn" onClick={()=>{controller.current?.abort();controller.current=null;setBusy(false);}}>取消</button>:null}</header>
    {!readOnly?<label className="style-preview-agent">生成智能体 <select aria-label="预览生成智能体" disabled={busy} value={agent} onChange={event=>setAgent(event.target.value)}><option value="">默认（{defaultLabel}）</option>{agents.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>:null}
    {agentError?<p className="meta">{agentError}</p>:null}
    {error?<p role="alert">{error}</p>:null}
    {conflict && !busy?<button type="button" className="btn" onClick={()=>void generate(true)}>结束旧任务并重试</button>:null}
    {busy?<p role="status">正在按完整规则生成当前范围的预览…</p>:null}
    {!readOnly && result && stale?<p role="status">当前显示上次生成的预览；规则或智能体已修改，点击“重新生成预览”后更新。</p>:null}
    {result?<>
      <div className="style-preview-zoom" role="group" aria-label="预览缩放">
        <button type="button" className="btn" aria-label="缩小预览" disabled={scale<=.1} onClick={()=>zoom(-.1)}>−</button>
        <output aria-live="polite">{Math.round(scale*100)}%</output>
        <button type="button" className="btn" aria-label="放大预览" disabled={scale>=2} onClick={()=>zoom(.1)}>＋</button>
        <button type="button" className="btn" onClick={()=>setManualScale(1)}>100%</button>
        <button type="button" className="btn" onClick={()=>setManualScale(null)}>适应窗口</button>
        <span className="meta">{frameWidth} × {frameHeight}{!readOnly && result.agentLabel?` · ${result.agentLabel}`:''}</span>
      </div>
      <div ref={viewport} className="style-preview-viewport"><div className="style-preview-scaled" style={{width:frameWidth*scale,height:frameHeight*scale}}><iframe title="当前样式实际生成效果" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={source} style={{width:frameWidth,height:frameHeight,transform:`scale(${scale})`}}/></div></div>
    </>:null}
    {!result && !busy?<p className="meta">{readOnly?(emptyMessage || '该组件暂无已生成预览，请点击“编辑组件样式”生成。'):'截图解析成功后自动生成首次预览；已有预览仅在手动重新生成成功后替换。'}</p>:null}
    <details className="style-current-prompt"><summary>当前组件提示词</summary><div className="toolbar"><button type="button" className="btn" onClick={()=>void copyPrompt()}>复制提示词</button><span role="status">{copyStatus}</span></div><p className="meta">以下为当前规则对应的完整预览生成提示词；缓存预览仍保留上次结果。</p><pre>{prompt}</pre></details>
  </section>;
}
