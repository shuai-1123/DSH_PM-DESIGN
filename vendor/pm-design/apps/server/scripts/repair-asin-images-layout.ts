import fs from 'node:fs';
const token=process.env.PM_DESIGN_TOKEN;if(!token)throw Error('Missing local session');
const project='aOXknrqYDzxgWHjPD6XeV';
async function req(s:string,body?:unknown){const r=await fetch('http://127.0.0.1:7459/api/projects/'+project+s,{method:body?'POST':'GET',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||`HTTP ${r.status}`);return d;}
const {document:doc}=await req('/documents/prototype');
const re=/<section\b[^>]*\bid="pm-创建ASIN-新增站点图片-vbr3"[^>]*>/g;
const tags=doc.content.match(re);if(tags?.length!==1)throw Error('Target root not unique');
const before=tags[0];if(/\bstyle=/.test(before))throw Error('Root has inline style; inspect first');
const fixed=before.slice(0,-1)+' style="display:flex!important;flex-direction:row!important">';
const content=doc.content.replace(before,fixed);
fs.writeFileSync('/tmp/asin-images-layout-before.json',JSON.stringify(doc));
const result=await req('/documents/mutation',{writes:[{type:'prototype',content,revision:doc.revision}],reason:'repair_asin_images_screen_layout'});
const {document:check}=await req('/documents/prototype');
if(!check.content.includes(fixed))throw Error('Saved root differs');
console.log(JSON.stringify({beforeRevision:doc.revision,saved:result.documents.map((d:any)=>({type:d.type,revision:d.revision})),verified:true}));
