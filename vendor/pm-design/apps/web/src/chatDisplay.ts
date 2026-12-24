import {stripHermesExecutionChrome} from "../../shared/hermesExecutionChrome.js";
import {prototypeRequestDisplayText} from './prototypeRequestDisplay';
import {parseConfirmedPrototypePagePlan} from "../../shared/prototypePagePlan.js";
import { PIPELINE_MODE_LABELS } from "./docLabels";

/** 助手是否在复读系统/补丁规则（不应展示给用户） */
export function looksLikeInstructionEcho(text: string): boolean {
  const s = String(text || "").trim();
  if (!s) return false;
  const head = s.slice(0, 800);
  if (/你是资深产品设计 Agent|固定流水线（必须遵守）|【项目完成情况摘要】/.test(head)) {
    return true;
  }
  if (
    /禁止完整 HTML 文档|服务端会把片段合并进现有原型|禁止复述/.test(head) &&
    !/<(?:section|div|button|table|artifact)\b/i.test(s.slice(0, 2000))
  ) {
    return true;
  }
  return false;
}

/**
 * 去掉 Hermes/Cursor 技能与检索进度、内部降级说明等不应出现在对话框的噪声。
 * 与服务端 stripHermesToolChrome 对齐（前端再防一层）。
 * - 必须带 `u`：🔎 等 emoji 无 Unicode 标志时会被拆成半个码元。
 * - preparing 名后只吃省略号，避免把紧挨着的中文结论吃掉。
 */
export function stripHermesToolChromeForDisplay(text: string): string {
  let s = stripHermesExecutionChrome(String(text || ""));
  s=s.replace(/^(?:available_commands_update|usage_update)(?:[^\n]*)\n?/gm,"").replace(/^model\s+[\w.-]+:[\w.:/-]+[ \t]*\n?/gm,"");
  s = s.replace(/┊?\s*[📚🔎📖💻]\s*preparing\s+[\w.-]+(?:…|\.{2,3})?/giu, "");
  s = s.replace(/┊?\s*📚\s*skill\s+[\w.-]+\s*[\d.]*s?/giu, "");
  s = s.replace(
    /┊?\s*🔎\s+(?:grep|find|search_files|glob|rg|ls|list)\b[\s\S]*?\d+\.?\d*s/giu,
    "",
  );
  s = s.replace(
    /┊?\s*📖\s+(?:read|read_file)\b[\s\S]*?\d+\.?\d*s/giu,
    "",
  );
  s = s.replace(
    /┊?\s*[📚🔎📖💻]\s*(?:preparing\s+[\w.-]+(?:…|\.{2,3})?|(?:skill|grep|find|search_files|glob|rg|ls|list|read|read_file)\b[\s\S]*)$/giu,
    "",
  );
  s = s.replace(/┊/g, "");
  s = s.replace(/已按「AI 自由生成」重试（[^）]*）[。.]?\s*/g, "");
  s = s.replace(/components\s*模式本机解析失败[^\n。]*[。.]?\s*/gi, "");
  s = s.replace(/服务端提示改走自由生成[^\n。]*[。.]?\s*/gi, "");
  s = s.replace(/Resume this session with:[\s\S]*$/im, "");
  s = s.replace(/\s*hermes(?:\s+chat)?\s+--resume\s+\S+/gi, "");
  s = s.replace(/\s*Session:\s*\S+/gi, "");
  // Hermes TUI 结束时会用 ANSI 光标重绘答案。控制码被剥掉后，旧屏幕尾巴
  // 会表现为「英文推理残句 + 下边框 + 重复中文摘要」。有下边框且后面仍有
  // 正文时，后半段才是最后一次完整绘制；直接保留它，旧历史消息也能恢复。
  const terminalBottom = /^[ \t]*[└╰][─━═-]{5,}[┘╯]?[ \t]*$/gm;
  let lastBottom: RegExpExecArray | null = null;
  let bottom: RegExpExecArray | null;
  while ((bottom = terminalBottom.exec(s))) lastBottom = bottom;
  if (lastBottom) {
    const suffix = s.slice(lastBottom.index + lastBottom[0].length).trim();
    s = suffix || s.replace(terminalBottom, "");
  }
  // Markdown 缩进、代码空格和行尾双空格具有语义，不能当终端噪声压缩。
  return s.trim();
}

