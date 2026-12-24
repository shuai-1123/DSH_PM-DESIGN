import {assertNativeSkillUse} from './nativeSkillUses.js';
import {isNativeSkillId,readNativeSkill} from './nativeSkills.js';
import { PROTOTYPE_STYLES } from '../../web/src/prototypeStyles.js';
import { getCloudBridge, cloudFetchJson } from './cloudDataBridge.js';
import { listStyleTemplates } from './styleTemplates.js';
import { normalizeStyleTokens, type StyleTokens } from './styleTokenSchema.js';
export { mappedPrototypeStyle } from './prototypeStylePrompt.js';
import type { PrototypeStyleReference } from './prototypeStylePrompt.js';
export async function resolvePrototypeStyle(userId: string, platform: 'web' | 'mobile', requestedId?: string, requestedName?: string, agent?:string): Promise<PrototypeStyleReference> {
    if(isNativeSkillId(requestedId)){assertNativeSkillUse(userId,requestedId!,'prototype');const skill=readNativeSkill(requestedId!,agent);return {id:requestedId!,name:skill.name,prompt:skill.content,tokens:{},nativeSkill:true};}
    const builtin = PROTOTYPE_STYLES.find(s => (s.tokens.base?.platform || 'web') === platform && (!requestedId && !requestedName || s.id === requestedId || !requestedId && s.name === requestedName));
    if (builtin)
        return { ...builtin, tokens: normalizeStyleTokens(builtin.tokens) };
    const bridge = getCloudBridge();
    let templates: Array<{
        id: string;
        name: string;
        tokens: StyleTokens;
        extraCode?: string;
        prompt: string;
    }>;
    if (bridge) {
        const response = await cloudFetchJson<{
            templates?: typeof templates;
            error?: string;
        }>(bridge.base, bridge.token, '/api/style-templates');
        if (!response.ok)
            throw new Error(response.data.error || '无法读取团队样式 Skill');
        templates = response.data.templates || [];
    }
    else
        templates = listStyleTemplates(userId);
    const choices = [...PROTOTYPE_STYLES, ...templates.map(t => ({ ...t, id: 'user:' + t.id }))].filter(s => (s.tokens.base?.platform || 'web') === platform);
    const chosen = requestedId ? choices.find(s => s.id === requestedId) : requestedName ? choices.find(s => s.name === requestedName) : choices[0];
    if (!chosen)
        throw new Error(`所选样式 Skill 不存在或不属于${platform === 'mobile' ? '移动端' : 'Web端'}，请重新选择`);
    return { ...chosen, tokens: normalizeStyleTokens(chosen.tokens) };
}
