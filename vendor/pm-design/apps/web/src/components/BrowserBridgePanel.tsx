import {useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {browserChatScope} from '../../../shared/browserChatScope';
import {useAuth} from '../auth';
import './BrowserBridgePanel.css';
export function BrowserBridgePanel(){
 const {user}=useAuth(),location=useLocation();const [open,setOpen]=useState(false),[token,setToken]=useState(''),[state,setState]=useState<any>({}),[error,setError]=useState('');
 const [thread,setThread]=useState<{projectId:string;threadId:string}|null>(null);
 const projectId=/^\/projects\/([^/]+)\/(?:chat|prototype-studio)(?:\/|$)/.exec(location.pathname)?.[1]||'';
 const threadId=new URLSearchParams(location.search).get('threadId')||(thread?.projectId===projectId?thread.threadId:'')||(projectId?sessionStorage.getItem('pm-browser-active-thread:'+projectId):'')||'';
 const scope=projectId&&threadId?browserChatScope(projectId,threadId):location.pathname==='/xiaop'?'xiaop':'';
 const storageKey='pm-browser:'+user?.id+':'+scope;
 useEffect(()=>{const update=(e:Event)=>setThread((e as CustomEvent).detail);window.addEventListener('pm-browser-thread',update);return()=>window.removeEventListener('pm-browser-thread',update);},[]);
 useEffect(()=>{setToken(user&&scope?sessionStorage.getItem(storageKey)||'':'');setState({});setError('');},[user?.id,scope]);
 async function request(path:string,body?:unknown){const r=await fetch('/api/browser-bridge'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('pm-design-token'),'X-PM-Browser-Token':token},body:body?JSON.stringify(body):undefined});const x=await r.json();if(!r.ok){if(r.status===401&&path!=='/playwright'){setToken('');sessionStorage.removeItem(storageKey);setState({});}throw Error(x.error||'请求失败');}return x;}
 async function run(action:()=>Promise<unknown>){setError('');try{await action();}catch(e){setError((e as Error).message);}}
 useEffect(()=>{if(!token)return;let disposed=false;const poll=()=>request('/state').then(x=>{if(!disposed){setState(x);if(x.approval&&x.approval.decision===undefined)setOpen(true);}}).catch(e=>{if(!disposed)setError(e.message);});void poll();const timer=setInterval(poll,1000);return()=>{disposed=true;clearInterval(timer);};},[token,scope]);
 if(!user)return null;
 const connected=!!state.connected,busy=!!state.pending||!!state.chatBusy;
 const status=state.approval?'等待确认':state.connecting?'等待 Edge 授权':busy?'AI 正在操作':connected?'已连接':'未连接';
 const connect=()=>run(async()=>{const x=await request('/playwright',{scope});setToken(x.token);sessionStorage.setItem(storageKey,x.token);setState(x);});
 const disconnect=()=>run(async()=>{await request('/disconnect',{});setToken('');sessionStorage.removeItem(storageKey);setState({});});
 const approve=(allow:boolean)=>run(async()=>{await request('/approval',{id:state.approval.id,allow});setState((s:any)=>({...s,approval:undefined}));});
 return <><button className={`browser-assistant-launcher${connected?' is-connected':''}`} aria-expanded={open} aria-controls="browser-assistant-panel" onClick={()=>setOpen(!open)}><BrowserIcon/><span>网页助手</span>{connected&&<i/>}</button>{open&&<aside id="browser-assistant-panel" className="browser-assistant" role="dialog" aria-label="网页助手" onKeyDown={e=>{if(e.key==='Escape')setOpen(false);}}>
 <header className="browser-assistant-header"><div className="browser-assistant-brand"><span className="browser-assistant-mark"><BrowserIcon/></span><div><h2>网页助手</h2><p>通过 Playwright 官方扩展连接 Edge</p></div></div><button className="browser-assistant-close" aria-label="收起网页助手" onClick={()=>setOpen(false)}>×</button></header>
 <div className="browser-assistant-content"><section className="browser-assistant-connection"><div className="browser-assistant-section-heading"><h3>当前对话的网页连接</h3><span className={`browser-assistant-status${connected?' is-live':''}`} role="status"><i/>{status}</span></div>
 {!token?<><p className="browser-assistant-hint">{scope?'点击连接后，在 Edge 的 Playwright 授权页选择要操作的标签页。':'先打开需求对话，再连接网页。'}</p><button disabled={!scope} className="browser-assistant-button is-primary is-wide" onClick={connect}>连接 Edge 网页</button><p className="browser-assistant-footnote"><a href="https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm" target="_blank" rel="noreferrer">安装 Playwright 官方扩展</a></p></>:<><p className="browser-assistant-hint">{state.connecting?'请在 Edge 的 Playwright 页面中选择标签页并允许连接。':connected?'已绑定当前对话，直接在聊天框发送任务。':'连接未完成，可断开后重试。'}</p><button className="browser-assistant-button" onClick={disconnect}>断开并停止</button></>}
 </section>
 {connected&&<section className="browser-assistant-result"><h3>{state.page?.title||'已连接，可以开始聊天'}</h3>{state.page?.url&&<p className="browser-assistant-url">{state.page.url}</p>}<p className="browser-assistant-hint">例如：“分析当前网页的布局和样式，截图并给出优化建议。”</p><p className="browser-assistant-footnote">执行进度与结果显示在当前对话中。填写、选择和点击前会请求确认。</p></section>}
 {state.approval&&state.approval.decision===undefined&&<section className="browser-assistant-result" role="alert"><h3>确认 AI 网页操作</h3><p>{({click:'点击',input:'填写',select:'选择'} as Record<string,string>)[state.approval.action]}：{state.approval.label}</p>{state.approval.value!==undefined&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{state.approval.value}</pre>}<p>此操作可能修改网页数据或离开当前页面。</p><div className="browser-assistant-operation-actions"><button className="browser-assistant-button" onClick={()=>approve(false)}>拒绝操作</button><button className="browser-assistant-button is-primary" onClick={()=>approve(true)}>允许本次操作</button></div></section>}
 {(error||state.connectionError)&&<div className="browser-assistant-error" role="alert"><p>{error||state.connectionError}</p></div>}
 </div><footer className="browser-assistant-footer"><span className={connected?'is-live':''}><i/>{connected?'当前对话已授权':'等待标签页授权'}</span><span>在聊天中发送指令</span></footer></aside>}</>;
}
function BrowserIcon(){return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01M8 13l-2 2 2 2m8-4 2 2-2 2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
