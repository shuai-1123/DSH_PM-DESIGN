import { describeToolCall } from './toolDisplay.js';
import type { HermesStreamPiece } from './hermesStream.js';

/** CodeBuddy headless NDJSON. Ignore user echoes, raw reasoning, inputs and tool results. */
export class CodeBuddyStream {
  sessionId: string | undefined;
  error = '';
  private answer = '';
  private canonical: string | undefined;
  private completed = false;
  private streamedMessage = false;
  private tools = new Map<string, string>();
  private started = new Set<string>();
  private messages = new Set<string>();
  get finalText() { return this.canonical ?? this.answer; }
  finish() { return this.error || (this.completed ? '' : 'CodeBuddy 未返回完整结束事件，请检查登录、网络或 CLI 版本'); }
  private delta(text: string): HermesStreamPiece[] {
    if (!text) return [];
    this.answer += text;
    return [{ kind: 'delta', text }];
  }
  private tool(block: any): HermesStreamPiece[] {
    if (typeof block.id !== 'string' || this.started.has(block.id)) return [];
    this.started.add(block.id);
    const title = describeToolCall(block.name, block.input);
    this.tools.set(block.id, title);
    return [{ kind: 'tool', tool: { id: block.id.slice(0, 128), title, status: 'running' } }];
  }
  read(value: any): HermesStreamPiece[] {
    // Subagent messages belong to the parent tool, not the main assistant response.
    if (value.parent_tool_use_id) return [];
    if (value.type === 'system' && value.subtype === 'init' || value.type === 'result') {
      if (typeof value.session_id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(value.session_id)) this.sessionId = value.session_id;
    }
    if (value.type === 'stream_event') {
      const event = value.event;
      if (event?.type === 'message_start') { this.streamedMessage = false; return []; }
      if (event?.type === 'content_block_delta' && event.delta?.type === 'text_delta' && typeof event.delta.text === 'string') {
        this.streamedMessage = true;
        return this.delta(event.delta.text);
      }
      // The complete assistant message contains tool input; show the title then.
      return [];
    }
    if (value.type === 'assistant') {
      const message = value.message;
      if (typeof message?.id === 'string') {
        if (this.messages.has(message.id)) return [];
        this.messages.add(message.id);
      }
      const content = Array.isArray(message?.content) ? message.content : [];
      const pieces: HermesStreamPiece[] = [];
      for (const block of content) {
        if (block?.type === 'text' && typeof block.text === 'string' && !this.streamedMessage) pieces.push(...this.delta(block.text));
        if (block?.type === 'tool_use') pieces.push(...this.tool(block));
      }
      this.streamedMessage = false;
      return pieces;
    }
    if (value.type === 'user') {
      return (Array.isArray(value.message?.content) ? value.message.content : []).flatMap((block: any): HermesStreamPiece[] => {
        if (block?.type !== 'tool_result' || typeof block.tool_use_id !== 'string') return [];
        const title = this.tools.get(block.tool_use_id);
        if (!title) return [];
        this.tools.delete(block.tool_use_id);
        return [{ kind: 'tool', tool: { id: block.tool_use_id.slice(0, 128), title, status: block.is_error ? 'failed' : 'completed' } }];
      });
    }
    if (value.type === 'result') {
      this.completed = true;
      if (value.is_error === true || value.subtype !== 'success') {
        this.error = 'CodeBuddy 任务未成功完成，请检查终端中的 CodeBuddy 登录、模型配置或额度';
        return [];
      }
      if (typeof value.result !== 'string') { this.error = 'CodeBuddy 结束事件缺少有效回复'; return []; }
      const text = value.result;
      this.canonical = text;
      if (!this.answer) return this.delta(text);
      return text.startsWith(this.answer) ? this.delta(text.slice(this.answer.length)) : [];
    }
    if (value.type === 'error') this.error = 'CodeBuddy 执行失败，请检查登录、网络和模型配置';
    return [];
  }
}