/** 对话正文展示：剥表单/产物标签后再剥工具噪声 */
export function cleanAssistantProseForDisplay(text: string): string {
  return stripHermesToolChromeForDisplay(String(text || "").trim());
}

/** 是否为发送给后端的系统指令（不在对话里展示原文） */
export function isSystemUserMessage(content: string): boolean {
  const t = prototypeRequestDisplayText(content).trim();
  return (
    t.startsWith("[form answers") ||
    t.startsWith("[next —") ||
    t.startsWith("[patch —")
  );
}

export type DeferPreviewDocType = "requirements" | "prd" | "prototype";

/**
 * 整页原型在流式阶段尚未经过服务端闭合校验、范围合并与持久化，不能直接替换预览。
 * 即使调用方漏设 defer，也只允许 document_saved 后一次性切换正式原型。
 */
export function isWholePagePrototypeStream(content: string): boolean {
  const s = String(content || "");
  return (
    /\bdata-pm-ai-page\s*=\s*["']1["']/i.test(s) ||
    /\bpm-page-shell\b/i.test(s) ||
    /<aside\b/i.test(s) ||
    /<main\b/i.test(s) ||
    /<!doctype\s+html|<html\b/i.test(s)
  );
}

/**
 * 服务端会按影响范围/点选结果「外科合并」后再 document_saved。
 * 这些回合里对话 artifact 常是未合并的整页稿，预览不能直接吃，否则会串进其它影响范围。
 * 整页「生成原型」默认是组件 JSON：也须等服务端编译成 HTML 后再刷左侧，否则会显示源码。
 */
export function deferPreviewDocsForUserMessage(
  content: string,
): DeferPreviewDocType[] {
  const t = prototypeRequestDisplayText(content).trim();
  if (t.startsWith("[patch — prototype]")) return ["prototype", "prd"];
  if (t.startsWith("[next — generate_prototype]")) {
    // 无论组件 JSON 还是 AI 自由 HTML，都等服务端完成清洗/编译并发出
    // document_saved 后再一次性回写，避免半成品样式和 DOM 在原型区闪烁。
    return ["prototype"];
  }
  if (t.startsWith("[form answers — discovery]")) {
    if (/proto_only|只需画原型/.test(t)) return ["prototype"];
    return [];
  }
  if (t.startsWith("[form answers — change_scope]")) {
    // 只改 PRD：允许边生成边刷右侧；落库时服务端按影响范围合并全文
    if (
      /改动范围\s*[:：].*(prd_only|只改\s*PRD)/i.test(t) &&
      !/both|一起改|都改|原型\s*&\s*PRD/i.test(t)
    ) {
      return [];
    }
    // 只改原型：统一等最终 document_saved 后回写。
    if (/改动范围\s*[:：].*(prototype_only|只改原型)/i.test(t)) {
      return ["prototype"];
    }
    return ["prototype", "prd"];
  }
  return [];
}

export type UserMessageDisplay =
  | { kind: "normal"; text: string }
  | { kind: "action"; title: string; subtitle?: string }
  | { kind: "form"; title: string; lines: string[] };

const CHANGE_TARGET_LABELS: Record<string, string> = {
  prototype_only: "只改原型",
  prd_only: "只改 PRD",
  both: "原型 & PRD 一起改",
};

export function formatUserMessageForDisplay(content: string): UserMessageDisplay {
  const t = prototypeRequestDisplayText(content).trim();
  if (t.startsWith("[next — generate_requirements]")) {
    return {
      kind: "action",
      title: "生成需求分析",
      subtitle: "基于当前对话与现有文档生成需求分析",
    };
  }
  if (t.startsWith("[next — generate_prototype]")) {
    return {
      kind: "action",
      title: "生成原型",
    };
  }
  if (t.startsWith("[patch — prototype]")) {
    const labelMatch = t.match(/选中：\S+「([^」]*)」/);
    const reqMatch = t.match(/用户要求：\n([\s\S]+)$/);
    const label = labelMatch?.[1]?.trim();
    const req = reqMatch?.[1]?.trim().replace(/\s+/g, " ");
    return {
      kind: "action",
      title: "局部修改原型",
      subtitle: [label ? `选中「${label}」` : null, req ? req.slice(0, 80) : null]
        .filter(Boolean)
        .join(" · "),
    };
  }
  if (t.startsWith("[next — generate_prd]")) {
    return {
      kind: "action",
      title: "生成 PRD",
      subtitle: "根据当前需求分析生成文档",
    };
  }
  if (t.startsWith("[next — review_prd]")) {
    return {
      kind: "action",
      title: "需求评审",
      subtitle: "检查当前 PRD 是否完整可验收",
    };
  }
  if (t.startsWith("[form answers")) {
    const formMatch = t.match(/\[form answers — ([^\]]+)\]/);
    const formId = formMatch?.[1] || "表单";
    const lines = (formId === "discovery" ? t.split("【生成模式】")[0] : t)
      .split("\n")
      .slice(1)
      .map((line) => line.trim())
      .filter((line) => line.startsWith("- "))
      .filter(line => formId !== "change_scope" || !/^-[ \t]*(?:原型修改范围|prototypeSurfaceIds)\s*[:：]/.test(line))
      .map((line) => {
        const raw = line.slice(2);
        const colon = raw.indexOf(":");
        if (colon < 0) return raw;
        const label = raw.slice(0, colon).trim();
        let value = raw.slice(colon + 1).trim();
        if (label === "样式Skill") {
          try { return `样式 Skill：${String(JSON.parse(value).name || "已选择")}`; }
          catch { return "样式 Skill：未识别"; }
        }
        const valueMatch = value.match(/\[value:\s*([^\]]+)\]/);
        if (valueMatch) {
          const v = valueMatch[1].trim();
          value =
            PIPELINE_MODE_LABELS[v] ||
            CHANGE_TARGET_LABELS[v] ||
            value.replace(/\s*\[value:[^\]]+\]/g, "").trim();
        } else if (CHANGE_TARGET_LABELS[value]) {
          value = CHANGE_TARGET_LABELS[value];
        }
        if (label === "生成模式" && PIPELINE_MODE_LABELS[value]) {
          value = PIPELINE_MODE_LABELS[value];
        }
        if (label === "改动范围" && CHANGE_TARGET_LABELS[value]) {
          value = CHANGE_TARGET_LABELS[value];
        }
        return `${label}：${value}`;
      });
    if(formId === "discovery"){
      try{
        const plan=parseConfirmedPrototypePagePlan(content);
        if(plan) lines.splice(1,0,"页面数量："+plan.pages.length+" 个主页面","页面清单："+plan.pages.map(page=>page.title).join("、"),...plan.pages.filter(page=>page.interactions).map(page=>page.title+"关联交互："+page.interactions));
      }catch{/* Old messages must remain readable even with malformed metadata. */}
    }
    return {
      kind: "form",
      title:
        formId === "discovery"
          ? "已确认生成模式"
          : formId === "change_scope"
            ? "已确认改动范围"
            : formId === "req_clarify"
              ? "已确认需求问题"
              : `已提交：${formId}`,
      lines,
    };
  }
  return { kind: "normal", text: prototypeRequestDisplayText(content) };
}

