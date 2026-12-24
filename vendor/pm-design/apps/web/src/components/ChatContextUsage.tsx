import {estimateChatTokens,type ChatContextReport} from '../../../shared/chatContextBudget';
import {useEffect,useState} from 'react';
import {measureChatContext} from '../chatContextUsage';
export function ChatContextUsage({messages,streaming,readDraft,rolling,mode,report}:{messages:readonly {role:string;content:string}[];streaming:string;readDraft:()=>string;rolling:boolean;mode?:string;report?:ChatContextReport|null}) {
 const [draft,setDraft]=useState('');
 useEffect(()=>{const sync=()=>setDraft(readDraft());sync();const id=window.setInterval(sync,500);return()=>window.clearInterval(id);},[readDraft]);
 if(mode==='chat') {
  if(!report)return null;
  if(report.management==='native')return null;
  const percent=Math.ceil(report.estimatedInputTokens/report.inputBudgetTokens*100);
  const tooltip=`${report.managementReason?report.managementReason+'。':''}上次请求估算：${report.estimatedInputTokens.toLocaleString()} / ${report.inputBudgetTokens.toLocaleString()} 输入 Token；已预留 ${report.reservedOutputTokens.toLocaleString()} 回复 Token。${report.windowSource==='configured'?'使用当前模型配置窗口':'模型窗口未知，使用保守预算'}，${report.compressed?'已精简本轮上下文':'近期对话保留原文'}。${draft.trim()?`当前草稿另约 ${estimateChatTokens(draft)} Token，尚未计入上次请求。`:''}非计费用量或精确 Token 数。`;
  return <div className={`chat-context-usage${percent>=80?' is-warning':''}`} title={tooltip} tabIndex={0} aria-label={`上次请求上下文估算 ${percent}%`}><span>{rolling?'续接中…':report.management==='task'?'文档任务':report.compressed?'上下文 · 已压缩':'上下文 · PM托管'}</span><span className="chat-context-track" role="progressbar" aria-label="上次请求上下文估算" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent,100)}><i style={{width:`${Math.min(percent,100)}%`}}/></span><span>{percent}%</span></div>;
 }
 const usage=measureChatContext([...messages,...(streaming?[{role:'assistant',content:streaming}]:[])],draft);
 const tooltip=`会话容量估算：${usage.characters.toLocaleString()} / 250,000 字符，${usage.messageCount} / 60 条消息；单条上限 100,000 字符。包含当前输入和输出，不含系统提示、附件正文和工具结果，非模型精确 Token 用量。发送时超限会自动新建同一影响范围的会话，原历史和正式文档保留。`;
 return <div className={`chat-context-usage${usage.nearLimit?' is-warning':''}${usage.exceeded?' is-exceeded':''}`} title={tooltip} tabIndex={0} aria-label={`上下文用量 ${usage.percent}%${rolling?'，正在新建会话':''}`}><span>{rolling?'新建会话中…':'上下文'}</span><span className="chat-context-track" role="progressbar" aria-label="会话容量估算" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(usage.percent,100)}><i style={{width:`${Math.min(usage.percent,100)}%`}}/></span><span>{usage.percent}%</span></div>;
}
