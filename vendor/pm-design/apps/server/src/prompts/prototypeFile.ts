import {PROTOTYPE_CURRENT_STYLE_AUTHORITY} from '../prototypeStyleAuthority.js';
import {withToolRecoveryPrompt} from '../agents/toolRecoveryPrompt.js';
import {ensurePrototypeStylePrompt} from '../prototypeStylePrompt.js';
import {prototypeSkillContent} from '../prototypePromptPolicy.js';
import {compactPrototypeSystemText} from '../prototypePromptCompaction.js';
import type { ChatPromptExtras } from "./odChat.js";

/** 文件任务已经完成意图和范围确认，不再注入聊天分流/表单/artifact 流水线。 */
export function buildPrototypeFilePrompt(input: {
  message: string;
  skill?: { label: string; content: string };
  extras?: ChatPromptExtras;
  requirements?: string;
  fromBriefOnly?: boolean;
  optimized?: boolean;
}): string {
  const lines = [
    "你正在执行已确认的 PM Design 原型文件编辑任务。只完成本轮授权修改，不重新访谈、不重发确认表单、不执行历史任务。",
    input.fromBriefOnly ? "当前目录 prototype.html 是空白工作稿，本条消息包含完整需求、页面清单和样式；直接创建本轮原型，不读取项目文档。" : "当前目录 prototype.html 是正式稿副本，本条消息已包含完整本轮任务，TASK.md 为同一任务的备份，PRD.md 是需求参考。使用文件工具定位目标并精确修改；不要在聊天中输出源码。",
  ];
  if (!input.fromBriefOnly && input.requirements?.trim()) lines.push("【首次生成需求参考】", input.requirements);
  if (input.skill?.content.trim()) lines.push("【本轮所选原型 Skill：业务内容、正文组织和设计遵循此 Skill；系统保护与文件交付契约保持不变】", input.skill.label, prototypeSkillContent(input.skill.content));
  if (!input.fromBriefOnly && input.extras?.agentsMd?.trim()) lines.push("【项目约定】", input.extras.agentsMd.slice(0, 4000));
  if (!input.fromBriefOnly && input.extras?.citedContext?.trim()) lines.push("【用户引用资料】", input.extras.citedContext.slice(0, 14000));
  for (const citation of (input.fromBriefOnly ? [] : input.extras?.citations || [])) lines.push(`【引用：${citation.title} ${citation.heading || ""}】`, citation.content.slice(0, 2500));
  for (const attachment of input.extras?.attachments || []) {
    lines.push(`【附件：${attachment.filename}】`, attachment.isImage && attachment.attachedViaCli ? "图片已随本次调用附带，请读取图片。" : attachment.text.slice(0, 8000));
  }
  lines.push("【本轮已确认任务与最高优先级文件交付契约】", input.optimized ? input.message : compactPrototypeSystemText(ensurePrototypeStylePrompt(input.message)));
  lines.push(PROTOTYPE_CURRENT_STYLE_AUTHORITY);
  return withToolRecoveryPrompt(lines.join("\n\n"));
}
