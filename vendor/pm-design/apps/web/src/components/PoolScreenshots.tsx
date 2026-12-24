import {useEffect,useRef,useState} from 'react';
import {MAX_POOL_SCREENSHOTS,MAX_POOL_SCREENSHOT_BYTES,type PoolScreenshot} from '../../../shared/requirementPoolScreenshots';
import './PoolScreenshots.css';
function ScreenshotPreview({image,onClose}:{image:PoolScreenshot;onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);const [zoom,setZoom]=useState(false);
 useEffect(()=>{ref.current?.showModal();},[]);
 return <dialog ref={ref} className="pool-image-preview" aria-label="需求截图预览" onCancel={e=>{e.preventDefault();e.stopPropagation();onClose();}}>
 <header><strong>{image.name}</strong><div><button type="button" className="btn" onClick={()=>setZoom(!zoom)}>{zoom?'适应窗口':'原始尺寸'}</button><button type="button" className="btn" onClick={onClose}>关闭</button></div></header>
 <div className={`pool-image-canvas${zoom?' is-zoomed':''}`}><img src={image.dataUrl} alt={image.name}/></div>
 </dialog>;
}
export function PoolScreenshots({images,onChange,disabled,onReading}:{images:PoolScreenshot[];onChange:(images:PoolScreenshot[])=>void;disabled:boolean;onReading:(reading:boolean)=>void}){
 const input=useRef<HTMLInputElement>(null),mounted=useRef(true),readingRef=useRef(false);
 const [reading,setReading]=useState(false),[error,setError]=useState(''),[preview,setPreview]=useState<PoolScreenshot|null>(null),[dragging,setDragging]=useState(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 async function add(files:File[]){
  if(disabled||readingRef.current||!files.length)return;
  setError('');if(files.length+images.length>MAX_POOL_SCREENSHOTS){setError('最多上传 6 张截图');return;}
  readingRef.current=true;setReading(true);onReading(true);
  try{
   const additions:PoolScreenshot[]=[];
   for(const file of files){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('仅支持 PNG、JPG、WebP 图片');
    if(file.size>MAX_POOL_SCREENSHOT_BYTES)throw new Error('单张截图不能超过 2MB');
    const dataUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('图片读取失败，请重试'));reader.readAsDataURL(file);});
    await new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(new Error('无法读取图片，请重新选择截图'));image.src=dataUrl;});
    additions.push({name:(file.name||`截图-${images.length+additions.length+1}.png`).slice(0,200),dataUrl});
   }
   if(mounted.current)onChange([...images,...additions]);
  }catch(e){if(mounted.current)setError(e instanceof Error?e.message:'图片读取失败');}
  finally{readingRef.current=false;if(mounted.current){setReading(false);onReading(false);}}
 }
 return <section className="pool-screenshots pool-wide" aria-label="需求截图">
 <div className="pool-screenshots-title"><span>需求截图（选填）</span><small>{images.length} / 6</small></div>
 <div className={`pool-screenshot-drop${dragging?' is-dragging':''}`} tabIndex={disabled?-1:0} aria-label="截图上传区域，可粘贴或拖入图片" onPaste={e=>{const files=Array.from(e.clipboardData.files);if(files.length){e.preventDefault();void add(files);}}} onDragOver={e=>{e.preventDefault();if(!disabled)setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);void add(Array.from(e.dataTransfer.files));}}>
 <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden disabled={disabled||reading} onChange={e=>{void add(Array.from(e.target.files||[]));e.target.value='';}}/>
 <button type="button" className="btn" disabled={disabled||reading||images.length>=6} onClick={()=>input.current?.click()}>{reading?'正在读取图片…':'＋ 上传截图'}</button><p>点击此区域后粘贴截图，或拖入图片</p><small>PNG、JPG、WebP · 单张不超过 2MB · 保存需求后生效</small>
 </div>
 {error?<p className="pool-error" role="alert">{error}</p>:null}
 {images.length?<div className="pool-screenshot-grid">{images.map((image,index)=><div className="pool-screenshot-tile" key={index}><button type="button" className="pool-screenshot-open" onClick={()=>setPreview(image)} aria-label={`放大查看截图 ${index+1}：${image.name}`}><img src={image.dataUrl} alt={image.name}/><span>{image.name}</span></button><button type="button" className="pool-screenshot-remove" aria-label={`移除截图 ${index+1}`} disabled={disabled||reading} onClick={()=>onChange(images.filter((_,i)=>i!==index))}>×</button></div>)}</div>:null}
 {preview?<ScreenshotPreview image={preview} onClose={()=>setPreview(null)}/>:null}
 </section>;
}
