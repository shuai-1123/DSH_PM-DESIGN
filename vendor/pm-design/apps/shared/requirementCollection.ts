export const collectionTypes=['question','requirement','bug','task','notice','other','awaiting'] as const;
export const collectionTypeLabels:Record<string,string>={question:'问题',requirement:'需求',bug:'缺陷',task:'任务',notice:'通知',other:'其他',awaiting:'待回复',handled:'已处理'};
export const collectionReplyLabels:Record<string,string>={unknown:'待核对',suspected_pending:'疑似待回复',suspected_replied:'疑似已回复',replied:'已引用回复',no_reply_needed:'无需回复'};
export type CollectionConfig={profile:string;agent:string;enabled:boolean;intervalMinutes:number;initialDays:number;privateChats:boolean;mentions:boolean;autoAnalyze:boolean};
export const defaultCollectionConfig:CollectionConfig={profile:'',agent:'codex',enabled:false,intervalMinutes:15,initialDays:1,privateChats:true,mentions:true,autoAnalyze:true};
export function validateCollectionConfig(raw:unknown):CollectionConfig{
 const r=raw as CollectionConfig;if(!r||typeof r!=='object')throw Error('配置无效');
 if(typeof r.profile!=='string'||r.profile.length>250||r.profile&&!/^[^:\s]+:[^:\s]+$/.test(r.profile))throw Error('请选择授权的组织与账号');
 if(!['codex','hermes','deepseek','kimi','glm','qwen','codebuddy','harness','cursor','openclaw'].includes(r.agent))throw Error('请选择已配置的本机或 API 智能体');
 if(![5,15,30,60].includes(r.intervalMinutes)||!Number.isInteger(r.initialDays)||r.initialDays<1||r.initialDays>7)throw Error('采集频率或首次时间范围无效');
 if(['enabled','privateChats','mentions','autoAnalyze'].some(k=>typeof (r as any)[k]!=='boolean')||!r.privateChats&&!r.mentions)throw Error('至少选择一种消息来源');
 if(r.enabled&&!r.profile)throw Error('请先连接并选择钉钉账号');
 return {...defaultCollectionConfig,...Object.fromEntries(Object.keys(defaultCollectionConfig).map(k=>[k,(r as any)[k]]))} as CollectionConfig;
}
export type CollectedMessage={messageId:string;conversationId:string;conversationName:string;senderId:string;sender:string;text:string;sentAt:string;kind:'private'|'group'|'unknown';mentioned:boolean;replyTo:string;reactions?:Array<{emoji:string;senderId:string;sender:string;own?:boolean;identity?:'verified'|'name_only'}>;reactionError?:string};
export type CollectionItem={id:string;sourceProfile?:string;manualReply?:string|null;manualAt?:string|null;topicId?:string|null;topicTitle?:string|null;members?:CollectionItem[];message:CollectedMessage;analysis:{type:string;summary:string;reply:string;reason:string}|null;status:'pending'|'handled';revision:number;poolId:string|null;createdAt:string};
export type CollectionState={config:CollectionConfig;pendingConfig?:CollectionConfig|null;providerConfigs?:Partial<Record<'dingtalk'|'feishu',CollectionConfig>>;busy:boolean;lastAttempt:string;lastSuccess:string;lastError:string;nextRun:string;items:CollectionItem[]};

export const collectionFollowLabels:Record<string,string>={all:'全部',follow:'待跟进',responded:'已回应',review:'待核对',quiet:'无需跟进',handled:'已处理'};
export function collectionFollowState(item:CollectionItem):string{
 if(item.status==='handled')return 'handled';
 if(item.manualReply==='confirmed_replied')return 'responded';
 if(item.manualReply==='needs_followup')return 'follow';
 if(item.manualReply==='no_reply_needed')return 'quiet';
 if(!item.analysis)return 'review';
 if(['notice','other'].includes(item.analysis.type))return 'quiet';
 if(['replied','suspected_replied'].includes(item.analysis.reply))return 'responded';
 if(item.analysis.reply==='unknown')return 'review';
 return 'follow';
}
export function collectionCommunication(item:CollectionItem):string{
 if(item.manualReply==='confirmed_replied')return '你已确认回复；事项是否完成仍需单独确认。';
 if(item.manualReply==='needs_followup')return '你已确认仍需跟进，后续 AI 判断不会覆盖此结论。';
 if(item.manualReply==='no_reply_needed')return '你已确认无需继续回复。';
 const reply=item.analysis?.reply;
 if(reply==='replied')return '已找到本人对原消息的引用回复；事项是否完成仍需确认。';
 if(reply==='suspected_replied')return 'AI 发现可能对应的回应，请查看聊天核对；不代表事项已完成。';
 if(!item.analysis||reply==='unknown')return '尚不能确认是否已回应，请结合已采集聊天核对。';
 if(reply==='no_reply_needed')return 'AI 判断无需继续回复；如属于需求或任务，仍需确认后续推进。';
 return 'AI 暂未发现明确回应，建议继续跟进。';
}

