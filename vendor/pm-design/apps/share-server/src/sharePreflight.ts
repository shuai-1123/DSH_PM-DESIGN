import {Script} from 'node:vm';
type Attachment={filename:string;mime:string;contentBase64:string;assetKey?:string};
export function sharePublicationError(payload:{documents:{requirements:{content:string};prd:{content:string};prototype:{content:string}};scopes?:unknown;attachments?:Record<string,Attachment>},readAsset?:(key:string)=>Buffer|undefined):string|null {
 const text=JSON.stringify([payload.documents,payload.scopes]),attachments=payload.attachments||{};
 const references=[...text.matchAll(/\/api\/(?:projects|share)\/[^/"\s]+\/attachments\/([A-Za-z0-9_-]+)(?:\/file)?/g)].map(m=>m[1]);
 const missing=[...new Set(references)].filter(id=>!attachments[id]?.contentBase64&&!attachments[id]?.assetKey);
 if(missing.length)return '发布已阻止：缺少引用附件 '+missing.join('、');
 const html=payload.documents.prototype.content;
 if(/(?:src|href)\s*=\s*["']blob:|\]\(blob:/i.test(html+'\n'+payload.documents.prd.content+'\n'+payload.documents.requirements.content))return '发布已阻止：包含无法跨设备访问的临时 blob 图片地址';
 let index=0;for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  index++;if(/\bsrc\s*=|type\s*=\s*["'](?:module|application\/(?:ld\+)?json)/i.test(match[1])||!match[2].trim())continue;
  try{new Script(match[2]);}catch(error){return `发布已阻止：原型第 ${index} 个脚本语法错误：${error instanceof Error?error.message:String(error)}`;}
 }
 for(const [id,attachment] of Object.entries(attachments)){
  if(!/svg/i.test(attachment.mime)&&! /\.svg$/i.test(attachment.filename))continue;
  const bytes=attachment.assetKey?readAsset?.(attachment.assetKey):Buffer.from(attachment.contentBase64,'base64');const svg=bytes?.toString('utf8')||'';
  if(/<script\b|<foreignObject\b|\bon[a-z]+\s*=|javascript\s*:/i.test(svg))return `发布已阻止：SVG 附件 ${id} 含可执行内容，请改为安全 SVG 或图片`;
 }
 return null;
}
