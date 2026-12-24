/**
 * 修复原型脚本两类常见损坏：
 * 1) 单引号拼 HTML 时写 onclick="fn('pm-…')"，把字符串掐断 → Unexpected identifier 'pm'
 * 2) 自动补弹窗误插入 script 内部，打断 document.getElementById 等语句
 * 3) 按钮 onclick 双引号属性里再拼带 class="…" 的 HTML（innerHTML），浏览器提前结束属性，
 *    后续脚本变成页面可见文字（如 …appendChild…})()">确定）
 */

import { Script } from "node:vm";

const ONCLICK_NESTED_SINGLE =
  /\bonclick="((?:[A-Za-z_$][\w$]*)\()(['"])([^'"\\]+)\2(\)[^"]*)"/g;
const ONCLICK_NESTED_DOUBLE =
  /\bonclick='((?:[A-Za-z_$][\w$]*)\()(['"])([^'"\\]+)\2(\)[^']*)'/g;

function scriptIsValid(body: string): boolean {
  try {
    new Script(body);
    return true;
  } catch {
    return false;
  }
}

function escapeRegExp(value: string): string {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractBalancedDiv(
  source: string,
  start: number,
): { end: number; html: string } | null {
  if (!/^<div\b/i.test(source.slice(start))) return null;
  let depth = 0;
  const re = /<\/?div\b[^>]*>/gi;
  re.lastIndex = start;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) {
    if (/^<\//.test(match[0])) {
      depth -= 1;
      if (depth === 0) {
        const end = match.index + match[0].length;
        return { end, html: source.slice(start, end) };
      }
      continue;
    }
    if (!/\/>$/.test(match[0])) depth += 1;
  }
  return null;
}

function repairNestedQuotesInBody(body: string): string {
  let next = body;
  for (let round = 0; round < 4; round += 1) {
    if (scriptIsValid(next)) return next;
    const before = next;
    next = next.replace(
      ONCLICK_NESTED_SINGLE,
      (_m, fnOpen: string, _q: string, id: string, fnRest: string) =>
        `onclick="${fnOpen}\\'${id}\\'${fnRest}"`,
    );
    next = next.replace(
      ONCLICK_NESTED_DOUBLE,
      (_m, fnOpen: string, _q: string, id: string, fnRest: string) =>
        `onclick='${fnOpen}\\"${id}\\"${fnRest}'`,
    );
    if (next === before) break;
  }
  return next;
}

function pullLeakedModalsFromBody(body: string): {
  body: string;
  leaked: string[];
} {
  const leaked: string[] = [];
  let next = body;
  for (let guard = 0; guard < 20; guard += 1) {
    const at = next.search(
      /<div\b[^>]*(?:\bdata-pm-auto-action=["'][^"']*["']|class=["'][^"']*\bmodal\b[^"']*["'])[^>]*>/i,
    );
    if (at < 0) break;
    const extracted = extractBalancedDiv(next, at);
    if (!extracted) break;
    leaked.push(extracted.html.trim());
    next = `${next.slice(0, at)}${next.slice(extracted.end)}`;
  }
  // 误插入常打断 document.getElementById / querySelector
  next = next.replace(
    /(\bdocument\.)\s+(?=getElementById|querySelector|querySelectorAll)/g,
    "$1",
  );
  return { body: next, leaked };
}

function idExistsOutsideScripts(html: string, id: string): boolean {
  const withoutScripts = String(html || "").replace(
    /<script\b[^>]*>[\s\S]*?<\/script>/gi,
    " ",
  );
  return new RegExp(`\\bid=["']${escapeRegExp(id)}["']`, "i").test(
    withoutScripts,
  );
}

const ONCLICK_INNERHTML_LEAK_END =
  /;\s*[A-Za-z_$][\w$]*\.appendChild\([^)]*\);\s*document\.getElementById\((['"])([^'"]+)\1\)\.classList\.(add|remove)\((['"])([^'"]+)\4\);\s*\}\)\(\)\s*"?\s*(?:>|&gt;)\s*([^<\n]{1,16})/gi;

function extractButtonClassNear(html: string, buttonStart: number): string {
  const head = html.slice(buttonStart, buttonStart + 280);
  const m = head.match(/\bclass\s*=\s*(["'])([^"']*)\1/i);
  return (m?.[2] || "btn btn-primary").trim() || "btn btn-primary";
}

function findBrokenOnclickInnerHtmlButtonStart(
  html: string,
  leakAt: number,
): number {
  const lookback = Math.min(leakAt, 12_000);
  const from = leakAt - lookback;
  const window = html.slice(from, leakAt);
  const matches = [...window.matchAll(/<button\b/gi)];
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const local = matches[i]?.index;
    if (local == null) continue;
    const abs = from + local;
    const slice = html.slice(abs, leakAt + 80);
    if (!/\bonclick\s*=\s*"\s*\(function\s*\(/i.test(slice)) continue;
    if (!/\.innerHTML\s*=\s*'/i.test(slice)) continue;
    return abs;
  }
  return -1;
}

/**
 * 修复：onclick="…innerHTML='<td class="…"…" 引号掐断后，脚本漏到页面上。
 * 收成「关弹窗」按钮，避免继续把带属性的 HTML 塞进 onclick。
 */
export function repairPrototypeOnclickInnerHtmlBleed(html: string): string {
  let next = String(html || "");
  let searchFrom = 0;
  for (let guard = 0; guard < 20; guard += 1) {
    ONCLICK_INNERHTML_LEAK_END.lastIndex = searchFrom;
    const hit = ONCLICK_INNERHTML_LEAK_END.exec(next);
    if (!hit || hit.index == null) break;
    const buttonStart = findBrokenOnclickInnerHtmlButtonStart(next, hit.index);
    const modalId = hit[2];
    const listAction = hit[3];
    const listClass = hit[5];
    const label = String(hit[6] || "确定").trim() || "确定";
    let end = hit.index + hit[0].length;
    const after = next.slice(end).match(/^\s*<\/button>/i);
    if (after) end += after[0].length;
    if (buttonStart < 0) {
      // 找不到开标签时，至少擦掉漏到页面上的脚本尾巴，只留按钮文字
      next = `${next.slice(0, hit.index)}${label}${next.slice(end)}`;
      searchFrom = hit.index + label.length;
      continue;
    }
    const classes = extractButtonClassNear(next, buttonStart);
    const onclick = `document.getElementById('${modalId}').classList.${listAction}('${listClass}')`;
    const replacement = `<button type="button" class="${classes}" onclick="${onclick}">${label}</button>`;
    next = `${next.slice(0, buttonStart)}${replacement}${next.slice(end)}`;
    searchFrom = buttonStart + replacement.length;
  }
  return next;
}

/**
 * 修复 script 内掐引号，并捞出误插入的弹窗 HTML。
 * 只在修好语法时替换；捞出的弹窗补到 body 末尾（若不存在）。
 */
export function repairPrototypeScriptNestedQuotes(html: string): string {
  const leaked: string[] = [];
  let next = String(html || "").replace(
    /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (full, open: string, body: string, close: string) => {
      if (!String(body || "").trim()) return full;
      if (scriptIsValid(body)) return full;

      let candidate = repairNestedQuotesInBody(body);
      if (!scriptIsValid(candidate)) {
        const pulled = pullLeakedModalsFromBody(candidate);
        candidate = repairNestedQuotesInBody(pulled.body);
        leaked.push(...pulled.leaked);
      } else if (/data-pm-auto-action|class=["'][^"']*\bmodal\b/i.test(candidate)) {
        // 引号修好后若仍夹着弹窗 HTML，一并捞出
        const pulled = pullLeakedModalsFromBody(candidate);
        if (scriptIsValid(pulled.body)) {
          candidate = pulled.body;
          leaked.push(...pulled.leaked);
        }
      }

      if (!scriptIsValid(candidate)) return full;
      return `${open}${candidate}${close}`;
    },
  );

  for (const block of leaked) {
    const id = block.match(/\bid=["']([^"']+)["']/i)?.[1];
    if (id && idExistsOutsideScripts(next, id)) continue;
    if (/<\/body>/i.test(next)) {
      next = next.replace(/<\/body>/i, `${block}\n</body>`);
    } else {
      next += `\n${block}\n`;
    }
  }
  return next;
}
