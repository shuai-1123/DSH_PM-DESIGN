import type { ReactNode } from "react";
import "./WorkspacePageHeader.css";

export function WorkspacePageHeader({ title, eyebrow, meta, subtitle, actions, contained = false }: {
  title: ReactNode;
  eyebrow: string;
  meta?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  contained?: boolean;
}) {
  const descriptions:Record<string,string>={
    HOME:'输入需求或想法，开始对话并推进需求分析、PRD 与原型设计。',
    'REQUIREMENT COLLECTION':'自动收集工作消息，识别需求、问题与待回复事项。',
    'REQUIREMENT POOL':'记录原始需求，安排优先级与计划，跟进需求处理进度。',
    DIAGRAMS:'绘制思维导图、流程图和画板，梳理想法与业务流程。',
    DESIGNS:'管理需求分析、PRD 与原型，继续设计并跟进交付。',
    'YOUR PRODUCT ASSISTANT':'与小P讨论产品问题，分析资料并协作完成产品工作。',
    'PROTOTYPE LIBRARY':'按系统整理原型页面与交互，快速预览、复用和更新设计资产。',
    'DOCUMENT LIBRARY':'管理已分享的 PRD 与原型，查找历史链接并交付给团队。',
    TEAMS:'管理团队成员与设置，协作推进产品设计。',
    FORMS:'配置需求流程中的表单，统一信息收集与确认方式。',
    SKILLS:'管理可复用的 Skill，规范需求分析与设计生成。',
    STYLES:'管理设计样式，保持页面与原型的视觉一致性。',
    'KNOWLEDGE BASE':'整理业务资料，为需求分析与设计提供参考。',
    'KNOWLEDGE SQUARE':'查找与分享知识文章，积累产品工作经验。',
    AGENTS:'配置和连接智能体，选择执行产品工作的 AI。',
    SETTINGS:'管理账号、连接与本机偏好设置。'
  };
  const description=subtitle??descriptions[eyebrow];
  return <header className={`workspace-page-header${contained ? " is-contained" : ""}`}>
    <div className="workspace-page-header-copy">
      <span className="workspace-page-header-eyebrow">{eyebrow}</span>
      <div className="workspace-page-header-title"><h1>{title}</h1>{meta ? <span className="workspace-page-header-meta">{meta}</span> : null}</div>
      {description?<p className="workspace-page-header-subtitle">{description}</p>:null}
    </div>
    {actions ? <div className="workspace-page-header-actions">{actions}</div> : null}
  </header>;
}
