import {describeToolCall,safeToolName} from './toolDisplay.js';
export type CodexStreamPiece=import("./hermesStream.js").HermesStreamPiece;

function collectText(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) return value.flatMap((entry) => collectText(entry));
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  if (typeof record.text === "string" && record.text.trim()) {
    return [record.text.trim()];
  }
  return [];
}

/**
 * Codex CLI 各版本的 reasoning summary 结构并不完全一致：旧版直接放 text，
 * 新版可能放在 summary/content 数组。这里只读取安全摘要字段，不读取 raw reasoning。
 */
function readReasoningSummary(item: Record<string, unknown>): string {
  const values = [item.text, item.summary, item.content]
    .flatMap((value) => collectText(value))
    .map((text) => text.replace(/<!--\s*-->/g, "").trim())
    .filter(Boolean);
  return [...new Set(values)].join("\n");
}

/** 将 `codex exec --json` 的 JSONL 事件拆成独立思考通道与正式答复。 */
export class CodexJsonStreamClassifier {
  sessionId: string | undefined;
  turnCompleted=false;
  turnFailed=false;
  private activeTools=new Set<string>();
  get canFinishSourceTurn():boolean{return this.turnCompleted&&!this.turnFailed&&this.activeTools.size===0;}
  usage: {input:number|null;output:number|null;total:number|null;cached:number|null;reasoning:number|null}|undefined;
  private buffer = "";
  private seenReasoning = new Set<string>();
  private toolTitles = new Map<string,string>();
  private itemText = new Map<string,string>();

  feed(chunk: string): CodexStreamPiece[] {
    this.buffer += chunk;
    const lines = this.buffer.split(/\r?\n/);
    this.buffer = lines.pop() || "";
    return lines.flatMap((line) => this.parseLine(line));
  }

  flush(): CodexStreamPiece[] {
    const tail = this.buffer;
    this.buffer = "";
    return tail ? this.parseLine(tail) : [];
  }

  private textUpdate(id:string,kind:'delta'|'thinking',text:string,complete:boolean):CodexStreamPiece[]{
    const key=kind+':'+id,previous=this.itemText.get(key)||'';
    if(previous===text)return [];
    this.itemText.set(key,text);
    // Updated events carry accumulated text; only forward the new suffix.
    const added=text.startsWith(previous)?text.slice(previous.length):text;
    return added?[{kind,text:added+(complete?'\n':'')}]:[];
  }

  private parseLine(line: string): CodexStreamPiece[] {
    const raw = line.trim();
    if (!raw) return [];
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      // --json 模式下非 JSON 行通常是 CLI 告警，不能混进正式原型正文。
      return [];
    }
    if(event.type==='turn.started'){this.turnCompleted=false;this.turnFailed=false;}
    if(event.type==='turn.failed'||event.type==='error')this.turnFailed=true;
    if(event.type==='turn.completed')this.turnCompleted=true;
    if(event.type==='thread.started'&&typeof event.thread_id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(event.thread_id))this.sessionId=event.thread_id;
    if(event.type==='turn.completed'&&event.usage&&typeof event.usage==='object'){
      const u=event.usage as Record<string,unknown>,n=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
      const input=n(u.input_tokens),output=n(u.output_tokens);this.usage={input,output,total:input!==null&&output!==null?input+output:null,cached:n(u.cached_input_tokens),reasoning:null};
    }
    if(event.type==='thread.compacted'||event.type==='item.completed'&&(event.item as Record<string,unknown>|undefined)?.type==='context_compaction')return [{kind:'thinking',text:'Codex 已整理较早上下文。\n'}];
    // Connection/retry notifications have their own status channel. Never
    // invent reasoning text for CLI lifecycle events.
    if (['thread.started','turn.started','error'].includes(String(event.type))) return [];
    if(['item.started','item.updated','item.completed'].includes(String(event.type))){
      const item=event.item as Record<string,unknown>|undefined;
      if(item&&typeof item.id==='string'&&['command_execution','file_change','mcp_tool_call','web_search'].includes(String(item.type))){
        if(event.type==='item.completed')this.activeTools.delete(item.id);else this.activeTools.add(item.id);
        const names:Record<string,string>={command_execution:'Run command',file_change:'Update files',mcp_tool_call:'MCP tool',web_search:'Search web'};
        const described=item.type==='command_execution'?describeToolCall('command_execution',{command:item.command}):item.type==='mcp_tool_call'&&typeof item.tool==='string'?safeToolName(item.server?String(item.server)+'.'+item.tool:item.tool):names[String(item.type)];
        const generic=described==='command_execution'||described===names[String(item.type)];
        const title=generic?this.toolTitles.get(item.id)||described:described;
        if(event.type==='item.completed')this.toolTitles.delete(item.id);else this.toolTitles.set(item.id,title);
        const failed=item.status==='failed'||typeof item.exit_code==='number'&&item.exit_code!==0;
        return [{kind:'tool',tool:{id:'codex-'+item.id.slice(0,120),title,status:failed?'failed':event.type==='item.completed'?'completed':'running',...(Number.isSafeInteger(item.exit_code)?{exitCode:item.exit_code as number}:{})}}];
      }
    }
    if (!['item.started','item.updated','item.completed'].includes(String(event.type))) return [];
    const item = event.item;
    if (!item || typeof item !== "object") return [];
    const value = item as Record<string, unknown>;
    if (value.type === "reasoning") {
      const text = readReasoningSummary(value);
      if (!text) return [];
      if(typeof value.id!=='string'){
        if(this.seenReasoning.has(text))return [];
        this.seenReasoning.add(text);
        return [{kind:'thinking',text:`${text}\n`}];
      }
      return this.textUpdate(value.id,'thinking',text,event.type==='item.completed');
    }
    const text = typeof value.text === "string" ? value.text : "";
    if (!text) return [];
    if (value.type === "agent_message") {
      if(typeof value.id!=='string')return event.type==='item.completed'?[{kind:'delta',text}]:[];
      return this.textUpdate(value.id,'delta',text,false);
    }
    return [];
  }
}
