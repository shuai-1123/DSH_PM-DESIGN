import {readHtmlDocuments,writeHtmlDocuments} from '../../shared/prototypeHtmlDocuments';
import {useEffect,useState} from 'react';
/** Replace only image resource positions, never links, scripts or iframe URLs. */
export function rewriteSharePreviewImages(html:string,replace:(url:string)=>string):string {
 const documents=readHtmlDocuments(html);if(documents)return writeHtmlDocuments(documents.map(d=>({...d,html:rewriteSharePreviewImages(d.html,replace)})));
 return html.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/gi).map(part=>/^<script\b/i.test(part)?part:part.replace(/<(?:img|source|video)\b[^>]*>/gi,tag=>tag.replace(/(\b(?:src|poster)\s*=\s*)(["'])([^"']+)\2/gi,(_all,prefix,quote,url)=>`${prefix}${quote}${replace(url)}${quote}`))
  .replace(/url\(\s*(["']?)([^\s)'"<>]+)\1\s*\)/gi,(_all,quote,url)=>`url(${quote}${replace(url)}${quote})`)).join('');
}
export function shareImagePath(raw:string,token:string,origin:string):string|null {
 try{if(/\/(?:\.|%2e){1,2}(?:\/|[?#]|$)/i.test(raw))return null;const url=new URL(raw,origin);if(url.origin!==origin)return null;
  const prefix=`/api/share/${encodeURIComponent(token)}/attachments/`;
  if(!url.pathname.startsWith(prefix)||!/^[-A-Za-z0-9_]+(?:\/file)?$/.test(url.pathname.slice(prefix.length)))return null;
  return url.pathname;
 }catch{return null;}
}
export function useSharePreviewImages(html:string,token?:string):string {
 const [result,setResult]=useState({source:'',token:undefined as string|undefined,html:''});
 useEffect(()=>{
  if(!token)return;
  const controller=new AbortController(),urls=new Map<string,string>(),blobs:string[]=[];
  rewriteSharePreviewImages(html,url=>{const path=shareImagePath(url,token,location.origin);if(path)urls.set(path,'');return url;});
  if(!urls.size)return;
  const paths=[...urls.keys()];let cursor=0;
  async function worker(){while(cursor<paths.length&&!controller.signal.aborted){const path=paths[cursor++];try{
   const response=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:controller.signal});if(!response.ok||!/^image\//i.test(response.headers.get('content-type')||''))continue;
   if(Number(response.headers.get('content-length'))>20*1024*1024)continue;
   const blob=await response.blob();if(controller.signal.aborted||blob.size>20*1024*1024)continue;
   const url=URL.createObjectURL(blob);blobs.push(url);urls.set(path,url);
  }catch{/* Preserve the original resource URL on failure. */}}}
  void Promise.all(Array.from({length:Math.min(4,paths.length)},worker)).then(()=>{
   if(!controller.signal.aborted)setResult({source:html,token,html:rewriteSharePreviewImages(html,url=>{const path=shareImagePath(url,token,location.origin);return path&&urls.get(path)||url;})});
  });
  return ()=>{controller.abort();for(const blob of blobs)URL.revokeObjectURL(blob);};
 },[html,token]);
 return result.source===html&&result.token===token?result.html:html;
}
