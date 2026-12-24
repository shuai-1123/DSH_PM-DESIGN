import {isNativeSkillId} from './nativeSkills.js';
import {getDb} from './db.js';
import {parseNativeSkillUses,type NativeSkillUse} from '../../shared/nativeSkillUses.js';
export function nativeSkillUsesForUser(userId:string):Map<string,NativeSkillUse[]>{
 const rows=getDb().prepare('SELECT skill_id,usages_json FROM native_skill_uses WHERE user_id=?').all(userId) as {skill_id:string;usages_json:string}[];
 return new Map(rows.map(row=>{try{return [row.skill_id,parseNativeSkillUses(JSON.parse(row.usages_json))];}catch{return [row.skill_id,[]];}}));
}
export function saveNativeSkillUses(userId:string,skillId:string,input:unknown):NativeSkillUse[]{
 const usages=parseNativeSkillUses(input),db=getDb();
 if(!/^local-skill:(codex|hermes|openclaw|harness|codebuddy):[a-f0-9]{24}$/.test(skillId))throw new Error('本机 Skill ID 无效');
 if(!usages.length)db.prepare('DELETE FROM native_skill_uses WHERE user_id=? AND skill_id=?').run(userId,skillId);
 else db.prepare('INSERT INTO native_skill_uses(user_id,skill_id,usages_json,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,skill_id) DO UPDATE SET usages_json=excluded.usages_json,updated_at=excluded.updated_at').run(userId,skillId,JSON.stringify(usages),new Date().toISOString());
 return usages;
}
export function assertNativeSkillUse(userId:string|undefined,skillId:string,kind:string){
 if(!userId||!nativeSkillUsesForUser(userId).get(skillId)?.includes(kind as NativeSkillUse))throw new Error('此外部 Skill 未标记用于当前任务，请到设置 → Skill → 外部智能体 Skill 配置用途');
}

/** A combined prototype+PRD task keeps PM Design's default for a companion
 * document when the selected native Skill was not classified for that document. */
export function nativeSkillTemplateForUse(userId:string,skillId:string|undefined,kind:string):string|undefined{
 if(!isNativeSkillId(skillId))return skillId;
 return nativeSkillUsesForUser(userId).get(skillId!)?.includes(kind as NativeSkillUse)?skillId:undefined;
}
