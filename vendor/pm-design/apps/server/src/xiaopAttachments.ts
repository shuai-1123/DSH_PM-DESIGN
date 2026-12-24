import {randomUUID} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {createRequire} from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import type Database from 'better-sqlite3';
import {DATA_DIR} from './config.js';
const require=createRequire(import.meta.url);
const MAX=8*1024*1024;
export const FILE_TYPES=/\.(txt|md|markdown|csv|json|html|xml|yaml|yml|pdf|docx|xlsx|pptx|png|jpe?g|webp)$/i;
/** Text attachments must not depend on PDF/OCR components being installed. */
export function attachmentDependencies(extension:string,resolve:(id:string)=>string=id=>require.resolve(id)){
 const dependencies:Record<string,string>={};
 try{
  if(extension==='.pdf')dependencies.pdf=resolve('pdf-parse');
  if(/\.(pdf|png|jpg|jpeg|webp)$/.test(extension))dependencies.tesseract=resolve('tesseract.js');
  if(/\.(docx|xlsx|pptx)$/.test(extension))dependencies.unzipper=resolve('unzipper');
 }catch{throw new Error('附件解析组件未就绪，请更新服务后重试');}
 return dependencies;
}
export async function extractAttachment(name:string,content:string):Promise<{text:string;notice:string}>{
 if(!FILE_TYPES.test(name)||typeof content!=='string'||content.length>Math.ceil(MAX*4/3)+4||!content||!/^[A-Za-z0-9+/]*={0,2}$/.test(content))throw new Error('文件格式无效或超过 8MB');
 const bytes=Buffer.from(content,'base64');if(bytes.length>MAX)throw new Error('附件超过 8MB');
 const extension=path.extname(name).toLowerCase();
 const cache=path.join(DATA_DIR,'xiaop-ocr-models');fs.mkdirSync(cache,{recursive:true,mode:0o700});
 const source=`
 const {parentPort,workerData}=require('node:worker_threads');
 const bytes=Buffer.from(workerData.bytes);let ocr;
 const strip=s=>s.replace(/<[^>]*>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\\s+/g,' ').trim();
 async function recognize(image){ocr ||= await require(workerData.tesseract).createWorker(['eng','chi_sim'],1,{cachePath:workerData.cache,logger:()=>{}});return (await ocr.recognize(image)).data.text;}
 (async()=>{let text='',notice='';
  if(workerData.extension==='.pdf'){
   if(bytes.subarray(0,5).toString()!=='%PDF-')throw Error('PDF 文件头无效');
   const {PDFParse}=require(workerData.pdf);const parser=new PDFParse({data:new Uint8Array(bytes),isEvalSupported:false});
   try{const result=await parser.getText({first:30});text=result.text;notice=result.total>30?'仅提取前 30 页':'';
    if(text.replace(/--.*?--/g,'').trim().length<30){const images=await parser.getScreenshot({first:3,desiredWidth:1400,imageDataUrl:false});text='';for(const page of images.pages)text+=await recognize(page.data)+'\\n';notice='扫描件：仅识别前 3 页文字，图形与布局未完整识别';}
   }finally{await parser.destroy();}
  }else if(/\\.(png|jpg|jpeg|webp)$/.test(workerData.extension)){
   text=await recognize(bytes);notice='图片文字识别（OCR）；可分析文字内容，不能据此判断完整视觉布局或无文字图像';
  }else if(/\\.(docx|xlsx|pptx)$/.test(workerData.extension)){
   const archive=await require(workerData.unzipper).Open.buffer(bytes);if(archive.files.length>2000)throw Error('文档包含过多文件');
   const selected=archive.files.filter(f=>/^(word\\/document.xml|xl\\/sharedStrings.xml|xl\\/worksheets\\/sheet\\d+.xml|ppt\\/slides\\/slide\\d+.xml)$/.test(f.path)).slice(0,40);
   let total=0;const documents=new Map();
   for(const file of selected){if(file.uncompressedSize>8000000)throw Error('文档解压后过大');let chunks=[],size=0;
    for await(const chunk of file.stream()){size+=chunk.length;total+=chunk.length;if(size>8000000||total>16000000)throw Error('文档解压后过大');chunks.push(chunk);}
    const xml=Buffer.concat(chunks).toString('utf8');documents.set(file.path,xml);
   }
   if(workerData.extension==='.xlsx'){
    const shared=[...(documents.get('xl/sharedStrings.xml')||'').matchAll(/<si[ >]([\\s\\S]*?)<\\/si>/g)].map(m=>strip(m[1]));
    for(const [name,xml] of documents){if(!name.includes('worksheets/'))continue;text+='\\n['+name+']\\n';
     for(const row of xml.matchAll(/<row\\b[^>]*>([\\s\\S]*?)<\\/row>/g)){const cells=[...row[1].matchAll(/<c\\b([^>]*)>([\\s\\S]*?)<\\/c>/g)].map(m=>{const v=m[2].match(/<v>([\\s\\S]*?)<\\/v>/)?.[1]||'';return /t="s"/.test(m[1])?shared[Number(v)]||'':/t="inlineStr"/.test(m[1])?strip(m[2]):strip(v);});text+=cells.join(' | ')+'\\n';}
    }notice='已读取工作表单元格及公式缓存值；不执行公式，日期数值与图表请核对原表';
   }else{for(const [name,xml] of documents)text+='\\n['+name+']\\n'+strip(xml);notice='提取正文文字；图表和版式不完整';}
  }else{text=bytes.toString('utf8');if(text.includes('\\u0000'))throw Error('不是有效文本文件');}
  if(!text.trim())throw Error('未识别到文字，请上传更清晰的图片或可复制文字的文档');
  if(text.length>30000)notice+='；内容截取前 30000 字';
  if(ocr){await ocr.terminate();ocr=undefined;}parentPort.postMessage({text:text.slice(0,30000),notice});
 })().catch(error=>{const publicErrors=['未识别到文字，请上传更清晰的图片或可复制文字的文档','PDF 文件头无效','不是有效文本文件','文档包含过多文件','文档解压后过大'];parentPort.postMessage({error:publicErrors.includes(error?.message)?error.message:'附件解析失败：请检查文件是否损坏、加密，或 OCR 语言包是否可下载'});}).finally(async()=>{if(ocr)await ocr.terminate();});`;
 return new Promise((resolve,reject)=>{
  const worker=new Worker(source,{eval:true,resourceLimits:{maxOldGenerationSizeMb:256},workerData:{bytes,extension,cache,...attachmentDependencies(extension)}});
  const timer=setTimeout(()=>{void worker.terminate();reject(new Error('附件解析超时，请缩小文件后重试'));},120000);
  worker.once('message',value=>{clearTimeout(timer);void worker.terminate();value.error?reject(new Error(value.error)):resolve(value);});worker.once('error',()=>{clearTimeout(timer);reject(new Error('附件解析进程失败'));});worker.once('exit',code=>{clearTimeout(timer);if(code)reject(new Error('附件解析进程已停止'));});
 });
}
export class XiaopAttachments {
 constructor(private db:Database.Database){db.exec('CREATE TABLE IF NOT EXISTS xiaop_attachments(id TEXT PRIMARY KEY,owner TEXT NOT NULL,conversation TEXT NOT NULL,name TEXT NOT NULL,text TEXT NOT NULL,notice TEXT NOT NULL,created INTEGER NOT NULL)');db.prepare("UPDATE xiaop_attachments SET text='',notice='附件已过期，本轮未读取，请重新上传' WHERE created<? AND text!=''").run(Date.now()-7*86400000);}
 put(owner:string,conversation:string,name:string,data:{text:string;notice:string}){const id=randomUUID();const safeName=path.basename(name).slice(0,160);this.db.prepare('INSERT INTO xiaop_attachments VALUES(?,?,?,?,?,?,?)').run(id,owner,conversation,safeName,data.text,data.notice,Date.now());return {id,name:safeName,notice:data.notice};}
 read(owner:string,conversation:string,ids:unknown){if(!Array.isArray(ids)||ids.length>10||ids.some(id=>typeof id!=='string'))throw new Error('最多引用 10 个附件');return [...new Set(ids)].map(id=>{const row=this.db.prepare('SELECT id,name,text,notice FROM xiaop_attachments WHERE id=? AND owner=? AND conversation=?').get(id,owner,conversation) as any;if(!row)throw new Error('附件已过期或不属于当前会话，请重新上传');return row;});}
 removeConversation(owner:string,conversation:string){this.db.prepare('DELETE FROM xiaop_attachments WHERE owner=? AND conversation=?').run(owner,conversation);}
 remove(owner:string,conversation:string,id:string){this.db.prepare('DELETE FROM xiaop_attachments WHERE owner=? AND conversation=? AND id=?').run(owner,conversation,id);}
}
