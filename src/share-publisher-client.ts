import {getToken} from '../vendor/pm-design/apps/web/src/api';
export async function sharePublisherFetch(input:RequestInfo|URL,init:RequestInit={}):Promise<Response>{
 const target=new URL(String(input),location.href),method=String(init.method||'GET').toUpperCase();
 if(!['POST','DELETE'].includes(method))return fetch(input,init);
 const headers=new Headers(init.headers),token=getToken();
 return fetch('/api/auth/local-plugin-session/share-request',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({pathname:target.pathname,method,payload:typeof init.body==='string'?JSON.parse(init.body):undefined,authorization:headers.get('Authorization')}),signal:init.signal});
}
