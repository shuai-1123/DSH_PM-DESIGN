/**
 * 解析 Hermes 非静默（无 -Q）stdout：把 Reasoning 思考框与最终答复分开。
 * 思考不进助手落库正文；答复再走原有 delta / artifact 路径。
 */

export type HermesStreamKind = "thinking" | "delta";

export type ToolProgress = {id:string;title:string;status:'pending'|'running'|'completed'|'failed';durationMs?:number;exitCode?:number};
export type HermesStreamPiece = {kind:HermesStreamKind;text:string}|{kind:'tool';tool:ToolProgress};
function safeToolTitle(value:unknown){return String(value||'Tool').replace(/Bearer\s+\S+/gi,'Bearer [redacted]').replace(/((?:token|secret|password|api[_-]?key|authorization)\s*[=:]\s*)[^\s&,]+/gi,'$1[redacted]').replace(/[\r\n]+/g,' ').slice(0,180);}
function protocolUpdate(line:string):HermesStreamPiece[]|null{
 let value:any;try{value=JSON.parse(line);}catch{return null;}
 const update=value?.params?.update||value?.update||value;const type=update?.sessionUpdate||update?.type;
 if(['tool_call','tool_call_update'].includes(type)&&update.toolCallId){
  const state=update.status;const status:ToolProgress['status']=state==='failed'?'failed':state==='completed'?'completed':state==='pending'?'pending':'running';
  return [{kind:'tool',tool:{id:String(update.toolCallId).slice(0,128),title:safeToolTitle(update.title||update.kind||'Tool'),status}}];
 }
 if(['agent_message_chunk','agent_thought_chunk'].includes(type)){const text=update.content?.text;return typeof text==='string'?[{kind:type==='agent_thought_chunk'?'thinking':'delta',text}]:[];}
 if(['available_commands_update','usage_update','current_mode_update','config_option_update','session_info_update'].includes(type))return [];
 if(value?.jsonrpc||value?.method==='session/update')return [];
 return null;
}


const ANSI_RE =
  // eslint-disable-next-line no-control-regex
  /\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;

export function stripHermesControlLines(text:string):string{
 let artifact=false,fence=false;
 return text.split('\n').filter(line=>{
  const opening=/<artifact\b/i.test(line),closing=/<\/artifact\s*>/i.test(line);
  const protectedLine=artifact||opening||fence||/^\s*(?:```|~~~)/.test(line);
  if(opening)artifact=true;if(closing)artifact=false;
  if(!artifact&&/^\s*(?:```|~~~)/.test(line))fence=!fence;
  return protectedLine||!(/^(?:available_commands_update|usage_update)(?:\s|$)/.test(line)||/^model\s+[\w.-]+:[\w.:/-]+\s*$/.test(line));
 }).join('\n');
}

export function stripAnsi(text: string): string {
  return String(text || "").replace(ANSI_RE, "");
}

/** 去掉 Reasoning 框与 [thinking] 行，避免思考进落库正文 */
export function stripHermesReasoning(text: string): string {
  let s = stripAnsi(String(text || ""));
  s = s.replace(
    /\n?[┌╭]?─+\s*Reasoning\s*─+[┐╮]?\n[\s\S]*?[└╰]─+[┘╯]\n?/gi,
    "\n",
  );
  s = s.replace(/^[ \t]*\[thinking\][^\n]*\n?/gim, "");
  return s.replace(/\n{3,}/g, "\n\n").trim();
}

function isReasoningOpen(line: string): boolean {
  const t = line.trim();
  return /┌─+\s*Reasoning\b/i.test(t) || /^Reasoning\s*─+/i.test(t);
}

function isReasoningClose(line: string): boolean {
  const t = line.trim();
  return /^└─+┘/.test(t) || /^╰─+╯/.test(t);
}

function isAnswerBoxOpen(line: string): boolean {
  const t = line.trim();
  return /^╭─/.test(t) || /⚕\s*Hermes/i.test(t);
}

function isAnswerBoxClose(line: string): boolean {
  const t = line.trim();
  return /^╰─+╯/.test(t);
}

