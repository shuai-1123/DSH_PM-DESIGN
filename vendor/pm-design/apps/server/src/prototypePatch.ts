/**
 * 点选局部改原型：把模型返回的片段合并进「当前原型」，
 * 避免整页覆盖导致点选外内容被改写。
 */

export function extractTypedArtifacts(
  text: string,
): Array<{ type: string; content: string }> {
  const out: Array<{ type: string; content: string }> = [];
  const re = /<artifact(?:\s+type=["']([^"']+)["'])?>([\s\S]*?)<\/artifact>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out.push({
      type: String(m[1] || "").toLowerCase().trim(),
      content: m[2].trim(),
    });
  }
  return out;
}

/** 从助手回复抽出 prototype-patch 片段（可多段，取第一个非空） */
export function extractPrototypePatchFragments(text: string): string[] {
  return extractTypedArtifacts(text)
    .filter((a) => a.type === "prototype-patch" || a.type === "prototype_patch")
    .map((a) => a.content.trim())
    .filter(Boolean);
}

export function extractFullPrototypeArtifact(text: string): string | null {
  const arts = extractTypedArtifacts(text);
  const hit = arts.find(
    (a) =>
      a.type === "prototype" ||
      (!a.type && /<!DOCTYPE html|<html[\s>]/i.test(a.content)),
  );
  return hit?.content?.trim() || null;
}

/** 点选/悬停注入的临时 class（不在已保存原型里） */
const EPHEMERAL_CLASS_RE =
  /\b(?:pm-picker-selected|pm-picker-hover|pm-mark-hover)\b/gi;

/** 去掉点选/悬停临时高亮类，使片段能与已保存原型对齐 */
export function stripEphemeralPickerClasses(html: string): string {
  let s = String(html || "");
  if (!s) return s;
  // class="foo pm-picker-selected bar" → class="foo bar"
  s = s.replace(
    /\sclass=(["'])([^"']*)\1/gi,
    (_full, quote: string, cls: string) => {
      const next = cls
        .replace(EPHEMERAL_CLASS_RE, " ")
        .replace(/\s+/g, " ")
        .trim();
      return next ? ` class=${quote}${next}${quote}` : "";
    },
  );
  return s;
}

/** 压缩空白，便于忽略换行/缩进差异 */
export function compactHtml(html: string): string {
  return String(html || "")
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}

function textFingerprint(html: string): string {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 48);
}

function meaningfulClasses(fragment: string): string[] {
  const raw = attrValue(fragment, "class") || "";
  return raw
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(
      (c) =>
        c &&
        !/^(pm-picker-selected|pm-picker-hover|pm-mark-hover)$/i.test(c),
    )
    .slice(0, 6);
}

/**
 * 运行时节点可能来自 <script> 中的模板字符串，正式源码只保留
 * ${placeholder}，而 iframe outerHTML 已经是具体值。用标签层级与稳定 class
 * 生成骨架，允许两者对齐；仍只接受唯一候选，避免误改重复卡片。
 */
function markupSkeleton(fragment: string): string {
  const tokens: string[] = [];
  const tagRe = /<\/?([a-zA-Z][\w:-]*)\b([^>]*)>/g;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(String(fragment || "")))) {
    const raw = match[0];
    const tag = String(match[1] || "").toLowerCase();
    if (!tag || /^(?:script|style)$/.test(tag)) continue;
    if (/^<\//.test(raw)) {
      tokens.push(`/${tag}`);
      continue;
    }
    const classes = meaningfulClasses(raw)
      .filter(
        (item) =>
          !/^pm-/.test(item) &&
          !/[\${}'"?:]/.test(item),
      )
      .sort();
    tokens.push(`${tag}${classes.length ? "." + classes.join(".") : ""}`);
    if (/\/\s*>$/.test(raw)) tokens.push(`/${tag}`);
  }
  return tokens.join(">");
}

