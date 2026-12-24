/**
 * 内置设计流程节点（Brief → 澄清 → 分支 → 生成 → 版本）
 * 自定义表单通过 attachNodeId + position(before|after) 挂到这些节点上。
 */

export type FlowNodeId =
  | "brief"
  | "discovery"
  | "brand_branch"
  | "generate_prd"
  | "generate_prototype"
  | "review"
  | "version";

export type FlowNodeDef = {
  id: FlowNodeId;
  label: string;
  description: string;
  /** 运行时是否触发 AI 生成 */
  action: "none" | "generate_prd" | "generate_prototype" | "snapshot_hint";
};

export const FLOW_NODES: FlowNodeDef[] = [
  {
    id: "brief",
    label: "接收",
    description: "用户输入初始需求说明",
    action: "none",
  },
  {
    id: "discovery",
    label: "澄清确认",
    description: "对应 OD Turn1 Quick brief；适合挂「快速确认」表单",
    action: "none",
  },
  {
    id: "brand_branch",
    label: "品牌 / 方向分支",
    description: "对应 OD Turn2 brand 分支前后",
    action: "none",
  },
  {
    id: "generate_prd",
    label: "生成 PRD",
    description: "根据 Brief + 表单答案生成 PRD",
    action: "generate_prd",
  },
  {
    id: "generate_prototype",
    label: "生成原型",
    description: "根据 Brief + 表单答案生成 HTML 原型",
    action: "generate_prototype",
  },
  {
    id: "review",
    label: "评审确认",
    description: "生成后的检查 / 验收问题",
    action: "none",
  },
  {
    id: "version",
    label: "打版本",
    description: "提示冻结当前 PRD + 原型",
    action: "snapshot_hint",
  },
];

export function getFlowNode(id: string): FlowNodeDef | undefined {
  return FLOW_NODES.find((n) => n.id === id);
}
