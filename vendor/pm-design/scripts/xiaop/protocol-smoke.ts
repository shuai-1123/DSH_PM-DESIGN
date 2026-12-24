import fs from 'node:fs';
/** Synthetic live check. Run only on the configured isolated gateway host. No user data. */
import {hermesTurn} from '../../apps/server/src/hermesCloud.js';
const tools=[{type:'function',function:{name:'present_document',description:'展示原型草稿',parameters:{type:'object',properties:{type:{type:'string',enum:['prototype']},name:{type:'string'},content:{type:'string'},layout:{type:'string'}},required:['type','name','content']}}}];
const started=Date.now();
let captured='';
const result=await hermesTurn([{role:'system',content:'你是产品设计助手。生成可交互的完整 Web 原型，通过 present_document 返回，不能调用内置工具。'}, {role:'user',content:'生成一个订单管理后台原型，包含导航菜单、搜索列表、新增订单弹窗和详情切换。使用虚构数据，HTML 内包含完整 CSS、JS，按钮实际可操作。侧栏使用 nav 标签，原型必须从 <!doctype html> 到 </html> 完整结束。'}],tools,AbortSignal.timeout(180000),()=>{},{request:()=>{},usage:()=>{},output:text=>{captured+=text;}}).catch(error=>{fs.writeFileSync('/tmp/pm-protocol-synthetic-output.txt',captured,{mode:0o600});console.log(JSON.stringify({reason:error.reason,characters:captured.length,tail:captured.slice(-700),file:'/tmp/pm-protocol-synthetic-output.txt'}));throw error;});
if(result.tool_calls.length!==1)throw new Error('Expected one document');
const call=result.tool_calls[0],args=JSON.parse(call.function.arguments);
const flags={tool:call.function.name==='present_document',type:args.type==='prototype',html:/<html\b/i.test(args.content),closed:/<\/html>\s*$/i.test(args.content),navigation:/<(?:nav|aside)\b|role=["']navigation["']/i.test(args.content),script:/<script\b/i.test(args.content)};
if(Object.values(flags).some(value=>!value)){fs.writeFileSync('/tmp/pm-protocol-synthetic-output.txt',captured,{mode:0o600});console.log(JSON.stringify({flags,characters:args.content?.length,tail:args.content?.slice(-300)}));throw new Error('Incomplete prototype');}
console.log(JSON.stringify({ok:true,seconds:Math.round((Date.now()-started)/1000),type:args.type,characters:args.content.length,hasNavigation:true,hasScript:true}));
