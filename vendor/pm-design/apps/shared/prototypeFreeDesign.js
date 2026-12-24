"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FREE_PROTOTYPE_DESIGN_PROMPT = exports.FREE_PROTOTYPE_DESIGN_NAME = exports.FREE_PROTOTYPE_DESIGN_ID = void 0;
/** Explicit choice; empty selection continues to mean workspace default. */
exports.FREE_PROTOTYPE_DESIGN_ID = 'ai-free-design';
exports.FREE_PROTOTYPE_DESIGN_NAME = 'AI 自由设计';
exports.FREE_PROTOTYPE_DESIGN_PROMPT = '【AI 自由设计】本轮不使用任何样式 Skill、官方视觉模板或组件视觉兜底。根据完整业务需求、目标端和用户参考图自主设计布局、配色、字体与组件，各影响范围可根据自身业务场景独立选择布局、配色、字体和组件风格，不要求不同影响范围使用同一套样式规则；同一页面及其关联弹窗、抽屉内部保持清晰、一致、可用。各范围使用局部 CSS 作用域，禁止公共选择器将一个范围的风格覆盖到其它范围。修改已有原型时默认延续其视觉，只有用户明确要求重新设计才换风格。页面范围、菜单、交互保护、文件交付和保存协议仍由宿主规则约束，不得省略。';
