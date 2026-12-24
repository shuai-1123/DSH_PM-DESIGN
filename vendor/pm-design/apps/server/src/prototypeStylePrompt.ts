import { tokensToPrompt, type StyleTokens } from './styleTokenSchema.js';
import { resolveStyleModules, type StyleModule } from '../../shared/styleModules.js';
import { hasSelectedVisualStyle, prototypeBusinessText } from './prototypePromptPolicy.js';
export type PrototypeStyleReference = {
    id: string;
    name: string;
    prompt: string;
    tokens: StyleTokens;
    extraCode?: string;
    nativeSkill?: boolean;
};
export function mappedPrototypeStyle(style: PrototypeStyleReference, platform: 'web' | 'mobile', modules: StyleModule[] | null): PrototypeStyleReference {
    const resolved = resolveStyleModules(style.tokens, platform, modules);
    const note = `【样式模块映射 v1】本轮引用：${resolved.modules.join('、')}。用户本次明确要求 > 所选 Skill 的当前组件专属规则 > Skill 基础风格 > 公共兜底。适用于菜单、页签、查询、列表、按钮、表单、详情、弹窗及抽屉。Skill 已定义字段优先；缺失字段补入${platform === 'mobile' ? '移动端' : 'Web端'}官方组件样式。${modules ? '仅用于本轮所选组件，不是整页换肤授权。' : '本轮生成使用完整样式规范。'}组件专属视觉规则使用稳定组件/表面 ID 限定选择器；公共规则不可因加 ID 隔离而反过来覆盖专属规则，不得给公共视觉默认值加 !important。公共规则只补缺失项；保留必要的打开、关闭、选中、禁用等交互状态。`;
    if(style.nativeSkill)return {...style,prompt:[`【视觉样式模版：${style.name}】`,style.prompt,note,'【视觉样式模版结束】'].join('\n')};
    return { ...style, prompt: [tokensToPrompt(style.name, resolved.tokens, style.extraCode || ''), note, '【视觉样式模版结束】'].join('\n') };
}
export function stylePlatform(task: string): 'web' | 'mobile' {
    return /(?:适用端|覆盖端口|平台|端类型)[：:]\s*(?:移动|手机|小程序)|(?:生成|设计|新增|修改)[^\n]{0,10}(?:移动端|手机端|小程序)/.test(prototypeBusinessText(task)) || /(?:^|\n)适用端[：:]\s*(?:移动|手机|小程序)/.test(task) ? 'mobile' : 'web';
}
/** Legacy entry point: a selected prototype Skill is now the complete specification. */
export function ensurePrototypeStylePrompt(task:string,_platform=stylePlatform(task)):string{return task;}
export function embeddedStyleReference(task: string) {
    const id = task.match(/【样式模[版板]】\s*id=([^\s·\n]+)/)?.[1];
    const name = task.match(/【视觉样式模[版板][：:]([^\n】（(]+)/)?.[1]?.trim();
    return { id, name };
}
/** Replace only the delimited style, leaving the complete business request untouched. */
export function replaceEmbeddedStyle(task: string, prompt: string): string {
    const pattern = /【视觉样式模[版板](?:[：:][^\n】]*)?】[\s\S]*?【(?:视觉)?样式模[版板]结束】/g;
    const cleaned = task.replace(pattern, '').replace(/【样式模[版板]】[^\n]*/g, '');
    return cleaned + '\n\n' + prompt;
}
