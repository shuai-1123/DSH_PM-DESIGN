import {lookup} from 'node:dns/promises';
import {request} from 'node:https';
import {isIP} from 'node:net';

export function publicTeamAddress(ip:string){if(isIP(ip)!==4)return false;const [a,b,c]=ip.split('.').map(Number);return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===2)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113);}
const fakeAddress=(ip:string)=>isIP(ip)===4&&/^198\.(18|19)\./.test(ip);
/** The resolver itself uses a pinned public IP and verified TLS. No credentials,
 * redirects or system DNS are involved in this Fake-IP-only fallback. */
async function encryptedLookup(host:string,signal?:AbortSignal):Promise<string[]> {
 const url=new URL('https://cloudflare-dns.com/dns-query');url.searchParams.set('name',host);url.searchParams.set('type','A');
 return new Promise((resolve,reject)=>{
  const req=request(url,{method:'GET',headers:{Accept:'application/dns-json'},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(6000)]):AbortSignal.timeout(6000),lookup:((_host:unknown,opts:any,cb:any)=>opts?.all?cb(null,[{address:'1.1.1.1',family:4}]):cb(null,'1.1.1.1',4)) as any},res=>{
   let size=0;const chunks:Buffer[]=[];
   res.on('data',chunk=>{size+=chunk.length;if(size>32768){req.destroy(new Error('DNS response too large'));return;}chunks.push(chunk);});res.on('error',reject);
   res.on('end',()=>{try{if(res.statusCode!==200)throw new Error('DNS response failed');const data=JSON.parse(Buffer.concat(chunks).toString());if(data.Status!==0)throw new Error('DNS lookup failed');resolve((data.Answer||[]).filter((a:any)=>a.type===1).map((a:any)=>String(a.data)));}catch(e){reject(e);}});
  });req.on('error',reject);req.end();
 });
}
export async function resolvePublicTeamAddress(host:string,signal?:AbortSignal,deps={lookup:async(host:string)=>(await lookup(host,{all:true,family:4})).map(a=>a.address),encryptedLookup}) {
 let addresses=await deps.lookup(host);
 if(addresses.length&&addresses.every(fakeAddress)){
  try{addresses=await deps.encryptedLookup(host,signal);}catch{throw new Error(`团队域名 ${host} 被代理解析为虚拟 IP，且无法取得真实公网地址；请关闭代理的 Fake-IP 模式或将该域名加入真实 DNS 解析规则`);}
 }
 if(!addresses.length||addresses.some(ip=>!publicTeamAddress(ip)))throw new Error(`团队域名 ${host} 未解析到公网地址，请检查服务器 DNS 配置；团队服务器需要公开可访问的 HTTPS 地址`);
 return addresses[0];
}
