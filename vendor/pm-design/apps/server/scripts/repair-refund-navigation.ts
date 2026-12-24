import fs from 'node:fs';
import assert from 'node:assert/strict';
import { listPrototypeSurfacesDeep, mergePrototypeByAllowedScopes } from '../src/prototypeSafety.js';
const base = process.env.PM_DESIGN_BASE_URL || 'http://127.0.0.1:7459';
const token = process.env.PM_DESIGN_TOKEN;
if (!token) throw Error('Missing PM Design token');
const path = '/api/projects/DRmxNgXy-z4G3o1mCy6Qf';
async function req(suffix:string, body?:unknown) {
 const r = await fetch(base+path+suffix,{method:body?'POST':'GET',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const d=await r.json(); if(!r.ok) throw Error(d.error||String(r.status));return d;
}
async function main(){
 if(process.argv.includes('--apply')){
  const plan=JSON.parse(fs.readFileSync('/tmp/pm-refund-navigation-plan.json','utf8'));
  const result=await req('/documents/mutation',{writes:[plan.write],reason:'restore_refund_page_navigation'});
  console.log(JSON.stringify(result.documents.map((d:any)=>({type:d.type,revision:d.revision}))));return;
 }
 const {document:doc}=await req('/documents/prototype');
 const surfaces=listPrototypeSurfacesDeep(doc.content);
 const source=surfaces.find(s=>s.id==='assessmentList')!;
 const target=surfaces.find(s=>s.id==='refundAdmin')!;
 assert.ok(source&&target);
 assert.ok(!target.html.includes('class="sidebar"'),'Already contains navigation');
 const clean=(s:string)=>s.replace(/\sdata-pm-node-id="[^"]*"/g,'');
 const aside=clean(source.html.match(/<aside\b[\s\S]*?<\/aside>/)![0]).replace('menu-item active','menu-item').replace('</nav>','<div class="menu-item active" onclick="showScreen(\'refundAdmin\')">返款管理</div></nav>');
 const header=clean(source.html.match(/<header\b[\s\S]*?<\/header>/)![0]).replace('测评管理 / <b>测评列表</b>','测评管理 / <b>返款管理</b>');
 const end=target.html.lastIndexOf('</section>');
 const openEnd=target.html.indexOf('>');
 const inner=target.html.slice(openEnd+1,end);
 const updated=target.html.slice(0,openEnd).replace(/\sstyle="[^"]*"/,'')+' style="padding:0">'+`<div class="app">${aside}<div class="main">${header}<div class="content">${inner}</div></div></div>`+target.html.slice(end);
 const merged=mergePrototypeByAllowedScopes(doc.content,updated,['返款管理'],{targetSurfaceIds:['refundAdmin'],allowPageChromeAddition:true});
 assert.ok(merged.ok,merged.reason);
 const actual=listPrototypeSurfacesDeep(merged.html).find(s=>s.id==='refundAdmin')!;
 assert.ok(actual.html.includes(inner),'Original page content preserved');
 assert.equal(merged.html.slice(0,target.start),doc.content.slice(0,target.start));
 assert.equal(merged.html.slice(target.start+actual.html.length),doc.content.slice(target.start+target.html.length));
 fs.writeFileSync('/tmp/pm-refund-navigation-before.json',JSON.stringify(doc));
 fs.writeFileSync('/tmp/pm-refund-navigation-plan.json',JSON.stringify({write:{type:'prototype',content:merged.html,revision:doc.revision}}));
 fs.writeFileSync('/tmp/pm-refund-navigation-preview.html',merged.html.replace('screen active','screen').replace('class="screen" id="refundAdmin"','class="screen active" id="refundAdmin"'));
 console.log(JSON.stringify({revision:doc.revision,delta:merged.html.length-doc.content.length,otherSurfacesUnchanged:true}));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
