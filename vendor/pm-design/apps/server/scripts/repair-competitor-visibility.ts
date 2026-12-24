import fs from 'node:fs';
import assert from 'node:assert/strict';
import {repairInlineSurfaceVisibility} from '../src/prototypeInlineVisibility.js';
const base='http://127.0.0.1:7459';const token=process.env.PM_DESIGN_TOKEN;if(!token)throw Error('Missing local token');
const path='/api/projects/iPLye7JxgfqOSpSsyodeC';
async function request(s:string,body?:unknown){const r=await fetch(base+path+s,{method:body?'POST':'GET',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||String(r.status));return d;}
const {document:doc}=await request('/documents/prototype');
assert.ok(doc.content.includes('id="compDataModal"'));
// Limit the data repair to the three competitor open/close handlers.
const content=doc.content.replace(/onclick="[^"]*"/g,(attr:string)=>attr.includes("getElementById('compDataModal')")?repairInlineSurfaceVisibility(`<div id="compDataModal" class="modal"></div><div id="compDataModalOverlay" class="modal-overlay"></div><button ${attr}></button>`).match(/onclick="[^"]*"/)![0]:attr);
if(content===doc.content){console.log(JSON.stringify({revision:doc.revision,status:'Already repaired by read-time sanitation'}));process.exit(0);}
fs.writeFileSync('/tmp/competitor-visibility-backup.json',JSON.stringify(doc));
fs.writeFileSync('/tmp/competitor-visibility-plan.json',JSON.stringify({type:'prototype',content,revision:doc.revision}));
console.log(JSON.stringify({beforeRevision:doc.revision,delta:content.length-doc.content.length}));
if(process.argv.includes('--apply')){const out=await request('/documents/mutation',{writes:[{type:'prototype',content,revision:doc.revision}],reason:'repair_competitor_visibility'});console.log(JSON.stringify(out.documents.map((d:any)=>({type:d.type,revision:d.revision}))));}
