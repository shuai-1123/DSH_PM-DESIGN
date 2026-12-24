import {
  compileComponentsPrototype,
  looksLikeComponentsPrototypeJson,
} from "../../web/src/compileComponentsPrototype.ts";
import { parseArtifactBlocks } from "./documents.js";
import { looksLikePrototypeHtmlSurface } from "./prototypeGenerationMode.js";
import { sanitizePrototypeCandidateSource } from "./prototypeSanitize.js";
import { validatePrototypeStructureComplete } from "./prototypeSafety.js";

/**
 * 文件源码已由 Host 完成编译、隔离预览和范围验收时，prototype.html 本身
 * 就是正式交付物，不得再套用“聊天回复里必须有 artifact”的旧预检。
 */
export function shouldRunPrototypeArtifactPreflight(input: {
  expectedPrototype: boolean;
  requiresPrototypeOperations: boolean;
  sourceWorkspaceValidated: boolean;
}): boolean {
  return (
    input.expectedPrototype &&
    !input.requiresPrototypeOperations &&
    !input.sourceWorkspaceValidated
  );
}

/**
 * 统一源码工作区允许 Agent 只交付授权页，所以不能在它合回
 * 完整正式稿之前用“整稿体积”拦截。工作区验收会在外科合并后
 * 执行同等的范围和安全校验。
 */
export function shouldRunPrototypePreMergeSafety(input: {
  prototypeOperationsApplied: boolean;
  hasValidationWorkspace: boolean;
  isPatchMerged: boolean;
  isFullPrototypeRegen: boolean;
  hasSubstantialBase: boolean;
}): boolean {
  return (
    !input.prototypeOperationsApplied &&
    !input.hasValidationWorkspace &&
    !input.isPatchMerged &&
    !input.isFullPrototypeRegen &&
    input.hasSubstantialBase
  );
}

/**
 * AI 回复进入通用“已交付”判断前，确认最后一份 prototype artifact 确实
 * 能生成页面。返回空串表示可继续；没有 artifact 仍由通用 missing gate 处理。
 */
export function validatePrototypeArtifactDelivery(
  reply: string,
  options?: {
    prd?: string;
    allowedScopes?: string[];
    /** Run the same repair/validation used at commit before the automatic retry gate. */
    validateCandidate?: (html: string) => { ok: true } | { ok: false; reason: string };
  },
): string {
  const prototypeBlock = [...parseArtifactBlocks(reply)]
    .reverse()
    .find((block) => block.type === "prototype");
  if (!prototypeBlock) return "";

  let candidate = sanitizePrototypeCandidateSource(prototypeBlock.content);
  if (looksLikeComponentsPrototypeJson(candidate)) {
    try {
      candidate = compileComponentsPrototype(candidate, {
        prd: options?.prd || "",
      }).html;
    } catch (err) {
      return `组件 JSON 无法编译：${
        err instanceof Error ? err.message : String(err)
      }`;
    }
  }

  // Inspect actual markup, not JS object keys, CSS declarations or comments.
  // Business labels such as "Cards: 10" are content, not proof of a draft.
  const markup = candidate.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi, "");
  if (
    /\bsame\s+shell\b[^<\n]{0,120}(?:\.{3,}|…+)|\b(?:header\s+row|cards?)\s*:\s*(?:\.{3,}|…+)|<(?:div|section|main|article|header|aside|nav|ul|ol|table|tbody|tr)\b[^>]*>\s*(?:\.{3,}|…+)\s*<\/(?:div|section|main|article|header|aside|nav|ul|ol|table|tbody|tr)>/i.test(markup)
  ) {
    return "prototype artifact 仍含设计草稿或 HTML 占位内容，没有交付完整页面";
  }

  if (!looksLikePrototypeHtmlSurface(candidate)) {
    return "prototype artifact 只有说明、占位符或伪代码，没有可预览的 HTML 屏";
  }
  const structureError = validatePrototypeStructureComplete(candidate, options?.allowedScopes);
  if (structureError) return structureError;
  const validated = options?.validateCandidate?.(candidate);
  return validated && !validated.ok ? validated.reason : "";
}
