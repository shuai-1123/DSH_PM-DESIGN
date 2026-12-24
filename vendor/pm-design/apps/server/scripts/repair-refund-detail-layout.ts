import fs from 'node:fs';
import assert from 'node:assert/strict';
const base=process.env.PM_DESIGN_BASE_URL||'http://127.0.0.1:7459';
const token=process.env.PM_DESIGN_TOKEN;if(!token)throw Error('Missing token');
const path='/api/projects/DRmxNgXy-z4G3o1mCy6Qf';
async function req(s:string,body?:unknown){const r=await fetch(base+path+s,{method:body?'POST':'GET',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||String(r.status));return d;}
async function main(){
 if(process.argv.includes('--apply')){const plan=JSON.parse(fs.readFileSync('/tmp/pm-refund-layout-plan.json','utf8'));const out=await req('/documents/mutation',{writes:[plan],reason:'repair_refund_detail_layout'});console.log(JSON.stringify(out.documents.map((d:any)=>({type:d.type,revision:d.revision}))));return;}
 const {document:doc}=await req('/documents/prototype');let changed=0;
 const html=doc.content.replace(/<div\b[^>]*\bid="refundDetailModal"[^>]*>/g,(tag:string)=>{
  changed++;
  return tag.replace(/style="([^"]*)"/,(_m:string,style:string)=>`style="${style}flex-direction:column;align-items:stretch;"`);
 });
 assert.equal(changed,1,'Expected one refund detail modal');
 fs.writeFileSync('/tmp/pm-refund-layout-before.json',JSON.stringify(doc));
 fs.writeFileSync('/tmp/pm-refund-layout-plan.json',JSON.stringify({type:'prototype',content:html,revision:doc.revision}));
 console.log(JSON.stringify({revision:doc.revision,changedHandlers:changed,delta:html.length-doc.content.length}));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
