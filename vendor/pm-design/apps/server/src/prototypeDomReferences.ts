import {guardPrototypeDomFocus} from './prototypeFocusRepair.js';
import {pruneNewlyOrphanedPrototypeSurfaces} from './prototypeOrphanedSurfaces.js';
import { parsePrototypeReadOnly as parse } from "./prototypeReadCache.js";

type HtmlNode = {
  tagName?: string;
  attrs?: Array<{ name: string; value: string }>;
  childNodes?: HtmlNode[];
  value?: string;
  sourceCodeLocation?: { startOffset: number; endOffset: number; startTag?: { endOffset: number }; endTag?: { startOffset: number }; attrs?: Record<string, { startOffset: number; endOffset: number }> };
};
type Token = { text: string; string?: string; start: number; end: number };

/** This intentionally recognizes only direct, static lookups. It is not a JS
 * interpreter: ambiguous guards, dynamic markup and unsupported expressions are
 * left alone rather than blocking a legitimate edit. */
function tokens(source: string): Token[] {
  const result: Token[] = [];
  for (let i = 0; i < source.length;) {
    const start = i;
    const c = source[i];
    if (/\s/.test(c)) { i++; continue; }
    if (source.startsWith("//", i)) {
      const end = source.indexOf("\n", i + 2);
      i = end < 0 ? source.length : end + 1;
      continue;
    }
    if (source.startsWith("/*", i)) {
      const end = source.indexOf("*/", i + 2);
      i = end < 0 ? source.length : end + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      let value = "";
      const quote = c;
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === "\\") {
          i++;
          // Preserve unusual escapes: a nonliteral ID is outside this check.
          if (i < source.length) value += /['"`\\]/.test(source[i]) ? source[i] : `\\${source[i]}`;
          i++;
        } else value += source[i++];
      }
      i++;
      result.push({ text: "<string>", string: value, start, end: i });
      continue;
    }
    // Regex literals are opaque, like strings. Slash after an expression is
    // division; after one of these tokens it starts an expression instead.
    if (c === "/" && (!result.length || /^(?:[=(:,;!{\[]|=>|return|case|throw)$/.test(result.at(-1)!.text))) {
      i++;
      let bracket = false;
      while (i < source.length) {
        if (source[i] === "\\") { i += 2; continue; }
        if (source[i] === "[") bracket = true;
        if (source[i] === "]") bracket = false;
        if (source[i++] === "/" && !bracket) break;
      }
      while (/[a-z]/i.test(source[i] || "")) i++;
      result.push({ text: "<regex>", start, end: i });
      continue;
    }
    const word = source.slice(i).match(/^[\w$]+/);
    if (word) { i += word[0].length; result.push({ text: word[0], start, end: i }); continue; }
    const pair = source.slice(i, i + 2);
    if (["?.", "=>", "&&", "||"].includes(pair)) {
      i += 2; result.push({ text: pair, start, end: i });
    } else { i++; result.push({ text: c, start, end: i }); }
  }
  return result;
}

function sourceParts(html: string) {
  const ids = new Set<string>();
  const scripts: string[] = [];
  const inline: string[] = [];
  const walk = (node: HtmlNode) => {
    for (const attr of node.attrs || []) {
      if (attr.name === "id") ids.add(attr.value);
      if (/^on[a-z]+$/.test(attr.name)) inline.push(attr.value);
    }
    if (node.tagName === "script") {
      const type = node.attrs?.find(attr => attr.name === "type")?.value || "";
      if (!type || /^(?:module|(?:text|application)\/(?:java|ecma)script)$/i.test(type)) {
        scripts.push((node.childNodes || []).map(child => child.value || "").join(""));
      }
      return;
    }
    for (const child of node.childNodes || []) walk(child);
  };
  walk(parse(html) as unknown as HtmlNode);
  return { ids, scripts, inline };
}

function dollarIsIdLookup(scriptTokens: Token[][]): boolean {
  const source = scriptTokens.map(list => list.map(token => token.text).join(" ")).join("\n");
  return /function \$ \( ([\w$]+) \) \{ return document \. getElementById \( \1 \) ;? ?\}/.test(source) ||
    /(?:const|let|var) \$ = (?:\( ([\w$]+) \)|([\w$]+)) => document \. getElementById \( (?:\1|\2) \)/.test(source);
}

function dynamicallyCreatedIds(lists: Token[][]): Set<string> {
  const ids = new Set<string>();
  for (const list of lists) {
    for (let i = 0; i < list.length; i++) {
      const token = list[i];
      if (token.string !== undefined) {
        // Literal/template HTML rendered later must not count as a deleted ID.
        for (const match of token.string.matchAll(/<[a-z][^>]*\bid\s*=\s*["']([^"']+)["']/gi)) ids.add(match[1]);
      }
      if (token.text === "." && list[i + 1]?.text === "id" && list[i + 2]?.text === "=" && list[i + 3]?.string !== undefined) ids.add(list[i + 3].string!);
      if (token.text === "setAttribute" && list[i + 1]?.text === "(" && list[i + 2]?.string === "id" && list[i + 3]?.text === "," && list[i + 4]?.string !== undefined) ids.add(list[i + 4].string!);
    }
  }
  return ids;
}

type Lookup = { id: string; start: number; end: number };
function stringListBefore(list: Token[], dot: number, pairs: Map<number, number>): string[] | null {
  if (list[dot]?.text !== "." || list[dot - 1]?.text !== "]") return null;
  const open = [...pairs].find(([, end]) => end === dot - 1)?.[0];
  if (open === undefined || list[open]?.text !== "[") return null;
  const names: string[] = [];
  for (let index = open + 1; index < dot - 1; index++) {
    if (list[index].text === ",") continue;
    const name = list[index].string;
    if (name === undefined) return null;
    names.push(name);
  }
  return names.length ? names : null;
}

/** A fixed list of control names, such as dialog tabs, iterated at the lookup. */
function iteratedControlNames(list: Token[], index: number, binding: string, indexed: boolean, pairs: Map<number, number>): string[] | null {
  let tightest: { span: number; names: string[] } | null = null;
  for (let cursor = 0; cursor < list.length; cursor++) {
    if (list[cursor].text !== "forEach" || list[cursor - 1]?.text !== "." || list[cursor + 1]?.text !== "(") continue;
    const call = cursor + 1;
    const callEnd = pairs.get(call);
    if (callEnd === undefined || index <= call || index >= callEnd) continue;
    const names = stringListBefore(list, cursor - 1, pairs);
    if (!names) continue;
    let param = call + 1;
    if (list[param]?.text === "async") param++;
    const params: string[] = [];
    if (list[param]?.text === "(") {
      const paramEnd = pairs.get(param);
      if (paramEnd === undefined) continue;
      for (let token = param + 1; token < paramEnd; token++) {
        if (list[token].text === ",") continue;
        if (!/^[\w$]+$/.test(list[token].text)) { params.length = 0; break; }
        params.push(list[token].text);
      }
    } else if (/^[\w$]+$/.test(list[param]?.text || "") && list[param + 1]?.text === "=>") params.push(list[param].text);
    const bound = indexed ? params[2] : params[0];
    if (bound !== binding) continue;
    const span = callEnd - call;
    if (!tightest || span < tightest.span) tightest = { span, names };
  }
  return tightest?.names || null;
}

/** $('prefix'+name) where every visited name came from a removed control. */
function dynamicRemovedLookups(list: Token[], removed: Set<string>, dollarLookup: boolean): Lookup[] {
  const pairs = closingPairs(list);
  const result: Lookup[] = [];
  for (let i = 0; i < list.length; i++) {
    if ([".", "?."].includes(list[i - 1]?.text)) continue;
    let argument = -1;
    if (list[i].text === "document" && list[i + 1]?.text === "." && list[i + 2]?.text === "getElementById" && list[i + 3]?.text === "(") argument = i + 4;
    else if (dollarLookup && list[i].text === "$" && list[i + 1]?.text === "(") argument = i + 2;
    if (argument < 0 || list[argument]?.string === undefined || list[argument + 1]?.text !== "+" || !/^[\w$]+$/.test(list[argument + 2]?.text || "")) continue;
    const prefix = list[argument].string!;
    const binding = list[argument + 2].text;
    let end = -1;
    let indexed = false;
    if (list[argument + 3]?.text === ")") end = argument + 3;
    else if (list[argument + 3]?.text === "[") {
      const close = pairs.get(argument + 3);
      if (close === undefined || list[close + 1]?.text !== ")") continue;
      end = close + 1;
      indexed = true;
    }
    if (end < 0 || list[end + 1]?.text === "?.") continue;
    const names = iteratedControlNames(list, i, binding, indexed, pairs);
    if (!names) continue;
    const ids = names.map(name => prefix + name);
    if (!ids.some(id => removed.has(id))) continue;
    result.push({ id: ids.find(id => removed.has(id))!, start: i, end });
  }
  return result;
}

function lookups(list: Token[], removed: Set<string>, dollarLookup: boolean): Lookup[] {
  const result: Lookup[] = [];
  for (let i = 0; i < list.length; i++) {
    if ([".", "?."].includes(list[i - 1]?.text)) continue;
    let argument = -1;
    if (list[i].text === "document" && list[i + 1]?.text === "." && list[i + 2]?.text === "getElementById" && list[i + 3]?.text === "(") argument = i + 4;
    else if (dollarLookup && list[i].text === "$" && list[i + 1]?.text === "(") argument = i + 2;
    if (argument < 0) continue;
    const id = list[argument]?.string;
    if (id !== undefined && removed.has(id) && list[argument + 1]?.text === ")") result.push({ id, start: i, end: argument + 1 });
  }
  return result;
}

function closingPairs(list: Token[]): Map<number, number> {
  const pairs = new Map<number, number>();
  const stack: number[] = [];
  for (let i = 0; i < list.length; i++) {
    if (["(", "[", "{"].includes(list[i].text)) stack.push(i);
    else if ([")", "]", "}"].includes(list[i].text)) {
      const start = stack.pop();
      if (start !== undefined) pairs.set(start, i);
    }
  }
  return pairs;
}

/** A guard applies to its consequent, never to every occurrence of the ID. */
function guardedLookup(list: Token[], lookup: Lookup, refs: Lookup[], pairs: Map<number, number>): boolean {
  for (const ref of refs) {
    if (ref.id !== lookup.id || ref.end >= lookup.start) continue;
    if (list[ref.end + 1]?.text === "&&" && ref.end + 2 === lookup.start) return true;
    const negative = list[ref.start - 1]?.text === "!";
    const ifIndex = ref.start - (negative ? 3 : 2);
    if (list[ifIndex]?.text !== "if" || list[ifIndex + 1]?.text !== "(" || list[ref.end + 1]?.text !== ")") continue;
    const body = ref.end + 2;
    if (negative) {
      // Only an immediate `return;` proves that execution cannot reach the
      // following statements when the lookup is absent.
      const returnIndex = list[body]?.text === "{" ? body + 1 : body;
      if (list[returnIndex]?.text !== "return" || list[returnIndex + 1]?.text !== ";") continue;
      const bodyEnd = list[body]?.text === "{" ? pairs.get(body) : returnIndex + 1;
      if (bodyEnd === undefined || lookup.start <= bodyEnd || list[bodyEnd + 1]?.text === "else") continue;
      const containing = [...pairs].filter(([start, end]) => list[start].text === "{" && start < ifIndex && end > ifIndex).sort((a, b) => b[0] - a[0])[0];
      if (!containing || lookup.start < containing[1]) return true;
    } else {
      const end = list[body]?.text === "{" ? pairs.get(body) : list.findIndex((token, index) => index >= body && token.text === ";");
      if (lookup.start >= body && (end === -1 || end === undefined ? lookup.start === body : lookup.start < end)) return true;
    }
  }
  return false;
}

const reasonFor = (id: string) => `交互脚本引用已删除节点 #${id}，直接读取或赋值会导致入口中断。请保留该节点，或同步修改依赖它的初始化/提交脚本并增加空值保护；不要只替换弹窗结构。`;

function referenceContext(before: string, after: string) {
  const previous = sourceParts(before);
  const next = sourceParts(after);
  const removed = new Set([...previous.ids].filter(id => !next.ids.has(id)));
  const scriptTokens = next.scripts.map(tokens);
  const lists = [...scriptTokens, ...next.inline.map(tokens)];
  for (const id of dynamicallyCreatedIds(lists)) removed.delete(id);
  return { removed, lists, dollarLookup: dollarIsIdLookup(scriptTokens) };
}

/** Reject only newly removed static IDs with a remaining unguarded direct
 * dereference. Existing missing IDs and ordinary field removals remain editable. */
export function validateRemovedPrototypeDomReferences(before: string, after: string): string[] {
  if (!before || before === after) return [];
  const { removed, lists, dollarLookup } = referenceContext(before, after);
  const unsafe = new Set<string>();
  for (const list of lists) {
    const refs = lookups(list, removed, dollarLookup);
    const pairs = closingPairs(list);
    for (const ref of refs) {
      if ([".", "["].includes(list[ref.end + 1]?.text) && !guardedLookup(list, ref, refs, pairs)) unsafe.add(ref.id);
    }
    for (const ref of dynamicRemovedLookups(list, removed, dollarLookup)) {
      if ([".", "["].includes(list[ref.end + 1]?.text)) unsafe.add(ref.id);
    }
  }
  return [...unsafe].map(reasonFor);
}

type SourcePart = { kind: "script" | "inline"; source: string; start: number; end: number; encode: (source: string) => string };
function locatedParts(html: string): SourcePart[] {
  const result: SourcePart[] = [];
  const walk = (node: HtmlNode) => {
    for (const attr of node.attrs || []) {
      const loc = node.sourceCodeLocation?.attrs?.[attr.name];
      if (!loc || !/^on[a-z]+$/.test(attr.name)) continue;
      const raw = html.slice(loc.startOffset, loc.endOffset);
      const prefix = raw.match(/^[^=]+=[\t\n\f\r ]*/)?.[0];
      if (!prefix) continue;
      const quote = raw[prefix.length];
      const quoted = quote === '"' || quote === "'";
      const encode = (source: string) => source.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(quote === "'" ? /'/g : /"/g, quote === "'" ? "&#39;" : "&quot;");
      result.push({ kind: "inline", source: attr.value, start: loc.startOffset + (quoted ? prefix.length + 1 : 0), end: loc.endOffset - (quoted ? 1 : 0), encode: quoted ? encode : source => `${prefix}"${encode(source)}"` });
    }
    if (node.tagName === "script") {
      const type = node.attrs?.find(attr => attr.name === "type")?.value || "";
      const loc = node.sourceCodeLocation;
      if ((!type || /^(?:module|(?:text|application)\/(?:java|ecma)script)$/i.test(type)) && loc?.startTag) {
        const start = loc.startTag.endOffset;
        const end = loc.endTag?.startOffset ?? loc.endOffset;
        result.push({ kind: "script", source: html.slice(start, end), start, end, encode: source => source });
      }
      return;
    }
    for (const child of node.childNodes || []) walk(child);
  };
  walk(parse(html, { sourceCodeLocationInfo: true }) as unknown as HtmlNode);
  return result;
}

type NamedHandler = { name: string; source: string; start: number; end: number; part: SourcePart };
function topLevelHandlers(parts: SourcePart[]): NamedHandler[] {
  const result: NamedHandler[] = [];
  for (const part of parts) {
    if (part.kind !== "script") continue;
    const list = tokens(part.source);
    const pairs = closingPairs(list);
    for (let i = 0; i < list.length; i++) {
      if (list[i].text !== "function" || !/^[A-Za-z_$][\w$]*$/.test(list[i + 1]?.text || "") || list[i + 2]?.text !== "(") continue;
      const start = list[i - 1]?.text === "async" ? i - 1 : i;
      if (start > 0 && ![";", "}"].includes(list[start - 1].text)) continue;
      if ([...pairs].some(([open, close]) => open < start && close > start)) continue;
      const body = (pairs.get(i + 2) ?? -2) + 1;
      const end = list[body]?.text === "{" ? pairs.get(body) : undefined;
      if (end === undefined) continue;
      result.push({ name: list[i + 1].text, source: part.source.slice(list[start].start, list[end].end), start: part.start + list[start].start, end: part.start + list[end].end, part });
    }
  }
  return result;
}

function hasDynamicHandlerAccess(html: string, parts: SourcePart[]): boolean {
  // Reachability cannot be proved across external scripts, code generation,
  // dynamic imports or discovery/aliasing of the global object.
  if (/<script\b[^>]*\bsrc\s*=/i.test(html) || /<script\b[^>]*\btype\s*=\s*["']?module\b/i.test(html)) return true;
  for (const part of parts) {
    const list = tokens(part.source);
    for (let i = 0; i < list.length; i++) {
      const token = list[i].text;
      if (["eval", "Function", "import"].includes(token)) return true;
      if (["window", "globalThis", "self"].includes(token)) {
        const equalityBefore = list[i - 1]?.text === "=" && ["=", "!"].includes(list[i - 2]?.text);
        const equalityAfter = ["=", "!"].includes(list[i + 1]?.text) && list[i + 2]?.text === "=";
        if (list[i + 1]?.text !== "." && !equalityBefore && !equalityAfter) return true;
        let end = i;
        while (list[end + 1]?.text === "." && /^[A-Za-z_$][\w$]*$/.test(list[end + 2]?.text || "")) end += 2;
        if (["[", "?."].includes(list[end + 1]?.text)) return true;
      }
      if (token === "this" && ["[", "?."].includes(list[i + 1]?.text)) return true;
      if (token === "constructor" && [".", "?."].includes(list[i - 1]?.text)) return true;
      if (["Object", "Reflect"].includes(token) && list[i + 1]?.text === "." && ["keys", "values", "entries", "getOwnPropertyNames", "getOwnPropertyDescriptors", "ownKeys", "get"].includes(list[i + 2]?.text)) return true;
      if (["setTimeout", "setInterval"].includes(token) && list[i + 1]?.text === "(") {
        const callback = list[i + 2]?.text === "async" ? i + 3 : i + 2;
        const callbackEnd = list[callback]?.text === "(" ? closingPairs(list).get(callback) : callback;
        if (list[callback]?.text !== "function" && (callbackEnd === undefined || list[callbackEnd + 1]?.text !== "=>")) return true;
      }
      if (token === "setAttribute" && list[i + 1]?.text === "(" && /^on/i.test(list[i + 2]?.string || "")) return true;
    }
  }
  return false;
}

function mentionsOutside(html: string, name: string, ranges: Array<{ start: number; end: number }>): boolean {
  // Deliberately include strings, generated HTML, URLs and comments. A false
  // positive leaves the function for the agent, never silently deletes it.
  for (let at = html.indexOf(name); at >= 0; at = html.indexOf(name, at + name.length)) {
    if (!ranges.some(range => at >= range.start && at + name.length <= range.end)) return true;
  }
  return false;
}

function removeOrphanedInlineHandlers(before: string, after: string, removed: Set<string>, dollarLookup: boolean): { html: string; removedHandlers: string[] } {
  const previousParts = locatedParts(before);
  const nextParts = locatedParts(after);
  if (hasDynamicHandlerAccess(before, previousParts) || hasDynamicHandlerAccess(after, nextParts)) return { html: after, removedHandlers: [] };
  const previous = topLevelHandlers(previousParts);
  const next = topLevelHandlers(nextParts);
  const removals: NamedHandler[] = [];
  for (const handler of next) {
    const old = previous.filter(item => item.name === handler.name);
    if (old.length !== 1 || next.filter(item => item.name === handler.name).length !== 1 || old[0].source !== handler.source) continue;
    const list = tokens(handler.source);
    const refs = lookups(list, removed, dollarLookup);
    const pairs = closingPairs(list);
    if (!refs.some(ref => [".", "["].includes(list[ref.end + 1]?.text) && !guardedLookup(list, ref, refs, pairs))) continue;
    const oldInlineEntries = previousParts.filter(part => part.kind === "inline" && tokens(part.source).some((token, index, all) => token.text === handler.name && all[index + 1]?.text === "("));
    if (!oldInlineEntries.length || mentionsOutside(before, handler.name, [old[0], ...oldInlineEntries])) continue;
    if (mentionsOutside(after, handler.name, [handler])) continue;
    // Never hide parse errors, or delete a partial declaration because of a
    // syntax shape the small static scanner did not understand.
    const remaining = handler.part.source.slice(0, handler.start - handler.part.start) + handler.part.source.slice(handler.end - handler.part.start);
    try { new Function(remaining); } catch { continue; }
    removals.push(handler);
  }
  let html = after;
  for (const item of [...removals].sort((a, b) => b.start - a.start)) html = html.slice(0, item.start) + html.slice(item.end);
  return { html, removedHandlers: removals.map(item => item.name) };
}

const UI_PROPERTIES = new Set(["textContent", "innerText", "value", "checked", "disabled", "selected", "hidden", "readOnly", "placeholder", "title"]);

/** Explicit optional text fields and search selects with an 'all' value have
 * an empty fallback. Never infer defaults for submission fields from their ID. */
function optionalEmptyValueIds(html: string): Set<string> {
  const ids = new Set<string>();
  const attr = (node: HtmlNode, name: string) => node.attrs?.find(a => a.name === name)?.value;
  const text = (node: HtmlNode): string => node.value || (node.childNodes || []).map(text).join('');
  const labels = new Map<string, HtmlNode[]>();
  const collectLabels = (node: HtmlNode) => {
    const target = attr(node, 'for');
    if (node.tagName === 'label' && target) labels.set(target, [...(labels.get(target) || []), node]);
    for (const child of node.childNodes || []) collectLabels(child);
  };
  const root = parse(html) as unknown as HtmlNode;
  collectLabels(root);
  const walk = (node: HtmlNode, searchForm = false) => {
    if (node.tagName === 'form') searchForm = attr(node, 'role') === 'search' ||
      /(?:^|\s)(?:filters|filter-form|search-form)(?:\s|$)/.test(attr(node, 'class') || '');
    if (searchForm && node.tagName === 'select' && attr(node, 'id') &&
        attr(node, 'required') === undefined && attr(node, 'multiple') === undefined &&
        node.childNodes?.some(option => option.tagName === 'option' && attr(option, 'value') === '' &&
          /^(?:全部|所有|不限|all\b)/i.test(text(option).trim()))) ids.add(attr(node, 'id')!);
    const id = attr(node, 'id');
    const fieldLabels = id ? labels.get(id) || [] : [];
    const optionalText = [attr(node, 'placeholder'), attr(node, 'aria-label'), ...fieldLabels.map(text)].filter(Boolean).join(' ');
    // An explicit optional text field can safely behave as an empty input
    // after deletion. Required/unmarked submission fields remain protected.
    if (id && (node.tagName === 'textarea' || (node.tagName === 'input' && ['text', 'search', ''].includes(attr(node, 'type') || ''))) &&
        attr(node, 'required') === undefined && attr(node, 'aria-required') !== 'true' &&
        !fieldLabels.some(label => /(?:^|\s)required(?:\s|$)/.test(attr(label, 'class') || '') || /必填/.test(text(label))) &&
        /选填|非必填|\boptional\b/i.test(optionalText)) ids.add(id);
    for (const child of node.childNodes || []) walk(child, searchForm);
  };
  walk(root);
  return ids;
}

/** Repair standalone UI writes and explicitly optional empty-value reads.
 * The lookup and RHS/arguments are each evaluated once; other reads stay visible
 * to the agent repair loop. No placeholder DOM or broad exception swallowing. */
export function repairRemovedPrototypeDomReferences(before: string, after: string): { html: string; repairedIds: string[]; remainingReasons: string[]; removedHandlers?: string[] } {
  if (!before || before === after) return { html: after, repairedIds: [], remainingReasons: [] };
  after = pruneNewlyOrphanedPrototypeSurfaces(before, after).html;
  // A deleted heading can be selected by tag/class and cached in an alias, so
  // ID-only dependency repair cannot see its stale presentation focus.
  const focusEdits=locatedParts(after).map(part=>({part,value:guardPrototypeDomFocus(part.source)})).filter(e=>e.value!==e.part.source);
  for(const {part,value} of focusEdits.sort((a,b)=>b.part.start-a.part.start))after=after.slice(0,part.start)+part.encode(value)+after.slice(part.end);

  const { removed, dollarLookup } = referenceContext(before, after);
  if (!removed.size) return { html: after, repairedIds: [], remainingReasons: [] };
  const optionalEmptyValues = optionalEmptyValueIds(before);
  const orphanRepair = removeOrphanedInlineHandlers(before, after, removed, dollarLookup);
  after = orphanRepair.html;
  const htmlEdits: Array<{ start: number; end: number; value: string }> = [];
  const repairedIds = new Set<string>();
  for (const part of locatedParts(after)) {
    const list = tokens(part.source);
    const refs = lookups(list, removed, dollarLookup);
    const pairs = closingPairs(list);
    const edits: Array<{ start: number; end: number; value: string; id: string }> = [];
    for (const ref of refs) {
      if (guardedLookup(list, ref, refs, pairs)) continue;
      // A removed optional filter means 'all', not a stale selection and not
      // an aborted query. Preserve lookup evaluation and remaining filters.
      if (optionalEmptyValues.has(ref.id) && list[ref.end + 1]?.text === '.' && list[ref.end + 2]?.text === 'value' &&
          list[ref.start - 1]?.text !== 'delete' &&
          !(['+', '-'].includes(list[ref.start - 1]?.text) && list[ref.start - 2]?.text === list[ref.start - 1]?.text) &&
          (!list[ref.end + 3] || [',', ';', ')', '}', ']', '||', '&&', '?'].includes(list[ref.end + 3].text) ||
            (list[ref.end + 3]?.text === '.' && list[ref.end + 4]?.text === 'trim' && list[ref.end + 5]?.text === '('))) {
        const lookup = part.source.slice(list[ref.start].start, list[ref.end].end);
        edits.push({ start: list[ref.start].start, end: list[ref.end + 2].end, value: `(${lookup}?.value ?? '')`, id: ref.id });
        continue;
      }
      // Parentheses/brackets include for headers, conditions and nested calls.
      if ([...pairs].some(([start, end]) => start < ref.start && end > ref.start && list[start].text !== "{")) continue;
      if (ref.start > 0 && ![";", "{", "}"].includes(list[ref.start - 1].text)) continue;
      if (list[ref.end + 1]?.text !== ".") continue;
      const lookup = part.source.slice(list[ref.start].start, list[ref.end].end);
      let end = -1;
      let replacement = "";
      const property = list[ref.end + 2]?.text;
      if (UI_PROPERTIES.has(property) && list[ref.end + 3]?.text === "=" && !["=", ">"].includes(list[ref.end + 4]?.text)) {
        const rhs = ref.end + 4;
        let cursor = rhs;
        let sequence = false;
        for (; cursor < list.length; cursor++) {
          if ([";", "}"].includes(list[cursor].text)) break;
          if (list[cursor].text === ",") sequence = true;
          if (pairs.has(cursor)) cursor = pairs.get(cursor)!;
        }
        if (cursor === rhs || sequence) continue;
        end = cursor - 1;
        // A remaining deleted-node read inside the RHS needs semantic repair.
        if (refs.some(other => other.start >= rhs && other.start <= end && [".", "["].includes(list[other.end + 1]?.text))) continue;
        const value = part.source.slice(list[rhs].start, list[end].end);
        replacement = `((__pmNode, __pmValue) => { if (__pmNode) __pmNode.${property} = __pmValue; })(${lookup}, (${value}))`;
      } else if (property === "classList" && list[ref.end + 3]?.text === "." && ["add", "remove", "toggle"].includes(list[ref.end + 4]?.text) && list[ref.end + 5]?.text === "(") {
        end = pairs.get(ref.end + 5) ?? -1;
        if (end < 0 || (end + 1 < list.length && ![";", "}"].includes(list[end + 1].text))) continue;
        if (refs.some(other => other.start > ref.end && other.start < end && [".", "["].includes(list[other.end + 1]?.text))) continue;
        const args = part.source.slice(list[ref.end + 5].end, list[end].start);
        replacement = `((__pmNode, ...__pmArgs) => { if (__pmNode) __pmNode.classList.${list[ref.end + 4].text}(...__pmArgs); })(${lookup}${args.trim() ? `, ${args}` : ""})`;
      }
      if (end >= 0 && replacement) edits.push({ start: list[ref.start].start, end: list[end].end, value: replacement, id: ref.id });
    }
    for (const ref of dynamicRemovedLookups(list, removed, dollarLookup)) {
      if (list[ref.end + 1]?.text !== ".") continue;
      const property = list[ref.end + 2]?.text;
      if (!property || !/^[\w$]+$/.test(property)) continue;
      const lookup = part.source.slice(list[ref.start].start, list[ref.end].end);
      if (list[ref.end + 3]?.text === "(") {
        edits.push({ start: list[ref.end + 1].start, end: list[ref.end + 1].end, value: "?.", id: ref.id });
        continue;
      }
      if (list[ref.end + 3]?.text !== "=" || ["=", ">"].includes(list[ref.end + 4]?.text || "")) continue;
      const rhs = ref.end + 4;
      let cursor = rhs;
      let sequence = false;
      for (; cursor < list.length; cursor++) {
        if ([";", "}"].includes(list[cursor].text)) break;
        if (list[cursor].text === ",") sequence = true;
        if (pairs.has(cursor)) cursor = pairs.get(cursor)!;
      }
      if (cursor === rhs || sequence) continue;
      const value = part.source.slice(list[rhs].start, list[cursor - 1].end);
      edits.push({
        start: list[ref.start].start,
        end: list[cursor - 1].end,
        value: `((__pmNode, __pmValue) => { if (__pmNode) __pmNode.${property} = __pmValue; })(${lookup}, (${value}))`,
        id: ref.id,
      });
    }
    if (!edits.length) continue;
    let updated = part.source;
    for (const edit of [...edits].sort((a, b) => b.start - a.start)) updated = updated.slice(0, edit.start) + edit.value + updated.slice(edit.end);
    // Compilation is read-only and prevents unsupported ASI/module syntax from
    // turning a conservative rewrite into a syntax error. Nothing is executed.
    try { new Function(updated); } catch { continue; }
    htmlEdits.push({ start: part.start, end: part.end, value: part.encode(updated) });
    for (const edit of edits) repairedIds.add(edit.id);
  }
  let html = after;
  for (const edit of htmlEdits.sort((a, b) => b.start - a.start)) html = html.slice(0, edit.start) + edit.value + html.slice(edit.end);
  return { html, repairedIds: [...repairedIds], remainingReasons: validateRemovedPrototypeDomReferences(before, html), ...(orphanRepair.removedHandlers.length ? { removedHandlers: orphanRepair.removedHandlers } : {}) };
}

/** AI may patch only script fragments that actually reference a removed ID. */
export function prototypeDependencyRepairContext(before: string, after: string) {
  const { removed } = referenceContext(before, after);
  return { removedIds: [...removed], reasons: validateRemovedPrototypeDomReferences(before, after),
    scripts: locatedParts(after).map((part, index) => ({ index, source: part.source })) };
}
export function applyPrototypeDependencyPatches(before: string, after: string, patches: unknown): string {
  if (!Array.isArray(patches) || !patches.length || patches.length > 40) throw new Error('脚本修复未返回有效补丁，草稿已保留');
  after = pruneNewlyOrphanedPrototypeSurfaces(before, after).html;
  const { removed, dollarLookup } = referenceContext(before, after);
  const parts = locatedParts(after);
  const changes = new Map<number, Array<{start:number;end:number;value:string}>>();
  for (const patch of patches) {
    const part = parts[patch?.index];
    if (!Number.isInteger(patch?.index) || !part || typeof patch.before !== 'string' || typeof patch.after !== 'string' ||
        !patch.before.trim() || patch.before.length > 6000 || patch.after.length > 12000 || /<\/script/i.test(patch.after)) throw new Error('脚本修复补丁超出允许范围');
    const at = part.source.indexOf(patch.before);
    if (at < 0 || part.source.indexOf(patch.before, at + 1) >= 0 || !lookups(tokens(patch.before), removed, dollarLookup).length) throw new Error('脚本修复未精确匹配已删除节点的依赖');
    const edits = changes.get(patch.index) || [];
    if (edits.some(edit => at < edit.end && at + patch.before.length > edit.start)) throw new Error('脚本修复补丁存在重叠');
    edits.push({start:at,end:at+patch.before.length,value:patch.after}); changes.set(patch.index, edits);
  }
  let html = after;
  for (const [index, edits] of [...changes].sort((a,b)=>parts[b[0]].start-parts[a[0]].start)) {
    const part = parts[index]; let source = part.source;
    for(const edit of edits.sort((a,b)=>b.start-a.start)) source=source.slice(0,edit.start)+edit.value+source.slice(edit.end);
    try { new Function(source); } catch { throw new Error('修复后的脚本语法未通过校验，草稿已保留'); }
    html=html.slice(0,part.start)+part.encode(source)+html.slice(part.end);
  }
  const remaining=validateRemovedPrototypeDomReferences(before,html);
  if(remaining.length) throw new Error(remaining.join('；'));
  return html;
}