function locateDynamicTemplateFragment(
  html: string,
  originalFragment: string,
): string | null {
  const source = String(html || "");
  const from = stripEphemeralPickerClasses(originalFragment);
  const tagMatch = from.match(/^<([a-zA-Z][\w:-]*)\b/);
  if (!tagMatch) return null;
  const tag = tagMatch[1];
  const wantedClasses = meaningfulClasses(from);
  const wantedSkeleton = markupSkeleton(from);
  if (!wantedSkeleton) return null;
  // Runtime form controls often have no persistent class. Match their static
  // semantic attributes, never their current value or picker highlight.
  const attributes = ["type", "name", "placeholder", "aria-label", "role"]
    .flatMap(name => {
      const value = attrValue(from, name);
      return value && !value.includes("${") ? [{ name, value }] : [];
    });
  const classlessControl = wantedClasses.length === 0;
  if (classlessControl && (!/^(input|select|textarea)$/i.test(tag) ||
      !attributes.some(({ name }) => /^(name|placeholder|aria-label)$/.test(name)))) return null;
  const scriptRangesForControls = [...source.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)]
    .map(item => ({ start: item.index!, end: item.index! + item[0].length }));
  const candidates: Array<{ html: string; at: number }> = [];
  const openRe = new RegExp(`<${escapeRegExp(tag)}\\b[^>]*>`, "gi");
  let match: RegExpExecArray | null;
  while ((match = openRe.exec(source))) {
    const element = extractBalancedElement(source, match.index);
    if (!element || isUnsafeReplaceTarget(element)) continue;
    if (classlessControl) {
      if (!scriptRangesForControls.some(range => match!.index >= range.start && match!.index < range.end)) continue;
      const staticAttributes = attributes.filter(({ name }) => !attrValue(element, name)?.includes("${"));
      if (!staticAttributes.some(({ name }) => /^(name|placeholder|aria-label)$/.test(name)) ||
          !staticAttributes.every(({ name, value }) => attrValue(element, name) === value)) continue;
    }
    const classes = new Set(meaningfulClasses(element));
    if (!wantedClasses.every((item) => classes.has(item))) continue;
    if (!element.includes("${") || markupSkeleton(element) !== wantedSkeleton) {
      continue;
    }
    candidates.push({ html: element, at: match.index });
  }
  if (candidates.length === 1) return candidates[0].html;
  if (candidates.length < 2 || classlessControl) return null;

  // 历史原型可能因多次追加增强脚本而保留完全相同的旧 renderer。
  // 浏览器以最后一个脚本中的定义/包装为最终实现；仅当候选源码完全一致、
  // 且每份分别位于不同 script 中时，定位最后一份。一个脚本内重复两次仍阻断。
  const compact = compactHtml(candidates[0].html);
  if (!candidates.every((item) => compactHtml(item.html) === compact)) {
    return null;
  }
  const scriptRanges = [...source.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)]
    .map((item) => ({
      start: item.index || 0,
      end: (item.index || 0) + item[0].length,
    }));
  const owners = candidates.map((candidate) =>
    scriptRanges.findIndex(
      (range) => candidate.at >= range.start && candidate.at < range.end,
    ),
  );
  if (
    owners.some((owner) => owner < 0) ||
    new Set(owners).size !== candidates.length
  ) {
    return null;
  }
  return candidates[candidates.length - 1].html;
}

/**
 * 在整页里定位「选中片段」对应节点：
 * 精确 → 稳定 id → 标签+关键 class+文案指纹（忽略空白/临时高亮）
 */
