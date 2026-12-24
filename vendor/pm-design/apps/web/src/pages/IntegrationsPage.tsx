import {WorkspacePageHeader} from "../components/WorkspacePageHeader";
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {WorkspaceShell} from '../components/WorkspaceShell';
import {appNavItems} from '../appNav';
import './IntegrationsPage.css';
const DOWNLOAD='https://help.pmhub.fun/help-assets/downloads/pm-design-plugin-bundled-v22.23.5.zip';
function CopyBlock({text}:{text:string}) {
 const [message,setMessage]=useState('');
 return <div className="integration-code"><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(text);setMessage('已复制');}catch{setMessage('复制失败，请选中文本复制');}}}>复制</button><pre><code>{text}</code></pre><small role="status">{message}</small></div>;
}
export function IntegrationsPanel() {
 return <main className="integrations-page">
  <WorkspacePageHeader title="插件下载" eyebrow="INTEGRATIONS" subtitle="连接外部智能体，读取需求、编写 PRD 并生成原型。" contained actions={<a className="btn btn-primary" href={DOWNLOAD} download>下载安装包</a>} />
  <section className="integration-preflight"><h2>下载后，三步完成安装</h2><p><strong>已内置运行环境，无需安装 Node.js、npm 或 Codex CLI。</strong>同一个安装包支持 Windows 和 macOS，并自动选择对应芯片的运行环境。</p><ol><li><strong>解压安装包。</strong>先打开并登录本机 PM Design，再解压整个文件夹。</li><li><strong>双击安装程序。</strong>Windows 打开「安装插件.cmd」，macOS 打开「安装插件.command」。输入 1 安装到 Codex，输入 2 安装到 Cursor，输入 3 准备 DeepSeek Harness 插件，然后按回车。</li><li><strong>重启工具，新建对话。</strong>看到“安装完成”后，重启 Codex 或 Cursor，即可使用。Harness 请先在 Plugins → Add plugin 选择安装器显示的目录，再新建会话。</li></ol><p>安装程序会自动复制插件、配置 MCP 和文档工作流，修改前会备份原有配置，并保留其他 MCP 服务。安装成功后可以删除下载包和解压文件夹。</p><a href="https://help.pmhub.fun/help/install-plugins" target="_blank" rel="noreferrer">查看完整安装帮助 ↗</a></section>
  <section className="integration-guide"><h2>检查是否安装成功</h2><p>保持 PM Design 打开并已登录，在 Codex、Cursor 或 DeepSeek Harness 的新对话中发送：</p><CopyBlock text="请使用 PM Design 的 pm_design_health 检查连接，再列出我有权限访问的项目。先不要修改任何文档。"/><p className="integration-success">能够返回健康状态和项目列表，即表示连接成功。</p></section>
  <details className="integration-guide"><summary>安装遇到问题？</summary><h3>安装包不完整或无法打开</h3><p>请重新下载并完整解压，不要直接在压缩包内运行。macOS 如有安全提示，请按系统提示处理；无需关闭系统安全保护。</p><h3>提示已经安装完整插件</h3><p>无需重复安装，请在原插件管理入口更新，避免出现重复工具。</p><h3>配置文件格式异常</h3><p>安装程序不会覆盖异常配置，请保留错误提示并联系支持。</p><h3>安装完成但无法连接</h3><p>确认 PM Design 和外部工具运行在同一台电脑上，PM Design 已登录且保持打开，然后重启外部工具并新建对话。</p><p>工作台内选择生成用的智能体，请前往 <Link to="/agents">智能体配置</Link>。</p></details>
 </main>;
}
export function IntegrationsPage(){return <WorkspaceShell items={appNavItems()}><IntegrationsPanel /></WorkspaceShell>;}