export function collectionTopicViews(items:CollectionItem[]):CollectionItem[]{
 const groups=new Map<string,CollectionItem[]>();for(const item of items){const key=JSON.stringify([item.sourceProfile||'',item.message.conversationId,item.topicId||item.id,item.status,item.manualReply||'']);groups.set(key,[...(groups.get(key)||[]),item]);}
 return [...groups.values()].map(members=>{if(members.length<2)return members[0];const sorted=[...members].sort((a,b)=>b.message.sentAt.localeCompare(a.message.sentAt));const first=sorted[0];const pending=sorted.find(i=>i.analysis?.reply==='suspected_pending'),unknown=sorted.find(i=>!i.analysis||i.analysis.reply==='unknown');const representative=pending||unknown||first;return {...first,analysis:representative.analysis?{...representative.analysis,summary:first.topicTitle||representative.analysis.summary}:null,members:sorted};});
}

export function collectionRecordType(analysis:CollectionItem['analysis']):'requirement'|'question'|'awaiting'|null{
 if(!analysis)return null;
 if(['requirement','task'].includes(analysis.type))return 'requirement';
 if(['question','bug'].includes(analysis.type))return 'question';
 if(analysis.type==='awaiting'&&!['replied','suspected_replied','no_reply_needed'].includes(analysis.reply)||analysis.reply==='suspected_pending')return 'awaiting';
 return null;
}
export const collectionInboxTabs:Record<string,string>={requirement:'需求',question:'问题',awaiting:'待回复',handled:'已处理'};
export function collectionMatchesInboxTab(item:CollectionItem,tab:string):boolean{
 if(tab==='handled')return collectionIsHandled(item);
 if(collectionIsHandled(item))return false;
 return (item.members||[item]).some(m=>tab==='awaiting'?(collectionRecordType(m.analysis)==='awaiting'||collectionRecordType(m.analysis)!==null&&collectionFollowState(m)==='follow'):collectionRecordType(m.analysis)===tab);
}

export function collectionIsHandled(item:Pick<CollectionItem,'status'|'poolId'>){return item.status==='handled'||!!item.poolId;}
export const collectionPeriods={all:'全部时间',last_week:'上周',this_week:'本周',last_month:'上月',this_month:'本月'} as const;
export type CollectionPeriod=keyof typeof collectionPeriods;
/** Natural calendar periods in Asia/Shanghai; end is exclusive. */
export function collectionPeriodRange(period:CollectionPeriod,now=new Date()):{start:string|null;end:string|null}{
 if(!Object.prototype.hasOwnProperty.call(collectionPeriods,period))throw Error('时间范围无效');
 if(period==='all')return {start:null,end:null};
 const offset=8*3600000,local=new Date(now.getTime()+offset),year=local.getUTCFullYear(),month=local.getUTCMonth(),day=local.getUTCDate();let start:number,end:number;
 if(period==='this_week'||period==='last_week'){const monday=Date.UTC(year,month,day)-(local.getUTCDay()+6)%7*86400000;start=monday-(period==='last_week'?7*86400000:0);end=start+7*86400000;}
 else{start=Date.UTC(year,month-(period==='last_month'?1:0),1);end=Date.UTC(year,month+(period==='this_month'?1:0),1);}
 return {start:new Date(start-offset).toISOString(),end:new Date(end-offset).toISOString()};
}