export function locateFragmentInHtml(
  html: string,
  originalFragment: string,
): string | null {
  const base = String(html || "");
  const from = stripEphemeralPickerClasses(String(originalFragment || "").trim());
  if (!base || !from) return null;
  if (/…$|\.\.\.$/.test(from)) return null;

  if (base.includes(from)) return from;

  const byKey = findFragmentByStableKey(base, from);
  if (byKey) return byKey;

  const compactFrom = compactHtml(from);
  if (compactHtml(base).includes(compactFrom)) {
    // 用开头特征在原文里找，再取平衡标签
    const open = from.match(/^<([a-zA-Z][\w:-]*)\b[^>]*>/);
    if (open) {
      const needle = open[0].replace(EPHEMERAL_CLASS_RE, " ").replace(/\s+/g, " ");
      // 退而用标题/文案指纹搜
      const fp = textFingerprint(from);
      if (fp.length >= 4) {
        const idx = base.indexOf(fp.slice(0, Math.min(24, fp.length)));
        if (idx >= 0) {
          // 向前找最近的开标签
          let start = base.lastIndexOf("<", idx);
          for (let guard = 0; guard < 8 && start >= 0; guard++) {
            const el = extractBalancedElement(base, start);
            if (el && compactHtml(stripEphemeralPickerClasses(el)) === compactFrom) {
              return el;
            }
            if (
              el &&
              compactHtml(stripEphemeralPickerClasses(el)).includes(
                compactFrom.slice(0, Math.min(80, compactFrom.length)),
              ) &&
              el.length <= from.length * 1.5 + 100
            ) {
              return el;
            }
            start = base.lastIndexOf("<", start - 1);
          }
        }
      }
      void needle;
    }
  }

  // 按标签 + 稳定 class + 文案指纹扫描
  const tagM = from.match(/^<([a-zA-Z][\w:-]*)\b/);
  if (!tagM) return null;
  const tag = tagM[1];
  const classes = meaningfulClasses(from);
  const fp = textFingerprint(from);
  const openRe = new RegExp(`<${escapeRegExp(tag)}\\b[^>]*>`, "gi");
  let m: RegExpExecArray | null;
  const candidates: string[] = [];
  while ((m = openRe.exec(base))) {
    if (m.index == null) continue;
    const el = extractBalancedElement(base, m.index);
    if (!el) continue;
    if (isUnsafeReplaceTarget(el)) continue;
    if (classes.length) {
      const elCls = new Set(meaningfulClasses(el));
      if (!classes.every((c) => elCls.has(c))) continue;
    }
    if (fp.length >= 4) {
      const elFp = textFingerprint(el);
      if (!elFp.includes(fp.slice(0, Math.min(16, fp.length))) && !fp.includes(elFp.slice(0, 16))) {
        continue;
      }
    }
    if (compactHtml(stripEphemeralPickerClasses(el)) === compactFrom) {
      return el;
    }
    candidates.push(el);
  }
  // 唯一候选且尺寸接近时采用
  if (candidates.length === 1) {
    const only = candidates[0];
    if (only.length <= from.length * 1.6 + 120) return only;
  }
  // 多个候选：取 compact 最接近的一个
  if (candidates.length > 1 && compactFrom.length > 20) {
    let best: string | null = null;
    let bestScore = 0;
    for (const el of candidates) {
      const c = compactHtml(stripEphemeralPickerClasses(el));
      if (c === compactFrom) return el;
      const n = Math.min(c.length, compactFrom.length);
      let same = 0;
      for (let i = 0; i < n; i++) if (c[i] === compactFrom[i]) same++;
      const score = same / Math.max(c.length, compactFrom.length);
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    if (best && bestScore >= 0.82) return best;
  }
  return locateDynamicTemplateFragment(base, from);
}

/** 在原文中精确替换一次（优先整段匹配；失败则宽松定位） */
export function replaceFragmentOnce(
  html: string,
  original: string,
  next: string,
): { html: string; ok: boolean; replaced?: string } {
  const base = String(html || "");
  const fromRaw = stripEphemeralPickerClasses(String(original || "").trim());
  const to = stripEphemeralPickerClasses(String(next || "").trim());
  // `next === ""` is a valid, already-authorized deletion. In particular,
  // remove_node can delete the root of a point-selected component, after which
  // applyPrototypeOperations writes an empty edited fragment back into the
  // enclosing formal prototype. Rejecting the empty replacement here made a
  // successful structured deletion look like a merge failure.
  if (!base || !fromRaw) return { html: base, ok: false };

  // 旧客户端截断的片段（带 …）禁止用「开头定位 + 整段替换」，易误删主区组件
  const truncated = /…$/.test(fromRaw) || /\.\.\.$/.test(fromRaw);
  if (truncated) {
    return { html: base, ok: false };
  }

  let from = fromRaw;
  if (!base.includes(from)) {
    const located = locateFragmentInHtml(base, fromRaw);
    if (!located) return { html: base, ok: false };
    from = located;
  }

  const at = base.indexOf(from);
  if (at < 0) return { html: base, ok: false };
  return {
    html: base.slice(0, at) + to + base.slice(at + from.length),
    ok: true,
    replaced: from,
  };
}

function collectBlockIds(html: string): Set<string> {
  const ids = new Set<string>();
  const re = /data-pm-block-id=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[1]) ids.add(m[1]);
  }
  return ids;
}

export type PatchMergeResult = {
  ok: boolean;
  html: string;
  method: "fragment" | "surgical" | "none";
};

