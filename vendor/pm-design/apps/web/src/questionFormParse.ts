import {formatPrototypePagePlan,type PrototypePagePlan} from "../../shared/prototypePagePlan.js";
import {
  looksLikePrototypeHtmlSurface,
  inferArtifactDocType,
} from "./artifactTypeInfer";
import { looksLikeComponentsPrototypeJson } from "./compileComponentsPrototype";
import {
  extractStreamArtifactFromText,
  findClosedArtifactTags,
} from "./artifactStreamParse";
import { PIPELINE_MODE_LABELS } from "./docLabels";
import {
  DEFAULT_PROTOTYPE_GENERATION_MODE,
  formatGenerationModeBlock,
  type PrototypeGenerationMode,
} from "./prototypeGenerationMode";
import { stripPrototypeLeadingProse } from "./prototypeSanitize";
import type { FlowForm, FormQuestion } from "./flowTypes";

export type DocType = "requirements" | "prd" | "prototype";

export function extractAiQuestionChecklist(text: string): string | null {
  const match = String(text || "").match(
    /<ai-question-checklist>([\s\S]*?)<\/ai-question-checklist>/i,
  );
  return match?.[1]?.trim() || null;
}

/** 从助手文本中解析 <question-form> / <ask-question> */
export function extractQuestionForm(text: string): FlowForm | null {
  const re = /<(question-form|ask-question)\b([^>]*)>([\s\S]*?)<\/\1>/i;
  const m = text.match(re);
  if (!m) return null;
  const attrs = m[2] || "";
  const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
  const formId = idMatch?.[1] || "discovery";
  try {
    const body = JSON.parse(m[3].trim()) as {
      title?: string;
      description?: string;
      questions?: FormQuestion[];
    };
    let questions = (body.questions || []).map((q) => ({
      ...q,
      defaultValue: q.defaultValue ?? (q as { default?: string }).default,
    }));
    // discovery：界面只保留「生成模式」，并固定选项（含「只需画原型」）
    if (formId === "discovery") {
      questions = questions
        .filter((q) => q.id === "pipeline")
        .map((q) => ({
          ...q,
          type: "radio" as const,
          required: true,
          defaultValue: q.defaultValue || "full_pipeline",
          options: [
            {
              label: PIPELINE_MODE_LABELS.clarify_pipeline,
              value: "clarify_pipeline",
            },
            {
              label: PIPELINE_MODE_LABELS.full_pipeline,
              value: "full_pipeline",
            },
            { label: PIPELINE_MODE_LABELS.req_only, value: "req_only" },
            { label: PIPELINE_MODE_LABELS.prd_from_brief, value: "prd_from_brief" },
            { label: "只需画原型", value: "proto_only" },
          ],
        }));
      if (!questions.length) {
        questions = [
          {
            id: "pipeline",
            label: "生成模式",
            type: "radio",
            required: true,
            defaultValue: "full_pipeline",
            options: [
              {
                label: PIPELINE_MODE_LABELS.clarify_pipeline,
                value: "clarify_pipeline",
              },
              {
                label: PIPELINE_MODE_LABELS.full_pipeline,
                value: "full_pipeline",
              },
              { label: PIPELINE_MODE_LABELS.req_only, value: "req_only" },
              { label: PIPELINE_MODE_LABELS.prd_from_brief, value: "prd_from_brief" },
              { label: "只需画原型", value: "proto_only" },
            ],
          },
        ];
      }
    }
    if (!questions.length) return null;
    return {
      id: formId,
      projectId: "",
      title:
        body.title ||
        (formId === "change_scope"
          ? "确认改动范围"
          : formId === "req_clarify"
            ? "AI 需求访谈"
            : "快速确认"),
      description:
        formId === "discovery"
          ? "先选择生成模式，然后点继续。"
          : formId === "req_clarify"
            ? body.description ||
              "请回答全部问题；提交后 AI 会继续判断是否需要下一轮，信息充分后再生成需求分析。"
            : body.description || "",
      attachNodeId:
        formId === "change_scope"
          ? "change_scope"
          : formId === "req_clarify"
            ? "req_clarify"
            : "discovery",
      position: "before",
      enabled: true,
      sortOrder: 0,
      questions,
    };
  } catch {
    return null;
  }
}