export function streamingStatusText(
  streaming: string,
  pendingAction?: string | null,
  opts?: { imageOcr?: boolean },
): string {
  if (opts?.imageOcr || looksLikeOcrNoise(streaming)) {
    return "图片识别中…";
  }
  if (extractStreamingArtifactKind(streaming) === "prototype-patch") {
    return "正在按选中区域改原型…";
  }
  if (extractStreamingArtifactKind(streaming) === "prototype") {
    return pendingAction === "局部修改原型" ||
      pendingAction === "已确认改动范围"
      ? "正在按选中区域改原型…"
      : "正在生成原型…";
  }
  if (extractStreamingArtifactKind(streaming) === "prd") {
    return "正在输出 PRD…";
  }
  if (extractStreamingArtifactKind(streaming) === "requirements") {
    return "正在输出需求分析…";
  }
  if (pendingAction === "局部修改原型") return "正在按选中区域改原型…";
  if (pendingAction === "已确认改动范围") {
    return "正在按确认的影响范围改动…";
  }
  if (pendingAction === "生成原型" || pendingAction === "已确认生成模式") {
    return "正在生成原型…";
  }
  if (pendingAction) return "正在输出…";
  if (extractQuestionFormHint(streaming)) return "正在生成确认表单…";
  return "正在输出…";
}

