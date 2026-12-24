import {expandAxureExportLayout} from './axureExportLayout';
import { activatePrototypeScope } from './impactScope';
import { collectAxureScenes, mergeAxureScenes, type AxureSceneInput } from './axureExportScenes';

export type EditableExportInput = { html: string; title: string; prd?: string; screenId?: string; overlayId?: string; mobile?: boolean };

export async function prepareEditableAxure(input: EditableExportInput, signal: AbortSignal, onProgress?: (stage: string) => void, onWarning?: (message: string) => void): Promise<string> {
  const scenes=collectAxureScenes(input);
  const results=[];
  for(let i=0;i<scenes.length;i++) {
    signal.throwIfAborted();
    const scene=scenes[i];
    const prefix = `转换 ${i+1}/${scenes.length} · ${scene.title}`;
    onProgress?.(prefix);
    try {
      const clipboard=await prepareSingleAxure(scene,signal,()=>onProgress?.(prefix),onWarning);
      results.push({title:scene.title,payload:JSON.parse(clipboard.slice(8))});
    } catch(error) {
      if(signal.aborted)throw error;
      throw new Error(`${scene.title}转换失败：${error instanceof Error?error.message:String(error)}`);
    }
  }
  let prd;
  if(input.prd?.trim()) {
    signal.throwIfAborted();
    onProgress?.('正在转换 PRD 文档…');
    const { buildAxurePrdHtml } = await import('./axurePrdExport');
    const html=buildAxurePrdHtml(input.prd);
    const clipboard=await prepareSingleAxure({html,title:'PRD 文档',exportWidth:760},signal,()=>onProgress?.('正在转换 PRD 文档…'),onWarning);
    prd={title:'PRD 文档',payload:JSON.parse(clipboard.slice(8))};
  }
  return '// axvg\n'+JSON.stringify(mergeAxureScenes(results,prd));
}

