import { parse as parseScript } from "acorn";
import { parsePrototypeReadOnly } from "./prototypeReadCache.js";

type Ast = { type: string; [key: string]: any };
type HtmlNode = { tagName?: string; attrs?: { name: string; value: string }[]; childNodes?: HtmlNode[]; value?: string };
const browserFunctions = new Set(("alert confirm prompt setTimeout setInterval clearTimeout clearInterval parseInt parseFloat Number String Boolean Date BigInt Symbol Object Array Function RegExp Error TypeError Map Set WeakMap WeakSet Promise URL URLSearchParams FormData File Blob Image Audio Option Event CustomEvent MouseEvent DOMParser XMLSerializer MutationObserver ResizeObserver IntersectionObserver AbortController isNaN isFinite encodeURI decodeURI encodeURIComponent decodeURIComponent escape unescape open close print focus blur scroll scrollTo scrollBy requestAnimationFrame cancelAnimationFrame queueMicrotask fetch atob btoa structuredClone getComputedStyle matchMedia reportError addEventListener removeEventListener dispatchEvent click submit requestSubmit reset checkValidity reportValidity setCustomValidity select setSelectionRange setRangeText showPicker scrollIntoView").split(" "));
function walk(node: Ast, visit: (node: Ast) => void) {
  visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => { if (child?.type) walk(child, visit); });
    else if (value && typeof value === "object" && value.type) walk(value, visit);
  }
}
function bindingNames(node: Ast | undefined, names: Set<string>) {
  if (!node) return;
  if (node.type === "Identifier") names.add(node.name);
  else if (node.type === "RestElement") bindingNames(node.argument, names);
  else if (node.type === "AssignmentPattern") bindingNames(node.left, names);
  else if (node.type === "ArrayPattern") node.elements.forEach((item: Ast) => bindingNames(item, names));
  else if (node.type === "ObjectPattern") node.properties.forEach((item: Ast) => bindingNames(item.type === "RestElement" ? item.argument : item.value, names));
}
function globalMember(node: Ast | undefined): string | null | undefined {
  if (node?.type !== "MemberExpression" || !["window", "globalThis", "self"].includes(node.object?.name)) return undefined;
  return !node.computed ? node.property.name : node.property.type === "Literal" && typeof node.property.value === "string" ? node.property.value : null;
}
/** Static, definite missing entry points only. Never executes generated code on
 * the server, guesses business behavior, or treats arbitrary member calls as globals.
 * Dynamic global registration/external dependencies remain runtime-check territory. */
export function missingFinalPrototypeHandlers(html: string, targetHtml = html): string[] {
  const definitions = new Set<string>();
  const handlers: string[] = [];
  let dynamic = false;
  const visitHtml = (node: HtmlNode, scripts: boolean) => {
    const attrs = new Map(node.attrs?.map(attr => [attr.name, attr.value]));
    if (scripts && node.tagName === "script") {
      const type = (attrs.get("type") || "").trim().toLowerCase();
      if (type && !["module", "text/javascript", "application/javascript"].includes(type)) return;
      if (attrs.has("src")) { dynamic = true; return; }
      const source = (node.childNodes || []).map(child => child.value || "").join("");
      try {
        const tree = parseScript(source, { ecmaVersion: "latest", sourceType: type === "module" ? "module" : "script" }) as unknown as Ast;
        if (type !== "module") for (const statement of tree.body) {
          if (["FunctionDeclaration", "ClassDeclaration"].includes(statement.type)) bindingNames(statement.id, definitions);
          if (statement.type === "VariableDeclaration") statement.declarations.forEach((declaration: Ast) => bindingNames(declaration.id, definitions));
        }
        walk(tree, node => {
          if (node.type === "AssignmentExpression") {
            const name = globalMember(node.left);
            if (name === null) dynamic = true;
            else if (name) definitions.add(name);
          }
          if (node.type === "CallExpression") {
            if (["eval", "Function"].includes(node.callee?.name)) dynamic = true;
            if (node.callee?.object?.name === "Object" && ["assign", "defineProperty", "defineProperties"].includes(node.callee?.property?.name) && ["window", "globalThis", "self"].includes(node.arguments[0]?.name)) dynamic = true;
          }
        });
      } catch { dynamic = true; } // The existing syntax gate reports this precisely.
    }
    if (!scripts) for (const [name, value] of attrs) if (/^on[a-z]+$/.test(name)) handlers.push(value);
    node.childNodes?.forEach(child => visitHtml(child, scripts));
  };
  visitHtml(parsePrototypeReadOnly(html) as unknown as HtmlNode, true);
  if (dynamic) return [];
  visitHtml(parsePrototypeReadOnly(targetHtml) as unknown as HtmlNode, false);
  const missing = new Set<string>();
  for (const handler of handlers) {
    try {
      const tree = parseScript(handler, { ecmaVersion: "latest", allowReturnOutsideFunction: true }) as unknown as Ast;
      const locals = new Set<string>();
      const availabilityChecks = new Set<string>();
      // Conservative for nested local functions: never report their parameters
      // or declarations as missing global entry points.
      walk(tree, node => {
        if (node.type === "VariableDeclarator") bindingNames(node.id, locals);
        if (["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(node.type)) {
          bindingNames(node.id, locals); node.params.forEach((param: Ast) => bindingNames(param, locals));
        }
        if (node.type === "CatchClause") bindingNames(node.param, locals);
        if (node.type === "UnaryExpression" && node.operator === "typeof") {
          const name = node.argument?.type === "Identifier" ? node.argument.name : globalMember(node.argument);
          if (name) availabilityChecks.add(name);
        }
      });
      walk(tree, node => {
        if (node.type !== "CallExpression" || node.optional) return;
        const bare = node.callee?.type === "Identifier";
        const name = bare ? node.callee.name : globalMember(node.callee);
        if (name && !browserFunctions.has(name) && !definitions.has(name) && !availabilityChecks.has(name) && !(bare && locals.has(name))) missing.add(name);
      });
    } catch { /* Handler syntax is outside this definite-missing-name check. */ }
  }
  return [...missing];
}

export function prototypeInteractionRepairInstruction(reason: string): string {
  if (!/最终交互验收|交互函数.*(?:脚本|缺失)|独立预览交互依赖/.test(reason)) return "";
  return "【交互定向补全】先将当前候选与正式底稿合并理解，只修复报错的交互入口。原稿已有函数应复用，不能删除或重写无关公共脚本；仅在确实新增交互时，按原始业务要求实现函数、必要数据和调用依赖。已有页面的新增脚本放在获授权 screen/modal/drawer 内，保证随目标片段一同交付；首次生成须交付完整 HTML/CSS/JS。不要返回空函数、只提示成功或吞掉异常来冒充实现，不删除按钮规避检查，不扩大授权范围。保留已完成的字段和样式，补全后检查引用、定义和目标节点一致，再交付原型供系统重新验收。";
}