/** 流式内容像 OCR / 识图工具噪声时，不要把原文刷到聊天里 */
export function looksLikeOcrNoise(text: string): boolean {
  const t = String(text || "");
  if (!t.trim()) return false;
  // 已出现正式产物则不当成「正在识别」遮罩（产物优先展示）
  if (extractStreamingArtifactKind(t) || extractQuestionFormHint(t)) {
    return false;
  }
  return isOcrishBody(t);
}

/** 正文是否像 OCR / 识图过程（忽略是否已有表单/产物） */
export function isOcrishBody(text: string): boolean {
  const t = String(text || "");
  if (!t.trim()) return false;
  const hits = [
    /VNRecognizeTextRequest/i,
    /VNImageRequestHandler/i,
    /recognitionLanguages/i,
    /\bOCR\b/i,
    /ocr\.swift/i,
    /ocr_test\.(m|swift)/i,
    /review diff/i,
    /CGImageForProposedRect/i,
    /Vision\/Vision/i,
    /识图|图片识别|文字识别/,
    /flowchart\.png/i,
    /boundingBox/i,
    /topCandidates/i,
    /Could not load image|Failed to load image|Cannot load image/i,
    /No results|识别失败|无法识别|看不清|未能识别/i,
  ].filter((re) => re.test(t)).length;
  return hits >= 2 || /VNRecognizeTextRequest/i.test(t) || /ocr\.swift/i.test(t);
}

/**
 * 从助手消息中抽出可展示的「图片识别详情」。
 * 有表单/产物时仍可抽出前面的识图正文。
 */
export function extractOcrDetail(text: string): string | null {
  const body = String(text || "")
    .replace(/<(question-form|ask-question)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<artifact\b[^>]*>[\s\S]*?<\/artifact>/gi, "")
    .trim();
  if (!body || !isOcrishBody(body)) return null;
  return cleanOcrDetailForDisplay(body);
}

