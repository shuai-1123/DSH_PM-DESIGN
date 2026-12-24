import guidelines from './vendor/uiUxProMax/ux-guidelines.json';
export type DesignSupplementContext={task:string;creating?:boolean;mobile?:boolean;hasImageReference?:boolean};
const cache=new Map<string,string>();
/** New-page advice only. Never infer creation from the word 新增 (which also means add a field). */
export function prototypeDesignSupplement(context:DesignSupplementContext):string {
 if(context.creating!==true)return '';
 const text=context.task;
 const topics=['Focus States','Loading Indicators'];
 if(/查询|表单|输入|筛选|query|filter|form|input/i.test(text))topics.push('Input Labels','Error Messages','Submit Feedback');
 if(/列表|表格|订单|库存|table|list|order|inventory/i.test(text))topics.push('Table Handling');
 if(/菜单|导航|menu|navigation/i.test(text))topics.push('Active State');
 if(/弹窗|抽屉|dialog|modal|drawer/i.test(text))topics.push('Focus Trap','Escape Key');
 if(context.mobile===true)topics.push('Touch Target Size');
 const key=JSON.stringify([topics,context.mobile===true]);
 const previous=cache.get(key);if(previous)return previous;
 const rows=guidelines.filter(row=>topics.includes(row.Issue)&&(context.mobile!==true||row.Platform!=='Web'));
 const advice=rows.map(row=>`- ${row.Issue}: ${row.Do}；避免：${row["Don't"]}`).join('\n');
 const result=['【UI UX Pro Max：默认设计补充，仅用于全新页面】',
 '调用与应用顺序：先完整读取本轮所选原型 Skill、样式关联文件、截图及已有 HTML，再评估以下补充。用户明确要求与截图 > 当前组件专属样式 > 当前所选样式 Skill > 当前项目未规定项的原有风格 > 以下建议。',
 '仅将适用且现有规范未规定的细节写入你生成的 HTML/CSS/JS；已明确的规范保持不变。建议与需求冲突或不适用时跳过，不必补齐。不得据此增删业务字段、菜单、弹窗或其它功能，不重新选择主题、配色、字体、尺寸或整体布局。按截图生成时保持截图可见设计。',
 advice,
 '本补充来自 UI UX Pro Max 的 UX 知识条目，不是新的页面结构或渲染协议，不改变实时 HTML 绘制顺序，不增加外观验收或阻塞保存。'].join('\n');
 if(cache.size>=64)cache.delete(cache.keys().next().value!);cache.set(key,result);return result;
}
