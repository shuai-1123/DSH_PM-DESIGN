export const NATIVE_SKILL_USES=['requirements','prototype','prd'] as const;
export type NativeSkillUse=typeof NATIVE_SKILL_USES[number];
export const NATIVE_SKILL_USE_LABELS:Record<NativeSkillUse,string>={requirements:'需求分析',prototype:'原型',prd:'PRD'};
export function parseNativeSkillUses(input:unknown):NativeSkillUse[]{
 if(!Array.isArray(input)||input.length>3||input.some(value=>typeof value!=='string'||!(NATIVE_SKILL_USES as readonly string[]).includes(value)))throw new Error('Skill 用途只能选择需求分析、原型或 PRD');
 return NATIVE_SKILL_USES.filter(use=>input.includes(use));
}
