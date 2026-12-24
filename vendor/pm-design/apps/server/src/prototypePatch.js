"use strict";
/**
 * 点选局部改原型：把模型返回的片段合并进「当前原型」，
 * 避免整页覆盖导致点选外内容被改写。
 */
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTypedArtifacts = extractTypedArtifacts;
exports.extractPrototypePatchFragments = extractPrototypePatchFragments;
exports.extractFullPrototypeArtifact = extractFullPrototypeArtifact;
exports.stripEphemeralPickerClasses = stripEphemeralPickerClasses;
exports.compactHtml = compactHtml;
exports.locateFragmentInHtml = locateFragmentInHtml;
exports.replaceFragmentOnce = replaceFragmentOnce;
exports.blocksOutsideTargetPreserved = blocksOutsideTargetPreserved;
exports.mergePatchIntoPrototype = mergePatchIntoPrototype;
exports.extractBalancedElement = extractBalancedElement;
exports.findFragmentByStableKey = findFragmentByStableKey;
exports.rewriteAssistantWithMergedPrototype = rewriteAssistantWithMergedPrototype;
function extractTypedArtifacts(text) {
    var out = [];
    var re = /<artifact(?:\s+type=["']([^"']+)["'])?>([\s\S]*?)<\/artifact>/gi;
    var m;
    while ((m = re.exec(text))) {
        out.push({
            type: String(m[1] || "").toLowerCase().trim(),
            content: m[2].trim(),
        });
    }
    return out;
}
/** 从助手回复抽出 prototype-patch 片段（可多段，取第一个非空） */
function extractPrototypePatchFragments(text) {
    return extractTypedArtifacts(text)
        .filter(function (a) { return a.type === "prototype-patch" || a.type === "prototype_patch"; })
        .map(function (a) { return a.content.trim(); })
        .filter(Boolean);
}
function extractFullPrototypeArtifact(text) {
    var _a;
    var arts = extractTypedArtifacts(text);
    var hit = arts.find(function (a) {
        return a.type === "prototype" ||
            (!a.type && /<!DOCTYPE html|<html[\s>]/i.test(a.content));
    });
    return ((_a = hit === null || hit === void 0 ? void 0 : hit.content) === null || _a === void 0 ? void 0 : _a.trim()) || null;
}
/** 点选/悬停注入的临时 class（不在已保存原型里） */
var EPHEMERAL_CLASS_RE = /\b(?:pm-picker-selected|pm-picker-hover|pm-mark-hover)\b/gi;
/** 去掉点选/悬停临时高亮类，使片段能与已保存原型对齐 */
function stripEphemeralPickerClasses(html) {
    var s = String(html || "");
    if (!s)
        return s;
    // class="foo pm-picker-selected bar" → class="foo bar"
    s = s.replace(/\sclass=(["'])([^"']*)\1/gi, function (_full, quote, cls) {
        var next = cls
            .replace(EPHEMERAL_CLASS_RE, " ")
            .replace(/\s+/g, " ")
            .trim();
        return next ? " class=".concat(quote).concat(next).concat(quote) : "";
    });
    return s;
}
/** 压缩空白，便于忽略换行/缩进差异 */
function compactHtml(html) {
    return String(html || "")
        .replace(/\s+/g, " ")
        .replace(/>\s+</g, "><")
        .trim();
}
function textFingerprint(html) {
    return String(html || "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 48);
}
function meaningfulClasses(fragment) {
    var raw = attrValue(fragment, "class") || "";
    return raw
        .split(/\s+/)
        .map(function (c) { return c.trim(); })
        .filter(function (c) {
        return c &&
            !/^(pm-picker-selected|pm-picker-hover|pm-mark-hover)$/i.test(c);
    })
        .slice(0, 6);
}
/**
 * 运行时节点可能来自 <script> 中的模板字符串，正式源码只保留
 * ${placeholder}，而 iframe outerHTML 已经是具体值。用标签层级与稳定 class
 * 生成骨架，允许两者对齐；仍只接受唯一候选，避免误改重复卡片。
 */
function markupSkeleton(fragment) {
    var tokens = [];
    var tagRe = /<\/?([a-zA-Z][\w:-]*)\b([^>]*)>/g;
    var match;
    while ((match = tagRe.exec(String(fragment || "")))) {
        var raw = match[0];
        var tag = String(match[1] || "").toLowerCase();
        if (!tag || /^(?:script|style)$/.test(tag))
            continue;
        if (/^<\//.test(raw)) {
            tokens.push("/".concat(tag));
            continue;
        }
        var classes = meaningfulClasses(raw)
            .filter(function (item) {
            return !/^pm-/.test(item) &&
                !/[\${}'"?:]/.test(item);
        })
            .sort();
        tokens.push("".concat(tag).concat(classes.length ? "." + classes.join(".") : ""));
        if (/\/\s*>$/.test(raw))
            tokens.push("/".concat(tag));
    }
    return tokens.join(">");
}
function locateDynamicTemplateFragment(html, originalFragment) {
    var source = String(html || "");
    var from = stripEphemeralPickerClasses(originalFragment);
    var tagMatch = from.match(/^<([a-zA-Z][\w:-]*)\b/);
    if (!tagMatch)
        return null;
    var tag = tagMatch[1];
    var wantedClasses = meaningfulClasses(from);
    var wantedSkeleton = markupSkeleton(from);
    if (!wantedSkeleton)
        return null;
    // Runtime form controls often have no persistent class. Match their static
    // semantic attributes, never their current value or picker highlight.
    var attributes = ["type", "name", "placeholder", "aria-label", "role"]
        .flatMap(function (name) {
        var value = attrValue(from, name);
        return value && !value.includes("${") ? [{ name: name, value: value }] : [];
    });
    var classlessControl = wantedClasses.length === 0;
    if (classlessControl && (!/^(input|select|textarea)$/i.test(tag) ||
        !attributes.some(function (_a) {
            var name = _a.name;
            return /^(name|placeholder|aria-label)$/.test(name);
        })))
        return null;
    var scriptRangesForControls = __spreadArray([], source.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi), true).map(function (item) { return ({ start: item.index, end: item.index + item[0].length }); });
    var candidates = [];
    var openRe = new RegExp("<".concat(escapeRegExp(tag), "\\b[^>]*>"), "gi");
    var match;
    var _loop_1 = function () {
        var element = extractBalancedElement(source, match.index);
        if (!element || isUnsafeReplaceTarget(element))
            return "continue";
        if (classlessControl) {
            if (!scriptRangesForControls.some(function (range) { return match.index >= range.start && match.index < range.end; }))
                return "continue";
            var staticAttributes = attributes.filter(function (_a) {
                var _b;
                var name = _a.name;
                return !((_b = attrValue(element, name)) === null || _b === void 0 ? void 0 : _b.includes("${"));
            });
            if (!staticAttributes.some(function (_a) {
                var name = _a.name;
                return /^(name|placeholder|aria-label)$/.test(name);
            }) ||
                !staticAttributes.every(function (_a) {
                    var name = _a.name, value = _a.value;
                    return attrValue(element, name) === value;
                }))
                return "continue";
        }
        var classes = new Set(meaningfulClasses(element));
        if (!wantedClasses.every(function (item) { return classes.has(item); }))
            return "continue";
        if (!element.includes("${") || markupSkeleton(element) !== wantedSkeleton) {
            return "continue";
        }
        candidates.push({ html: element, at: match.index });
    };
    while ((match = openRe.exec(source))) {
        _loop_1();
    }
    if (candidates.length === 1)
        return candidates[0].html;
    if (candidates.length < 2 || classlessControl)
        return null;
    // 历史原型可能因多次追加增强脚本而保留完全相同的旧 renderer。
    // 浏览器以最后一个脚本中的定义/包装为最终实现；仅当候选源码完全一致、
    // 且每份分别位于不同 script 中时，定位最后一份。一个脚本内重复两次仍阻断。
    var compact = compactHtml(candidates[0].html);
    if (!candidates.every(function (item) { return compactHtml(item.html) === compact; })) {
        return null;
    }
    var scriptRanges = __spreadArray([], source.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi), true).map(function (item) { return ({
        start: item.index || 0,
        end: (item.index || 0) + item[0].length,
    }); });
    var owners = candidates.map(function (candidate) {
        return scriptRanges.findIndex(function (range) { return candidate.at >= range.start && candidate.at < range.end; });
    });
    if (owners.some(function (owner) { return owner < 0; }) ||
        new Set(owners).size !== candidates.length) {
        return null;
    }
    return candidates[candidates.length - 1].html;
}
/**
 * 在整页里定位「选中片段」对应节点：
 * 精确 → 稳定 id → 标签+关键 class+文案指纹（忽略空白/临时高亮）
 */
function locateFragmentInHtml(html, originalFragment) {
    var base = String(html || "");
    var from = stripEphemeralPickerClasses(String(originalFragment || "").trim());
    if (!base || !from)
        return null;
    if (/…$|\.\.\.$/.test(from))
        return null;
    if (base.includes(from))
        return from;
    var byKey = findFragmentByStableKey(base, from);
    if (byKey)
        return byKey;
    var compactFrom = compactHtml(from);
    if (compactHtml(base).includes(compactFrom)) {
        // 用开头特征在原文里找，再取平衡标签
        var open_1 = from.match(/^<([a-zA-Z][\w:-]*)\b[^>]*>/);
        if (open_1) {
            var needle = open_1[0].replace(EPHEMERAL_CLASS_RE, " ").replace(/\s+/g, " ");
            // 退而用标题/文案指纹搜
            var fp_1 = textFingerprint(from);
            if (fp_1.length >= 4) {
                var idx = base.indexOf(fp_1.slice(0, Math.min(24, fp_1.length)));
                if (idx >= 0) {
                    // 向前找最近的开标签
                    var start = base.lastIndexOf("<", idx);
                    for (var guard = 0; guard < 8 && start >= 0; guard++) {
                        var el = extractBalancedElement(base, start);
                        if (el && compactHtml(stripEphemeralPickerClasses(el)) === compactFrom) {
                            return el;
                        }
                        if (el &&
                            compactHtml(stripEphemeralPickerClasses(el)).includes(compactFrom.slice(0, Math.min(80, compactFrom.length))) &&
                            el.length <= from.length * 1.5 + 100) {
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
    var tagM = from.match(/^<([a-zA-Z][\w:-]*)\b/);
    if (!tagM)
        return null;
    var tag = tagM[1];
    var classes = meaningfulClasses(from);
    var fp = textFingerprint(from);
    var openRe = new RegExp("<".concat(escapeRegExp(tag), "\\b[^>]*>"), "gi");
    var m;
    var candidates = [];
    var _loop_2 = function () {
        if (m.index == null)
            return "continue";
        var el = extractBalancedElement(base, m.index);
        if (!el)
            return "continue";
        if (isUnsafeReplaceTarget(el))
            return "continue";
        if (classes.length) {
            var elCls_1 = new Set(meaningfulClasses(el));
            if (!classes.every(function (c) { return elCls_1.has(c); }))
                return "continue";
        }
        if (fp.length >= 4) {
            var elFp = textFingerprint(el);
            if (!elFp.includes(fp.slice(0, Math.min(16, fp.length))) && !fp.includes(elFp.slice(0, 16))) {
                return "continue";
            }
        }
        if (compactHtml(stripEphemeralPickerClasses(el)) === compactFrom) {
            return { value: el };
        }
        candidates.push(el);
    };
    while ((m = openRe.exec(base))) {
        var state_1 = _loop_2();
        if (typeof state_1 === "object")
            return state_1.value;
    }
    // 唯一候选且尺寸接近时采用
    if (candidates.length === 1) {
        var only = candidates[0];
        if (only.length <= from.length * 1.6 + 120)
            return only;
    }
    // 多个候选：取 compact 最接近的一个
    if (candidates.length > 1 && compactFrom.length > 20) {
        var best = null;
        var bestScore = 0;
        for (var _i = 0, candidates_1 = candidates; _i < candidates_1.length; _i++) {
            var el = candidates_1[_i];
            var c = compactHtml(stripEphemeralPickerClasses(el));
            if (c === compactFrom)
                return el;
            var n = Math.min(c.length, compactFrom.length);
            var same = 0;
            for (var i = 0; i < n; i++)
                if (c[i] === compactFrom[i])
                    same++;
            var score = same / Math.max(c.length, compactFrom.length);
            if (score > bestScore) {
                bestScore = score;
                best = el;
            }
        }
        if (best && bestScore >= 0.82)
            return best;
    }
    return locateDynamicTemplateFragment(base, from);
}
/** 在原文中精确替换一次（优先整段匹配；失败则宽松定位） */
function replaceFragmentOnce(html, original, next) {
    var base = String(html || "");
    var fromRaw = stripEphemeralPickerClasses(String(original || "").trim());
    var to = stripEphemeralPickerClasses(String(next || "").trim());
    // `next === ""` is a valid, already-authorized deletion. In particular,
    // remove_node can delete the root of a point-selected component, after which
    // applyPrototypeOperations writes an empty edited fragment back into the
    // enclosing formal prototype. Rejecting the empty replacement here made a
    // successful structured deletion look like a merge failure.
    if (!base || !fromRaw)
        return { html: base, ok: false };
    // 旧客户端截断的片段（带 …）禁止用「开头定位 + 整段替换」，易误删主区组件
    var truncated = /…$/.test(fromRaw) || /\.\.\.$/.test(fromRaw);
    if (truncated) {
        return { html: base, ok: false };
    }
    var from = fromRaw;
    if (!base.includes(from)) {
        var located = locateFragmentInHtml(base, fromRaw);
        if (!located)
            return { html: base, ok: false };
        from = located;
    }
    var at = base.indexOf(from);
    if (at < 0)
        return { html: base, ok: false };
    return {
        html: base.slice(0, at) + to + base.slice(at + from.length),
        ok: true,
        replaced: from,
    };
}
function collectBlockIds(html) {
    var ids = new Set();
    var re = /data-pm-block-id=["']([^"']+)["']/gi;
    var m;
    while ((m = re.exec(html))) {
        if (m[1])
            ids.add(m[1]);
    }
    return ids;
}
function isUnsafePatchFragment(frag) {
    var t = String(frag || "");
    if (!t.trim())
        return true;
    if (/<!DOCTYPE html|<html[\s>]|<body[\s>]/i.test(t))
        return true;
    if (/<\/html>/i.test(t))
        return true;
    // 整页壳 / 主内容区禁止作为 patch 根（会冲掉其它组件）
    if (/<section\b[^>]*\bclass=["'][^"']*\bscreen\b/i.test(t) ||
        /\bpm-page-main\b|\bpm-page-shell\b|\bpm-page-sider\b|\bpm-mobile-shell\b/i.test(t)) {
        return true;
    }
    return false;
}
function isUnsafeReplaceTarget(target) {
    var t = String(target || "");
    if (/<section\b[^>]*\bclass=["'][^"']*\bscreen\b/i.test(t))
        return true;
    if (/\bpm-page-main\b|\bpm-page-shell\b|\bpm-page-sider\b|\bpm-mobile-shell\b/i.test(t)) {
        return true;
    }
    if (/^<(?:html|body)\b/i.test(t.trim()))
        return true;
    return false;
}
/** 合并后：点选外的手建组件 id 必须还在 */
function blocksOutsideTargetPreserved(before, after, replacedTarget) {
    var beforeIds = collectBlockIds(before);
    var afterIds = collectBlockIds(after);
    var targetIds = collectBlockIds(replacedTarget);
    for (var _i = 0, beforeIds_1 = beforeIds; _i < beforeIds_1.length; _i++) {
        var id = beforeIds_1[_i];
        if (targetIds.has(id))
            continue;
        if (!afterIds.has(id))
            return false;
    }
    // 手建标记数量不应无故减少（允许目标内变动）
    var builderBefore = (before.match(/data-pm-builder=["']1["']/gi) || [])
        .length;
    var builderAfter = (after.match(/data-pm-builder=["']1["']/gi) || []).length;
    if (builderBefore > 0 && builderAfter < builderBefore)
        return false;
    return true;
}
function tryApplyFragment(current, original, frag, method) {
    if (isUnsafePatchFragment(frag))
        return null;
    if (original && isUnsafeReplaceTarget(original))
        return null;
    var r = replaceFragmentOnce(current, original, frag);
    if (!r.ok || !r.replaced)
        return null;
    if (isUnsafeReplaceTarget(r.replaced))
        return null;
    if (!blocksOutsideTargetPreserved(current, r.html, r.replaced)) {
        return null;
    }
    return { ok: true, html: r.html, method: method };
}
/**
 * 把助手回复合并进当前原型：
 * 1) 优先用 prototype-patch 片段替换原始选中 HTML
 * 2) 若模型仍回了整页，只从新页抽出对应节点再替换，绝不整页覆盖
 * 3) 合并后必须保留点选外的 data-pm-block-id，防止手建组件消失
 */
function mergePatchIntoPrototype(currentHtml, originalOuterHTML, assistantText) {
    var current = String(currentHtml || "").trim();
    if (!current) {
        return { ok: false, html: current, method: "none" };
    }
    var original = stripEphemeralPickerClasses(String(originalOuterHTML || "").trim());
    var patches = extractPrototypePatchFragments(assistantText).map(stripEphemeralPickerClasses);
    for (var _i = 0, patches_1 = patches; _i < patches_1.length; _i++) {
        var frag = patches_1[_i];
        if (original) {
            var locatedOriginal = locateFragmentInHtml(current, original) || original;
            var hit = tryApplyFragment(current, locatedOriginal, frag, "fragment");
            if (hit)
                return hit;
        }
        var located = findFragmentByStableKey(current, frag) ||
            (original ? locateFragmentInHtml(current, original) : null);
        if (located) {
            var hit = tryApplyFragment(current, located, frag, "fragment");
            if (hit)
                return hit;
        }
    }
    var full = extractFullPrototypeArtifact(assistantText);
    if (full && original && !/…$|\.\.\.$/.test(original)) {
        var nextFrag = findFragmentByStableKey(full, original);
        if (nextFrag && nextFrag !== original && !isUnsafePatchFragment(nextFrag)) {
            var byExact = tryApplyFragment(current, original, nextFrag, "surgical");
            if (byExact)
                return byExact;
            var byKey = findFragmentByStableKey(current, original);
            if (byKey) {
                var hit = tryApplyFragment(current, byKey, nextFrag, "surgical");
                if (hit)
                    return hit;
            }
        }
    }
    return { ok: false, html: current, method: "none" };
}
function readOpenTag(html, start) {
    if (html[start] !== "<")
        return null;
    var gt = html.indexOf(">", start);
    if (gt < 0)
        return null;
    var open = html.slice(start, gt + 1);
    var m = open.match(/^<\/?\s*([a-zA-Z][\w:-]*)/);
    if (!m)
        return null;
    var selfClosing = /\/>$/.test(open) || isVoidTag(m[1]);
    return { tag: m[1].toLowerCase(), end: gt + 1, selfClosing: selfClosing };
}
function isVoidTag(tag) {
    return /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i.test(tag);
}
/** 从 start（指向 '<'）截出完整元素 outerHTML */
function extractBalancedElement(html, start) {
    var open = readOpenTag(html, start);
    if (!open)
        return null;
    if (open.selfClosing)
        return html.slice(start, open.end);
    var tag = open.tag;
    var i = open.end;
    var depth = 1;
    while (i < html.length && depth > 0) {
        var next = html.indexOf("<", i);
        if (next < 0)
            return null;
        if (html.startsWith("</".concat(tag), next) || html.startsWith("</".concat(tag.toUpperCase()), next)) {
            var gt = html.indexOf(">", next);
            if (gt < 0)
                return null;
            depth -= 1;
            i = gt + 1;
            if (depth === 0)
                return html.slice(start, i);
            continue;
        }
        var nested = readOpenTag(html, next);
        if (!nested) {
            i = next + 1;
            continue;
        }
        if (nested.tag === tag && !html.startsWith("</", next)) {
            if (!nested.selfClosing)
                depth += 1;
        }
        i = nested.end;
    }
    return null;
}
function attrValue(fragment, name) {
    var re = new RegExp("(?:^|\\s)".concat(escapeRegExp(name), "\\s*=\\s*([\"'])([\\s\\S]*?)\\1"), "i");
    var m = fragment.match(re);
    return (m === null || m === void 0 ? void 0 : m[2]) ? String(m[2]) : null;
}
/** 用稳定属性在整页里定位对应元素 outerHTML */
function findFragmentByStableKey(html, originalFragment) {
    var keys = [];
    for (var _i = 0, _a = [
        "data-pm-node-id",
        "data-pm-block-id",
        "data-pm-mark-id",
        "id",
    ]; _i < _a.length; _i++) {
        var name_1 = _a[_i];
        var v = attrValue(originalFragment, name_1);
        if (v)
            keys.push({ name: name_1, value: v });
    }
    for (var _b = 0, keys_1 = keys; _b < keys_1.length; _b++) {
        var _c = keys_1[_b], name_2 = _c.name, value = _c.value;
        var re = new RegExp("<([a-zA-Z][\\w:-]*)\\b[^>]*\\s".concat(escapeRegExp(name_2), "\\s*=\\s*([\"'])").concat(escapeRegExp(value), "\\2[^>]*>"), "i");
        var m = re.exec(html);
        if (!m || m.index == null)
            continue;
        var el = extractBalancedElement(html, m.index);
        if (el)
            return el;
    }
    return null;
}
function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/** 合并成功后：去掉 patch 片段，写入合并后的完整原型 artifact，便于前端卡片展示 */
function rewriteAssistantWithMergedPrototype(assistantText, mergedHtml) {
    var body = String(assistantText || "")
        .replace(/<artifact\s+type=["']prototype-patch["']>[\s\S]*?<\/artifact>/gi, "")
        .replace(/<artifact\s+type=["']prototype_patch["']>[\s\S]*?<\/artifact>/gi, "")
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
    return "".concat(body, "\n\n<artifact type=\"prototype\">\n").concat(mergedHtml, "\n</artifact>");
}
