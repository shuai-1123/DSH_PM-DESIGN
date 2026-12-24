import type {ChatToolCall} from './chatToolProgress';
/** Display only existing model summaries / progress, never synthesize reasoning. */
export function cleanProgressText(raw:string):string {
 return raw.slice(-16000).replace(/<artifact\b[\s\S]*$/gi,'').replace(/```[\s\S]*?(?:```|$)/g,'')
  .replace(/<[^>]*>/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/(^|\n)\s*[#>*]+\s*/g,'$1')
  .replace(/\*\*|__/g,'').replace(/\bsk-[a-zA-Z0-9_-]+/g,'[已隐藏密钥]').replace(/\bBearer\s+[a-zA-Z0-9._-]+/gi,'Bearer [已隐藏]')
  .split(/\r?\n/).map(s=>s.trim()).filter(Boolean).join('\n').trim();
}
function toolAction(title:string):string {
 const key=title.toLowerCase().replace(/[^a-z]/g,'');
 if(/^(readimage|screenshot)$/.test(key))return '检查页面截图';
 if(/^(read|readfile|readtextfile|readmultiplefiles)$/.test(key))return '读取文件';
 if(/^(write|writefile|writetextfile|edit|editfile|applypatch|filechange)$/.test(key))return '写入文件';
 if(/^(glob|grep|search|searchfiles|listdirectory|ls)$/.test(key))return '查找文件与内容';
 if(/^(bash|shell|exec|commandexecution|runcommand|terminal)$/.test(key))return '执行命令';
 return cleanProgressText(title).replace(/\s+/g,' ').slice(0,180)||'工具调用';
}
export function agentProgress({thinking='',status='',tools=[],phase='thinking'}:{thinking?:string;status?:string;tools?:ChatToolCall[];phase?:string}) {
 status=status.replace(/\s*·\s*已接收\s*\d+\s*字符/g,'').replace(/^云端进度：/,'').replace('正在接收思考摘要','模型正在分析，暂未返回进度摘要').replace('正在接收回复','正在生成回复');
 const summary=cleanProgressText(thinking).split('\n').filter(line=>!/^Harness 已就绪，正在处理任务。$/.test(line)).join('\n');
 const active=[...tools].reverse().find(t=>t.status==='running'||t.status==='pending');
 const latest=[...tools].sort((a,b)=>b.updatedAt-a.updatedAt)[0];
 const lastLine=(value:string)=>value.split('\n').filter(Boolean).at(-1)?.replace(/\s+/g,' ')||'';
 if(phase==='preparing'||phase==='reconnecting')return {label:'连接进展',line:lastLine(cleanProgressText(status))||(phase==='reconnecting'?'正在恢复连接…':'等待智能体连接…'),detail:''};
 if(active)return {label:'执行进展',line:(active.status==='pending'?'等待执行：':'正在')+toolAction(active.title),detail:summary};
 if(summary)return {label:'思考摘要',line:lastLine(summary),detail:summary};
 if(latest&&(!status.trim()||/正在思考|后台仍在处理|连接暂时无新事件/.test(status)))return {label:'执行进展',line:(latest.status==='failed'?'未完成：':'已完成：')+toolAction(latest.title),detail:''};
 if(status.trim())return {label:'执行进展',line:lastLine(cleanProgressText(status)),detail:''};
 return {label:'执行进展',line:'已连接，等待模型返回进展…',detail:''};
}
