import { parse } from 'parse5';
import { isStyleModule, type StyleModule } from '../../shared/styleModules.js';
type Node = any;
const attr = (n: Node, k: string): string => n?.attrs?.find((a: any) => a.name === k)?.value || '';
const surface = (n: Node) => attr(n, 'class').split(/\s+/).find(c => ['screen', 'modal', 'drawer'].includes(c));
const text = (n: Node): string => n.nodeName === '#text' ? n.value || '' : (n.childNodes || []).filter((c: Node) => !['script', 'style'].includes(c.tagName)).map(text).join(' ').slice(0, 500);
function role(n: Node, owner: Node | null): StyleModule | undefined {
    const explicit = attr(n, 'data-pm-component');
    if (isStyleModule(explicit))
        return explicit;
    const kind = surface(n), cls = attr(n, 'class');
    if (kind === 'drawer')
        return 'drawer';
    if (kind === 'modal') {
        const pending = [...(n.childNodes || [])];
        let heading: Node;
        while(pending.length){
            const child=pending.shift();
            if(/^h[1-6]$/.test(child?.tagName || '') || /\b(?:modal-header|modal-title|dialog-title)\b/.test(attr(child,'class'))){heading=child;break;}
            if(!['script','style'].includes(child?.tagName))pending.push(...(child?.childNodes || []));
        }
        // Footer actions such as “确认保存” must not turn an edit form into a notice dialog.
        const label = attr(n, 'data-title') || attr(n,'aria-label') || (heading ? text(heading).slice(0,100) : '');
        return /删除|确认|警告|提示/.test(label) ? 'notice' : /详情|详细/.test(label) ? 'detail' : 'formDialog';
    }
    if (kind === 'screen')
        return /详情|详细/.test(attr(n, 'data-title')) ? 'detail' : 'foundation';
    if (n.tagName === 'table' || /\b(?:data-table|data-list)\b/.test(cls))
        return 'list';
    if (/\b(?:query|filter|search)(?:-form|-bar|-panel|-section|-area)?\b/i.test(cls))
        return 'query';
    if (n.tagName === 'nav' || n.tagName === 'aside' && !/overlay|drawer/.test(cls))
        return 'menu';
    if ((n.tagName === 'header' || /\b(?:topbar|top-bar|page-tabs)\b/.test(cls)) && (!owner || surface(owner) === 'screen'))
        return 'topbar';
    if (n.tagName === 'button' || /\b(?:toolbar|actions|action-bar)\b/.test(cls))
        return 'action';
    if (n.tagName === 'dl')
        return 'detail';
    return undefined;
}
function tree(html: string) { const root = parse(html, { sourceCodeLocationInfo: true }) as Node; const nodes: Array<{
    node: Node;
    owner: Node | null;
    role?: StyleModule;
}> = []; const walk = (n: Node, owner: Node | null) => { if (!n.tagName) {
    for (const c of n.childNodes || [])
        walk(c, owner);
    return;
} if (['script', 'style', 'template'].includes(n.tagName))
    return; const own = surface(n) ? n : owner; nodes.push({ node: n, owner: own, role: role(n, own) }); for (const c of n.childNodes || [])
    walk(c, own); }; walk(root, null); return nodes; }
/** Attribute-only patches preserve script bytes, CSS and unauthorized surfaces. */
export function annotatePrototypeStyleComponents(html: string, allowed?: {
    surfaceIds?: string[];
    scopes?: string[];
}) {
    const nodes = tree(html), used = new Set(nodes.map(x => attr(x.node, 'id')).filter(Boolean));
    const edits: Array<{
        at: number;
        text: string;
    }> = [];
    let seq = 0;
    for (const { node, owner, role } of nodes) {
        if (!role || !owner || !node.sourceCodeLocation?.startTag)
            continue;
        if (allowed?.surfaceIds?.length ? !allowed.surfaceIds.includes(attr(owner, 'id')) : allowed?.scopes?.length ? !allowed.scopes.includes(attr(owner, 'data-scope')) : false)
            continue;
        const ownerId = attr(owner, 'id');
        if (!ownerId)
            continue;
        const attributes: Record<string, string> = {};
        if (!attr(node, 'data-pm-component'))
            attributes['data-pm-component'] = role;
        if (!attr(node, 'data-pm-owner'))
            attributes['data-pm-owner'] = ownerId;
        if (!attr(node, 'id')) {
            let id: string;
            do {
                id = ownerId + '--' + role + '-' + (++seq);
            } while (used.has(id));
            used.add(id);
            attributes.id = id;
        }
        const added = Object.entries(attributes).map(([k, v]) => ` ${k}="${v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`).join('');
        if (added) {
            let at = node.sourceCodeLocation.startTag.endOffset - 1;
            if (html[at - 1] === '/')
                at--;
            edits.push({ at, text: added });
        }
    }
    for (const edit of edits.sort((a, b) => b.at - a.at))
        html = html.slice(0, edit.at) + edit.text + html.slice(edit.at);
    return html;
}
export function resolvePrototypeStyleModules(html: string, ids: string[], description: string, scopes: string[] = []) {
    const nodes = tree(html);
    const selected = nodes.filter(x => ['id','data-pm-node-id','data-pm-block-id'].some(key=>ids.includes(attr(x.node,key))) && (!scopes.length || scopes.includes(attr(x.owner, 'data-scope'))));
    if (!ids.length || selected.length !== new Set(ids).size)
        return { modules: null as StyleModule[] | null, reason: '目标无法唯一匹配，保留完整样式', relatedIds: [] as string[] };
    const roots = selected.map(x => x.node);
    const isWithin = (n: Node, r: Node) => { for (let p = n; p; p = p.parentNode)
        if (p === r)
            return true; return false; };
    const candidates = nodes.filter(x => roots.some(r => isWithin(x.node, r)));
    const relatedIds = [...new Set(candidates.map(x => attr(x.node, 'data-pm-target')).filter(Boolean))];
    const related = nodes.filter(x => relatedIds.includes(attr(x.node, 'id')) && (!scopes.length || scopes.includes(attr(x.owner, 'data-scope'))));
    const available = new Set([...candidates, ...related].map(x => x.role).filter(Boolean) as StyleModule[]);
    const required = selected.map(x => x.role).filter(r => r && r !== 'foundation') as StyleModule[];
    // A button inside a query/form inherits that component's override, not just generic button tokens.
    for (const selectedNode of selected) {
        for (let parent = selectedNode.node.parentNode; parent; parent = parent.parentNode) {
            const ancestor = nodes.find(x => x.node === parent);
            if (!ancestor)
                continue;
            if (ancestor.role && ancestor.role !== 'foundation')
                required.push(ancestor.role);
            if (surface(parent))
                break;
        }
    }
    const modules = [...new Set([...required, ...available])];
    if (!modules.length || modules.every(r => r === 'foundation'))
        return { modules: null, reason: '组件用途不明确，保留完整样式', relatedIds };
    return { modules, reason: '依据授权稳定 ID、组件标记和关联目标提供样式，由 AI 判断适用定义', relatedIds };
}
