import {prototypeHtmlPayload} from '../../shared/prototypeHtmlPayload';
import {repairPrototypeLocally} from './prototypeLocalRepair.js';
import {compileComponentsPrototype,looksLikeComponentsPrototypeJson} from '../../web/src/compileComponentsPrototype.ts';
import {repairDetachedPrototypeDialogs,repairDetachedPrototypePages} from '../../web/src/prototypeDialogStructure.js';
import { dedupeCssRuleBlocks } from "./cssScopeRules.js";
import { repairInlineSurfaceVisibility } from "./prototypeInlineVisibility.js";
/**
 * 原型 HTML 落库前消毒：还原 JSON 过转义，避免 class=\"screen\" 导致整站解析失败；
 * 并切掉 artifact 前大段英文思考文，避免 iframe 把说明刷成「预览」。
 */

import { pruneImpossiblePrototypeCss } from "./prototypeCssReachability.js";
import {
  dedupeSemanticPrototypeOverlays,
  ensureActionOverlayInteractions,
  repairMisplacedAutoActionOverlays,
} from "./prototypeActionInteractions.js";
import { ensureFreeNoStyleVisualBaseline } from "./prototypeFreeStyleBaseline.js";
import { ensureOverlayPanelBaseline } from "./prototypeOverlayBaseline.js";
import { ensureStablePrototypeSurfaceIds } from "./prototypeSafety.js";
import { ensurePrototypeMenusDisplayOnly } from "./prototypeMenuDisplayOnly.js";
import {
  repairPrototypeOnclickInnerHtmlBleed,
  repairPrototypeScriptNestedQuotes,
} from "./prototypeScriptQuoteRepair.js";
import {
  cleanPrototypeHtmlForPreview,
  stripPrototypeLeadingProse,
  extractBestPrototypeHtmlFromMessyArtifact,
} from "../../web/src/prototypeSanitize.ts";

export {
  cleanPrototypeHtmlForPreview,
  stripPrototypeLeadingProse,
  extractBestPrototypeHtmlFromMessyArtifact,
} from "../../web/src/prototypeSanitize.ts";

