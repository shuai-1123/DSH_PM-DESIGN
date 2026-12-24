import {parse} from 'parse5';
import {validatePrdImpactScopeStructure} from './impactScopes.js';
import {validateGeneratedPrdSkillFormat} from './prdSkillFormat.js';
export function validateXiaopDraft(type:unknown,content:unknown,layout:unknown='web-app'):string|null {
 if(!['requirements','prd','prototype','prd_review'].includes(String(type))||typeof content!=='string'||!content.trim()||content.length>(type==='prototype'?10*1024*1024:500000))return '文档类型或内容无效';
 if(type==='prd_review'){
  for(const title of ['总评','检查结果','阻塞项','建议项','下一步'])if(!content.includes(title))return '评审缺少：'+title;
  return /\|.+\|/.test(content)?null:'评审检查结果应使用表格';
 }
 if(type==='prototype') {
  if(!['web-app','mobile','component'].includes(String(layout)))return '原型布局类型无效';
  return validateXiaopConversationDraft(type,content);
 }
 if(type==='requirements') {
  for(const title of ['需求本质','需求全貌','待补充问题'])if(!new RegExp(`^##\\s+(?:[一二三四五六七八九十、.\\s]+)?${title}`,'m').test(content))return `需求分析缺少二级标题：${title}`;
  const questions=content.split(/##\s+[^\n]*待补充问题/)[1]||'';
  if(!/\|\s*问题\s*\|\s*用户填写\s*\|/.test(questions))return '待补充问题必须使用“问题 | 用户填写”两列表格';
  return null;
 }
 const structure=validatePrdImpactScopeStructure(content);
 if(!structure.ok)return structure.errors.join('；');
 const format=validateGeneratedPrdSkillFormat(content,structure.modules);
 return format.ok?null:format.errors.join('；');
}

type HtmlNode={tagName?:string;attrs?:{name:string;value:string}[];childNodes?:HtmlNode[]};
export function validateXiaopNavigation(html:string):string|null {
 const root=parse(html) as HtmlNode;
 const attr=(n:HtmlNode,key:string)=>n.attrs?.find(a=>a.name===key)?.value;
 const visible=(n:HtmlNode)=>attr(n,'hidden')===undefined&&attr(n,'aria-hidden')!=='true'&&!/(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attr(n,'style')||'');
 const interactive=(n:HtmlNode):boolean=>visible(n)&&(['a','button'].includes(n.tagName||'')||['link','menuitem','button'].includes(attr(n,'role')||'')||(n.childNodes||[]).some(interactive));
 // An explicitly disabled current menu is valid for a single-page or display-only shell.
 // Do not force the model to invent navigation handlers just to satisfy acceptance.
 const currentStaticItem=(n:HtmlNode):boolean=>visible(n)&&(
  (attr(n,'aria-disabled')==='true'&&(attr(n,'aria-current')==='page'||/(?:^|\s)(?:current|active|is-active)(?:\s|$)/.test(attr(n,'class')||''))&&(n.childNodes||[]).some(c=>Boolean((c as HtmlNode & {value?:string}).value?.trim())||Boolean(c.childNodes?.length)))||
  (n.childNodes||[]).some(currentStaticItem));
 const hasAction=(n:HtmlNode):boolean=>Boolean(attr(n,'onclick')||attr(n,'href')||['button','a','input','select'].includes(n.tagName||''))||(n.childNodes||[]).some(hasAction);
 const find=(n:HtmlNode):boolean=>visible(n)&&(
  ((n.tagName==='nav'||attr(n,'role')==='navigation')&&(interactive(n)||(!hasAction(n)&&currentStaticItem(n))))||
  (n.childNodes||[]).some(find));
 return find(root)?null:'完整 Web 后台原型缺少可操作的菜单导航。补上默认可见的侧栏 nav（或 role="navigation"），含业务菜单链接或按钮、当前项高亮和页面切换；保留顶部页签及已有业务内容。不要把列表状态筛选充当系统菜单。';
}

export function validateXiaopPages(html:string):string|null {
 const root=parse(html) as HtmlNode;
 const attr=(n:HtmlNode,key:string)=>n.attrs?.find(a=>a.name===key)?.value||'';
 const text=(n:HtmlNode):string=>['script','style'].includes(n.tagName||'')?'':((n as HtmlNode & {value?:string}).value||'')+(n.childNodes||[]).map(text).join('');
 const errors:string[]=[];
 const walk=(n:HtmlNode)=>{
  if(attr(n,'class').split(/\s+/).includes('screen')){
   const body=text(n).trim();
   if(body.length<250&&/模块建设中|将在后续版本开放|页面建设中|功能开发中|敬请期待|占位页面|待实现/.test(body))
    errors.push(attr(n,'data-title')||attr(n,'data-scope')||attr(n,'id'));
  }
  (n.childNodes||[]).forEach(walk);
 };walk(root);
 return errors.length?'原型包含未实现的占位页面：'+errors.join('、')+'。删除用户未要求的菜单和页面；用户要求的范围必须实现具体界面和交互，不得用建设中占位。':null;
}

/** Free conversation accepts the same complete authored output as project chat.
 * Prototype Skill selection changes generation instructions, not admission. */
export function validateXiaopConversationDraft(type:unknown,content:unknown):string|null{
 if(!['requirements','prd','prototype','prd_review'].includes(String(type))||typeof content!=='string'||!content.trim()||content.length>10*1024*1024)return '文档类型或内容无效';
 if(type==='prototype'){
  if(!/<html\b/i.test(content)||!/<body\b/i.test(content)||!/<\/body>/i.test(content)||!/<\/html>/i.test(content))return '原型必须为完整 HTML 文件';
  // Same raw-document admission as free conversation: transport completeness
  // is checked here; inferred pages, navigation and business quality do not
  // block or rewrite the AI-authored source.
  return null;
 }
 return null;
}
