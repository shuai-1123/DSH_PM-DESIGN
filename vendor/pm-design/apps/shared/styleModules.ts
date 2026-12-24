import admin from '../web/src/stylePresets/admin.json';
export type StyleTokens = Record<string, Record<string, string>>;
export const STYLE_MAPPING_VERSION = 1;
export const STYLE_MODULES = {
    foundation: { sections: ['base', 'layout', 'page', 'mobile'], component: 'foundation' },
    menu: { sections: ['sidebar'], component: 'foundation' },
    topbar: { sections: ['topbar', 'pageTabs'], component: 'foundation' },
    query: { sections: ['form', 'button'], component: 'query' },
    list: { sections: ['table', 'tabs', 'pagination', 'button', 'form'], component: 'list' },
    action: { sections: ['button'], component: 'action' },
    formDialog: { sections: ['modal', 'form', 'button'], component: 'formDialog' },
    notice: { sections: ['modal', 'button'], component: 'notice' },
    detail: { sections: ['card', 'tabs', 'button', 'form'], component: 'detail' },
    drawer: { sections: ['modal', 'form', 'button', 'card'], component: 'formDialog' },
} as const;
export type StyleModule = keyof typeof STYLE_MODULES;
export function isStyleModule(value: string): value is StyleModule { return Object.hasOwn(STYLE_MODULES, value); }
export function officialStyleTokens(platform: 'web' | 'mobile'): StyleTokens {
    if (platform === 'web') {
        const tokens: StyleTokens = JSON.parse(JSON.stringify(admin.tokens));
        // The official preset is the single source for full and component-scoped form rules.
        return tokens;
    }
    // Mobile is an independent official fallback, not a desktop preset with a renamed platform.
    return { base: { platform: 'mobile', primary: '#1677ff', pageBg: '#f5f6f8', contentBg: '#ffffff', font: 'system-ui, sans-serif', radius: '8' }, layout: { textColor: '#1f2329', structure: '单列触屏布局，不放桌面侧栏；顶部导航与正文分开', spacing: '页面边距16px，区块间距12px', fontSize: '正文14px，标题18px', lineHeight: '1.5' }, mobile: { navigation: '顶部返回与页面标题，按业务提供底部导航', safeArea: '尊重顶部及底部安全区', touchTarget: '主要触控目标至少44px' }, button: { height: '44', radius: '8' }, form: { height: '44', selectArrowInset:'16',selectArrowSize:'16',selectTextGap:'8' }, modal: { maskOpacity: '0.45', radius: '8', titleWeight: '600' }, 'component.list.spec': { rule0: '触屏列表优先使用可读行或卡片；表格保留必要列并局部横向滚动' }, 'component.query.spec': { rule0: '查询条件按可用宽度排列，筛选可折叠但入口可达' }, 'component.detail.spec': { rule0: '单列分组展示字段与值，长内容换行' }, 'component.notice.spec': { rule0: '面板居中且不超出视口，遮罩覆盖背景', rule2: '确认与取消可触达' }, 'component.formDialog.spec': { rule0: '单列表单，面板或底部抽屉适应视口', rule1: '必填字段使用红色 * 标记，必须放在字段名称前（例如「* 客户名称」），标记与名称间距 4px、垂直对齐；禁止放在字段名称后或输入框前。字段是否必填依据业务要求，非必填字段不添加标记；可编辑必填控件同时实现提交校验，不能只有视觉标记', rule2: '正文滚动且底部操作不被遮挡' }, 'component.action.spec': { rule0: '触控按钮清楚可读，主次状态明确' } };
}
/** Fill missing fields only; component overrides > chosen base > official defaults. */
export function resolveStyleModules(chosen: StyleTokens, platform: 'web' | 'mobile', roles: StyleModule[] | null) {
    const official = officialStyleTokens(platform), result: StyleTokens = {};
    const selected = roles ? new Set<StyleModule>(['foundation', ...roles]) : null;
    const keys = new Set<string>([...Object.keys(official), ...Object.keys(chosen)]);
    const allowed = new Set(['base', 'layout', 'page', ...(platform === 'mobile' ? ['mobile'] : [])]);
    if (selected)
        for (const role of selected) {
            const m = STYLE_MODULES[role];
            for (const section of m.sections)
                allowed.add(section);
            if (m.component !== 'foundation')
                for (const key of keys)
                    if (key.startsWith('component.' + m.component + '.'))
                        allowed.add(key);
        }
    const fallback: string[] = [];
    for (const key of keys) {
        if (selected && !allowed.has(key))
            continue;
        if (platform === 'web' && key === 'mobile' || platform === 'mobile' && ['sidebar', 'pageTabs'].includes(key))
            continue;
        const baseKey = key.startsWith('component.') ? key.split('.').slice(2).join('.') : '';
        const values = { ...official[key], ...chosen[key] };
        const out: Record<string, string> = {};
        for (const field of Object.keys(values)) {
            const own = chosen[key]?.[field]?.trim(), inherited = baseKey && baseKey !== 'spec' ? chosen[baseKey]?.[field]?.trim() : '';
            const v = own || inherited || official[key]?.[field]?.trim();
            if (v) {
                out[field] = v;
                if (!own && !inherited && official[key]?.[field])
                    fallback.push(key + '.' + field);
            }
        }
        if (Object.keys(out).length)
            result[key] = out;
    }
    result.base = { ...result.base, platform };
    return { tokens: result, fallback, modules: selected ? [...selected] : Object.keys(STYLE_MODULES) as StyleModule[], version: STYLE_MAPPING_VERSION };
}
export const COMPONENT_MARKER_CONTRACT = '【组件样式映射协议 v1】Web 和移动端的业务组件使用 data-pm-component 标明类型：foundation（页面根）、menu、topbar、query、list、action、formDialog、notice、detail、drawer。每个标记节点保留唯一稳定 id，data-pm-owner 指向所属 screen/modal/drawer 的 id；关联入口用 data-pm-target 指向真实目标，弹层保留 data-parent-screen。只标实际存在的组件，不为凑齐标记创建无关组件；移动端无菜单时无需生成菜单。修改保留既有标记和关联 ID，标记不改变授权范围。';
