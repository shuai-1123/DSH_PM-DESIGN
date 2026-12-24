import {createCipheriv,createHash,randomBytes} from 'node:crypto';
export type MarkdownFile={name:string;content:string};
export function markdownFile(content:string):MarkdownFile {
 const title=content.match(/^#{1,6}\s+(.+)$/m)?.[1]||'PM Design 文档';
 return {name:(title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').replace(/\.+$/,'').slice(0,70)||'文档')+'.md',content};
}
export function fileBytes(file:MarkdownFile){const bytes=Buffer.from(file.content,'utf8');if(!bytes.length||bytes.length>2*1024*1024)throw new Error('Markdown 文件为空或超过 2 MB');return bytes;}
// Retain complete paragraphs while streaming, especially fenced code and tables.
export function markdownBoundary(text:string,final=false){
 let offset=0,last=0,fence='';
 for(const line of text.split(/(?<=\n)/)){offset+=line.length;const match=line.match(/^\s*(`{3,}|~{3,})/);if(match){if(!fence)fence=match[1];else if(match[1][0]===fence[0]&&match[1].length>=fence.length)fence='';}if(!fence&&/^\s*\n$/.test(line)&&offset<=1200)last=offset;}
 if(final&&text.length<=1200)return text.length;
 if(last)return last;
 // Large blocks remain intact in the attachment; text fallback keeps replies bounded.
 return text.length>6000||final?Math.min(1200,text.length):0;
}
export function readableMarkdown(text:string){return text.replace(/^\s*(`{3,}|~{3,})[^\n]*$/gm,'').replace(/`([^`\n]+)`/g,'$1').replace(/^#{1,6}\s+(.+)$/gm,'【$1】').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/!\[([^\]]*)\]\([^)]*\)/g,'[图片：$1]').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1（$2）').replace(/^\s*[-*]\s+/gm,'• ').replace(/^\|?[\s:|-]+\|\s*$/gm,'').replace(/^\|(.+)\|\s*$/gm,(_line,row)=>row.split('|').map((cell:string)=>cell.trim()).join(' ｜ '));}
// Chat clients render wide tables poorly; retain source unchanged in the attachment.
export function chatMarkdown(text:string){
 return text.replace(/<\/?artifact\b[^>]*>/gi,'').replace(/<!--[^]*?-->/g,'')
 .replace(/```mermaid\s*\n([^]*?)```/gi,(_all,source:string)=>{
  const labels=[...source.matchAll(/\b[A-Za-z][\w]*\s*\[([^\]\n]+)\]/g)].map(m=>m[1]);
  return '**流程节点**\n\n'+(labels.length?[...new Set(labels)].map(label=>'• '+label).join('\n'):'完整流程图见 Markdown 附件。')+'\n\n> 分支和连线保留在 .md 附件中。';
 })
 .replace(/(^\|[^\n]+\|[ \t]*\n\|[ :|\-]+\|[ \t]*\n(?:\|[^\n]*\|[ \t]*(?:\n|$))+)/gm,(table:string)=>{
  const rows=table.trim().split('\n').map(row=>row.trim().replace(/^\||\|$/g,'').split('|').map(cell=>cell.trim()));
  const headers=rows[0];return rows.slice(2).map((row,index)=>'**'+(index+1)+'. '+row[0]+'**'+row.slice(1).map((cell,i)=>cell?'\n'+headers[i+1]+'：'+cell:'').join('')).join('\n\n');
 }).replace(/^(#{1,6} .+)$/gm,'\n$1\n').replace(/\n{3,}/g,'\n\n').trim();
}
export function attachmentError(error:unknown){
 const value=error as any;const code=value?.response?.data?.code??value?.code;
 if(code===99991672)return '飞书应用缺少“上传图片和文件”权限（im:resource:upload）。请在飞书开放平台开通并发布应用版本，再发送 /导出 重发，无需重新生成。';
 return '附件发送失败'+(typeof code==='number'?'（错误码 '+code+'）':'')+'，正文已保留。可发送 /导出 重试；若持续失败，请检查渠道文件权限和网络。';
}
export function feishuPost(text:string){return {zh_cn:{title:'',content:[[{tag:'md',text:chatMarkdown(text)}]]}};}
export async function dingFile(file:MarkdownFile,appId:string,secret:string,target:{sender:string;conversation:string;privateChat:boolean;robotCode?:string},signal:AbortSignal){
 const json=async(url:string,init:RequestInit={})=>{const r=await fetch(url,{...init,redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(30000)])});const data=await r.json() as any;if(!r.ok||data.errcode||data.code)throw new Error('钉钉文件发送失败，请检查机器人文件发送权限');return data;};
 const bytes=fileBytes(file);
 const token=await json('https://oapi.dingtalk.com/gettoken?'+new URLSearchParams({appkey:appId,appsecret:secret}));
 if(!token.access_token)throw new Error('钉钉授权失败');
 const form=new FormData();form.append('media',new Blob([new Uint8Array(bytes)],{type:'application/octet-stream'}),file.name);
 const media=await json('https://oapi.dingtalk.com/media/upload?'+new URLSearchParams({access_token:token.access_token,type:'file'}),{method:'POST',body:form});
 if(!media.media_id)throw new Error('钉钉文件上传失败');
 const modern=await json('https://api.dingtalk.com/v1.0/oauth2/accessToken',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({appKey:appId,appSecret:secret})});
 if(!modern.accessToken)throw new Error('钉钉机器人授权失败');
 await json('https://api.dingtalk.com/v1.0/robot/'+(target.privateChat?'oToMessages/batchSend':'groupMessages/send'),{method:'POST',headers:{'Content-Type':'application/json','x-acs-dingtalk-access-token':modern.accessToken},body:JSON.stringify({robotCode:target.robotCode||appId,msgKey:'sampleFile',msgParam:JSON.stringify({mediaId:media.media_id,fileName:file.name,fileType:'md'}),...(target.privateChat?{userIds:[target.sender]}:{openConversationId:target.conversation})})});
}
export async function weixinFileItem(file:MarkdownFile,to:string,request:(path:string,body:unknown)=>Promise<any>,signal:AbortSignal){
 const bytes=fileBytes(file),key=randomBytes(16),filekey=randomBytes(16).toString('hex');
 const cipher=createCipheriv('aes-128-ecb',key,null);const encrypted=Buffer.concat([cipher.update(bytes),cipher.final()]);
 const result=await request('/ilink/bot/getuploadurl',{filekey,media_type:3,to_user_id:to,rawsize:bytes.length,rawfilemd5:createHash('md5').update(bytes).digest('hex'),filesize:encrypted.length,no_need_thumb:true,aeskey:key.toString('hex')});
 if(!result.upload_full_url&&!result.upload_param)throw new Error('微信未返回文件上传地址');
 const url=new URL(result.upload_full_url||'https://novac2c.cdn.weixin.qq.com/upload?'+new URLSearchParams({encrypted_query_param:result.upload_param,filekey}));
 if(url.protocol!=='https:'||url.username||url.password||url.port||!(url.hostname==='novac2c.cdn.weixin.qq.com'||url.hostname.endsWith('.cdn.weixin.qq.com')))throw new Error('微信文件上传地址无效');
 const uploaded=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(40000)]),headers:{'Content-Type':'application/octet-stream'},body:new Uint8Array(encrypted)});
 const param=uploaded.headers.get('x-encrypted-param');if(!uploaded.ok||!param)throw new Error('微信文件上传失败');
 return {type:4,file_item:{file_name:file.name,len:String(bytes.length),media:{encrypt_query_param:param,aes_key:Buffer.from(key.toString('hex')).toString('base64'),encrypt_type:1}}};
}

// Conservative payload budgets, including JSON escaping and presentation expansion.
export function singleMessageBody(output:string,platform:string){
 const budget=platform==='feishu'?24000:3500;
 const size=(value:string)=>Buffer.byteLength(JSON.stringify(platform==='feishu'?feishuPost(value):{text:platform==='weixin'?readableMarkdown(value):value}),'utf8');
 if(size(output)<=budget)return {text:output,shortened:false};
 const notice='\n\n正文较长，此处展示节选，完整内容请查看 .md 附件。';
 let prefix='';
 for(const char of output){if(size(prefix+char+notice)>budget)break;prefix+=char;}
 const boundary=prefix.lastIndexOf('\n\n');
 if(boundary>prefix.length/2)prefix=prefix.slice(0,boundary);
 return {text:prefix+notice,shortened:true};
}
