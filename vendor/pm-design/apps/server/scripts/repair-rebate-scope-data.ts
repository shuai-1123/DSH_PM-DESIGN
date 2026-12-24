/** One-off revision-checked repair; writes only through the authenticated document API. */
import fs from 'node:fs';
import { listPrototypeSurfacesDeep, collectPrototypeSurfaceChoices } from '../src/prototypeSafety.ts';
const projectId='DRmxNgXy-z4G3o1mCy6Qf';
const base=process.env.PM_DESIGN_BASE_URL;
const token=process.env.PM_DESIGN_TOKEN;
if(!base||!token) throw Error('Missing configured PM Design connection');
async function request(path:string,body?:unknown){
 const r=await fetch(`${base}/api/projects/${projectId}${path}`,{method:body?'POST':'GET',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const d=await r.json();if(!r.ok)throw Error(d.error||String(r.status));return d;
}
async function main(){
 if(process.argv.includes('--apply')){
  const plan=JSON.parse(fs.readFileSync('/tmp/pm-rebate-scope-repair.json','utf8'));
  const saved=await request('/documents/mutation',{writes:plan.writes,reason:'repair_prototype_surface_scope_metadata'});
  console.log(JSON.stringify({saved:saved.documents?.map((d:any)=>({type:d.type,revision:d.revision}))}));
  const current=(await request('/documents/prototype')).document;
  console.log(JSON.stringify({newModal:collectPrototypeSurfaceChoices(current.content).find(c=>c.id==='newModal')}));return;
 }
 const [{document:prototype},{document:prd},bindingDoc]=await Promise.all([request('/documents/prototype'),request('/documents/prd'),request('/scope-bindings')]);
 const surfaces=listPrototypeSurfacesDeep(prototype.content);
 const bindings=bindingDoc.bindings;
 const changed:any[]=[];let html=prototype.content;
 for(const surface of [...surfaces].sort((a,b)=>b.start-a.start)){
  if(!surface.id || bindings.some((b:any)=>b.surfaceId===surface.id))continue;
  let ancestor=surface.parentScreenId;const seen=new Set<string>();let owner:any;
  while(ancestor&&!seen.has(ancestor)){seen.add(ancestor);owner=bindings.find((b:any)=>b.surfaceId===ancestor);if(owner)break;ancestor=surfaces.find(s=>s.id===ancestor)?.parentScreenId;}
  if(!owner||surface.scope===owner.title)continue;
  const opening=surface.html.match(/^<[^>]+>/)![0];
  const escaped=owner.title.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  const updated=/\bdata-scope\s*=/.test(opening)?opening.replace(/\bdata-scope\s*=\s*(["'])[\s\S]*?\1/,`data-scope="${escaped}"`):opening.replace(/>$/,` data-scope="${escaped}">`);
  html=html.slice(0,surface.start)+updated+html.slice(surface.start+opening.length);
  changed.push({id:surface.id,from:surface.scope,to:owner.title});
 }
 const corrected=prd.content.replace('| 进入新增测评单页面 / 表单 | 打开建单表单待填写 | 本原型未提供表单字段，以建单页为准 |','| 打开新增测评单弹窗（newModal） | 展示建单表单待填写 | 弹窗属于“测评管理”的原型修改范围，字段以现有弹窗为准 |');
 const writes=[{type:'prototype',content:html,revision:prototype.revision},{type:'prd',content:corrected,revision:prd.revision}].filter(d=>d.content!==(d.type==='prototype'?prototype.content:prd.content));
 fs.writeFileSync('/tmp/pm-rebate-scope-repair.json',JSON.stringify({writes}));
 fs.writeFileSync('/tmp/pm-rebate-scope-before.json',JSON.stringify({prototype,prd,bindingDoc}));
 console.log(JSON.stringify({projectId,changed,preview:writes.map(d=>({type:d.type,revision:d.revision,delta:d.content.length-(d.type==='prototype'?prototype.content.length:prd.content.length)}))},null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
