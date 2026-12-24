/**
 * 带图片附件的对话：识图失败时不得落库需求清单。
 * 与前端 chatDisplay 中的标记约定保持一致。
 */

export const OCR_FAILED_MARKER = "<!--pm-ocr-status:failed-->";
export const OCR_SUCCESS_MARKER = "<!--pm-ocr-status:success-->";

export function isImageAttachmentFilename(filename: string): boolean {
  return /\.(png|jpe?g|webp|gif|bmp|heic|tiff?)$/i.test(String(filename || ""));
}

function isOcrishBody(text: string): boolean {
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

function stripFormAndArtifact(text: string): string {
  return String(text || "")
    .replace(/<(question-form|ask-question)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<artifact\b[^>]*>[\s\S]*?<\/artifact>/gi, "")
    .trim();
}

function cleanOcrDetail(raw: string): string {
  const t = String(raw || "").trim();
  if (!t) return "";
  const lines = t.split(/\r?\n/);
  const readable = lines.filter((line) => {
    const s = line.trim();
    if (!s) return false;
    if (
      /^(import |#import |guard |let |print\(|request\.|\/\/|@@ |diff |--- |\+\+\+)/.test(
        s,
      )
    ) {
      return false;
    }
    if (/[{};]$/.test(s) && /VN|CGImage|CIImage|NSImage/.test(s)) return false;
    return true;
  });
  const joined = readable.join("\n").trim();
  if (joined.length >= 12) return joined.slice(0, 20000);
  return t.slice(0, 20000);
}

function extractOcrDetail(text: string): string | null {
  const body = stripFormAndArtifact(text);
  if (!body || !isOcrishBody(body)) return null;
  return cleanOcrDetail(body);
}

/** 可读识别内容是否足够算「识别成功」 */
function hasMeaningfulOcrText(cleaned: string): boolean {
  const t = cleaned.trim();
  if (!t) return false;
  if (/识图失败|识别失败|无法识别|未能识别|Could not load|Failed to load|No results/i.test(t)) {
    return false;
  }
  const cjk = (t.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = t
    .replace(/[^\w\u4e00-\u9fff]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1);
  // 代码噪声往往很长但几乎没有中文/正常词
  const codeHits = (
    t.match(/VNRecognize|import Cocoa|ocr\.swift|boundingBox|review diff/gi) ||
    []
  ).length;
  if (codeHits >= 3 && cjk < 8) return false;
  return cjk >= 8 || words.length >= 6;
}

/** Agent 已明确承认没有读取到图片；此时禁止相信其随后虚构的产物。 */
export function isExplicitImageRecognitionFailure(text: string): boolean {
  const t = String(text || "");
  if (!t.trim()) return false;
  return /识图失败|图片识别失败|没有可用的图像分析工具|无法(?:读取|查看|分析|识别).{0,16}(?:截图|图片|图像)|未能.{0,12}(?:读取|识别|分析).{0,12}(?:截图|图片|图像)|看不了.{0,8}(?:截图|图片|图像)|vision_analyze.{0,20}(?:不可用|fail|error|timeout)|cannot (?:see|read|analy[sz]e).{0,20}(?:image|screenshot)|no image (?:attached|provided)/i.test(
    t,
  );
}

export type OcrAssessment = "none" | "success" | "failed";

export function assessOcrResult(text: string): OcrAssessment {
  const t = String(text || "");
  if (/<!--pm-ocr-status:failed-->/.test(t)) return "failed";
  if (/<!--pm-ocr-status:success-->/.test(t)) return "success";

  const detail = extractOcrDetail(t);
  const body = stripFormAndArtifact(t);
  const attempted = Boolean(detail) || isOcrishBody(body) || isOcrishBody(t);
  if (!attempted) return "none";

  const cleaned = detail || cleanOcrDetail(body);
  return hasMeaningfulOcrText(cleaned) ? "success" : "failed";
}

export function hasRequirementsArtifact(text: string): boolean {
  return /<artifact[^>]*type=["']requirements["']/i.test(String(text || ""));
}

export function stripRequirementsArtifact(text: string): string {
  return String(text || "")
    .replace(
      /<artifact[^>]*type=["']requirements["'][^>]*>[\s\S]*?<\/artifact>/gi,
      "",
    )
    .trim();
}

export function buildOcrFailedAssistantMessage(detail?: string | null): string {
  const bits = [
    OCR_FAILED_MARKER,
    "图片识别失败，请重试。",
    "未识别出可用内容，本回合不会生成或保存需求、PRD、原型。请绑定可识图 Agent 后重试。",
  ];
  if (detail?.trim()) {
    bits.push("", "【识别过程】", detail.trim().slice(0, 8000));
  }
  return bits.join("\n");
}

/**
 * 本轮带了图片时：
 * - 识图失败 → 固定失败文案，绝不保留需求清单 artifact
 * - 已产出需求清单但识图未成功 → 同样拦截
 */
export function gateChatResponseForImages(
  full: string,
  hasImageAttachments: boolean,
): {
  content: string;
  blockedRequirements: boolean;
  blockedArtifacts: boolean;
  visionFailed: boolean;
} {
  if (!hasImageAttachments) {
    return {
      content: full,
      blockedRequirements: false,
      blockedArtifacts: false,
      visionFailed: false,
    };
  }

  const assessment = assessOcrResult(full);
  const hadReq = hasRequirementsArtifact(full);
  const explicitFailure = isExplicitImageRecognitionFailure(full);

  // 明确识图失败时所有 artifact 都不可信；不能让 Agent 失败后凭空补页面。
  if (explicitFailure || assessment === "failed") {
    const detail = extractOcrDetail(full);
    return {
      content: buildOcrFailedAssistantMessage(detail),
      blockedRequirements: hadReq || assessment === "failed" || explicitFailure,
      blockedArtifacts: true,
      visionFailed: true,
    };
  }

  // 没识别成功却要出需求清单：保持原有严格门禁。
  if (hadReq && assessment !== "success") {
    const detail = extractOcrDetail(full);
    return {
      content: buildOcrFailedAssistantMessage(detail),
      blockedRequirements: true,
      blockedArtifacts: true,
      visionFailed: true,
    };
  }

  if (assessment === "success" && !/<!--pm-ocr-status:success-->/.test(full)) {
    return {
      content: `${OCR_SUCCESS_MARKER}\n${full}`,
      blockedRequirements: false,
      blockedArtifacts: false,
      visionFailed: false,
    };
  }

  return {
    content: full,
    blockedRequirements: false,
    blockedArtifacts: false,
    visionFailed: false,
  };
}
