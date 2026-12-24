import {prototypeHtmlPayload} from '../../shared/prototypeHtmlPayload';
import {parsePrototypePages} from '../../shared/prototypePages';
import { parseFragment } from "parse5";
/**
 * 原型内容消毒（前后端共用）：
 * - 去掉 artifact 前大段英文思考 / 说明，避免 iframe 把纯文本刷成「预览」
 * - 还原 JSON 过转义等由服务端 prototypeSanitize 继续处理
 */

/**
 * 定位真正可渲染的 HTML 文档起点。
 * 必须是「<!DOCTYPE html>…<html」成对，或独立的真实 `<html …>` 开标签；
 * 避免把说明文字里的 `<!DOCTYPE html>` 示例当成文档起点。
 */
export function findPrototypeHtmlDocumentStart(content: string): number {
  const src = String(content || "");
  // 真文档：DOCTYPE 后紧跟 <html
  const paired = src.match(/<!DOCTYPE\s+html[^>]*>\s*<html[\s>]/i);
  if (paired && paired.index != null) return paired.index;
  // 仅 <html lang=…> / <html>，且后面很快出现 head/body/screen（防散文误伤）
  const htmlRe = /<html(\s[^>]*)?>/gi;
  let m: RegExpExecArray | null;
  while ((m = htmlRe.exec(src))) {
    const after = src.slice(m.index, m.index + 800);
    if (/<(head|body|section|div)\b/i.test(after)) return m.index;
  }
  return -1;
}

/** 定位可合并的屏/弹窗片段起点（无整页壳时） */
export function findPrototypeSurfaceFragmentStart(content: string): number {
  const src = String(content || "");
  const pages=parsePrototypePages(src).pages.filter(page=>!page.auto?.dynamic&&page.start>=0);
  return pages.length?Math.min(...pages.map(page=>page.start)):-1;
}

/** A fragment's CSS/scripts are part of its document, never leading prose. */
function hasResourceOnlyPrefix(src: string): boolean {
  const start = findPrototypeSurfaceFragmentStart(src);
  if(start <= 0) return false;
  const prefix = src.slice(0,start);
  return /<(?:style|script|link)\b/i.test(prefix) && !prefix
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
    .replace(/<!--([\s\S]*?)-->/g,'')
    .replace(/<(?:link|meta)\b[^>]*>/gi,'').trim();
}