export function extractArtifacts(
  text: string,
  expectedType?: DocType | null,
): Array<{ type: DocType; content: string }> {
  const out: Array<{ type: DocType; content: string }> = [];
  for (const hit of findClosedArtifactTags(text)) {
    const raw = String(hit.attrs.type || "").toLowerCase();
    const content = hit.body.trim();
    // 点选片段不作为文档产物展示（由服务端合并后再下发完整 prototype）
    if (raw === "prototype-patch" || raw === "prototype_patch") continue;
    // 需求评审只在对话展示，不写入需求清单/PRD/原型
    if (raw === "prd_review" || raw === "prd-review") continue;
    // 与服务端保存门禁一致：无明确 type 的内容不能进入任何文档预览区。
    if (raw !== "requirements" && raw !== "prd" && raw !== "prototype") {
      continue;
    }
    const type = inferArtifactDocType(raw, content, expectedType);
    out.push({ type, content });
  }
  // 文件级源码编辑成功后，服务端只在聊天中持久化轻量完成标记，
  // 不再复制整份 prototype HTML。仍将它映射为既有文档结果卡，
  // 这样历史会话和页面刷新后都能进入左图右 PRD 的原型工作台。
  const readyRe =
    /<document-ready\b[^>]*\btype\s*=\s*["'](requirements|prd|prototype)["'][^>]*\/?>(?:\s*<\/document-ready>)?/gi;
  for (const hit of String(text || "").matchAll(readyRe)) {
    out.push({ type: hit[1].toLowerCase() as DocType, content: "" });
  }
  // 兼容 ready 协议上线前已落库的成功回执：该文案只会在 Host 完成
  // 编译、隔离预览和原子提交后生成，因此可以安全恢复结果入口。
  if (
    !out.some((item) => item.type === "prototype") &&
    String(text || "").includes(
      "原型源码已通过编译与隔离预览验收，并已原子写入正式版本。",
    )
  ) {
    out.push({ type: "prototype", content: "" });
  }
  return out;
}

/**
 * 同类型只留一份：优先可渲染/可编译的原型，再比长度。
 * 避免 AI 先输出大段说明假 artifact、后输出真 HTML 时，对话卡与预览被假稿占住。
 */
export function dedupeArtifactsByType<
  T extends { type: DocType; content: string },
>(arts: T[]): T[] {
  const score = (a: T): number => {
    const raw = String(a.content || "");
    if (a.type === "prototype") {
      const c = stripPrototypeLeadingProse(raw);
      if (looksLikeComponentsPrototypeJson(c)) return 2_000_000 + c.length;
      if (!looksLikePrototypeHtmlSurface(c)) return Math.min(c.length, 500);
      const head = c.slice(0, 800);
      const hasId = /\bid\s*=\s*["'][^"']+["']/i.test(head);
      const hasScope = /\bdata-scope\s*=\s*["'][^"']+["']/i.test(head);
      const exampleProse =
        /markup with classes|presumably|Skill\s+template|Key\s+requirements|I(?:'ll| will| need)|可以只含这些表面|不必整站/i.test(
          c.slice(0, 2500),
        );
      if (exampleProse && !(hasId && hasScope)) return 1_000;
      let s = 1_000_000 + c.length;
      if (hasId) s += 80_000;
      if (hasScope) s += 80_000;
      return s;
    }
    return raw.length;
  };
  const map = new Map<DocType, T>();
  for (const a of arts) {
    const prev = map.get(a.type);
    if (!prev || score(a) >= score(prev)) {
      map.set(a.type, a);
    }
  }
  // 稳定顺序：requirements → prd → prototype → 其它
  const order: DocType[] = ["requirements", "prd", "prototype"];
  const rest = [...map.keys()].filter((t) => !order.includes(t));
  return [...order, ...rest]
    .map((t) => map.get(t))
    .filter((x): x is T => Boolean(x));
}

/** 本轮用户消息期望写入的文档类型（用于无 artifact 标签时的流式回写） */
export function expectedDocTypeFromUserMessage(
  message: string,
): DocType | null {
  const m = String(message || "");
  if (m.startsWith("[next — generate_requirements]")) return "requirements";
  if (m.startsWith("[next — generate_prd]")) return "prd";
  if (m.startsWith("[next — generate_prototype]")) return "prototype";
  if (m.startsWith("[next — review_prd]")) return null;
  if (m.startsWith("[patch — prototype]")) return null;
  if (m.startsWith("[change — scoped]")) {
    if (/改动目标：prd_only/.test(m)) return "prd";
    if (/改动目标：prototype_only/.test(m)) return "prototype";
    return "prototype";
  }
  if (m.startsWith("[form answers — change_scope]")) {
    if (/只改\s*PRD|prd_only/i.test(m)) return "prd";
    if (/只改原型|prototype_only/i.test(m)) return "prototype";
    return "prototype";
  }
  if (m.startsWith("[form answers — req_clarify]")) return "requirements";
  if (m.startsWith("[form answers — discovery]")) {
    if (/proto_only/.test(m)) return "prototype";
    if (/clarify_pipeline/.test(m)) return null;
    return "requirements";
  }
  return null;
}

/**
 * 流式过程中也能抽出产物：已闭合的 + 尚未写完 </artifact> 的半成品。
 * 用于边生成边刷新右侧「需求分析 / PRD」预览。
 * @param expectedType 本轮生成目标；模型未写标签时，用正文 Markdown 回写右侧
 */
export function extractStreamingArtifacts(
  text: string,
  expectedType?: DocType | null,
): Array<{ type: DocType; content: string; partial?: boolean }> {
  const closed: Array<{ type: DocType; content: string; partial?: boolean }> = dedupeArtifactsByType(
    extractArtifacts(text, expectedType).map((a) => ({
      ...a,
      partial: false,
    })),
  );

  // Open Design Ku()：fence-aware 未闭合 artifact + 无标签 HTML 找回
  const streamHit = extractStreamArtifactFromText(text, expectedType);
  if (
    streamHit &&
    (streamHit.source === "artifact-open" ||
      streamHit.source === "artifact-closed")
  ) {
    const next = {
      type: streamHit.type,
      content: streamHit.content,
      partial: streamHit.partial,
    };
    const idx = closed.findIndex((a) => a.type === streamHit.type);
    if (idx >= 0) {
      // 流式 partial 或更长正文优先
      const prev = closed[idx];
      if (
        streamHit.partial ||
        streamHit.content.length >= String(prev.content || "").length
      ) {
        closed[idx] = next;
      }
    } else {
      closed.push(next);
    }
    if (streamHit.partial || !closed.length) {
      return dedupeArtifactsByType(closed);
    }
  }

  // 三类产物均严格要求 artifact 标签。
  // 禁止把无标签 Markdown 回写文档区：模型的 reasoning 经常包含临时标题，
  // HTML 示例也可能出现在 reasoning 中。无标签文本只能留在对话区。
  return dedupeArtifactsByType(closed);
}

/** 助手回复里是否注明原型因安全校验/合并失败而未落库 */
export function isPrototypeSaveFailedMessage(text: string): boolean {
  return /原型未保存[：:]/.test(String(text || ""));
}

/** 抽出「原型未保存」说明，供对话里单独提示 */
export function extractPrototypeSaveFailureNote(text: string): string | null {
  const m = String(text || "").match(/（原型未保存[：:][^）]*）/);
  return m?.[0]?.trim() || null;
}

/** 生成 PRD 回合失败（AI 误去画原型等） */
export function extractPrdGenerateFailureNote(text: string): string | null {
  const m = String(text || "").match(/（未得到有效 PRD[：:][^）]*）/);
  return m?.[0]?.trim() || null;
}

export function extractArtifactHtmlOrMd(text: string): string | null {
  const arts = extractArtifacts(text);
  if (!arts.length) return null;
  const proto = arts.find((a) => a.type === "prototype");
  return (proto || arts[arts.length - 1]).content;
}

/** 从助手回复中抽出需求评审报告正文（不落库） */
export function extractPrdReviewArtifact(text: string): string | null {
  const re =
    /<artifact\s+type=["']prd[_-]review["']>([\s\S]*?)(?:<\/artifact>|$)/i;
  const m = String(text || "").match(re);
  if (m) {
    const content = m[1].trim();
    return content || null;
  }
  // 兼容旧消息：模型曾漏掉 artifact 标签，导致报告被当成普通聊天正文。
  const plain = String(text || "").trim();
  if (
    /^#{1,3}\s*需求评审(?:报告)?\s*$/im.test(plain.slice(0, 240)) &&
    /(?:总评|检查结果|阻塞项|改进建议|评审结论)/.test(plain)
  ) {
    return plain;
  }
  return null;
}

export function stripFormAndArtifact(text: string): string {
  if (extractPrdReviewArtifact(text) === String(text || "").trim()) return "";
  return text
    .replace(/<ai-question-checklist>[\s\S]*?<\/ai-question-checklist>/gi, "")
    .replace(/<ai-question-checklist>[\s\S]*$/gi, "")
    .replace(/<(question-form|ask-question)\b[\s\S]*?<\/\1>/gi, "")
    // 文档已就绪是 UI 协议标记，只用于渲染结果卡，不能显示成聊天正文。
    .replace(
      /<document-ready\b[^>]*\/?>(?:\s*<\/document-ready>)?/gi,
      "",
    )
    // 需求评审正文由工作室右侧“需求评审”页签承载，聊天只显示结果提示。
    .replace(
      /<artifact\s+type=["']prd[_-]review["']>[\s\S]*?<\/artifact>/gi,
      "",
    )
    .replace(/<artifact\b[^>]*>[\s\S]*?<\/artifact>/gi, "")
    // 流式未闭合的评审报告也不直接铺进聊天。
    .replace(
      /<artifact\s+type=["']prd[_-]review["']>[\s\S]*$/i,
      "",
    )
    // 流式未闭合的其它 artifact / 误贴的整页 HTML，不要进聊天正文
    .replace(/<artifact\b[^>]*>[\s\S]*$/gi, "")
    .replace(/```(?:html|xml|htm)(?=\s)[ \t]*[\s\S]*?```/gi, "")
    .replace(/```[ \t]*\r?\n(?=\s*<(?:!doctype|html|div|section|style|script|body)\b)[\s\S]*?(?:```|$)/gi, "")
    .replace(/```(?:html|xml|htm)[ \t]*(?:\r?\n|$)[\s\S]*$/gi, "")
    .replace(/<(?:artifact|question-form)\b[^>]*$/gi, "")
    .replace(/<!DOCTYPE html[\s\S]*$/i, "")
    .replace(/<html\b[\s\S]*$/i, "")
    .trim();
}

export function formatAnswersMessage(
  form: FlowForm,
  answers: Record<string, string | string[] | boolean>,
): string {
  const lines = [`[form answers — ${form.id}]`];
  for (const q of form.questions) {
    if (form.id === "change_scope" && q.id === "prototypeSurfaceIds") continue;
    const v = answers[q.id];
    let display: string;
    if (Array.isArray(v)) {
      display = v.length
        ? v
            .map((value) => {
              const opt = q.options?.find((o) => o.value === value);
              return opt
                ? opt.value === opt.label
                  ? opt.label
                  : `${opt.label} [value: ${opt.value}]`
                : String(value);
            })
            .join(", ")
        : "(skipped)";
    } else if (typeof v === "boolean") {
      display = v ? "是" : "否";
    } else if (typeof v === "string" && v.trim()) {
      const opt = q.options?.find((o) => o.value === v);
      display = opt
        ? opt.value === opt.label
          ? opt.label
          : `${opt.label} [value: ${opt.value}]`
        : v;
    } else {
      display = "(skipped)";
    }
    lines.push(`- ${q.label}: ${display}`);
  }
  return lines.join("\n");
}

export function formatNextPrdMessage(requirements: string) {
  const scopes = extractImpactScopeTitles(requirements);
  const scopeBlock =
    scopes.length > 0
      ? `【必须拆章的影响范围（## 标题须与下列名称完全一致）】
${scopes.map((s, i) => `${i + 1}. ${s}`).join("\n")}

`
      : `【注意】清单中未找到「影响范围」：请先归纳 2～5 个页面/模块名，并用这些名字作为 PRD 的 ## 标题。

`;

  return `[next — generate_prd]
请根据以下「当前需求清单」生成完整 PRD，包在 <artifact type="prd"> 中。
【必须】严格按服务端附带的 **PRD Skill（样机申请模版）** 输出：影响范围页面用 ##、小节用 ### 1、功能入口…、字段/操作用 GFM 表格；禁止纯文本标题与「字段名: 值」伪表。
${scopeBlock}每个影响范围单独一个 ## 章节写清功能与验收；不要合并成笼统的「功能需求」一章。

【当前需求清单】
${requirements}`;
}

/** 手动触发：按需求评审 Skill 检查当前 PRD 是否完整 */
export function formatNextPrdReviewMessage(
  prd: string,
  requirements?: string,
) {
  const reqBlock = String(requirements || "").trim()
    ? `

【当前需求清单】（用于核对影响范围与一致性）
${String(requirements).trim()}
`
    : "";
  return `[next — review_prd]
请按「需求评审」Skill，检查下列 PRD 是否完整、可落地、可验收。
输出需求评审报告，包在 <artifact type="prd_review"> 中；禁止输出 <artifact type="prd">，不要改写或覆盖正式 PRD。

【当前 PRD】
${String(prd || "").trim() || "（当前 PRD 为空）"}${reqBlock}`;
}

/** 与服务端一致：从需求清单抽出影响范围标题 */
function extractImpactScopeTitles(requirements: string): string[] {
  const text = (requirements || "").trim();
  if (!text) return [];
  const lines = text.split(/\r?\n/);
  let start = -1;
  let sectionLevel = 2;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s*(.+?)\s*$/);
    if (!m) continue;
    const title = m[2].replace(/[*_`]/g, "").trim();
    if (/^影响范围/.test(title)) {
      start = i + 1;
      sectionLevel = m[1].length;
      break;
    }
  }
  if (start < 0) return [];
  let end = lines.length;
  for (let i = start; i < lines.length; i++) {
    const hm = lines[i].match(/^(#{1,6})\s+/);
    if (hm && hm[1].length <= sectionLevel) {
      end = i;
      break;
    }
  }
  const body = lines.slice(start, end);
  const titles: string[] = [];
  const seen = new Set<string>();
  const push = (raw: string) => {
    const clean = raw
      .replace(/^\[(?: |x|X)\]\s*/, "")
      .replace(/^[*\-+]\s*/, "")
      .replace(/^\d+[.)]\s*/, "")
      .replace(/[*_`]/g, "")
      .trim();
    if (!clean || /^(不做|out\s*of\s*scope|备注|说明)/i.test(clean)) return;
    const key = clean.replace(/\s+/g, "").toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    titles.push(clean);
  };
  let hasSub = false;
  for (const line of body) {
    const hm = line.match(/^(#{3,6})\s+(.+?)\s*$/);
    if (hm && hm[1].length > sectionLevel) {
      hasSub = true;
      push(hm[2]);
    }
  }
  if (hasSub) return titles;
  for (const line of body) {
    const lm = line.match(
      /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+?)\s*$/,
    );
    if (lm) push(lm[1]);
  }
  return titles;
}

/** 样式模版段落（供「下一步生成原型」与「只需画原型」表单共用） */
export function formatPrototypeStyleBlock(style: {
  id: string;
  name: string;
  prompt: string;
}) {
  return `【样式模版】id=${style.id} · ${style.name}
${style.prompt}
【样式模版结束】
业务范围以用户原始 Brief、确认需求和本次指定范围为准；上面的模板示例名称不是业务需求，不新增示例页面。`;
}

/** 只需画原型：在 discovery 表单答案后附上样式，再发给 Agent */
export function formatProtoOnlyFormMessage(
  formAnswersMessage: string,
  style: { id: string; name: string; prompt: string } | undefined,
  generationMode: PrototypeGenerationMode = DEFAULT_PROTOTYPE_GENERATION_MODE,
  opts?: { hasReferenceImages?: boolean; pagePlan?: PrototypePagePlan },
) {
  const imageRules = opts?.hasReferenceImages
    ? `
【截图使用方式】
- 本轮已附带用户首轮截图。截图用于参考布局、样式和流程；完整业务需求和确认页面清单决定范围，不能因截图只显示一页就缩减页面数量。
- 逐区识别截图实际内容，不预设其业务或固定分栏；样式模板示例不能替代用户需求。
- 若确认清单 screenshotRole=strict，严格还原截图对应页面的布局、文案和视觉；其它已确认页面仍按业务要求完成。
- 若无法读取图片，必须明确返回“识图失败”，禁止凭 Brief 猜一个无关页面。`
    : "";
  return `${formAnswersMessage.trim()}

${formatGenerationModeBlock(generationMode)}
${style?formatPrototypeStyleBlock(style):""}
${imageRules}
${opts?.pagePlan ? formatPrototypePagePlan(opts.pagePlan,generationMode) : ""}

请依据 Brief、生成模式与所选原型 Skill，直接生成可交互单文件 HTML 原型，包在 <artifact type="prototype"> 中。不必先写需求清单或 PRD。
若 generationMode=components：只输出组件 JSON（pages/blocks），不要整页 HTML；本机渲染。没有对应组件的部分进 freeHtml。
若 generationMode=free：自由画 HTML 表面（带 data-scope=影响范围名），合并后展示在对应影响范围上；不要输出组件 JSON。`;
}

/** 根据 PRD + 样式模版生成原型的对话指令 */
export function formatNextPrototypeMessage(
  style?: { id: string; name: string; prompt: string },
  generationMode: PrototypeGenerationMode = DEFAULT_PROTOTYPE_GENERATION_MODE,
  opts?: { focusScopes?: string[] },
) {
  const styleBlock = style
    ? `
${formatPrototypeStyleBlock(style)}
`
    : "";
  const focusScopes = (opts?.focusScopes || [])
    .map((s) => String(s || "").trim())
    .filter(Boolean);

  // 工作室：自由生成 → 只覆盖当前影响范围，合并进现有原型后左侧预览可见
  if (generationMode === "free" && focusScopes.length) {
    const scopeLine = focusScopes.join("、");
    return `[next — generate_prototype]
【仅覆盖影响范围】${scopeLine}
${formatGenerationModeBlock("free")}
请只为上述影响范围自由绘制可交互 HTML 表面（.screen / .modal / .drawer），每个必须带 data-scope（与影响范围名一致；可与 PRD 章节标题相同，如「需求排期看板」↔「需求排期看板页」）。
输出包在 <artifact type="prototype"> 中：可以只含这些表面（不必整站 <!DOCTYPE>）。
服务端会合并进现有原型并覆盖这些范围，其它页保持不动。
禁止：输出 prototype-patch、组件 JSON、复述系统说明/补丁规则、在正文贴大段说明文字。
必须画出 PRD 里描述的查询区、列表/看板/表单等实质内容，禁止只输出空页面壳或只有标题。
先用一句中文说明「已更新：${scopeLine}」，再输出 artifact。
${styleBlock}
【PRD 来源】
服务端将按上述影响范围读取数据库中的当前 PRD 章节，并且只注入一次。`;
  }

  return `[next — generate_prototype]
请根据以下「当前 PRD」生成可交互单文件 HTML 原型，包在 <artifact type="prototype"> 中。必须贴合 PRD，不要另起无关设计。
每一屏 / 弹窗 / 抽屉的 data-scope 必须与 PRD 中按影响范围拆分的 ## 标题（或「功能说明」下同名的 ###）完全一致。
硬规则：凡用户能点进去的界面（详情页、确认框、表单弹窗、抽屉等），生成时就必须写成独立的 .screen / .modal / .drawer（带 id、data-scope、弹层还要 data-parent-screen）；脚本只做切屏与 .show 显隐。禁止同页 JS 改内容冒充新页，禁止点击时现拼弹窗 DOM。
禁止平铺：不要把列表+详情+编辑等多个完整页面竖着堆在同一个影响范围 / 同一个 .screen 里；默认仅一个 .screen.active，其它屏 display:none。
${formatGenerationModeBlock(generationMode)}
若 generationMode=components：**不要输出完整 HTML**，只在 artifact 内输出 JSON \`{ "pages": [...] }\`（每页 title/blocks/freeHtml；列表操作对应的新建/编辑/详情表单用 embedded 页）。本机用手建渲染器编译并自动绑定操作→表单。目录外能力才写 freeHtml。
若 generationMode=free：自由画各影响范围的 HTML 表面（.screen/.modal/.drawer，data-scope 与 PRD ## 标题一致）；不要输出组件 JSON。画完后左侧影响范围目录可逐页预览。
${styleBlock}
【PRD 来源】
服务端将按本项目已固化的影响范围读取数据库中的对应 PRD 章节，并且只注入一次。`;
}

/** 从生成原型指令里解析「仅覆盖」的影响范围 */
export function parsePrototypeFocusScopes(message: string): string[] {
  const text = String(message || "");
  const m = text.match(/【仅覆盖影响范围】\s*([^\n【]+)/);
  if (!m?.[1]) return [];
  return m[1]
    .split(/[,，、]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export type PatchPrototypeSelection = {
  tag: string;
  label: string;
  selector: string;
  outerHTML: string;
  scope?: string;
  screenId?: string;
  blockId?: string;
};

export type PatchChangeTarget = "prototype_only" | "prd_only" | "both";

/** 点选局部修改原型：发给对话 Agent 的系统指令（改选区 HTML 片段，非整页自由生成） */
export function formatPatchPrototypeMessage(
  selection: PatchPrototypeSelection,
  instruction: string,
  opts?: {
    changeTarget?: PatchChangeTarget;
    scopes?: string[];
    /** @deprecated 点选改不用 generationMode，传入忽略 */
    generationMode?: PrototypeGenerationMode;
  },
) {
  const screen = selection.scope || selection.screenId || "（未命名）";
  const changeTarget = opts?.changeTarget || "both";
  const scopes =
    opts?.scopes?.map((s) => String(s || "").trim()).filter(Boolean) || [];
  const scopeList = (scopes.length ? scopes : [screen])
    .map((s, i) => `${i + 1}. ${s}`)
    .join("\n");
  const targetLabel =
    changeTarget === "prototype_only"
      ? "只改原型"
      : changeTarget === "prd_only"
        ? "只改 PRD"
        : "原型与 PRD 一起改";

  const outRules: string[] = [];
  if (changeTarget === "prototype_only" || changeTarget === "both") {
    outRules.push(
      `先写一句中文说明，再按服务端随后附加的 <artifact type="prototype-operations"> 事务协议提交精确操作。不要返回整页或 prototype-patch HTML，不要复述本说明。`,
    );
    if (selection.blockId?.trim()) {
      outRules.push(
        `尽量保留 data-pm-block-id=${selection.blockId}。`,
      );
    }
  }
  if (changeTarget === "prd_only" || changeTarget === "both") {
    outRules.push(
      `若属内容变更，可再输出 <artifact type="prd"> 且仅含影响范围内的 ## 章节；纯视觉改动不要 PRD。`,
    );
  }
  if (changeTarget === "prototype_only") {
    outRules.push(`不要输出 PRD。`);
  }
  if (changeTarget === "prd_only") {
    outRules.push(`不要输出 prototype / prototype-patch。`);
  }

  return `[patch — prototype]
只改选中 HTML 片段，点选外原样保留。改动目标：${changeTarget}（${targetLabel}）
影响范围：
${scopeList}

【必须这样做】
${outRules.map((r, i) => `${i + 1}. ${r}`).join("\n")}

当前屏：${screen}
选中：${selection.tag}「${selection.label}」
选择器：${selection.selector}
${selection.blockId ? `组件blockId：${selection.blockId}\n` : ""}HTML片段：
${selection.outerHTML}

用户要求：
${instruction.trim()}`;
}
