import {officialSkillContentMatches,officialSkillPackageForContent} from './officialSkillPackages.js';
import {compileSkillPackage} from '../../shared/skillPackageFiles.js';
import {prototypeSkillContent} from './prototypePromptPolicy.js';
import {completePrototypeSkill} from '../../shared/unifiedPrototypeSkill.js';
import {nanoid} from 'nanoid';
import {getDb,nowIso} from './db.js';
import {loadSkill} from './skills.js';
import {PROTOTYPE_STYLES} from '../../web/src/prototypeStyles.js';
import {normalizeStyleTokens,tokensToPrompt} from './styleTokenSchema.js';
/** One-time, non-destructive migration. Legacy styles remain readable for old clients. */
export function ensureUnifiedPrototypeSkills(teamId:string,actor:string){
 const db=getDb();const base=db.prepare("SELECT content FROM skill_templates WHERE team_id=? AND kind='prototype' AND is_builtin=0 ORDER BY is_default DESC,updated_at DESC LIMIT 1").get(teamId) as {content:string}|undefined;
 const styles=[...PROTOTYPE_STYLES.map(s=>({key:s.id,name:s.name,description:s.summary,prompt:s.prompt})),...(db.prepare('SELECT id,name,summary,tokens_json,extra_code FROM style_templates WHERE team_id=?').all(teamId) as {id:string;name:string;summary:string;tokens_json:string;extra_code:string}[]).map(s=>{
  let tokens={};try{tokens=JSON.parse(s.tokens_json||'{}');}catch{}
  return {key:'user:'+s.id,name:s.name,description:s.summary,prompt:tokensToPrompt(s.name,normalizeStyleTokens(tokens),s.extra_code||'')};
 })];
 db.transaction(()=>{for(const style of styles){
  if(db.prepare('SELECT skill_id FROM prototype_skill_style_migrations WHERE team_id=? AND legacy_style_key=?').get(teamId,style.key))continue;
  const id=nanoid(),time=nowIso();
  const legacy=completePrototypeSkill(style.name,prototypeSkillContent(base?.content||loadSkill('prototype')),style.prompt);const files=officialSkillPackageForContent('prototype',legacy);
  db.prepare(`INSERT INTO skill_templates(id,project_id,team_id,kind,name,description,content,is_builtin,is_default,created_by,created_at,updated_at,package_files_json) VALUES(?,NULL,?,'prototype',?,?,?,0,0,?,?,?,?)`).run(id,teamId,style.name,style.description||'由旧样式整合的完整原型 Skill',files?compileSkillPackage(files):legacy,actor,time,time,JSON.stringify(files||{}));
  db.prepare('INSERT INTO prototype_skill_style_migrations(team_id,legacy_style_key,skill_id) VALUES(?,?,?)').run(teamId,style.key,id);
 }
  if(!db.prepare('SELECT 1 FROM prototype_skill_style_migrations WHERE team_id=? AND legacy_style_key=?').get(teamId,'__default_v1__')){
   const official=officialSkillContentMatches('prototype',base?.content||'');
   const admin=db.prepare('SELECT skill_id FROM prototype_skill_style_migrations WHERE team_id=? AND legacy_style_key=?').get(teamId,'oms_admin') as {skill_id:string}|undefined;
   // Keep the current default when adding compatibility variants.
   db.prepare('INSERT INTO prototype_skill_style_migrations(team_id,legacy_style_key,skill_id) VALUES(?,?,?)').run(teamId,'__default_v1__',official&&admin?admin.skill_id:'kept-existing');
  }
 })();
}
