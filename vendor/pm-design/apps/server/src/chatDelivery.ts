export type DeliveryExpectation = "requirements" | "prd" | "prototype";

export function expectedChatDeliveries(input: {
  message: string;
  isPatch: boolean;
  scopedTarget?: "prd_only" | "prototype_only" | "both" | null;
}): DeliveryExpectation[] {
  const message = String(input.message || "");
  if (input.isPatch) return ["prototype"];
  if (/^\s*\[next\s*[—–\-−]\s*generate_requirements\]/i.test(message)) {
    return ["requirements"];
  }
  if (/^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message)) {
    return ["prototype"];
  }
  if (/^\s*\[next\s*[—–\-−]\s*generate_prd\]/i.test(message)) {
    return ["prd"];
  }
  if (/^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(message)) {
    if (/pipeline\s*[:=]\s*proto_only|\[value:\s*proto_only\]/i.test(message)) {
      return ["prototype"];
    }
    if (/pipeline\s*[:=]\s*clarify_pipeline|\[value:\s*clarify_pipeline\]/i.test(message)) {
      // 澄清模式先交付 req_clarify 访谈表单，本回合不要求文档落库。
      return [];
    }
    return ["requirements"];
  }
  if (/^\s*\[form answers\s*[—–\-−]\s*req_clarify\]/i.test(message)) {
    return ["requirements"];
  }
  if (input.scopedTarget === "both") return ["prd", "prototype"];
  if (input.scopedTarget === "prd_only") return ["prd"];
  if (input.scopedTarget === "prototype_only") return ["prototype"];
  return [];
}

export function evaluateChatDelivery(input: {
  expected: DeliveryExpectation[];
  saved: Array<{ type: string }>;
  assistantText: string;
}): {
  ok: boolean;
  status: "delivered" | "no_result" | "delivery_failed";
  missing: DeliveryExpectation[];
} {
  const delivered = new Set(input.saved.map((item) => item.type));
  const missing = input.expected.filter((type) => !delivered.has(type));
  if (!input.expected.length) {
    // 结构化表单也是有效交付；普通问答无需文档落库。
    return { ok: true, status: "delivered", missing: [] };
  }
  if (!input.saved.length) {
    return { ok: false, status: "no_result", missing };
  }
  return missing.length
    ? { ok: false, status: "delivery_failed", missing }
    : { ok: true, status: "delivered", missing: [] };
}
