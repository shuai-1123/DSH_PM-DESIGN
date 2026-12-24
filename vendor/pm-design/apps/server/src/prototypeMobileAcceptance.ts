import { parsePrototypeReadOnly as parse } from "./prototypeReadCache.js";

type Node = { tagName?: string; attrs?: { name: string; value: string }[]; childNodes?: Node[]; parentNode?: Node; value?: string };
const attr = (n: Node, key: string) => n.attrs?.find(a => a.name === key)?.value || "";
const has = (n: Node, key: string) => n.attrs?.some(a => a.name === key);
const classes = (n: Node) => attr(n, "class").split(/\s+/);
const screen = (n: Node) => classes(n).includes("screen");
const overlay = (n: Node) => classes(n).some(c => ["modal", "drawer"].includes(c)) || attr(n, "role") === "dialog";
const identity = (n: Node) => `${attr(n, "class")} ${attr(n, "id")} ${attr(n, "data-pm-mobile-role")}`;
const text = (n: Node): string => ["script", "style", "template"].includes(n.tagName || "") ? "" : (n.value || "") + (n.childNodes || []).map(text).join("");
function descendants(n: Node): Node[] {
  return (n.childNodes || []).flatMap(c => screen(c) || overlay(c) || ["script", "style", "template"].includes(c.tagName || "") ? [] : [c, ...descendants(c)]);
}
function all(n: Node): Node[] { return [n, ...(n.childNodes || []).flatMap(all)]; }
const isBack = (n: Node) => /(?:^|[\s_-])back(?:$|[\s_-])/.test(identity(n)) && !/back-slot/.test(identity(n)) || /^(返回|后退|back)$/i.test(attr(n, "aria-label")) || /^(返回|后退|[‹←❮])$/.test(text(n).trim());

