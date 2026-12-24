import {capturePrototypeDocument} from './prototypeScreenshotCapture';
import {requestPrototypeFrame} from './prototypeFrameRpc';
export {getPrototypeScreenshotTarget} from './prototypeScreenshotCapture';
export async function downloadPrototypeLongScreenshot(frame:HTMLIFrameElement,filename:string){
 const snapshot=await requestPrototypeFrame(frame,'screenshot') as {html:string;width:number;height:number};
 if(typeof snapshot.html!=='string'||snapshot.html.length>15000000)throw new Error('截图内容无效');
 const parsed=new DOMParser().parseFromString(snapshot.html,'text/html');
 parsed.querySelectorAll('script,iframe,object,embed,base,meta[http-equiv]').forEach(el=>el.remove());
 parsed.querySelectorAll('*').forEach(el=>{for(const attr of Array.from(el.attributes)){if(/^on/i.test(attr.name)||attr.name==='srcdoc'||/^\s*javascript:/i.test(attr.value))el.removeAttribute(attr.name);}});
 const mirror=document.createElement('iframe');
 // Inert same-origin capture document: scripts are NEVER permitted here.
 mirror.setAttribute('sandbox','allow-same-origin');
 mirror.style.cssText=`position:fixed;left:-20000px;top:0;width:${Math.max(1,Math.min(4096,snapshot.width))}px;height:${Math.max(1,Math.min(30000,snapshot.height))}px;border:0;pointer-events:none`;
 document.body.appendChild(mirror);
 let result:{dataUrl:string;width:number;height:number};
 try {
  const doc=mirror.contentDocument!;doc.open();doc.write('<!doctype html>'+parsed.documentElement.outerHTML);doc.close();
  await new Promise(resolve=>setTimeout(resolve,100));
  result=await capturePrototypeDocument(doc);
 }finally{mirror.remove();}
 if(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(result.dataUrl))throw new Error('截图返回内容无效');
 const link=document.createElement('a');link.href=result.dataUrl;link.download=`${filename.replace(/[\\/:*?"<>|]/g,'-')}-长截图.png`;
 document.body.appendChild(link);link.click();link.remove();return {width:result.width,height:result.height};
}