async function prepareSingleAxure(input: AxureSceneInput, signal: AbortSignal, onProgress?: (stage: string) => void, onWarning?: (message: string) => void): Promise<string> {
  if (!input.html.trim()) throw new Error('当前没有可复制的原型');
  const { default: converter } = await import('./vendor/axhub/editable/browser.js?raw');
  signal.throwIfAborted();
  const id = crypto.randomUUID();
  const width = input.exportWidth || (input.mobile ? 375 : 1280);
  const height = input.mobile ? 812 : 800;
  const frame = document.createElement('iframe');
  // Execute prototype scripts in an opaque origin, never in the application origin.
  frame.sandbox.add('allow-scripts');
  frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:${height}px;border:0;pointer-events:none;`;
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  const html = activatePrototypeScope(input.html, { screenId: input.screenId, parentScreenId: input.screenId, overlayId: input.overlayId, surfaceKind: input.overlayId ? 'modal' : 'screen' });
  const options = JSON.stringify({rootName: input.title, useCustomSize:true,targetWidth:width,targetHeight:height,preserveHierarchy:false,plainWidgets:true});
  const script = `${converter}\nwindow.addEventListener('DOMContentLoaded', async () => {
    const send = data => parent.postMessage({kind:'pm-editable-axure',id:${JSON.stringify(id)},...data}, '*');
    try {
      send({stage:'正在准备字体和图片…'});
      await Promise.race([document.fonts.ready, new Promise(r=>setTimeout(r,3000))]);
      await Promise.all(Array.from(document.images).map(img => img.complete ? null : new Promise(r => {img.addEventListener('load',r,{once:true});img.addEventListener('error',r,{once:true});setTimeout(r,5000);} )));
      await new Promise(r=>setTimeout(r,350));
      const triggerId = ${JSON.stringify(input.triggerId || '')};
      if (triggerId) {
        const trigger = document.querySelector('[data-pm-axure-trigger="'+triggerId+'"]');
        if (!trigger) throw new Error('未找到交互入口');
        // Block action requests in this disposable copy. Never submit actual data.
        const previousFetch=window.fetch; const previousOpen=XMLHttpRequest.prototype.open;
        window.fetch=()=>Promise.reject(new Error('导出副本不发送请求'));
        XMLHttpRequest.prototype.open=function(){throw new Error('导出副本不发送请求');};
        let actionError;
        const handleError=e=>{actionError=e.message;};window.addEventListener('error',handleError);
        try { trigger.click(); await new Promise(r=>setTimeout(r,100)); }
        finally {window.fetch=previousFetch;XMLHttpRequest.prototype.open=previousOpen;window.removeEventListener('error',handleError);}
        if(actionError)throw new Error('交互初始化失败：'+actionError);
      }
      // Expand only the export copy; retain all columns of horizontally scrolling tables.
      let exportWidth = ${width};
      for (const table of document.querySelectorAll('table')) {
        if (!table.getClientRects().length) continue;
        exportWidth = Math.max(exportWidth, table.getBoundingClientRect().left + table.scrollWidth + 32);
      }
      exportWidth = Math.min(16384, Math.ceil(exportWidth));
      send({resizeWidth:exportWidth});
      await new Promise(r=>setTimeout(r,100));
      const exportHeight = (${expandAxureExportLayout.toString()})(document);
      // Select background images must not become stretched image fills in Axure.
      // Supply a fixed-size built-in vector chevron on the isolated export copy.
      for (const select of document.querySelectorAll('select')) {
        if (!select.getClientRects().length || getComputedStyle(select).visibility === 'hidden') continue;
        const rect = select.getBoundingClientRect();
        select.style.setProperty('background-image','none','important');
        select.style.setProperty('appearance','none','important');
        const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 12 12');
        svg.setAttribute('width','12'); svg.setAttribute('height','12');
        svg.setAttribute('data-label','内置下拉箭头');
        svg.style.cssText = 'position:absolute;left:'+(rect.right+scrollX-26)+'px;top:'+(rect.top+scrollY+(rect.height-12)/2)+'px;width:12px;height:12px;pointer-events:none;';
        const path = document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('data-label','内置下拉箭头');
        path.setAttribute('d','M2.5 4.5 L6 8 L9.5 4.5');
        path.setAttribute('fill','none');path.setAttribute('stroke','#909399');
        path.setAttribute('stroke-width','1.4');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
        svg.appendChild(path);document.body.appendChild(svg);
      }
      send({stage:'正在转换页面元件…'});
      const payload = await PMEditableAxure.htmlToAxure(document.body, {...${options}, targetWidth:exportWidth, targetHeight:Math.max(${height},exportHeight), onProgress: stage => send({stage}), onWarning: warning => send({warning})});
      send({payload});
    } catch(error) {send({error: String(error?.message || error)});}
  }, {once:true});`;
  return new Promise<string>((resolve,reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const cleanup = () => { clearTimeout(timer); window.removeEventListener('message', receive); signal.removeEventListener('abort', abort); frame.remove(); };
    const abort = () => { cleanup(); reject(new DOMException('已取消转换','AbortError')); };
    const receive = (event: MessageEvent) => {
      if(event.source !== frame.contentWindow || event.data?.kind !== 'pm-editable-axure' || event.data?.id !== id) return;
      if(Number.isFinite(event.data.resizeWidth)) { frame.style.width = Math.max(width, Math.min(16384,event.data.resizeWidth)) + 'px'; return; }
      if(event.data.warning) { onWarning?.(String(event.data.warning)); return; }
      if(event.data.stage) { onProgress?.(String(event.data.stage)); return; }
      const {payload,error} = event.data;
      cleanup();
      if(error) reject(new Error(error));
      else if(!Array.isArray(payload?.scene?.items) || !payload.scene.items.length) reject(new Error('未生成可编辑元件'));
      else resolve('// axvg\n' + JSON.stringify(payload));
    };
    window.addEventListener('message',receive);
    signal.addEventListener('abort',abort,{once:true});
    timer = setTimeout(()=>{cleanup();reject(new Error('转换超时，请检查原型资源加载后重试'));},45000);
    frame.srcdoc = html + '<script>' + script.replace(/<\/script/gi,'<\\/script') + '</script>';
    document.body.appendChild(frame);
  });
}
