import { useEffect, useRef, useState } from 'react';
import { prepareEditableAxure, type EditableExportInput } from '../axureEditableExport';

export function AxureEditableExportDialog({ onClose, ...input }: EditableExportInput & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [payload,setPayload] = useState('');
  const [stage,setStage] = useState('正在加载原型…');
  const [error,setError] = useState('');
  const [copied,setCopied] = useState(false);
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{ref.current?.showModal();},[]);
  useEffect(()=>{
    const controller = new AbortController();
    setPayload(''); setError(''); setCopied(false); setStage('正在加载原型…');
    prepareEditableAxure(input,controller.signal, value => { if(!controller.signal.aborted)setStage(value); }).then(text=>{if(!controller.signal.aborted)setPayload(text);}).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error ? e.message : '转换失败');});
    return ()=>controller.abort();
  },[input.html,input.prd,input.title,input.screenId,input.overlayId,input.mobile,attempt]);
  async function copy() {
    try { await navigator.clipboard.writeText(payload); setCopied(true); setError(''); }
    catch { setError('无法写入剪贴板，请允许剪贴板访问后再次点击复制'); }
  }
  return <dialog ref={ref} className="share-dialog panel figma-export-dialog axure-export-dialog" aria-labelledby="axure-editable-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <div className="share-dialog-head"><h2 id="axure-editable-title">复制到 Axure</h2><button className="btn btn-ghost" onClick={onClose}>关闭</button></div>
    <div className="share-dialog-body">
      {!payload && !error ? <div className="axure-converting" aria-hidden="true">
        <svg viewBox="0 0 320 130" fill="none">
          <rect x="20" y="22" width="100" height="86" rx="12" fill="#fff" stroke="#c8d7f5"/>
          <path d="M35 42h40M35 54h68M35 66h53" stroke="#b7c8e7" strokeWidth="5" strokeLinecap="round"/>
          <rect x="35" y="80" width="26" height="14" rx="4" fill="#dbe8ff"/>
          <path d="M132 65h55m-9-8 9 8-9 8" stroke="#739ef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <circle className="axure-transfer-dot" cx="138" cy="65" r="4" fill="#437fee"/>
          <g className="axure-result-pieces"><rect x="204" y="22" width="96" height="24" rx="6" fill="#dce8ff" stroke="#90b1f2"/>
          <rect x="204" y="56" width="42" height="52" rx="6" fill="#fff" stroke="#90b1f2"/>
          <rect x="256" y="56" width="44" height="22" rx="6" fill="#437fee"/>
          <rect x="256" y="88" width="44" height="20" rx="6" fill="#fff" stroke="#90b1f2"/></g>
          <path className="axure-scan-line" d="M28 35h84" stroke="#437fee" strokeWidth="2"/>
        </svg>
      </div> : null}
      {payload ? <div className="axure-success" role="status" aria-label={copied ? '已复制，可以到 Axure 粘贴' : '转换成功'}>
        <svg viewBox="0 0 320 170" fill="none" role="img" aria-label="转换成功">
          <circle cx="160" cy="85" r="70" fill="#eaf7f1"/>
          <rect x="101" y="37" width="94" height="103" rx="12" fill="white" stroke="#c5e4d5"/>
          <path d="M119 59h42M119 73h56M119 87h35" stroke="#c4ddcf" strokeWidth="5" strokeLinecap="round"/>
          <rect x="119" y="103" width="28" height="19" rx="4" fill="#e3f1ea"/>
          <circle className="axure-success-badge" cx="197" cy="112" r="29" fill="#31ad78" stroke="white" strokeWidth="5"/>
          <path className="axure-success-check" d="m184 112 9 9 17-19" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M76 65v10m-5-5h10M238 57v10m-5-5h10" stroke="#80c9a8" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="242" cy="123" r="4" fill="#9cd8bc"/><circle cx="81" cy="120" r="3" fill="#9cd8bc"/>
        </svg>
      </div> : !error ? <div className="axure-conversion-status" role="status" aria-live="polite"><span className="axure-status-spinner" aria-hidden="true"/><span>{stage.split('：')[0].replace(/…$/, '')}</span><span className="axure-status-dots" aria-hidden="true">•••</span></div> : null}
      {error ? <p role="alert" className="error">{error}</p> : null}
    </div>
    <div className="axure-export-actions"><button className="btn btn-ghost" onClick={()=>setAttempt(a=>a+1)} disabled={!payload&&!error}>重新转换</button><div className="axure-export-copy"><button className="btn btn-primary" disabled={!payload} onClick={()=>void copy()}>{copied?'已复制 · 再次复制':'复制到 Axure'}</button></div></div>
  </dialog>;
}