function isUnsafePatchFragment(frag: string): boolean {
  const t = String(frag || "");
  if (!t.trim()) return true;
  if (/<!DOCTYPE html|<html[\s>]|<body[\s>]/i.test(t)) return true;
  if (/<\/html>/i.test(t)) return true;
  // 整页壳 / 主内容区禁止作为 patch 根（会冲掉其它组件）
  if (
    /<section\b[^>]*\bclass=["'][^"']*\bscreen\b/i.test(t) ||
    /\bpm-page-main\b|\bpm-page-shell\b|\bpm-page-sider\b|\bpm-mobile-shell\b/i.test(
      t,
    )
  ) {
    return true;
  }
  return false;
}

function isUnsafeReplaceTarget(target: string): boolean {
  const t = String(target || "");
  if (/<section\b[^>]*\bclass=["'][^"']*\bscreen\b/i.test(t)) return true;
  if (
    /\bpm-page-main\b|\bpm-page-shell\b|\bpm-page-sider\b|\bpm-mobile-shell\b/i.test(
      t,
    )
  ) {
    return true;
  }
  if (/^<(?:html|body)\b/i.test(t.trim())) return true;
  return false;
}

/** 合并后：点选外的手建组件 id 必须还在 */
export function blocksOutsideTargetPreserved(
  before: string,
  after: string,
  replacedTarget: string,
): boolean {
  const beforeIds = collectBlockIds(before);
  const afterIds = collectBlockIds(after);
  const targetIds = collectBlockIds(replacedTarget);
  for (const id of beforeIds) {
    if (targetIds.has(id)) continue;
    if (!afterIds.has(id)) return false;
  }
  // 手建标记数量不应无故减少（允许目标内变动）
  const builderBefore = (before.match(/data-pm-builder=["']1["']/gi) || [])
    .length;
  const builderAfter = (after.match(/data-pm-builder=["']1["']/gi) || []).length;
  if (builderBefore > 0 && builderAfter < builderBefore) return false;
  return true;
}

function tryApplyFragment(
  current: string,
  original: string,
  frag: string,
  method: "fragment" | "surgical",
): PatchMergeResult | null {
  if (isUnsafePatchFragment(frag)) return null;
  if (original && isUnsafeReplaceTarget(original)) return null;
  const r = replaceFragmentOnce(current, original, frag);
  if (!r.ok || !r.replaced) return null;
  if (isUnsafeReplaceTarget(r.replaced)) return null;
  if (!blocksOutsideTargetPreserved(current, r.html, r.replaced)) {
    return null;
  }
  return { ok: true, html: r.html, method };
}

/**
 * 把助手回复合并进当前原型：
 * 1) 优先用 prototype-patch 片段替换原始选中 HTML
 * 2) 若模型仍回了整页，只从新页抽出对应节点再替换，绝不整页覆盖
 * 3) 合并后必须保留点选外的 data-pm-block-id，防止手建组件消失
 */
export function mergePatchIntoPrototype(
  currentHtml: string,
  originalOuterHTML: string,
  assistantText: string,
): PatchMergeResult {
  const current = String(currentHtml || "").trim();
  if (!current) {
    return { ok: false, html: current, method: "none" };
  }
  const original = stripEphemeralPickerClasses(
    String(originalOuterHTML || "").trim(),
  );
  const patches = extractPrototypePatchFragments(assistantText).map(
    stripEphemeralPickerClasses,
  );

  for (const frag of patches) {
    if (original) {
      const locatedOriginal =
        locateFragmentInHtml(current, original) || original;
      const hit = tryApplyFragment(current, locatedOriginal, frag, "fragment");
      if (hit) return hit;
    }
    const located =
      findFragmentByStableKey(current, frag) ||
      (original ? locateFragmentInHtml(current, original) : null);
    if (located) {
      const hit = tryApplyFragment(current, located, frag, "fragment");
      if (hit) return hit;
    }
  }

  const full = extractFullPrototypeArtifact(assistantText);
  if (full && original && !/…$|\.\.\.$/.test(original)) {
    const nextFrag = findFragmentByStableKey(full, original);
    if (nextFrag && nextFrag !== original && !isUnsafePatchFragment(nextFrag)) {
      const byExact = tryApplyFragment(
        current,
        original,
        nextFrag,
        "surgical",
      );
      if (byExact) return byExact;
      const byKey = findFragmentByStableKey(current, original);
      if (byKey) {
        const hit = tryApplyFragment(current, byKey, nextFrag, "surgical");
        if (hit) return hit;
      }
    }
  }

  return { ok: false, html: current, method: "none" };
}

function readOpenTag(
  html: string,
  start: number,
): { tag: string; end: number; selfClosing: boolean } | null {
  if (html[start] !== "<") return null;
  const gt = html.indexOf(">", start);
  if (gt < 0) return null;
  const open = html.slice(start, gt + 1);
  const m = open.match(/^<\/?\s*([a-zA-Z][\w:-]*)/);
  if (!m) return null;
  const selfClosing = /\/>$/.test(open) || isVoidTag(m[1]);
  return { tag: m[1].toLowerCase(), end: gt + 1, selfClosing };
}

function isVoidTag(tag: string) {
  return /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i.test(
    tag,
  );
}

/** 从 start（指向 '<'）截出完整元素 outerHTML */
export function extractBalancedElement(
  html: string,
  start: number,
): string | null {
  const open = readOpenTag(html, start);
  if (!open) return null;
  if (open.selfClosing) return html.slice(start, open.end);
  const tag = open.tag;
  let i = open.end;
  let depth = 1;
  while (i < html.length && depth > 0) {
    const next = html.indexOf("<", i);
    if (next < 0) return null;
    if (html.startsWith(`</${tag}`, next) || html.startsWith(`</${tag.toUpperCase()}`, next)) {
      const gt = html.indexOf(">", next);
      if (gt < 0) return null;
      depth -= 1;
      i = gt + 1;
      if (depth === 0) return html.slice(start, i);
      continue;
    }
    const nested = readOpenTag(html, next);
    if (!nested) {
      i = next + 1;
      continue;
    }
    if (nested.tag === tag && !html.startsWith("</", next)) {
      if (!nested.selfClosing) depth += 1;
    }
    i = nested.end;
  }
  return null;
}

function attrValue(fragment: string, name: string): string | null {
  const re = new RegExp(
    `(?:^|\\s)${escapeRegExp(name)}\\s*=\\s*(["'])([\\s\\S]*?)\\1`,
    "i",
  );
  const m = fragment.match(re);
  return m?.[2] ? String(m[2]) : null;
}

/** 用稳定属性在整页里定位对应元素 outerHTML */
export function findFragmentByStableKey(
  html: string,
  originalFragment: string,
): string | null {
  const keys: Array<{ name: string; value: string }> = [];
  for (const name of [
    "data-pm-node-id",
    "data-pm-block-id",
    "data-pm-mark-id",
    "id",
  ]) {
    const v = attrValue(originalFragment, name);
    if (v) keys.push({ name, value: v });
  }
  for (const { name, value } of keys) {
    const re = new RegExp(
      `<([a-zA-Z][\\w:-]*)\\b[^>]*\\s${escapeRegExp(name)}\\s*=\\s*(["'])${escapeRegExp(value)}\\2[^>]*>`,
      "i",
    );
    const m = re.exec(html);
    if (!m || m.index == null) continue;
    const el = extractBalancedElement(html, m.index);
    if (el) return el;
  }
  return null;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 合并成功后：去掉 patch 片段，写入合并后的完整原型 artifact，便于前端卡片展示 */
export function rewriteAssistantWithMergedPrototype(
  assistantText: string,
  mergedHtml: string,
): string {
  let body = String(assistantText || "")
    .replace(
      /<artifact\s+type=["']prototype-patch["']>[\s\S]*?<\/artifact>/gi,
      "",
    )
    .replace(
      /<artifact\s+type=["']prototype_patch["']>[\s\S]*?<\/artifact>/gi,
      "",
    )
    .replace(/<artifact\s+type=["']prototype["']>[\s\S]*?<\/artifact>/gi, "")
    .trim();
  // 清掉模型误贴在标签外的整页 HTML
  body = body
    .replace(/```(?:html|xml|htm)?\s*[\s\S]*?```/gi, "")
    .replace(/<!DOCTYPE html[\s\S]*$/i, "")
    .replace(/<html\b[\s\S]*$/i, "")
    .trim();
  if (!body) {
    body = "已按选中区域更新原型，点选外的内容保持不变。";
  }
  return `${body}

<artifact type="prototype">
${mergedHtml}
</artifact>`;
}