function extractPrototypeFromEmbeddedJson(src: string): string | null {
  const marker = '"prototype":"';
  const at = src.indexOf(marker);
  if (at < 0) return null;
  let i = at + marker.length;
  let out = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      const n = src[i + 1];
      if (n === undefined) break;
      if (n === "n") out += "\n";
      else if (n === "r") out += "\r";
      else if (n === "t") out += "\t";
      else if (n === '"' || n === "\\" || n === "/") out += n;
      else if (n === "u" && /^[0-9a-fA-F]{4}/.test(src.slice(i + 2, i + 6))) {
        out += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16));
        i += 6;
        continue;
      } else out += n;
      i += 2;
      continue;
    }
    if (ch === '"') break;
    out += ch;
    i += 1;
  }
  if (!/<!DOCTYPE html|<html[\s>]|class=["']screen\b/i.test(out)) return null;
  if ((out.match(/\b(?:class|id)=["']/g) || []).length < 3) return null;
  return out;
}

/**
 * 还原被 JSON.stringify 过的原型 HTML，或从误写入的快照 JSON 中抽出 prototype。
 */
export function repairEscapedPrototypeHtml(html: string): string {
  const src = String(html || "");
  if (!src) return src;

  // An HTML document may legitimately contain JSON examples. Never replace
  // the outer document with a nested snapshot's prototype. Truncated HTML
  // spliced with snapshot JSON is corruption, not an escaped document.
  const markerAt = src.indexOf('"prototype":"');
  if (markerAt >= 0 && /<!doctype\s+html|<html[\s>]/i.test(src.slice(0, markerAt))) {
    if (!/<\/html\s*>(?:\s|<!--[\s\S]*?-->)*$/i.test(src)) {
      throw new Error("原型内容损坏：HTML 中混入快照数据，已阻止自动覆盖。请从完整源码历史或分享版本恢复。");
    }
    return src;
  }

  const fromJson = extractPrototypeFromEmbeddedJson(src);
  if (fromJson) return fromJson;

  const escAttr = (src.match(/=\s*\\"/g) || []).length;
  const normalAttr = (src.match(/=\s*"/g) || []).length;
  if (escAttr < 8 || escAttr <= normalAttr) return src;

  let unescaped = "";
  try {
    unescaped = JSON.parse(`"${src.replace(/\u2028|\u2029/g, "")}"`) as string;
  } catch {
    unescaped = src
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) =>
        String.fromCharCode(parseInt(h, 16)),
      )
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\"/g, '"')
      .replace(/\\\//g, "/")
      .replace(/\\\\/g, "\\");
  }

  const nextClass = (unescaped.match(/class="/g) || []).length;
  if (nextClass >= 8 && nextClass > normalAttr) return unescaped;
  return src;
}

/**
 * AI/组件合并异常时，可能把同一批 CSS 规则反复追加进一个 style，最终膨胀到几十 MB。
 * 这里只删除字节完全相同的顶层规则，保留最后出现位置及层叠顺序，不改变正常层叠语义。
 */
export function dedupeExactPrototypeCssRules(content: string): string {
  return String(content || "").replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (full, open: string, css: string, close: string) => {
      if (css.length < 256_000) return full;
      return `${open}${dedupeCssRuleBlocks(css)}${close}`;
    },
  );
}

/** 原型保存/读取时统一消毒 */
export function sanitizePrototypeContent(content: string,options:{legacyPresentationRepair?:boolean}={}): string {
  if(!options.legacyPresentationRepair)return preserveAuthoredPrototypeSource(content);
  const repaired = repairEscapedPrototypeHtml(String(content || ""));
  // 顺序：修 onclick 漏码 → 菜单仅展示 → 稳定 id → 修脚本 → 补操作弹窗 → 去重弹窗 → 再修脚本 → 底线 CSS。
  return ensureOverlayPanelBaseline(
    ensureFreeNoStyleVisualBaseline(
      repairPrototypeScriptNestedQuotes(
        repairMisplacedAutoActionOverlays(
          dedupeSemanticPrototypeOverlays(
            ensureActionOverlayInteractions(
              repairMisplacedAutoActionOverlays(
                repairPrototypeScriptNestedQuotes(
                  ensureStablePrototypeSurfaceIds(
                    ensurePrototypeMenusDisplayOnly(
                      repairPrototypeOnclickInnerHtmlBleed(
                        dedupeExactPrototypeCssRules(
                          pruneImpossiblePrototypeCss(
                            repairInlineSurfaceVisibility(
                              repairDetachedPrototypePages(
                                repairDetachedPrototypeDialogs(
                                  cleanPrototypeHtmlForPreview(repaired),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/** Validation must not manufacture page changes, CSS coverage or new dialogs.
 * Presentation enrichment remains in the save/preview pipeline, after acceptance.
 */
/** Legacy repair is an explicit system-component operation, never an AI default. */
export function sanitizePrototypeCandidateSource(content: string,options:{legacyPresentationRepair?:boolean}={}): string {
  if(!options.legacyPresentationRepair)return looksLikeComponentsPrototypeJson(content)?compileComponentsPrototype(content).html:preserveAuthoredPrototypeSource(content);
  if(looksLikeComponentsPrototypeJson(content))content=compileComponentsPrototype(content).html;
  return repairPrototypeLocally(repairPrototypeScriptNestedQuotes(
    ensureStablePrototypeSurfaceIds(
      repairPrototypeOnclickInnerHtmlBleed(
        dedupeExactPrototypeCssRules(
          cleanPrototypeHtmlForPreview(repairEscapedPrototypeHtml(String(content || ""))),
        ),
      ),
    ),
  ));
}

/** Decode the artifact envelope without rewriting valid business HTML/CSS/JS. */
export function preserveAuthoredPrototypeSource(content:string):string {
 // Keep the corruption guard, but never extract another document from JSON.
 if(/"prototype":"/.test(content)&&/^\s*</.test(content))repairEscapedPrototypeHtml(content);
 if(/"prototype"\s*:/.test(content)&&!/^\s*</.test(content))return content;
 return prototypeHtmlPayload(content);
}
