import {signCosRequest} from './cosSigner.js';
import {createHash,createHmac} from 'node:crypto';
import {request as httpsRequest} from 'node:https';
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
export type OssConfig={provider?:'oss'|'cos';bucket:string;region:string;endpoint:string;prefix:string;accessKeyId:string;accessKeySecret:string};
export type OssTransport=(config:OssConfig,key:string,method:'PUT'|'GET'|'DELETE',body?:Buffer)=>Promise<Buffer>;
const invalid=(message:string):never=>{throw Object.assign(new Error(message),{status:400});};
export function validateOssConfig(input:any,previous?:OssConfig|null):OssConfig{
 if(!input||typeof input!=='object'||Array.isArray(input))invalid('对象存储配置无效');
 const provider=input.provider??'oss';
 if(!['oss','cos'].includes(provider))invalid('对象存储类型无效');
 const cos=provider==='cos';
 const bucket=String(input.bucket||'').trim(),region=String(input.region||'').trim();
 if(cos&&!/^[a-z0-9][a-z0-9-]{0,49}-[0-9]{5,20}$/.test(bucket))invalid('COS Bucket 需包含 APPID 后缀，例如 examplebucket-1250000000');
 if(!cos&&!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket))invalid('Bucket 应为 3–63 位小写字母、数字或短横线，不含域名');
 if(!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(region)||region.length>64)invalid(cos?'Region 格式无效，例如 ap-guangzhou':'Region 格式无效，例如 cn-hangzhou');
 const expected=cos?`https://${bucket}.cos.${region}.myqcloud.com`:`https://oss-${region}.aliyuncs.com`;
 const endpoint=String(input.endpoint||expected).trim().replace(/\/$/,'');
 if(endpoint!==expected)invalid(cos?'请填写与 Bucket、Region 一致的腾讯云 COS HTTPS 域名，例如 https://examplebucket-1250000000.cos.ap-guangzhou.myqcloud.com':'请填写与 Region 一致的阿里云 OSS 公网 Endpoint，不含 Bucket');
 const prefix=String(input.prefix??'pm-design').trim().replace(/^\/+|\/+$/g,'');
 if(!prefix||prefix.length>200||!/^[A-Za-z0-9/_-]+$/.test(prefix)||prefix.split('/').some((part:string)=>!part||part==='.'||part==='..'))invalid('目录前缀只能包含字母、数字、短横线、下划线和单个斜杠');
 const accessKeyId=String(input.accessKeyId||'').trim();
 if(!/^[A-Za-z0-9]{8,128}$/.test(accessKeyId))invalid(cos?'SecretId 格式无效':'AccessKey ID 格式无效');
 const sameIdentity=previous&&(previous.provider??'oss')===provider&&previous.bucket===bucket&&previous.region===region&&previous.accessKeyId===accessKeyId;
 const accessKeySecret=String(input.accessKeySecret||'').trim()||(sameIdentity?previous!.accessKeySecret:'');
 if(!accessKeySecret||accessKeySecret.length>256||/[\r\n]/.test(accessKeySecret))invalid(cos?'请填写 SecretKey；更换存储类型、Bucket、Region 或 SecretId 时需重新填写':'请填写 AccessKey Secret；更换存储类型、Bucket、Region 或 AccessKey ID 时需重新填写');
 return {provider,bucket,region,endpoint,prefix,accessKeyId,accessKeySecret};
}
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const hmac=(key:string|Buffer,s:string)=>createHmac('sha256',key).update(s).digest();
const encode=(s:string)=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
/** OSS V4 uses /bucket/key as its canonical URI, even for virtual-host requests. */
export function signOssRequest(config:OssConfig,key:string,method:string,date=new Date(),extraHeaders:Record<string,string>={}){
 if(key.startsWith('/')||key.split('/').some(part=>!part||part==='.'||part==='..'))throw new Error('无效的 OSS 对象路径');
 const stamp=date.toISOString().replace(/[:-]|\.\d{3}/g,''),day=stamp.slice(0,8),scope=`${day}/${config.region}/oss/aliyun_v4_request`;
 const headers:Record<string,string>={'content-type':'application/octet-stream',...extraHeaders,'x-oss-date':stamp,'x-oss-content-sha256':'UNSIGNED-PAYLOAD'};
 const additional=Object.keys(headers).filter(k=>!['content-type','content-md5'].includes(k)&&!k.startsWith('x-oss-')).sort().join(';');
 const canonicalHeaders=Object.keys(headers).sort().map(k=>`${k.toLowerCase()}:${headers[k].trim()}\n`).join('');
 const canonical=[method,'/'+[config.bucket,...key.split('/')].map(encode).join('/'),'',canonicalHeaders,additional,'UNSIGNED-PAYLOAD'].join('\n');
 const signingKey=hmac(hmac(hmac(hmac('aliyun_v4'+config.accessKeySecret,day),config.region),'oss'),'aliyun_v4_request');
 const signature=hmac(signingKey,['OSS4-HMAC-SHA256',stamp,scope,hash(canonical)].join('\n')).toString('hex');
 headers.Authorization=`OSS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, ${additional?'AdditionalHeaders='+additional+', ':''}Signature=${signature}`;
 return {url:`https://${config.bucket}.oss-${config.region}.aliyuncs.com/${key.split('/').map(encode).join('/')}`,headers,canonical,signature};
}
function publicIPv4(address:string){const [a,b,c]=address.split('.').map(Number);return a>0&&a<224&&a!==10&&a!==127&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===168||b===0||b===2))&&!(a===100&&b>=64&&b<=127)&&!(a===198&&(b===18||b===19||b===51&&c===100))&&!(a===203&&b===0&&c===113);}
/** COS VPC smart DNS uses this documented VIP. Permit it only for the validated
 * standard COS bucket hostname; keep TLS verification, DNS pinning and no redirects.
 * https://cloud.tencent.com/document/product/436/31315
 */
