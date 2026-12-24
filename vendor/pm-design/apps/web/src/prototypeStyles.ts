import {officialStyleTokens,resolveStyleModules} from '../../shared/styleModules';
import adminPreset from "./stylePresets/admin.json";
import cardAdminPreset from "./stylePresets/cardAdmin.json";
import {normalizeStyleTokens,tokensToPrompt,type StyleTokens} from "./styleTokenSchema";

/** Web 端原型视觉样式模版（生成前由用户选择） */

export type BuiltinPrototypeStyleId = "oms_admin" | "oms_mobile" | "card_admin";

/** @deprecated 使用 BuiltinPrototypeStyleId；保留别名兼容旧引用 */
export type PrototypeStyleId = BuiltinPrototypeStyleId;

export type PrototypeStyle = {
  id: BuiltinPrototypeStyleId;
  name: string;
  summary: string;
  /** 适合什么场景 */
  suitedFor: string;
  /** 注入给 Agent 的详细视觉规范 */
  prompt: string;
  tokens: StyleTokens;
  extraCode: string;
  sourceTemplateId: string;
};

/** 生成时选用的样式：内置 id，或 user:自定义模版id */
export type StylePickKey = string;

export function isBuiltinStyleId(id: string): id is BuiltinPrototypeStyleId {
  return id === "oms_admin" || id === "oms_mobile" || id === "card_admin";
}

export function userStyleKey(templateId: string) {
  return `user:${templateId}`;
}

export function parseUserStyleKey(key: string): string | null {
  if (!key.startsWith("user:")) return null;
  const id = key.slice(5).trim();
  return id || null;
}

const officialTokens = normalizeStyleTokens(officialStyleTokens("web"));
export const PROTOTYPE_STYLES: PrototypeStyle[] = [{
  // Preserve the default key used by existing projects.
  id: "oms_admin",
  name: "中后台样式风格",
  summary: adminPreset.summary,
  suitedFor: adminPreset.suitedFor,
  sourceTemplateId: adminPreset.sourceTemplateId,
  tokens: officialTokens,
  extraCode: adminPreset.extraCode,
  prompt: tokensToPrompt("中后台样式风格", resolveStyleModules(officialTokens,"web",null).tokens, adminPreset.extraCode),
},{id:"oms_mobile",name:"移动端基础样式",summary:"移动端组件与触屏布局",suitedFor:"移动端",tokens:normalizeStyleTokens(officialStyleTokens("mobile")),extraCode:"",sourceTemplateId:"official-mobile-v1",prompt:tokensToPrompt("移动端基础样式",normalizeStyleTokens(officialStyleTokens("mobile")),"")}];

const cardAdminTokens=normalizeStyleTokens(cardAdminPreset.tokens);
PROTOTYPE_STYLES.push({id:"card_admin",name:"清爽卡片后台",summary:cardAdminPreset.summary,suitedFor:cardAdminPreset.suitedFor,sourceTemplateId:cardAdminPreset.sourceTemplateId,tokens:cardAdminTokens,extraCode:cardAdminPreset.extraCode,prompt:tokensToPrompt("清爽卡片后台",cardAdminTokens,cardAdminPreset.extraCode)});

export function getPrototypeStyle(
  id: string | undefined | null,
): PrototypeStyle {
  return (
    PROTOTYPE_STYLES.find((s) => s.id === id) || PROTOTYPE_STYLES[0]
  );
}

export type ResolvedStyle = {
  id: string;
  name: string;
  prompt: string;
  summary?: string;
  suitedFor?: string;
};

export function resolveBuiltinStyle(key: StylePickKey): ResolvedStyle {
  const style = getPrototypeStyle(key);
  return {
    id: style.id,
    name: style.name,
    prompt: style.prompt,
    summary: style.summary,
    suitedFor: style.suitedFor,
  };
}

export const DEFAULT_PROTOTYPE_STYLE_ID: BuiltinPrototypeStyleId = "oms_admin";
export const DEFAULT_STYLE_PICK_KEY: StylePickKey = DEFAULT_PROTOTYPE_STYLE_ID;
