import {enrichDwsReactions} from './dingtalkCollection.js';
import {enrichFeishuReactions} from './feishuCollection.js';
import type {CollectedMessage} from '../../shared/requirementCollection.js';
import type Database from 'better-sqlite3';
export function collectionReactionAnalysis(analysis:any,message:CollectedMessage,profile:string){
 if(!analysis)return analysis;if(message.reactionError&&analysis.reply==='suspected_pending')return {...analysis,reply:'unknown',reason:analysis.reason+' 图标回应暂未读取，不能确认尚未回应。'};const reaction=message.reactions?.find(r=>r.own||r.senderId===profile.split(':')[1]);
 if(!reaction){if(analysis.replyEvidence==='reaction')return {...analysis,reply:analysis.replyBeforeReaction||'unknown',reason:analysis.reasonBeforeReaction||'当前未读取到对应图标回应，请核对聊天。',replyEvidence:undefined,replyBeforeReaction:undefined,reasonBeforeReaction:undefined};return analysis;}
 if(analysis.reply==='replied'&&analysis.replyEvidence!=='reaction')return analysis;
 return {...analysis,reply:reaction.identity==='verified'?'replied':'suspected_replied',reason:'原消息存在'+(reaction.identity==='verified'?'本人':'与当前账号同名用户')+'的图标回应：'+reaction.emoji+'。'+(reaction.identity==='name_only'?'CLI仅返回姓名，尚不能唯一核验身份。':'已通过账号标识核验。'),replyEvidence:'reaction',replyBeforeReaction:analysis.replyEvidence==='reaction'?analysis.replyBeforeReaction:analysis.reply,reasonBeforeReaction:analysis.replyEvidence==='reaction'?analysis.reasonBeforeReaction:analysis.reason};
}
export async function refreshCollectionReactions(db:Database.Database,user:string,profile:string){
 const rows=db.prepare('SELECT * FROM requirement_collection_items WHERE user_id=? AND profile=? ORDER BY created_at DESC LIMIT 500').all(user,profile) as any[];if(!rows.length)return {messages:0,reactions:0,updated:0};
 const messages=await (profile.startsWith('feishu:')?enrichFeishuReactions:enrichDwsReactions)(user,profile,rows.map(r=>JSON.parse(r.message)));
 let updated=0;db.transaction(()=>{for(const message of messages){const row=rows.find(r=>JSON.parse(r.message).messageId===message.messageId)!;delete message.reactionError;const old=row.analysis?JSON.parse(row.analysis):null,analysis=collectionReactionAnalysis(old,message,profile),next=JSON.stringify(message),nextAnalysis=analysis?JSON.stringify(analysis):null;if(next!==row.message||nextAnalysis!==row.analysis)updated+=db.prepare('UPDATE requirement_collection_items SET message=?,analysis=?,revision=revision+1 WHERE user_id=? AND id=? AND revision=?').run(next,nextAnalysis,user,row.id,row.revision).changes;}})();
 return {messages:messages.length,reactions:messages.filter(m=>m.reactions?.length).length,updated};
}
