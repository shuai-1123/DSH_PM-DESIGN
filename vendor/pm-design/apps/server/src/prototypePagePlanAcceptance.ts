import {parse} from "parse5";
import {validatePrototypePagePlan,type PrototypePagePlan} from "../../shared/prototypePagePlan.js";
/** Additional assertions inside common source acceptance; no separate save path. */
export function validateConfirmedPrototypePages(html:string,raw:PrototypePagePlan,options?:{scopeOnly?:boolean}):void {
 const plan=validatePrototypePagePlan(raw),doc:any=parse(html),nodes:any[]=[];
 const attr=(n:any,k:string):string=>n.attrs?.find((a:any)=>a.name===k)?.value||"";
 const classes=(n:any)=>attr(n,"class").split(/\s+/);
 const walk=(n:any)=>{if(n.tagName)nodes.push(n);for(const c of n.childNodes||[])walk(c);};walk(doc);
 const errors:string[]=[];
 for(const page of plan.pages){
  const matches=nodes.filter(n=>attr(n,"id")===page.id);
  if(matches.length!==1){errors.push(page.title+"："+(matches.length?"页面 ID 重复":"缺少页面")+"（"+page.id+"）");continue;}
  const node=matches[0];
  const expectedPlatform=page.platform||plan.platform||"web";
  const actualPlatform=attr(node,"data-pm-platform");
  if(actualPlatform && actualPlatform!==expectedPlatform || expectedPlatform==="mobile" && actualPlatform!=="mobile")errors.push(page.title+"：页面端口与确认清单不一致");
  if(options?.scopeOnly)continue;
  if(!classes(node).includes("screen")||classes(node).some(c=>c==="modal"||c==="drawer")){errors.push(page.title+"：必须是独立主页面，不能用弹窗或菜单代替");continue;}
  let parent=node.parentNode;
  while(parent){if(classes(parent).some(c=>["screen","modal","drawer"].includes(c))){errors.push(page.title+"：主页面不能嵌套");break;}parent=parent.parentNode;}
  if(attr(node,"data-scope")!==page.title)errors.push(page.title+"：data-scope 与确认名称不一致");
  const business:any[]=[];
  const visit=(n:any)=>{if(n!==node&&(["script","style","nav","aside","header","template"].includes(n.tagName)||classes(n).some(c=>["screen","modal","drawer"].includes(c))))return;
   if(n!==node)business.push(n);for(const c of n.childNodes||[])visit(c);};visit(node);
  const text=business.filter(n=>n.nodeName==="#text").map(n=>n.value).join("").replace(/\s/g,"");
  const controls=business.some(n=>["input","select","textarea","table","form","article","dl","ul","ol","canvas","svg"].includes(n.tagName));
  if(!controls&&text.replaceAll(page.title,"").length<20)errors.push(page.title+"：缺少实际业务内容");
  // Coverage is not a product navigation contract.
 }
 if(errors.length)throw new Error("已确认页面清单验收失败："+errors.join("；")+"。保留已完成页面，在候选中修复后重新走通用验收");
}