function isNoiseLine(line: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (/^(?:available_commands_update|usage_update)(?:\s|$)/i.test(t)||/^model\s+[\w.-]+:[\w.:/-]+\s*$/i.test(t)) return true;
  if (/^Initializing agent/i.test(t)) return true;
  if (/^─{5,}$/.test(t)) return true;
  if (/^Resume this session/i.test(t)) return true;
  // 整行都是续聊命令才丢弃；正文末尾粘上的由 cleanAnswerLine 剥掉
  if (/^hermes(?:\s+chat)?\s+--resume\b/i.test(t)) return true;
  if (/^Session:\s*/i.test(t)) return true;
  if (/^Duration:\s*/i.test(t)) return true;
  if (/^Messages?:\s*/i.test(t)) return true;
  if (/^session_id:\s*/i.test(t)) return true;
  if (/^Query:\s*/i.test(t)) return true;
  if (/^⚠/.test(t) || /^⚠️/.test(t)) return true;
  if (/^⏳/.test(t) || /^❌/.test(t)) return true;
  if (/^(?:asking model to summari[sz]e)|API call failed|Retrying in|Iteration budget/i.test(t)) return true;
  return false;
}

function cleanAnswerLine(line: string): string {
  let s = line;
  // 框线左右装饰
  s = s.replace(/^\s*│\s?/, "");
  s = s.replace(/\s*│\s*$/, "");
  // 正文末尾偶发粘上 CLI 续聊噪声
  s = s.replace(/\s*hermes(?:\s+chat)?\s+--resume\s+\S+/gi, "");
  s = s.replace(/\s*Session:\s*\S+/gi, "");
  return s;
}

function looksLikeProductArtifactLine(line: string): boolean {
  // 只有“该行正式从产物标签开始”才切换到 answer。
  // reasoning 常写 `I should output `<artifact ...>`` 作为计划示例，若按包含关系
  // 判断，会把后续整段推理都误分类成 delta 并进入文档区。
  const text = cleanAnswerLine(String(line || "")).trimStart();
  return /^(?:<artifact\b[^>]*>|<!DOCTYPE\s+html\b|<html[\s>])/i.test(text);
}

function artifactTypeFromOpenLine(line: string): string | null {
  const text = cleanAnswerLine(String(line || "")).trimStart();
  const open = text.match(/^<artifact\b([^>]*)>/i);
  if (!open) return null;
  const type = open[1].match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1];
  return String(type || "artifact").trim().toLowerCase();
}

function hasArtifactClose(line: string): boolean {
  return /<\/artifact\s*>/i.test(String(line || ""));
}

/**
 * 增量分类器：喂入「已越过 Query 头」的 stdout 片段。
 */
export class HermesReplyClassifier {
  constructor(private readonly promoteReasoningArtifacts = true) {}
  private phase: "scan" | "reasoning" | "answer" = "scan";
  private lineBuf = "";
  private toolSequence=0;
  private readonly runningTools=new Map<string,string[]>();
  private reasoningPartial = "";
  /**
   * Hermes 的 TUI 会在结束时用 ANSI 光标重绘整块答案。stripAnsi 只能去掉
   * 控制码，无法知道后半段是屏幕重绘，于是同一摘要/JSON 会被再次追加。
   * 对 artifact 协议，首份同类型 artifact 即为正式产物；其后的同类型重绘
   * 和 artifact 后的推理尾巴都必须丢弃。
   */
  private activeArtifactType: string | null = null;
  private skippingArtifactReplay = false;
  private readonly completedArtifactTypes = new Set<string>();