/** 尽量抽出可读识别结果，去掉过长的脚本/diff 噪声 */
export function cleanOcrDetailForDisplay(raw: string): string {
  const t = String(raw || "").trim();
  if (!t) return "";
  // 常见：多行中文/英文识别结果（非代码）
  const lines = t.split(/\r?\n/);
  const readable = lines.filter((line) => {
    const s = line.trim();
    if (!s) return false;
    if (/^(import |#import |guard |let |print\(|request\.|\/\/|@@ |diff |--- |\+\+\+)/.test(s)) {
      return false;
    }
    if (/[{};]$/.test(s) && /VN|CGImage|CIImage|NSImage/.test(s)) return false;
    return true;
  });
  const joined = readable.join("\n").trim();
  if (joined.length >= 12) {
    return joined.slice(0, 20000);
  }
  // 退回整段（截断），方便点开仍能看到原始过程
  return t.slice(0, 20000);
}

export function isImageAttachmentFilename(filename: string): boolean {
  return /\.(png|jpe?g|webp|gif|bmp|heic|tiff?)$/i.test(String(filename || ""));
}

export const OCR_FAILED_MARKER = "<!--pm-ocr-status:failed-->";
export const OCR_SUCCESS_MARKER = "<!--pm-ocr-status:success-->";

/** 可读识别内容是否足够算成功 */
function hasMeaningfulOcrText(cleaned: string): boolean {
  const t = cleaned.trim();
  if (!t) return false;
  if (/识别失败|无法识别|未能识别|Could not load|Failed to load|No results/i.test(t)) {
    return false;
  }
  const cjk = (t.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = t
    .replace(/[^\w\u4e00-\u9fff]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1);
  const codeHits = (
    t.match(/VNRecognize|import Cocoa|ocr\.swift|boundingBox|review diff/gi) ||
    []
  ).length;
  if (codeHits >= 3 && cjk < 8) return false;
  return cjk >= 8 || words.length >= 6;
}

export type OcrAssessment = "none" | "success" | "failed";

export function assessOcrResult(text: string): OcrAssessment {
  const t = String(text || "");
  if (/<!--pm-ocr-status:failed-->/.test(t)) return "failed";
  if (/<!--pm-ocr-status:success-->/.test(t)) return "success";
  const detail = extractOcrDetail(t);
  const body = String(t)
    .replace(/<(question-form|ask-question)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<artifact\b[^>]*>[\s\S]*?<\/artifact>/gi, "")
    .trim();
  const attempted = Boolean(detail) || isOcrishBody(body) || isOcrishBody(t);
  if (!attempted) return "none";
  const cleaned = detail || cleanOcrDetailForDisplay(body);
  return hasMeaningfulOcrText(cleaned) ? "success" : "failed";
}

export function isOcrFailedMessage(content: string): boolean {
  return assessOcrResult(content) === "failed" || /<!--pm-ocr-status:failed-->/.test(content);
}

/** 从失败/成功消息里取展示用详情 */
export function getOcrCardState(content: string): {
  status: "success" | "failed" | null;
  detail: string;
} {
  const t = String(content || "");
  if (/<!--pm-ocr-status:failed-->/.test(t) || assessOcrResult(t) === "failed") {
    const detail =
      extractOcrDetail(t) ||
      t
        .replace(/<!--pm-ocr-status:\w+-->/g, "")
        .replace(/^图片识别失败[^\n]*\n?/m, "")
        .replace(/^未识别出可用内容[^\n]*\n?/m, "")
        .replace(/^【识别过程】\s*/m, "")
        .trim();
    return { status: "failed", detail: detail || "未识别出可用内容" };
  }
  const detail = extractOcrDetail(t);
  if (detail || /<!--pm-ocr-status:success-->/.test(t)) {
    return {
      status: "success",
      detail: detail || "识别完成",
    };
  }
  return { status: null, detail: "" };
}

function extractStreamingArtifactKind(
  text: string,
): "requirements" | "prd" | "prototype" | "prototype-patch" | null {
  if (/<artifact[^>]*type=["']prototype-(?:operations|patch)["']/i.test(text)) {
    return /type=["']prototype-patch["']/i.test(text)
      ? "prototype-patch"
      : null;
  }
  if (/<artifact[^>]*type=["']prototype["']/i.test(text)) return "prototype";
  if (/<!DOCTYPE html|<html[\s>]/i.test(text) && /<artifact/i.test(text)) {
    return "prototype";
  }
  if (/<artifact[^>]*type=["']prd["']/i.test(text)) return "prd";
  if (/<artifact[^>]*type=["']requirements["']/i.test(text)) return "requirements";
  return null;
}

function extractQuestionFormHint(text: string): boolean {
  return /<question-form|<ask-question/i.test(text);
}
