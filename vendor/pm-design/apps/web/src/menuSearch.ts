import type { RailItem } from './components/IconRail';
import type { SettingsTab } from './components/SettingsDialog';
export type MenuCommand = {id:string;label:string;category:string;keywords?:string;icon:RailItem['icon'];to?:string;settingsTab?:SettingsTab};
export function menuCommands():MenuCommand[] {
  return [
    {id:'square',label:'知识广场',category:'发现与分享产品知识',icon:'knowledge-square',to:'/knowledge-square',keywords:'知识 广场 社区 文章'},
    ...([['skills','Skill','skills','技能 工作流 样式 风格 配色'],['knowledge','知识库','knowledge','知识 文件夹'],['agents','Agent','agents','智能体 模型 AI'],['teams','团队','teams','成员 邀请 云端 团队存储'],['storage','文件存储','documents','数据 目录 文件夹'],['channels','消息渠道','agents','钉钉 微信 飞书 消息 机器人'],['plugins','插件下载','prototype-library','Figma MCP Codex Cursor']] as const).map(([id,label,icon,keywords])=>({id:'settings-'+id,label,icon,keywords,category:'设置',settingsTab:id})),
    {id:'settings',label:'设置',category:'配置工作环境',icon:'settings',settingsTab:'skills',keywords:'配置 偏好'},
  ];
}
export function filterMenuCommands(commands:MenuCommand[],query:string) {
  const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return commands.filter(item=>words.every(word=>`${item.label} ${item.category} ${item.keywords||''}`.toLocaleLowerCase().includes(word)));
}
