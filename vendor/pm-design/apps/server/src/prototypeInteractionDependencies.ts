import { parse as parseScript } from 'acorn';
import type { DefaultTreeAdapterMap } from 'parse5';
type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];
function walk(node: Node, visit: (node: Element) => void) {
  if ('tagName' in node) visit(node);
  if ('childNodes' in node) for (const child of node.childNodes) walk(child, visit);
}
// Inspect code as data only; never execute imported scripts. Follow named local
// handlers and their helpers so an indirect openEdit() does not lose its dialog.
export function createInteractionDependencies(doc: Node) {
  const definitions = new Map<string, string[]>();
  const add = (name: string, code: string) => definitions.set(name, [...(definitions.get(name) || []), code]);
  walk(doc, node => {
    if (node.tagName !== 'script' || node.attrs.some(a => a.name === 'src')) return;
    const code = node.childNodes.map(n => 'value' in n ? n.value : '').join('');
    try {
      const ast = parseScript(code, { ecmaVersion: 'latest', sourceType: 'script' });
      for (const statement of ast.body) {
        if (statement.type === 'FunctionDeclaration' && statement.id) add(statement.id.name, code.slice(statement.start, statement.end));
        if (statement.type === 'VariableDeclaration') for (const declaration of statement.declarations) {
          if (declaration.id.type === 'Identifier' && declaration.init) add(declaration.id.name, '(' + code.slice(declaration.init.start, declaration.init.end) + ')' );
        }
      }
    } catch { /* Import validation owns malformed scripts. */ }
  });
  return (roots: Element[]) => {
    const references = new Set<string>();
    const pending: string[] = [];
    const seen = new Set<string>();
    const inspect = (code: string) => {
      try {
        const ast = parseScript(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
        const visit = (value: any) => {
          if (!value || typeof value !== 'object') return;
          if (value.type === 'Identifier') pending.push(value.name);
          if (value.type === 'Literal' && typeof value.value === 'string') references.add(value.value.replace(/^#/, ''));
          if (value.type === 'TemplateLiteral' && value.expressions.length === 0) references.add(value.quasis[0].value.cooked);
          for (const child of Object.values(value)) {
            if (Array.isArray(child)) child.forEach(visit);
            else if (child && typeof child === 'object') visit(child);
          }
        };
        visit(ast);
      } catch { /* Non-JavaScript attribute values are handled directly below. */ }
    };
    for (const root of roots) walk(root, node => {
      for (const attr of node.attrs) {
        if (attr.name.startsWith('on')) inspect(attr.value);
        else if (attr.name.startsWith('data-') || attr.name === 'href') references.add(attr.value.replace(/^#/, ''));
      }
    });
    while (pending.length) {
      const name = pending.pop()!;
      if (seen.has(name)) continue;
      seen.add(name);
      for (const code of definitions.get(name) || []) inspect(code);
    }
    return references;
  };
}
