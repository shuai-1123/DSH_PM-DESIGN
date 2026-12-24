import {createHash,createHmac} from 'node:crypto';
import type {OssConfig} from './ossTransport.js';
const encode=(s:string)=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
/** Tencent COS XML Authorization: https://cloud.tencent.com/document/product/436/7778 */
export function signCosRequest(config:OssConfig,key:string,method:string,date=new Date(),extraHeaders:Record<string,string>={},duration=300){
 if(key.startsWith('/')||/[\\\r\n]/.test(key)||key.split('/').some(part=>!part||part==='.'||part==='..'))throw new Error('无效的 COS 对象路径');
 const host=`${config.bucket}.cos.${config.region}.myqcloud.com`;
 const start=Math.floor(date.getTime()/1000),keyTime=`${start};${start+duration}`;
 const headers:Record<string,string>={'content-type':'application/octet-stream',...Object.fromEntries(Object.entries(extraHeaders).map(([k,v])=>[k.toLowerCase(),v])),host};
 const keys=Object.keys(headers).sort();
 const canonical=`${method.toLowerCase()}\n/${key}\n\n${keys.map(k=>`${encode(k).toLowerCase()}=${encode(headers[k])}`).join('&')}\n`;
 const stringToSign=`sha1\n${keyTime}\n${createHash('sha1').update(canonical).digest('hex')}\n`;
 const signKey=createHmac('sha1',config.accessKeySecret).update(keyTime).digest('hex');
 const signature=createHmac('sha1',signKey).update(stringToSign).digest('hex');
 headers.Authorization=`q-sign-algorithm=sha1&q-ak=${config.accessKeyId}&q-sign-time=${keyTime}&q-key-time=${keyTime}&q-header-list=${keys.join(';')}&q-url-param-list=&q-signature=${signature}`;
 return {url:`https://${host}/${key.split('/').map(encode).join('/')}`,headers,canonical,signature};
}