  feed(chunk: string): HermesStreamPiece[] {
    const raw = stripAnsi(chunk);
    if (!raw) return [];
    this.lineBuf += raw;
    const out: HermesStreamPiece[] = [];

    for (;;) {
      const nl = this.lineBuf.indexOf("\n");
      if (nl < 0) break;
      const line = this.lineBuf.slice(0, nl);
      this.lineBuf = this.lineBuf.slice(nl + 1);
      out.push(...this.consumeLine(line));
    }

    // Never stream partial JSON-RPC/control records as prose.
    const partial=this.lineBuf.trim();
    if(!this.activeArtifactType&&/^(?:\{\s*"(?:jsonrpc|method|sessionUpdate|type)"|(?:available_commands_update|usage_update)\b|model\s+[\w.-]+:|[┊\s]*[📚🔎📖💻])/u.test(partial)){
      const event=protocolUpdate(partial);
      if(event!==null){this.lineBuf='';out.push(...event);}
      return out;
    }

    // 无换行时也尽量吐思考/答复，避免长时间只见「正在思考」
    if (this.phase === "reasoning" && this.lineBuf.length > 48) {
      if (this.promoteReasoningArtifacts && looksLikeProductArtifactLine(this.lineBuf)) {
        // 产物进了思考缓冲：改走答复，否则对话流/落库都丢
        const pending = this.reasoningPartial;
        this.reasoningPartial = "";
        const text = this.lineBuf;
        this.lineBuf = "";
        this.phase = "answer";
        this.activeArtifactType = artifactTypeFromOpenLine(text);
        if (pending.trim()) out.push({ kind: "thinking", text: pending });
        if (text.trim()) out.push({ kind: "delta", text });
      } else {
        const text = this.lineBuf;
        this.lineBuf = "";
        if (text.trim()) out.push({ kind: "thinking", text });
      }
    } else if (
      this.phase === "answer" &&
      this.lineBuf.length > 48 &&
      // 完整 artifact 后先等到换行，再由 consumeLine 判断它是下一个不同
      // 类型的正式 artifact，还是 Hermes 终端的尾部重绘。
      (this.activeArtifactType || this.completedArtifactTypes.size === 0)
    ) {
      const text = cleanAnswerLine(this.lineBuf);
      this.lineBuf = "";
      if (text) out.push({ kind: "delta", text });
    } else if (
      this.phase === "scan" &&
      this.lineBuf.length > 80 &&
      !isReasoningOpen(this.lineBuf) &&
      !isAnswerBoxOpen(this.lineBuf) &&
      !/^\[thinking\]/i.test(this.lineBuf.trim())
    ) {
      // 无框线的直出答复（少见）
      const text = this.lineBuf;
      this.lineBuf = "";
      this.phase = "answer";
      if (text.trim()) out.push({ kind: "delta", text });
    }

    return out;
  }

  /** 进程结束时冲刷残余 */
  flush(): HermesStreamPiece[] {
    const out: HermesStreamPiece[] = [];
    if (this.reasoningPartial.trim()) {
      const pending = this.reasoningPartial;
      this.reasoningPartial = "";
      if (this.promoteReasoningArtifacts && looksLikeProductArtifactLine(pending)) {
        this.phase = "answer";
        this.activeArtifactType = artifactTypeFromOpenLine(pending);
        out.push({ kind: "delta", text: pending });
      } else {
        out.push({ kind: "thinking", text: pending });
      }
    }
    const rest = this.lineBuf;
    this.lineBuf = "";
    if (!rest.trim()) return out;
    if(!this.activeArtifactType&&(protocolUpdate(rest)!==null||/^[┊\s]*[📚🔎📖💻]/u.test(rest)))return [...out,...this.consumeLine(rest)];
    if (this.phase === "reasoning") {
      if (this.promoteReasoningArtifacts && looksLikeProductArtifactLine(rest)) {
        this.phase = "answer";
        this.activeArtifactType = artifactTypeFromOpenLine(rest);
        out.push({ kind: "delta", text: rest });
      } else {
        out.push({ kind: "thinking", text: rest });
      }
    } else if (this.phase === "answer" || this.phase === "scan") {
      const cleaned = cleanAnswerLine(rest);
      if (cleaned.trim() && !isNoiseLine(cleaned) && !isReasoningOpen(cleaned)) {
        this.phase = "answer";
        out.push({ kind: "delta", text: cleaned });
      }
    }
    return out;
  }

  private consumeLine(line: string): HermesStreamPiece[] {
    const trimmed = line.trim();
    // Terminal tool updates may be concatenated without newlines. Decode each
    // update separately so titles and completion states cannot swallow prose.
    if(!this.activeArtifactType && !/^\s*(?:```|~~~)/.test(line)){
      const parts=[...line.matchAll(/[📚🔎📖💻🐍✍🔧⚡]\ufe0f?\s*(?:preparing\s+[\w.-]+(?:…|\.{2,3})|(?:exec|execute_code|terminal|write|write_file|edit|apply_patch|read|read_file|grep|find|search_files)\b[^\n]*?\s\d+(?:\.\d+)?s\b)/gu)];
      if(parts.length>1){
        const result:HermesStreamPiece[]=[];let cursor=0;
        for(const part of parts){
          const before=line.slice(cursor,part.index);if(before.trim())result.push(...this.consumeLine(before));
          result.push(...this.consumeLine(part[0]));cursor=part.index!+part[0].length;
        }
        const rest=line.slice(cursor);if(rest.trim())result.push(...this.consumeLine(rest));
        return result;
      }
    }
    if(!this.activeArtifactType){
      const protocol=protocolUpdate(trimmed);if(protocol!==null)return protocol;
      if(isNoiseLine(line)&&trimmed)return [];
      const tool=trimmed.match(/^[┊\s]*[📚🔎📖💻🐍✍🔧⚡]\ufe0f?\s*(preparing\s+)?([\w.-]+)(.*)$/u);
      if(tool){
        const aliases:Record<string,string>={read:"read_file",write:"write_file",grep:"search_files",find:"search_files",exec:"execute_code"};
        const name=aliases[tool[2]]||tool[2],duration=tool[3].match(/(?:^|\s)([\d.]+)s\s*$/),failed=/\b(?:failed|error)\b/i.test(tool[3]);
        const complete=Boolean(duration)||failed;
        const pending=this.runningTools.get(name)||[];
        const id=complete ? pending.shift()||'hermes-tool-'+(++this.toolSequence) : 'hermes-tool-'+(++this.toolSequence);
        if(!complete)pending.push(id);
        if(pending.length)this.runningTools.set(name,pending);else this.runningTools.delete(name);
        return [{kind:'tool',tool:{id,title:safeToolTitle(name+' '+tool[3].replace(/(?:[\d.]+s|…|\.{2,3})\s*$/,'')),status:failed?'failed':complete?'completed':'running',...(duration?{durationMs:Number(duration[1])*1000}:{})}}];
      }
    }

    if (this.phase === "scan") {
      if (isReasoningOpen(line)) {
        this.phase = "reasoning";
        return [];
      }
      const think = trimmed.match(/^\[thinking\]\s*(.*)$/i);
      if (think) {
        const body = think[1] || "";
        return body ? [{ kind: "thinking", text: body + "\n" }] : [];
      }
      if (isAnswerBoxOpen(line) || isAnswerBoxClose(line)) {
        this.phase = "answer";
        return [];
      }
      if (!this.activeArtifactType && isNoiseLine(line)) return [];
      // 普通正文 → 当答复
      this.phase = "answer";
      this.activeArtifactType = artifactTypeFromOpenLine(line);
      const text = cleanAnswerLine(line);
      return text.trim() ? [{ kind: "delta", text: text + "\n" }] : [];
    }

    if (this.phase === "reasoning") {
      if (isReasoningClose(line)) {
        this.phase = "scan";
        const pending = this.reasoningPartial;
        this.reasoningPartial = "";
        return pending.trim()
          ? [{ kind: "thinking", text: pending }]
          : [];
      }
      if (isNoiseLine(line) && !trimmed) return [];
      // 长原型误进 Thinking：改走答复流，才能回填原型区
      if (this.promoteReasoningArtifacts && (looksLikeProductArtifactLine(line) || looksLikeProductArtifactLine(this.reasoningPartial))) {
        const out: HermesStreamPiece[] = [];
        let promotedArtifactType: string | null = null;
        if (this.reasoningPartial.trim()) {
          const pending = this.reasoningPartial;
          this.reasoningPartial = "";
          if (this.promoteReasoningArtifacts && looksLikeProductArtifactLine(pending)) {
            promotedArtifactType = artifactTypeFromOpenLine(pending);
            out.push({ kind: "delta", text: pending });
          } else {
            out.push({ kind: "thinking", text: pending });
          }
        }
        this.phase = "answer";
        this.activeArtifactType =
          promotedArtifactType ||
          artifactTypeFromOpenLine(line) ||
          this.activeArtifactType;
        const text = cleanAnswerLine(line);
        if (text.trim()) out.push({ kind: "delta", text: text + "\n" });
        return out;
      }
      return [{ kind: "thinking", text: line + "\n" }];
    }

    // answer
    if (isAnswerBoxOpen(line) || isAnswerBoxClose(line)) return [];
    if (isReasoningOpen(line)) {
      this.phase = "reasoning";
      return [];
    }
    const artifactType = artifactTypeFromOpenLine(line);
    if (this.skippingArtifactReplay) {
      if (hasArtifactClose(line)) this.skippingArtifactReplay = false;
      return [];
    }
    if (!this.activeArtifactType && this.completedArtifactTypes.size > 0) {
      if (!artifactType) return [];
      if (this.completedArtifactTypes.has(artifactType)) {
        if (!hasArtifactClose(line)) this.skippingArtifactReplay = true;
        return [];
      }
    }
    if (artifactType) this.activeArtifactType = artifactType;
    if (!this.activeArtifactType && isNoiseLine(line)) return [];
    const text = cleanAnswerLine(line);
    if (!text.trim()) return [];
    if (hasArtifactClose(line) && this.activeArtifactType) {
      this.completedArtifactTypes.add(this.activeArtifactType);
      this.activeArtifactType = null;
    }
    return [{ kind: "delta", text: text + "\n" }];
  }
}
