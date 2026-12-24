import {describeXiaopTool} from './xiaopToolTrace.js';
export type XiaopProgress = {stage:'connecting'|'waiting'|'receiving'|'reasoning'|'tool_input'|'validating'|'retrying';name?:string;characters?:number};
const stages=new Set(['connecting','waiting','receiving','reasoning','tool_input','validating','retrying']);
const names=new Set(['present_document','read_document','write_document','create_project','web_search','read_web','query_pm_data']);
/** Progress carries only fixed stages, allowlisted tool names and counts, never raw arguments. */
export function parseXiaopProgress(value:unknown):XiaopProgress|null {
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>;if(!stages.has(String(v.stage)))return null;
 return {stage:v.stage as XiaopProgress['stage'],...(typeof v.name==='string'&&names.has(v.name)?{name:v.name}:{}),...(Number.isSafeInteger(v.characters)&&Number(v.characters)>=0?{characters:Math.min(Number(v.characters),1_000_000)}:{})};
}
export function xiaopProgressLabel(p:XiaopProgress):string {
 const labels={connecting:'正在连接 Agent 服务',waiting:'请求已发送，等待 Agent 返回',receiving:'正在接收回复',reasoning:'模型思考中，尚未返回正文',tool_input:'正在生成工具参数',validating:'正在校验返回内容',retrying:'返回格式不完整，正在重试'};
 const label=p.stage==='tool_input'&&p.name==='present_document'?'正在生成文档内容':labels[p.stage];
 return label+(p.stage==='tool_input'&&p.name?` · ${describeXiaopTool(p.name)}`:'');
}
