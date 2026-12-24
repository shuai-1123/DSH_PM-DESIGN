import fs from 'node:fs';
import assert from 'node:assert/strict';
const base=process.env.PM_DESIGN_BASE_URL||'http://127.0.0.1:7459';
const token=process.env.PM_DESIGN_TOKEN;if(!token)throw Error('Missing token');
const path='/api/projects/DRmxNgXy-z4G3o1mCy6Qf';
async function req(s:string,body?:unknown){const r=await fetch(base+path+s,{method:body?'POST':'GET',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||String(r.status));return d;}
async function main(){
 if(process.argv.includes('--apply')){const plan=JSON.parse(fs.readFileSync('/tmp/pm-refund-detail-plan.json','utf8'));const out=await req('/documents/mutation',{writes:[plan],reason:'repair_refund_detail_visibility'});console.log(JSON.stringify(out.documents.map((d:any)=>({type:d.type,revision:d.revision}))));return;}
 const {document:doc}=await req('/documents/prototype');let changed=0;
 const html=doc.content.replace(/onclick="([^"]*)"/g,(whole:string,handler:string)=>{
  if(!handler.includes("getElementById('refundDetailModal')"))return whole;
  let next=handler.replace(/((?:document|d)\.getElementById\('refundDetail(?:Modal|Overlay)'\))\.style\.display='(block|none)';/g,(_m:string,node:string,display:string)=>`${node}.classList.${display==='block'?'add':'remove'}('show');${node}.style.display='${display}';`);
  if(next===handler)return whole;changed++;
  return `onclick="${next}"`;
 });
 assert.equal(changed,5,'Expected two opening and three closing handlers');
 fs.writeFileSync('/tmp/pm-refund-detail-before.json',JSON.stringify(doc));
 fs.writeFileSync('/tmp/pm-refund-detail-plan.json',JSON.stringify({type:'prototype',content:html,revision:doc.revision}));
 console.log(JSON.stringify({revision:doc.revision,changedHandlers:changed,delta:html.length-doc.content.length}));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
