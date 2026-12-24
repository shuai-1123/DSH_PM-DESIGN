import fs from 'node:fs';
import {parse,serialize} from 'parse5';
const base='http://127.0.0.1:7459',id='Fb6T8KrY3LF-ivw8V_sTc';
let headers:Record<string,string>={},document:{content:string;revision:number};
if(process.argv.includes('--offline'))document={content:fs.readFileSync('/tmp/pm-order123.html','utf8'),revision:2};
else{
const session=await fetch(base+'/api/auth/local-plugin-session',{headers:{'X-PM-Design-Plugin':'agent-plugin'}});if(!session.ok)throw new Error('Plugin session unavailable '+session.status);
const {token}=await session.json();
headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
const res=await fetch(base+'/api/projects/'+id+'/documents/prototype',{headers});if(!res.ok)throw new Error('Read failed '+res.status);
document=(await res.json()).document;
}
fs.writeFileSync('/tmp/pm-order123-before-repair.html',document.content);
const root:any=parse(document.content);
const ids=new Set(['productPlaceholder','customerPlaceholder','dashboardPlaceholder','settingPlaceholder']);
function attr(n:any,k:string){return n.attrs?.find((a:any)=>a.name===k)?.value;}
function walk(n:any){if(n.childNodes){n.childNodes=n.childNodes.filter((child:any)=>!ids.has(attr(child,'id'))&&!ids.has(attr(child,'data-screen')));n.childNodes.forEach(walk);}}
walk(root);
let html=serialize(root).replace("orderList:'orderList',productPlaceholder:'product',customerPlaceholder:'customer',dashboardPlaceholder:'dashboard',settingPlaceholder:'setting'","orderList:'orderList',orderDetail:'orderList'");
fs.writeFileSync('/tmp/pm-order123-repaired.html',html);
console.log(JSON.stringify({revision:document.revision,removedPlaceholderPages:4,kept:['订单列表','订单详情','新建/编辑订单','发起退款']}));
if(process.argv.includes('--save')&&!process.argv.includes('--offline')){
 const saved=await fetch(base+'/api/projects/'+id+'/documents/prototype',{method:'PUT',headers,body:JSON.stringify({content:html,revision:document.revision})});
 const data=await saved.json();if(!saved.ok)throw new Error(data.error||'Save failed');
 console.log(JSON.stringify({saved:true,revision:data.document?.revision}));
}