export function objectStorageAddressAllowed(config: OssConfig, hostname: string, address: string): boolean {
 validateOssConfig(config);
 const cos=config.provider==='cos';
 const expected=cos?`${config.bucket}.cos.${config.region}.myqcloud.com`:`${config.bucket}.oss-${config.region}.aliyuncs.com`;
 if(hostname!==expected || isIP(address)!==4)return false;
 return publicIPv4(address) || cos && address==='169.254.0.47';
}
/** Keep public failure details and an HTTP status; never expose response bodies or credentials. */
export function objectStorageRequestError(provider: 'oss' | 'cos', status?: number, dns = false) {
 const label=provider==='cos'?'COS':'OSS';
 const message=dns?`${label} 域名解析失败，请检查 Bucket、Region 和服务器 DNS`:
  status===403?`${label} 拒绝访问，请检查访问密钥和 Bucket 读写删除权限`:
  status===404?`${label} Bucket 或对象不存在，请检查 Bucket 和 Region`:
  status?`${label} 请求失败（HTTP ${status}），请检查存储配置和服务状态`:
  `${label} 网络请求失败，请检查团队服务器出站网络和 Bucket 区域`;
 return Object.assign(new Error(message),{status: status && status>=400 && status<=599 ? status : 502});
}
export const ossRequest:OssTransport=async(config,key,method,body)=>{
 // Whitelist before DNS; pin the approved address while retaining TLS hostname validation.
 validateOssConfig(config);
 const label=config.provider==='cos'?'COS':'OSS';
 const signed=(config.provider==='cos'?signCosRequest:signOssRequest)(config,key,method),target=new URL(signed.url);
 let addresses: Array<{address:string;family:number}>;
 try {addresses=await lookup(target.hostname,{all:true,family:4});}
 catch {throw objectStorageRequestError(config.provider||'oss',undefined,true);}
 if(!addresses.length||addresses.some(a=>!objectStorageAddressAllowed(config,target.hostname,a.address)))throw Object.assign(new Error(`${label} Endpoint 解析到不允许访问的地址，请检查 DNS 或联系管理员`),{status:502});
 const address=addresses[0].address;
 for(let attempt=0;attempt<2;attempt++){
  try{return await new Promise<Buffer>((resolve,reject)=>{
   const request=httpsRequest(target,{method,headers:{...signed.headers,...(body?{'content-length':String(body.length)}:{})},signal:AbortSignal.timeout(15000),lookup:((_host:unknown,opts:any,callback:any)=>opts?.all?callback(null,[{address,family:4}]):callback(null,address,4)) as any},response=>{
    const status=response.statusCode||0;
    if(status<200||status>=300){response.resume();reject(Object.assign(new Error(status===403?`${label} 拒绝访问，请检查访问密钥和 Bucket 读写删除权限`:status===404?`${label} Bucket 或对象不存在，请检查配置`:`${label} 请求失败（HTTP ${status}）`),{status,retryable:[408,429,500,502,503,504].includes(status)}));return;}
    const chunks:Buffer[]=[];let size=0;
    response.on('data',chunk=>{size+=chunk.length;if(size>64*1024*1024){request.destroy(new Error(`${label} 响应超过 64 MB`));return;}chunks.push(chunk);});
    response.on('error',reject);response.on('end',()=>resolve(Buffer.concat(chunks)));
   });request.on('error',reject);request.end(method==='PUT'?body:undefined);
  });}catch(error){const e=error as any;if(method==='DELETE'&&e.status===404)return Buffer.alloc(0);if(attempt===1||e.status&&!e.retryable)throw objectStorageRequestError(config.provider||'oss',e.status);await new Promise(resolve=>setTimeout(resolve,200));}
 }
 throw objectStorageRequestError(config.provider||'oss');
};
