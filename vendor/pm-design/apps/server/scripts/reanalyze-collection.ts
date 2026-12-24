import {collectionReactionAnalysis} from '../src/collectionMessageReactions.js';
import fs from 'node:fs';
import {initDb,getDb} from '../src/db.js';
import {CollectionStore,parseCollectionAnalysis} from '../src/requirementCollection.js';
import {runMeteredAgent} from '../src/runMeteredAgent.js';
import {messageTriageSkill} from '../src/messageTriageSkill.generated.js';
import {collectionRecordType} from '../../shared/requirementCollection.js';

async function main(){
 initDb();const db=getDb(),store=new CollectionStore(db);
 const owners=db.prepare('SELECT DISTINCT user_id FROM requirement_collection_items').all() as {user_id:string}[];
 if(owners.length!==1)throw Error('需要明确当前用户，未更新任何标签');
 const user=owners[0].user_id,config=store.config(user);
 const claimed=db.prepare('UPDATE requirement_collection_config SET busy=1,busy_pid=? WHERE user_id=? AND busy=0').run(process.pid,user);
 if(!claimed.changes)throw Error('当前采集运行中，请稍后重试');
 const rows=db.prepare('SELECT i.*,m.value AS manual_reply FROM requirement_collection_items i LEFT JOIN collection_manual_reply m ON m.item_id=i.id AND m.user_id=i.user_id WHERE i.user_id=? ORDER BY i.profile,json_extract(i.message,\'$.sentAt\') DESC').all(user) as any[];
 const report:any={startedAt:new Date().toISOString(),total:rows.length,processed:0,changed:0,reviewChanges:0,conflicts:[],counts:{},checks:[],records:[]};
 const reportPath='/tmp/pm-message-history-reanalysis-'+Date.now()+'.json';
 fs.writeFileSync(reportPath,JSON.stringify({before:rows.map(r=>({id:r.id,analysis:r.analysis,revision:r.revision,status:r.status,poolId:r.pool_id,manualReply:r.manual_reply})),report}),{mode:0o600});
 const before=JSON.parse(fs.readFileSync(reportPath,'utf8')).before;
 async function classify(batch:any[],candidates?:any[]){
 const data=batch.map(r=>({id:r.id,currentUserId:r.profile.split(':')[1],message:JSON.parse(r.message),context:JSON.parse(r.context).slice(-12)}));
 const prompt=messageTriageSkill+'\n每条 currentUserId 是该消息所属账号本人。以当前原消息为唯一分类对象，保留各账号隔离。\n'+(candidates?'复核以下候选结果，重点检查误把安排、确认、感谢识别为需求，误把上下文需求继承给当前消息。对每条给出最终结果，不需要沿用候选标签。候选='+JSON.stringify(candidates)+'\n':'')+JSON.stringify(data);
 let output='',final='';for await(const e of runMeteredAgent({agent:config.agent as any,kind:'requirements',prompt,brief:candidates?'[history-message-triage-review]':'[history-message-triage]',classifyOnly:true,reasoningMode:'light',timeoutMs:180000},user)){if(e.type==='delta')output+=e.text;if(e.type==='artifact')final=e.content;if(e.type==='error')throw Error(e.message);}
 return parseCollectionAnalysis(final||output,batch.map(r=>r.id));
 }
 try{
 for(let i=0;i<rows.length;i+=20){const batch=rows.slice(i,i+20);const first=await classify(batch);const reviewed=await classify(batch,first);
 db.transaction(()=>{for(const a of reviewed){const row=batch.find(r=>r.id===a.id)!;const m=JSON.parse(row.message),context=JSON.parse(row.context);Object.assign(a,collectionReactionAnalysis(a,m,row.profile));a.type=collectionRecordType(a)||'other';if(context.some((n:any)=>n.senderId===row.profile.split(':')[1]&&n.replyTo===m.messageId))a.reply='replied';
 const result=db.prepare('UPDATE requirement_collection_items SET analysis=?,revision=revision+1 WHERE id=? AND user_id=? AND revision=?').run(JSON.stringify(a),a.id,user,row.revision);
 if(!result.changes){report.conflicts.push(a.id);continue;}
 const old=row.analysis?JSON.parse(row.analysis):null;report.processed++;if(old?.type!==a.type)report.changed++;if(first.find((f:any)=>f.id===a.id)?.type!==a.type)report.reviewChanges++;
 report.counts[a.type]=(report.counts[a.type]||0)+1;report.records.push({id:a.id,oldType:old?.type,newType:a.type,reply:a.reply,text:m.text,reason:a.reason});
 if(/周一验收|收到|谢谢|已经改了吗/.test(m.text)&&m.text.length<100)report.checks.push({id:a.id,text:m.text,type:a.type,reply:a.reply,reason:a.reason});
 }} )();
 fs.writeFileSync(reportPath,JSON.stringify({before,report},null,2),{mode:0o600});console.log(JSON.stringify({processed:report.processed,total:report.total,changed:report.changed,reviewChanges:report.reviewChanges,counts:report.counts}));
 }
 const after=db.prepare('SELECT i.id,i.status,i.pool_id,m.value AS manual_reply FROM requirement_collection_items i LEFT JOIN collection_manual_reply m ON m.item_id=i.id AND m.user_id=i.user_id WHERE i.user_id=?').all(user) as any[];
 report.preserved=before.every((old:any)=>{const a=after.find(x=>x.id===old.id);return a&&a.status===old.status&&a.pool_id===old.poolId&&a.manual_reply===old.manualReply;});report.completedAt=new Date().toISOString();fs.writeFileSync(reportPath,JSON.stringify({before,report},null,2),{mode:0o600});console.log(JSON.stringify({done:true,reportPath,processed:report.processed,total:report.total,changed:report.changed,reviewChanges:report.reviewChanges,counts:report.counts,preserved:report.preserved,conflicts:report.conflicts.length}));
 }finally{db.prepare('UPDATE requirement_collection_config SET busy=0,busy_pid=0 WHERE user_id=? AND busy_pid=?').run(user,process.pid);store.applyPending(user);db.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
