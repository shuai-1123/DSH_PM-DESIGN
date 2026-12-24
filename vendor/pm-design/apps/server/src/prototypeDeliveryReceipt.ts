import {prototypeFailureDiagnosis} from './prototypeDiagnostics.js';
import {UNVERIFIED_PREVIEW_NOTICE} from './prototypePreviewAvailability.js';
export type PrototypeDeliveryPath =
  | "source_workspace"
  | "structured_operations"
  | "artifact";

function cleanFailureReason(value: string): string {
  return String(value || "")
    .replace(/^\s*[（(]?原型未保存[：:]\s*/u, "")
    .replace(/[。.]?\s*正式原型保持不变[。.]?[）)]?\s*$/u, "")
    .replace(/[）)]\s*$/u, "")
    .trim();
}

/**
 * 最终成功文案只能由 Host 在验收与事务提交后生成，不能复用 Agent 的自述。
 */
export function buildPrototypeSuccessReceipt(input: {
  changed: boolean;
  browserVerificationSkipped?: boolean;
  interactionPlanUnavailable?: boolean;
  interactionPlanVerified?: boolean;
  deliveryVerified?:boolean;
  requiredInteractionCount?: number;
  path: PrototypeDeliveryPath;
}): string {
  if (!input.changed) {
    return `本轮原型内容与正式版本一致，未重复写入。页面效果与交互仍需在预览中核对。

<document-ready type="prototype"></document-ready>`;
  }
  if (input.browserVerificationSkipped) return `原型已写入正式版本。\n源码检查：通过。\n浏览器交互验证：未完成。\n${UNVERIFIED_PREVIEW_NOTICE}\n\n<document-ready type="prototype"></document-ready>`;
  if(input.deliveryVerified)return 'AI 交付的 HTML 已保存，预览已更新。\n\n<document-ready type="prototype"></document-ready>';
  if(input.interactionPlanUnavailable)return '原型已通过源码检查并写入正式版本。本轮交互识别降级：已有交互已按保护规则检查，新增交互尚未完成计划验收，请在预览中确认。\n\n<document-ready type="prototype"></document-ready>';
  const subject =
    input.path === "source_workspace"
      ? "原型源码"
      : input.path === "structured_operations"
        ? "原型结构化操作"
        : "原型产物";
  if(input.interactionPlanVerified)return `${subject}已写入正式版本。\n\n源码检查：通过；已有交互保护：通过；本轮交互：${input.requiredInteractionCount?`已验证 ${input.requiredInteractionCount} 项`:'未要求新增交互'}；正式保存：完成。\n\n<document-ready type="prototype"></document-ready>`;
  return `${subject}已通过源码检查，并已写入正式版本。页面效果与交互仍需在预览中核对。

<document-ready type="prototype"></document-ready>`;
}

/**
 * 失败回执同样由 Host 统一生成，避免出现“Agent 说完成 + 服务端说未保存”的矛盾消息。
 */
export function buildPrototypeFailureReceipt(reason: string): string {
  const detail = cleanFailureReason(reason);
  const diagnosis=prototypeFailureDiagnosis(detail);
  return `本次修改尚未全部完成，正式原型保持不变。已保留本轮要求，可继续处理。\n\n原因：${diagnosis.summary}。${diagnosis.action}`;
}

/** Retain an explicit model refusal as a diagnosis, never as a successful write. */
export function missingPrototypeOperationsReason(
  response: string,
  context?: { prototypeHtml: string; authorizedTargetHtml: string },
): string {
  const text = String(response || "");
  if (context && /(?:授权表面|所选页面|选中页面).{0,120}(?:没有|不含|找不到|不存在)/s.test(text)) {
    const scripts = [...String(context.prototypeHtml || "").matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
      .map(match => match[1])
      .join("\n");
    const dynamicLabels = [...text.matchAll(/「([^」]{2,60})」/g)]
      .map(match => match[1].trim())
      .filter(label => scripts.includes(label) && !context.authorizedTargetHtml.includes(label));
    if (dynamicLabels.length) {
      return `目标「${[...new Set(dynamicLabels)].slice(0, 2).join("、")}」位于原型动态脚本，不在所选页面的静态节点中；当前结构化操作无法修改该脚本，AI 未提交修改。请使用支持源码编辑的 Agent`;
    }
  }
  if (/(?:不提交|未输出|没有提交|无法.{0,20}(?:完成|修改))/.test(text)
      && /(?:授权|范围)/.test(text)
      && /(?:侧栏|左侧|导航|菜单)/.test(text)) {
    return "AI 认为菜单或侧栏修改超出本轮授权范围，因此未提交操作；请核对所选页面的布局与修改范围";
  }
  return "AI 未返回结构化 prototype-operations";
}