function leadLooksLikeProse(lead: string): boolean {
  const t = String(lead || "").trim();
  if (t.length < 40) return false;
  const tags = t.match(/<[^>]+>/g) || [];
  const tagChars = tags.join("").length;
  const mostlyProse = tagChars / Math.max(t.length, 1) < 0.08;
  const thinkingCue =
    /Skill\s+template|Key\s+requirements|following\s+the\s+prototype|Self-contained|OMS\s+admin|CMS\s+admin|Additional\s+detail|I\s+(?:will|need|should|am going)|Let\s+me\b|禁止完整\s*HTML|固定流水线|你是资深产品设计/i.test(
      t,
    );
  // 开头像英文段落 / markdown 列表，而不是标签
  const startsAsProse =
    /^[`"'“”]?[A-Za-z\u4e00-\u9fff]/.test(t) && !/^</.test(t);
  return (mostlyProse && startsAsProse) || thinkingCue;
}

/**
 * 切掉 HTML 文档前的思考文 / 说明。
 * 例：`, following the prototype Skill template...` + 后面才是 <!DOCTYPE html>
 */
export function stripPrototypeLeadingProse(content: string): string {
  const src = String(content || "");
  if (!src.trim()) return src;

  if (/^\s*(?:<!DOCTYPE\s+html|<html[\s>])/i.test(src)) return src;

  if (hasResourceOnlyPrefix(src)) return src;
  const docStart = findPrototypeHtmlDocumentStart(src);
  if (docStart > 0) {
    const lead = src.slice(0, docStart);
    if (leadLooksLikeProse(lead) || lead.trim().length >= 80) {
      return src.slice(docStart);
    }
  }

  // 无整页壳：屏片段前若有大段说明，也切掉
  if (docStart < 0) {
    const fragStart = findPrototypeSurfaceFragmentStart(src);
    if (fragStart > 0) {
      const lead = src.slice(0, fragStart);
      if (leadLooksLikeProse(lead) || lead.trim().length >= 120) {
        return src.slice(fragStart);
      }
    }
  }

  return src;
}

/** 是否「只有说明、没有可渲染 HTML」——不该进预览/落库 */
export function isPrototypeProseWithoutHtml(content: string): boolean {
  const raw = String(content || "").trim();
  if (!raw) return true;
  const cleaned = stripPrototypeLeadingProse(raw);
  if (findPrototypeHtmlDocumentStart(cleaned) >= 0) return false;
  if (findPrototypeSurfaceFragmentStart(cleaned) >= 0) return false;
  if (/<!DOCTYPE\s+html|<html[\s>]/i.test(cleaned)) return false;
  return leadLooksLikeProse(raw) || !/<[a-z][\s\S]*>/i.test(cleaned);
}

const INLINE_THINKING =
  /hmm\b|don'?t invent|I'?ll\b|Keep minimal|presumably|Wait —|Sidebar\s+menu|menu items:|like\s+\S+\s+is reasonable/i;

/**
 * 去掉标签之间的英文思考文（AI 常写进 sidebar HTML）。
 * 只清理「明显是说明」的文本节点，不动 script/style。
 */
export function stripInlinePrototypeThinking(html: string): string {
  const src = String(html || "");
  if (!src || !INLINE_THINKING.test(src)) return src;

  const parts = src.split(/(<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>)/gi);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // script/style 原样
      if (!INLINE_THINKING.test(part)) return part;
      return part.replace(/(>)([^<]*)(<)/g, (_m, a: string, text: string, b: string) => {
        if (!INLINE_THINKING.test(text)) return `${a}${text}${b}`;
        let t = text;
        t = t.replace(/--\s*(?:hmm|don'?t invent)[\s\S]*$/i, "");
        t = t.replace(
          /(?:^|\n)\s*(?:Hmm|I'?ll|Keep minimal|don'?t invent|presumably|Wait —|Sidebar\b|menu items:)[^\n]*/gi,
          "",
        );
        t = t.replace(/(?:^|\n)\s*like [^\n]{0,160}/gi, "");
        t = t.replace(/[ \t]{2,}/g, " ");
        return `${a}${t}${b}`;
      });
    })
    .join("");
}

function surfaceScore(frag: string): number {
  const thinking = INLINE_THINKING.test(frag) ? -5000 : 0;
  const ui =
    (frag.match(/<button\b/gi) || []).length * 20 +
    (frag.match(/<input\b/gi) || []).length * 10 +
    (frag.match(/<select\b/gi) || []).length * 10 +
    (frag.match(/kb-group|person-group|kb-filter|filter-card/gi) || []).length * 30 +
    (frag.match(/排期|filter|bar|table/gi) || []).length * 2;
  return thinking + ui + Math.min(frag.length, 8000) / 100;
}

/**
 * 仅去掉同 id 的重复空壳屏。不按 data-scope 合并，以免删掉整页表单。
 * 带 data-pm-embedded / data-parent-screen 的屏一律保留。
 */
export function dedupePrototypeSurfacesByScope(html: string): string {
  const src = String(html || "");
  const re =
    /<(section|div)\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:screen|modal|drawer)\b[^"']*["'][^>]*>/gi;
  type Hit = {
    start: number;
    end: number;
    key: string;
    html: string;
    score: number;
    embedded: boolean;
    kind: "screen" | "overlay";
  };
  const hits: Hit[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const start = m.index;
    const open = m[0];
    const tag = (m[1] || "section").toLowerCase();
    // 简易平衡：按同名闭合标签计深度
    let depth = 1;
    let i = start + open.length;
    const openRe = new RegExp(`<${tag}\\b`, "gi");
    const closeRe = new RegExp(`</${tag}\\s*>`, "gi");
    while (i < src.length && depth > 0) {
      openRe.lastIndex = i;
      closeRe.lastIndex = i;
      const o = openRe.exec(src);
      const c = closeRe.exec(src);
      if (!c) break;
      if (o && o.index < c.index) {
        depth += 1;
        i = o.index + o[0].length;
      } else {
        depth -= 1;
        i = c.index + c[0].length;
        if (depth === 0) {
          const frag = src.slice(start, i);
          const openEnd = frag.indexOf(">");
          const open = openEnd >= 0 ? frag.slice(0, openEnd + 1) : frag.slice(0, 400);
          const id = open.match(/(?:^|\s)id\s*=\s*["']([^"']+)["']/i)?.[1] || "";
          const key = id.trim() || `anon-${start}`;
          const embedded =
            /\bdata-pm-embedded=["']1["']/i.test(frag) ||
            /\bdata-parent-screen=/i.test(frag);
          hits.push({
            start,
            end: i,
            key,
            html: frag,
            score: surfaceScore(frag),
            embedded,
            kind: /\bscreen\b/i.test(
              open.match(/\bclass\s*=\s*["']([^"']*)["']/i)?.[1] || "",
            )
              ? "screen"
              : "overlay",
          });
          // 继续扫描当前表面内部。弹窗通常嵌在 screen 中；若直接跳到整屏
          // 末尾，就永远看不到并清理其中重复的 modal/modal-overlay id。
          re.lastIndex = start + open.length;
          break;
        }
      }
    }
  }
  if (hits.length < 2) return src;

  const bestByKey = new Map<string, Hit>();
  for (const h of hits) {
    const prev = bestByKey.get(h.key);
    // screen 可能先生成空壳、后生成真页面，继续保留内容更丰富的一份；
    // modal/drawer（含 modal-overlay）重复 id 一律保留首份。后续重复弹窗
    // 经常已被错误嵌套，按长度评分反而会选中吞入更多副本的损坏节点。
    if (!prev || (h.kind === "screen" && h.score > prev.score)) {
      bestByKey.set(h.key, h);
    }
  }
  const rawDrop = hits
    .filter(
      (h) =>
        !h.key.startsWith("anon-") &&
        bestByKey.get(h.key) !== h,
    );
  // 若整屏本身已被判定删除，其内部的重复弹窗无需再单独切片；过滤被其它
  // 删除区间完整包含的范围，避免重叠索引造成 HTML 二次截断。
  const drop = rawDrop
    .filter(
      (hit) =>
        !rawDrop.some(
          (outer) =>
            outer !== hit &&
            outer.start <= hit.start &&
            outer.end >= hit.end,
        ),
    )
    .sort((a, b) => b.start - a.start);
  if (!drop.length) return src;
  let out = src;
  for (const d of drop) {
    out = out.slice(0, d.start) + out.slice(d.end);
  }
  return out;
}

/** 看板页 kb-* DOM 配套脚本（替换 AI 合并后遗留的旧 person-* 脚本） */
const KB_KANBAN_PAGE_SCRIPT = `(function(){
  var groups = Array.prototype.slice.call(document.querySelectorAll(".kb-group"));
  var emptyEl = document.getElementById("kbEmpty");
  var monthInput = document.getElementById("kbMonth");
  var personDrop = document.getElementById("kbPersonDrop");
  var personBtn = document.getElementById("kbPersonBtn");
  var checks = Array.prototype.slice.call(
    document.querySelectorAll(".kb-drop-panel input[type=\\"checkbox\\"]"),
  );
  function selectedPeople() {
    return checks.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
  }
  function updatePersonLabel() {
    if (!personBtn) return;
    var n = checks.filter(function (c) { return c.checked; }).length;
    var caret = personBtn.querySelector(".kb-caret");
    personBtn.textContent = "";
    personBtn.appendChild(document.createTextNode(n === 0 ? "全部人员" : "已选 " + n + " 人"));
    if (caret) personBtn.appendChild(caret);
    else {
      var s = document.createElement("span");
      s.className = "kb-caret";
      s.textContent = "▾";
      personBtn.appendChild(s);
    }
  }
  window.kbToggleDrop = function () {
    if (personDrop) personDrop.classList.toggle("open");
  };
  window.kbPersonChanged = updatePersonLabel;
  window.kbFilter = function () {
    var month = monthInput ? monthInput.value : "";
    var people = selectedPeople();
    var shown = 0, total = 0, overdue = 0, soon = 0, normal = 0;
    groups.forEach(function (g) {
      var person = g.getAttribute("data-person") || "";
      var inPeople = people.length === 0 || people.indexOf(person) >= 0;
      var visibleBars = 0;
      Array.prototype.forEach.call(g.querySelectorAll(".kb-bar"), function (bar) {
        var barMonth = bar.getAttribute("data-month") || month;
        var show = inPeople && (!month || barMonth === month);
        bar.style.display = show ? "" : "none";
        if (show) {
          visibleBars++;
          total++;
          var st = bar.getAttribute("data-status") || "";
          if (st === "overdue") overdue++;
          else if (st === "soon") soon++;
          else normal++;
        }
      });
      g.style.display = visibleBars > 0 ? "" : "none";
      if (visibleBars > 0) shown++;
    });
    var stTotal = document.getElementById("kbStatTotal");
    var stOverdue = document.getElementById("kbStatOverdue");
    var stSoon = document.getElementById("kbStatSoon");
    var stNormal = document.getElementById("kbStatNormal");
    if (stTotal) stTotal.textContent = String(total);
    if (stOverdue) stOverdue.textContent = String(overdue);
    if (stSoon) stSoon.textContent = String(soon);
    if (stNormal) stNormal.textContent = String(normal);
    if (emptyEl) emptyEl.style.display = shown === 0 ? "block" : "none";
  };
  window.kbReset = function () {
    checks.forEach(function (c) { c.checked = false; });
    if (monthInput) monthInput.value = "2026-08";
    updatePersonLabel();
    if (personDrop) personDrop.classList.remove("open");
    window.kbFilter();
  };
  if (personBtn && personDrop) {
    personBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      window.kbToggleDrop();
    });
    document.addEventListener("click", function (e) {
      if (!personDrop.contains(e.target)) personDrop.classList.remove("open");
    });
  }
  if (emptyEl) emptyEl.style.display = "none";
  window.kbFilter();
})();`;

const KB_KANBAN_STYLE_PATCH = `
/* pm-kb-kanban-patch */
.kb-page { max-width: 1280px; margin: 0 auto; }
.kb-head { margin-bottom: 16px; }
.kb-head h2 { font-size: 20px; font-weight: 600; color: #1f1f1f; }
.kb-sub { font-size: 13px; color: #8c8c8c; margin-left: 8px; }
.kb-filter { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end; background: #fff; border: 1px solid #e8e8e8; border-radius: 6px; padding: 16px; margin-bottom: 16px; }
.kb-field { flex: 1; min-width: 180px; }
.kb-label { font-size: 13px; color: #666; margin-bottom: 6px; }
.kb-drop { position: relative; }
.kb-drop-btn { width: 100%; height: 32px; border: 1px solid #d9d9d9; border-radius: 4px; background: #fff; padding: 0 10px; text-align: left; cursor: pointer; }
.kb-drop-panel { display: none; position: absolute; top: 36px; left: 0; z-index: 20; width: 100%; min-width: 180px; background: #fff; border: 1px solid #e8e8e8; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,.12); padding: 6px 0; }
.kb-drop.open .kb-drop-panel { display: block; }
.kb-opt { display: flex; align-items: center; gap: 8px; padding: 7px 12px; font-size: 13px; cursor: pointer; }
.kb-actions { display: flex; gap: 10px; }
.kb-btn { height: 32px; padding: 0 16px; border-radius: 4px; font-size: 13px; border: 1px solid #d9d9d9; background: #fff; cursor: pointer; }
.kb-btn-primary { background: #1677ff; border-color: #1677ff; color: #fff; }
.kb-stats { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; font-size: 13px; color: #666; }
.kb-group { border: 1px solid #e8e8e8; border-radius: 6px; margin-bottom: 14px; overflow: hidden; background: #fff; }
.kb-group-head { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: #fafafa; border-bottom: 1px solid #f0f0f0; }
.kb-group-body { padding: 12px 14px 4px; }
.kb-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 1px solid #e8e8e8; border-left-width: 3px; border-radius: 4px; padding: 10px 12px; margin-bottom: 8px; }
.kb-bar[data-status="overdue"] { border-left-color: #f5222d; }
.kb-bar[data-status="soon"] { border-left-color: #fa8c16; }
.kb-bar[data-status="normal"] { border-left-color: #91caff; }
.kb-tag-overdue { color: #f5222d; background: #fff1f0; padding: 2px 8px; border-radius: 10px; font-size: 12px; }
.kb-tag-soon { color: #fa8c16; background: #fff7e6; padding: 2px 8px; border-radius: 10px; font-size: 12px; }
.kb-tag-normal { color: #1677ff; background: #e6f4ff; padding: 2px 8px; border-radius: 10px; font-size: 12px; }
.kb-empty { text-align: center; padding: 56px 16px; color: #8c8c8c; }
`;

/**
 * AI 合并后常见：DOM 已是 kb-*，但 <script> 仍引用旧 personBtn / person-group，iframe 控制台报错。
 */
export function repairStaleKanbanPrototypeScript(html: string): string {
  let next = String(html || "");
  const hasKbDom = /\bkb-group\b|\bid=["']kbPersonBtn["']/i.test(next);
  const hasStaleScript =
    /getElementById\(['"]personBtn['"]\)/.test(next) ||
    /getElementById\(['"]emptyBlock['"]\)/.test(next) ||
    /getElementById\(['"]searchBtn['"]\)/.test(next) ||
    (/querySelectorAll\(['"]\.person-group['"]\)/.test(next) &&
      !/querySelectorAll\(['"]\.kb-group['"]\)/.test(next));
  if (!hasKbDom || !hasStaleScript) return next;
  if (!/<script(?![^>]*\bdata-pm-)/i.test(next)) return next;
  next = next.replace(
    /<script(?![^>]*\bdata-pm-)[^>]*>[\s\S]*?(?:personBtn|person-group|emptyBlock|searchBtn)[\s\S]*?<\/script>/i,
    `<script data-pm-kb-kanban-script="1">${KB_KANBAN_PAGE_SCRIPT}</script>`,
  );
  if (!/\b\.kb-group\b/.test(next) && /<\/style>/i.test(next)) {
    next = next.replace(
      /(<\/style>)(?![\s\S]*<\/style>)/i,
      `${KB_KANBAN_STYLE_PATCH}$1`,
    );
  }
  return next;
}

/** 预览/落库前：切思考文、从混杂 artifact 中抽出最佳可渲染 HTML */
/** All AI preview paths preserve the delivered HTML, including duplicate nodes,
 * literal prose, styles, templates and scripts. Legacy repair helpers below are
 * available only to explicit authoring operations, never called by this entry. */
export function cleanPrototypeHtmlForPreview(content:string):string {return prototypeHtmlPayload(content);}

/** 去掉 markdown ``` 围栏（AI 常在 artifact 里贴示例代码） */
export function stripMarkdownFenceBlocks(text: string): string {
  const whole=String(text||'').trim().match(/^```(?:html|HTML|xml)?\s*\n([\s\S]*?)\n```$/);
  if(whole && /<(?:html|style|section|div|main|article)\b/i.test(whole[1])) return whole[1];
  return String(text || "").replace(
    /```(?:html|HTML|xml|markdown|md)?\s*\n[\s\S]*?\n```/gi,
    "",
  );
}

function scoreFullHtmlDocument(html: string): number {
  let score = surfaceScore(html);
  if (
    /<div\b[^>]*class=["'][^"']*\bcontent\b[^"']*["'][^>]*>\s*<\/div>/i.test(
      html,
    )
  ) {
    score -= 8000;
  }
  if (/<(button|input|select|textarea)/i.test(html)) score += 300;
  if (/kb-group|person-group|filter-card|kb-filter|kb-bar/i.test(html)) {
    score += 800;
  }
  if (/Let me also|Skill template|following the|Write the artifact/i.test(html)) {
    score -= 5000;
  }
  return score;
}

/**
 * 从混杂 artifact 正文中抽出最佳屏/整页 HTML。
 * AI 常把英文思考、``` 示例、空壳与真 UI 混在同一段里。
 */
/** A complete surface fragment owns sibling resources before AND after its markup. */
function isSurfaceFragmentWithResources(source: string): boolean {
  if (!/<(?:script|style|link)\b/i.test(source) || /<(?:html|body)\b/i.test(source)) return false;
  const tree = parseFragment(source, {sourceCodeLocationInfo:true});
  let surface = false, resource = false;
  for (const node of tree.childNodes) {
    if (node.nodeName === "#comment") continue;
    if (node.nodeName === "#text") {
      if ((node as {value:string}).value.trim()) return false;
      continue;
    }
    if (!("tagName" in node)) return false;
    if (!["section","div","main","article","script","style","link","meta"].includes(node.tagName)) return false;
    if (!["link","meta"].includes(node.tagName) && !node.sourceCodeLocation?.endTag) return false;
    if (["script","style","link"].includes(node.tagName)) resource = true;
    if (node.attrs.some(attr => attr.name === "class" && /(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr.value))) surface = true;
  }
  return surface && resource;
}

export function extractBestPrototypeHtmlFromMessyArtifact(content: string): string {
  const src = String(content || "").trim();
  if (!src) return src;
  if (hasResourceOnlyPrefix(src) || isSurfaceFragmentWithResources(src)) return src;

  // 已经是单一、闭合的完整 HTML 文档时必须原样保留。
  // 旧逻辑会因整站评分偏低，转而挑出其中分数最高的一个 screen，导致多页原型在
  // getDocument 的读时自愈中被永久截成单页。
  if (
    (src.match(/<!doctype\s+html\b/gi) || []).length <= 1 &&
    (src.match(/<html\b/gi) || []).length === 1 &&
    /^(?:<!doctype\s+html\b[\s\S]*?)?<html\b/i.test(src) &&
    /<\/html\s*>(?:\s|<!--[\s\S]*?-->)*$/i.test(src)
  ) {
    return src;
  }

  // HTML permits omitted final body/html end tags. A single authored document
  // must never be reduced to its highest-scoring screen: that loses CSS, JS,
  // sibling pages and dialogs. Only accept a completed final element here;
  // an unfinished script/style must remain subject to normal delivery checks.
  const oneDocument=(src.match(/<html\b/gi)||[]).length===1 && (src.match(/<!doctype\s+html\b/gi)||[]).length<=1;
  if(oneDocument && /^(?:<!doctype\s+html[^>]*>\s*)?<html\b/i.test(src) &&
     /<\/(?:body|section|div|main|article|script)\s*>\s*$/i.test(src) &&
     (src.match(/<script\b/gi)||[]).length===(src.match(/<\/script\s*>/gi)||[]).length &&
     (src.match(/<style\b/gi)||[]).length===(src.match(/<\/style\s*>/gi)||[]).length){
    return src+'\n'+(/<\/body\s*>\s*$/i.test(src)?'':'</body>')+'\n</html>';
  }

  const completeDocs: string[] = [];
  const docRe = /<!DOCTYPE\s+html[\s\S]*?<\/html\s*>/gi;
  let dm: RegExpExecArray | null;
  while ((dm = docRe.exec(src))) {
    completeDocs.push(dm[0].trim());
  }
  if (completeDocs.length) {
    completeDocs.sort(
      (a, b) => scoreFullHtmlDocument(b) - scoreFullHtmlDocument(a),
    );
    const best = completeDocs[0];
    if (scoreFullHtmlDocument(best) > 0) return best;
  }

  const docStart = findPrototypeHtmlDocumentStart(src);
  if (docStart >= 0) {
    const doc = src.slice(docStart);
    if (/<\/html\s*>/i.test(doc) && scoreFullHtmlDocument(doc.trim()) > 0) {
      return doc.trim();
    }
  }

  type Hit = { start: number; end: number; html: string; score: number };
  const hits: Hit[] = [];
  const re =
    /<(section|div)\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:screen|modal|drawer)\b[^"']*["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const start = m.index;
    const tag = (m[1] || "section").toLowerCase();
    let depth = 1;
    let i = start + m[0].length;
    const openRe = new RegExp(`<${tag}\\b`, "gi");
    const closeRe = new RegExp(`</${tag}\\s*>`, "gi");
    while (i < src.length && depth > 0) {
      openRe.lastIndex = i;
      closeRe.lastIndex = i;
      const o = openRe.exec(src);
      const c = closeRe.exec(src);
      if (!c) break;
      if (o && o.index < c.index) {
        depth += 1;
        i = o.index + o[0].length;
      } else {
        depth -= 1;
        i = c.index + c[0].length;
        if (depth === 0) {
          const frag = src.slice(start, i);
          hits.push({ start, end: i, html: frag, score: surfaceScore(frag) });
          re.lastIndex = i;
          break;
        }
      }
    }
  }

  if (!hits.length) {
    if (docStart >= 0) return src.slice(docStart).trim();
    return src;
  }

  // 模型按要求只交回页面和它的弹窗时，不能因为页面更长就把弹窗丢掉。
  // 只有这些表面彼此不嵌套、中间只剩空白时才整段保留；混有思考文字时仍只取内容最完整的一份。
  const topLevel = hits
    .filter(
      (hit) =>
        !hits.some(
          (other) =>
            other !== hit && other.start <= hit.start && other.end >= hit.end,
        ),
    )
    .sort((a, b) => a.start - b.start);
  if (topLevel.length > 1) {
    let cursor = 0;
    let onlyWhitespaceOutside = true;
    for (const hit of topLevel) {
      if (src.slice(cursor, hit.start).trim()) {
        onlyWhitespaceOutside = false;
        break;
      }
      cursor = hit.end;
    }
    if (onlyWhitespaceOutside && !src.slice(cursor).trim()) {
      const opening = (html: string) => html.slice(0, html.indexOf(">") + 1);
      const hasPage = topLevel.some((hit) =>
        /\bclass\s*=\s*["'][^"']*\bscreen\b/i.test(opening(hit.html)),
      );
      const hasOverlay = topLevel.some((hit) =>
        /\bclass\s*=\s*["'][^"']*\b(?:modal|drawer)\b/i.test(opening(hit.html)),
      );
      if (hasPage && hasOverlay) {
        return src.slice(topLevel[0].start, topLevel[topLevel.length - 1].end).trim();
      }
    }
  }

  hits.sort((a, b) => b.score - a.score || b.start - a.start);
  const best = hits[0];
  if (best.score <= 0 && docStart >= 0) return src.slice(docStart).trim();
  return best.html.trim();
}
