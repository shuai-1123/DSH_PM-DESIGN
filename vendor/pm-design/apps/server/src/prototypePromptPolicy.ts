import {PROTOTYPE_CURRENT_STYLE_AUTHORITY} from './prototypeStyleAuthority.js';
import {PROTOTYPE_VISUAL_CONTINUITY_RULE} from '../../shared/prototypeVisualStyle.js';
import {prototypeGenerationBusinessRule} from './prototypeBusinessPreparation.js';
import {PROTOTYPE_NAVIGATION_RULE} from './prototypeNavigationPolicy.js';
import type {PrototypeInteractionPlan} from './prototypeInteractionPlan.js';
import {interactionPlanPrompt} from './prototypeInteractionPlan.js';
import {COMPONENT_MARKER_CONTRACT} from '../../shared/styleModules.js';
import {officialSkills} from './team-storage/officialSkills.generated.js';
/** Prompt policy is selected from the authorized task, never from style examples. */
export type PrototypePromptContext = {
  task: string;
  interactionPlan?:PrototypeInteractionPlan;
  prd?: string;
  targetKinds?: Array<'screen'|'modal'|'drawer'>;
  targetLabels?: string[];
  selectedStyle?: boolean;
  inheritStyle?: boolean;
  hasImageReference?: boolean;
  creating?: boolean;
  designSupplementCreating?: boolean;
  pageChrome?: boolean;
  mobile?: boolean;
};
export function hasSelectedVisualStyle(...sources: Array<string|undefined>): boolean {
  return sources.some(source => {
    const text=source||'';
    if (/【视觉样式模[版板](?:\s*[：:][^\n】]+)?】/.test(text)) return true;
    if (/本轮明确要求[^\n]*所选样式 Skill/.test(text)) return true;
    const name=text.match(/【样式模[版板]】([^\n]*)/)?.[1].trim();
    return Boolean(name&&!/^(?:无|不使用|未选(?:择)?|none)(?:[（(\s]|$)/i.test(name));
  });
}
/** Do not let a style example saying 'list/dialog/detail' select business rules. */
export function prototypeBusinessText(task:string):string {
  return task.replace(/【视觉样式模[版板](?:[：:][^\n】]*)?】[\s\S]*?【(?:视觉)?样式模[版板]结束】/g,'')
    .replace(/【样式模[版板]】[^\n]*/g,'');
}
export function prototypeRuleSelection(context:PrototypePromptContext) {
  const targets=context.targetKinds||[];
  const overlayOnly=targets.length>0&&targets.every(k=>k==='modal'||k==='drawer');
  return {page:!overlayOnly,list:true,detail:true,overlay:true,mobile:context.mobile,
    selectedStyle:context.selectedStyle??hasSelectedVisualStyle(context.task),defaults:false};
}
export const MULTI_PLATFORM_PROTOTYPE_CONTRACT='【多端原型】同一份 Skill 同时支持 Web 与移动端。按完整 PRD 和已确认页面清单生成全部授权页面，Skill 示例端不构成范围过滤；每页使用其平台对应规范，根节点保留 data-pm-platform=web/mobile。Web 与移动端页面使用独立稳定 id。页面清单仅表示交付范围，不代表同一产品内的导航清单；同端导航按实际业务关系生成，不强制全部页面互通。默认禁止在移动端业务页面内嵌 Web 后台入口，也禁止在 Web 后台内嵌移动端入口；只有用户业务需求明确要求跨端跳转时例外。跨端预览由 PM Design 外层页面选择承担，不得在业务 HTML 中另造演示切页 Tab、按钮或菜单。自动附加的页面交付文案、页面名称和多端同文件本身不构成跨端跳转授权；弹窗、抽屉继承宿主平台。共用业务规则两端均需落实；禁止整体缩小 Web 作为移动端。用户明确只生成某端或指定页面时服从授权范围，不强制补画其它端。';
export function buildPrototypeTaskRules(context:PrototypePromptContext):string {
  const p=prototypeRuleSelection(context);
  const lines=[
    '【原型公共约束】',
    PROTOTYPE_VISUAL_CONTINUITY_RULE,
    MULTI_PLATFORM_PROTOTYPE_CONTRACT,
    PROTOTYPE_NAVIGATION_RULE,
    ...(context.creating===true?[prototypeGenerationBusinessRule(context.task)]:[]),
    '【影响范围菜单】导航可展示当前项目已确认的同端其它影响范围，默认选中并高亮当前影响范围；已有真实目标的菜单正常跳转，没有目标的仅展示并明确不可点击。菜单展示不授权新增或修改其它范围页面，不虚构空壳页面，不混入其它端入口。',
    '以下组件规则为条件契约，由你根据本轮完整业务要求、组件标记和授权源码判断适用项。出现某项规则不代表要求新增或改写该组件；未要求的内容保持原样。端类型以用户选定平台或已有 data-pm-platform 为准，不从样式示例猜测。',
    COMPONENT_MARKER_CONTRACT,
    '业务主题、字段、菜单及示例数据以本轮需求和授权 PRD 为准；样式示例只说明视觉。保留完整业务要求与授权范围，禁止因篇幅省略字段、流程或 PRD 尾部规则。仅修改授权表面，保留其它范围、稳定 id、data-scope-id、data-scope、data-parent-screen、平台属性与公共函数。',
    '【页面呈现硬性规则】可见列表、示例行、表单和交互表面先写成真实 HTML；打开/关闭/切换使用点击事件操作现有节点。禁止靠绘制函数或 innerHTML 生成初始页面；确需添加行或回填数据时，最小脚本放在 script 中，避免内联属性引号冲突。每个 .screen/.modal/.drawer 有唯一稳定 id、清晰 data-title；data-scope 只标面板、不标遮罩，子表面用 data-parent-screen 绑定宿主，同一业务操作复用节点。',
    '交互范围以本轮交互计划为准；未提供计划时沿用原规则：有操作必有交互，入口 data-pm-target 必须指向真实目标；不允许空处理、虚假成功或点击时临时拼弹窗。删掉控件后初始化须跳过缺失节点；DOM 更新幂等，避免监听器互相触发。视觉修改必须同时写 CSS，样式与脚本自包含，授权表面的 CSS 使用 scope-local 作用域，每个 class 有真实样式；不改公共函数或其它页面。',
    '【截图还原优先规则】用户要求按截图还原时，必须保留截图可辨认的完整菜单、顺序、层级、图标及选中状态。保留菜单不代表新增页面或影响范围；没有对应页面的入口仅展示，不添加跳转。只有用户明确要求精简菜单时才可删减。该规则优先于默认业务菜单精简规则；仅参考截图风格时，仍按当前业务生成菜单。',
    PROTOTYPE_CURRENT_STYLE_AUTHORITY,
  ];
  if(p.page&&p.mobile!==true&&(context.creating!==false||context.pageChrome))lines.push(p.selectedStyle?'【整页规则】独立业务页按当前样式 Skill 的结构组织菜单、页签和正文，DOM 归属与布局不另设相反默认值。保留稳定页面标识与平台，导航仅覆盖授权业务，独立非菜单页不虚构菜单；修改未涉及的页面保持不变。':'【整页规则】独立 Web 页的菜单和顶部栏必须放在本页 section.screen 内，横向外壳由该根节点实际布局，侧栏拉满高度；不能写在这个 section 外面或不存在的 .app 上。轻量推理同样必须完整生成本页框架。未要求按截图还原时，本页菜单可展示项目已确认的同端其它影响范围，并默认高亮当前影响范围；按截图还原时遵循截图还原优先规则，不得因入口无目标删减可见菜单。真实跳转必须有目标，不为补导航创建未授权页面。明确要求无导航时用 data-pm-navigation="none"；弹窗、抽屉、嵌入详情和移动页不套 Web 导航。');
  if(p.list)lines.push('【列表规则】按需求保留查询、操作、表格和分页。查询条件充分利用容器横向空间，保持可读并尽量减少行数，不固定两列或两行；查询与重置整组紧跟条件，放不下整组换行，不用空列或自动外边距把按钮推远。新增字段同时更新表头、每条示例记录与 colspan，列与数据对齐；列多仅表格区域横向滚动，末列、末行、分页可访问。同轴只保留必要滚动容器，不用隐藏滚动条冒充修复。');
  if(p.detail)lines.push('【详情规则】只读详情完整呈现授权业务字段、分组及返回入口；独立详情页带本页框架，嵌入详情不增加导航。详情可以是 screen、modal 或 drawer，按本轮需求确定。');
  if(p.overlay)lines.push('【弹层规则】弹窗和抽屉默认隐藏；遮罩盖住整个预览区且位于面板下方，禁止遮罩只盖住弹窗本身。弹窗相对预览区居中，抽屉贴边。header/body/footer 纵向排列，不限制 body 内的字段列数；标题和按钮保持横排且不可压缩，正文滚动，底部操作可达。保留作者配对的遮罩/面板结构及开关方式，不叠套另一层布局。');
  if(p.mobile!==false)lines.push('【移动端】仅当本轮选定移动端时使用对应端布局、触控与安全区，根表面保留 data-pm-platform="mobile"；弹层继承宿主平台，不加入桌面侧栏或设备外壳。');
  if(context.interactionPlan)lines.push(interactionPlanPrompt(context.interactionPlan));
  return lines.join('\n');
}
export const PROTOTYPE_EXECUTION_DISCIPLINE = `【读取与验证节奏】
先按源码索引定位授权节点，记录已读文件、行段与本轮修改位置。TASK.md 是本条任务备份，无需重复读取；PRD.md 的授权业务章节必须完整读取，长文分段至末尾，不能以节省上下文为由漏读。未发生变化的相同文件片段不重复读取；写入后只复读修改段及必要依赖。不要通读绘制脚本、反复扫描仓库或把完整源码输出到终端；检查输出只保留结论、错误位置和必要片段。
完成实现后只做一轮语法、结构和关键点击检查；仅对具体失败项修改并复测。截图限用户指定平台和本轮变更表面，发现布局缺陷才补拍；不要重复截图已通过状态，不额外安装工具或开展无关手机/平板适配。所有阻塞问题处理后立即交付；Host 负责完整源码、版本和范围验收，不跳过已知错误。`;

/** Only an exact official seed is compacted. Any personal/team edit is kept verbatim. */
export function prototypeSkillContent(content:string):string {
  const official=officialSkills.find(skill=>skill.kind==='prototype')?.content;
  const legacy=officialSkills.find(skill=>skill.kind==='prototype')?.legacyContent;
  // Packaged official Skills contain real visual files; preserve every byte for the agent.
  if(content.trim()===official?.trim())return content;
  if(content.trim()!==official?.trim()&&content.trim()!==legacy?.trim())return content;
  return MULTI_PLATFORM_PROTOTYPE_CONTRACT+'\n你是产品原型设计师。按本轮完整 Brief/PRD 设计中文、自包含的单文件原型；层级清楚、主操作明确，业务名称来自当前需求。示例数据只作演示，不把生成工具名或模板示例业务写入产品。公共结构、交互、视觉优先级与目标表面规则以本轮统一原型契约为准；不重复加载通用示例代码或其它表面的布局指南。';
}