// Conservative static CSS evidence, not a browser/computed-style substitute.
// Match compound selectors and descendant/child combinators against actual DOM;
// unrelated screen rules and CSS declarations/comments cannot count as coverage.
function compound(n: Node, s: string): boolean {
  let rest = s.replace(/\[([\w-]+)(?:\s*=\s*["']?([^\]"']+)["']?)?\]/g, (_, key, value) => {
    if (!has(n, key) || value !== undefined && attr(n, key) !== value.trim()) return "!";
    return "";
  });
  rest = rest.replace(/([.#])([\w-]+)/g, (_, kind, name) => (kind === "." ? classes(n).includes(name) : attr(n, "id") === name) ? "" : "!");
  return rest === "" || rest === "*" || rest.toLowerCase() === n.tagName;
}
function matches(n: Node, selector: string): boolean {
  if (/[:+~|\\]/.test(selector)) return false;
  const tokens = selector.trim().replace(/\s*>\s*/g, " > ").split(/\s+(?![^\[]*\])/);
  const visit = (node: Node | undefined, i: number): boolean => {
    if (!node || !compound(node, tokens[i])) return false;
    if (i === 0) return true;
    if (tokens[i - 1] === ">") return visit(node.parentNode, i - 2);
    for (let p = node.parentNode; p; p = p.parentNode) if (visit(p, i - 1)) return true;
    return false;
  };
  return visit(n, tokens.length - 1);
}
type Rule = { selector: string; body: string; weight: number };
// Evaluate simple mobile media queries at the studio's 375px portrait viewport.
// Unknown conditional groups are omitted rather than treated as unconditional CSS.
function mobileCss(css: string): string {
  let out = "", cursor = 0;
  const blocks = /@(media|supports|keyframes|font-face|container|layer)[^{]*\{/g;
  let match: RegExpExecArray | null;
  while ((match = blocks.exec(css))) {
    out += css.slice(cursor, match.index);
    let depth = 1, end = blocks.lastIndex;
    while (end < css.length && depth) { if (css[end] === "{") depth++; if (css[end] === "}") depth--; end++; }
    const condition = match[0].slice(6, -1).trim();
    const applicable = match[1] === "layer" || match[1] === "media" && condition.split(",").some(query => {
      if (/print|not|prefers-|resolution/.test(query)) return false;
      if (/landscape/.test(query)) return false;
      const sizes = [...query.matchAll(/(min|max)-width\s*:\s*([\d.]+)px/g)];
      if (sizes.some(m => m[1] === "min" ? 375 < Number(m[2]) : 375 > Number(m[2]))) return false;
      return !query.replace(/\((?:min|max)-width\s*:\s*[\d.]+px\)|\(orientation\s*:\s*portrait\)|\b(?:screen|all|only|and)\b/g, "").trim();
    });
    if (applicable) out += mobileCss(css.slice(blocks.lastIndex, end - 1));
    cursor = end; blocks.lastIndex = end;
  }
  return out + css.slice(cursor);
}
function rules(html: string): Rule[] {
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  return [...mobileCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(m => m[1].trim().startsWith("@") ? [] : m[1].split(",").map(selector => ({
    selector: selector.trim(), body: m[2],
    weight: (selector.match(/#[\w-]+/g) || []).length * 100 + (selector.match(/\.[\w-]+|\[[^\]]+\]/g) || []).length * 10 + (selector.match(/(?:^|[\s>])[a-z][\w-]*/g) || []).length,
  })));
}
function style(n: Node, css: Rule[], pseudo = ""): Map<string, string> {
  const values = new Map<string, { value: string; weight: number }>();
  const apply = (body: string, weight: number) => {
    for (const declaration of body.split(";")) {
      const colon = declaration.indexOf(":");
      if (colon < 0) continue;
      const name = declaration.slice(0, colon).trim().toLowerCase();
      const value = declaration.slice(colon + 1).trim();
      const rank = weight + (/!important/i.test(value) ? 10000 : 0);
      if ((values.get(name)?.weight ?? -1) <= rank) values.set(name, { value: value.replace(/\s*!important/i, "").trim(), weight: rank });
    }
  };
  for (const rule of css) {
    const suffix = rule.selector.match(/::?(before|after)$/)?.[0] || "";
    if ((pseudo ? suffix.replace(/^:+/, "") === pseudo : !suffix) && matches(n, suffix ? rule.selector.slice(0, -suffix.length) : rule.selector)) apply(rule.body, rule.weight);
  }
  if (!pseudo) apply(attr(n, "style"), 1000);
  return new Map([...values].map(([key, item]) => [key, item.value]));
}
function hidden(n: Node, root: Node, css: Rule[]): boolean {
  for (let p: Node | undefined = n; p; p = p.parentNode) {
    const s = style(p, css);
    // Inactive screens are deliberately hidden until selected in preview.
    if (p !== root && (has(p, "hidden") || s.get("display") === "none" || /^(hidden|collapse)$/.test(s.get("visibility") || "") || s.get("opacity") === "0")) return true;
    if (p === root) break;
  }
  return false;
}
function graphic(n: Node, root: Node, css: Rule[]): boolean {
  return [n, ...descendants(n)].some(el => {
    if (hidden(el, root, css)) return false;
    if (el.tagName === "svg" && descendants(el).some(c => ["path", "polyline", "line", "use"].includes(c.tagName || ""))) return true;
    if (el.tagName === "img" && attr(el, "src")) return true;
    if (el.value?.trim()) return true;
    return [style(el, css), style(el, css, "before"), style(el, css, "after")].some(s => {
      const content = s.get("content");
      return Boolean(content && !/^(none|normal|["']{2})$/.test(content)) ||
        Boolean((s.get("border-left") || s.get("border-right")) && (s.get("border-bottom") || s.get("border-top"))) ||
        Boolean(s.get("background-image") || s.get("mask-image"));
    });
  });
}

export type MobileAcceptanceOptions = { beforeHtml?: string; allowedSurfaceIds?: string[]; allowedScopes?: string[]; userIntent?: string };
/** Run on the FINAL merged candidate, regardless of screenshot presence or delivery protocol. */
export function validateMobilePrototypeAcceptance(html: string, options: MobileAcceptanceOptions = {}): string | null {
  const document = parse(html) as Node;
  const css = rules(html);
  const previous = all(parse(options.beforeHtml || "") as Node).filter(screen);
  const failures: string[] = [];
  for (const root of all(document).filter(n => screen(n) && attr(n, "data-pm-platform") === "mobile")) {
    const id = attr(root, "id"), scope = attr(root, "data-scope");
    if (options.allowedSurfaceIds?.length ? !options.allowedSurfaceIds.includes(id) : options.allowedScopes?.length && !options.allowedScopes.includes(scope)) continue;
    if (has(root, "data-pm-embedded") || attr(root, "data-pm-navigation") === "none") continue;
    const rootStyle = style(root, css);
    for (const [property, viewport] of [["width", 375], ["max-width", 375], ["height", 812], ["max-height", 812]] as const) {
      const value = rootStyle.get(property) || "";
      if (/^\d+(?:\.\d+)?px$/.test(value) && Number.parseFloat(value) !== viewport) failures.push(`移动端「${scope || id}」根页面 ${property}:${value} 与 ${viewport}px 预览视口不匹配；根页面宽度使用100%，高度使用100dvh/100vh，正文独立滚动，不要在手机框内再固定一层手机画布`);
    }
    const nodes = descendants(root);
    const nav = nodes.find(n => n.tagName === "header" || /(?:^|[\s_-])(?:topbar|navbar|top-nav|app-bar|mobile-nav)(?:$|[\s_-])/.test(identity(n)) || attr(n, "data-pm-mobile-role") === "navigation");
    const label = `移动端「${scope || id}」`;
    if (!nav) { failures.push(`${label}缺少页内顶部导航和可见标题（文档 title 不算页面标题）`); continue; }
    const navNodes = descendants(nav);
    const title = navNodes.find(n => /^(h1|h2|h3)$/.test(n.tagName || "") || /(?:^|[\s_-])title(?:$|[\s_-])/.test(identity(n))) || navNodes.find(n => n.tagName && !isBack(n) && /[\p{L}\p{N}]/u.test(text(n)));
    if (!title || !text(title).trim() || hidden(title, root, css)) failures.push(`${label}导航标题缺失、为空或被隐藏`);
    const navStyle = style(nav, css);
    const titleStyle = title ? style(title, css) : new Map<string, string>();
    // A mobile header may stack a status bar and a separate title row. Only
    // ancestors of the actual title count; a flex sibling is not evidence.
    const titleContainers: Map<string,string>[] = [];
    for(let parent=title?.parentNode;parent;parent=parent.parentNode){
      titleContainers.push(style(parent,css));
      if(parent===nav)break;
    }
    const containers=titleContainers.length?titleContainers:[navStyle];
    if (!containers.some(s=>/^(flex|inline-flex|grid|inline-grid)$/.test(s.get("display") || "") || s.get("text-align")==="center") && !/^(absolute|fixed)$/.test(titleStyle.get("position") || "")) failures.push(`${label}导航缺少匹配当前 DOM 的布局 CSS（${attr(nav, "class") || nav.tagName}），请同步 class 与样式并居中标题`);
    if (title && ![titleStyle.get("text-align"), titleStyle.get("justify-self"), ...containers.flatMap(s=>[s.get("text-align"),s.get("justify-content")])].includes("center") && !(titleStyle.get("left") === "50%" && /translate/.test(titleStyle.get("transform") || ""))) failures.push(`${label}导航标题缺少居中样式，请使用对称导航列及 text-align:center，避免左右按钮挤偏标题`);
    const backs = navNodes.filter(isBack);
    const old = previous.find(n => attr(n, "id") === id);
    const requiresBack = Boolean(attr(root, "data-parent-screen")) || /详情|编辑|新建|新增/.test(scope) || /返回|后退|back button/i.test(options.userIntent || "") || Boolean(old && descendants(old).some(isBack));
    if (requiresBack && !backs.length) failures.push(`${label}缺少返回按钮；保留或连接真实的上级页面`);
    for (const back of backs.filter(n => !n.parentNode || !backs.includes(n.parentNode))) {
      if (!graphic(back, root, css)) failures.push(`${label}返回按钮没有可见箭头/文字（${attr(back, "class") || back.tagName}）；空 span 或 aria-label 不能显示箭头，请使用 SVG、文字或有效 CSS`);
      if (hidden(back, root, css)) failures.push(`${label}返回按钮被隐藏`);
    }
    if (hidden(nav, root, css)) failures.push(`${label}顶部导航被隐藏`);
  }
  return failures.length ? `【移动端验收失败】${failures.slice(0, 6).join("；")}。只修复授权页面，再提交完整候选稿验收。` : null;
}

/** Shared by file/artifact/operation retries; do not invent a host or change other screens. */
export function mobilePrototypeRepairInstruction(reason: string): string {
  if (!reason.includes("【移动端验收失败】")) return "";
  return "\n【移动端定向自动修复】读取当前候选稿和正式源码，逐项修复上述导航缺陷。标题必须在页内可见并居中；返回控件必须有真实可见的 SVG/文字/CSS 箭头和足够触控区域，沿用实际上级页面及返回交互，不得编造目标或仅补 aria-label。修改 class 时同步对应 CSS，不能只沿用旧类样式。文件/HTML 模式将新增样式限定在授权 screen；结构化节点操作用 set_style 和 SVG/文字节点，禁止越权修改公共样式。根页面和手机壳宽度使用100%、高度跟随视口，清除旧的固定 width/max-width/height/max-height 及居中外边距，正文独立滚动。首页不强加返回键或底部导航。完成后重新提交验收；未通过不得宣称已修复或保存。";
}
