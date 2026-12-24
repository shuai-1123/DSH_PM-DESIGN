import type {ToolProgress} from './hermesStream.js';
/** Tool activity is observable work, not a claim about hidden model reasoning. */
export class AgentToolActivity {
 private tools=new Map<string,ToolProgress>();
 update(tool:ToolProgress){this.tools.set(tool.id,tool);}
 message():string|null{
  const tools=[...this.tools.values()];if(!tools.length)return null;
  const active=tools.filter(t=>t.status==='running'||t.status==='pending').at(-1);
  const completed=tools.filter(t=>t.status==='completed').length;
  if(active){
   const title=active.title.split(' · ')[0].toLowerCase().replace(/[^a-z]/g,'');
   const action=/^(readimage|screenshot)$/.test(title)?'检查页面截图':/^(write|writefile|edit|editfile|applypatch)$/.test(title)?'写入文件':/^(read|readfile)$/.test(title)?'读取文件':/^(bash|shell|exec|runcommand)$/.test(title)?'执行命令':'执行工具';
   return (active.status==='pending'?'等待':'正在')+action+`（已完成 ${completed} 次工具操作）`;
  }
  return `已完成 ${completed} 次工具操作，等待后续结果`;
 }
}
