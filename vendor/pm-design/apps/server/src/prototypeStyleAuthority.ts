import {PROTOTYPE_PLATFORM_LAYOUT_RULE} from '../../shared/prototypePlatformLayout.js';
/** Visual authorship belongs to the currently selected Skill, not host defaults. */
export const PROTOTYPE_CURRENT_STYLE_AUTHORITY=PROTOTYPE_PLATFORM_LAYOUT_RULE+'\n'+`【当前样式 Skill 的适用与优先级】
生成和修改原型均先完整读取本轮所选 Skill 及其当前样式关联文件，不按历史模板名称、旧版本或示例业务推断视觉规范。
视觉与布局优先级：用户本轮明确要求及参考图 > 当前所选样式 Skill 的组件专属规则 > 当前所选样式 Skill 的基础风格 > 未规定项沿用已有原型或采用中性设计。单独选择的本轮视觉样式覆盖原型方法 Skill 的通用视觉默认值。
配色、字体、尺寸、间距、菜单与页签、侧栏和顶栏的布局及 DOM 归属按当前样式 Skill 实现。宿主不再强制固定内边距、导航壳位置或另一套组件布局；Skill 已规定的值不得被宿主默认提示覆盖。
修改时在本次授权范围内按当前样式 Skill 修正样式，即使旧源码与当前 Skill 不一致，也不能因“保留原有视觉”保留该缺陷；未涉及的页面、结构、业务文案与交互保持不变。当前 Skill 未规定的视觉项才沿用原稿。
样式必须实际作用于对应 HTML 元素：核对 CSS 选择器与真实 class/id、继承和覆盖关系，不能只添加未被使用的 CSS 或只修改描述。不要把 sidebar 等示例 class 当成固定协议；使用 Skill 和当前源码中的真实绑定。
权限、版本、授权范围、稳定表面标识、真实目标导航及输出保存协议仍由宿主维护；这些保护规则不另行定义视觉风格。`;
export function xiaopPrototypeStyleInstructions(operation?:string):string{
 return [PROTOTYPE_CURRENT_STYLE_AUTHORITY,
 operation==='modify'?'本次修改只在用户授权范围落实当前样式 Skill，提交保留其余内容的完整原型。':'本次生成按当前样式 Skill 完整交付授权页面及交互，示例业务不构成新增页面或菜单授权。',
 '本对话使用 present_document 提交完整原型，content 不带 artifact 标签或整篇代码围栏；明确 layout 为 web-app、mobile 或 component，按用户要求和当前 Skill 确定，不能用其它端的默认布局覆盖。'].join('\n');
}
