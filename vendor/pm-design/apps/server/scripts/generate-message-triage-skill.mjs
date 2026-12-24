import fs from 'node:fs';
const source=new URL('../skills/pm-message-triage/SKILL.md',import.meta.url);
const text=fs.readFileSync(source,'utf8').replace(/^---[\s\S]*?---\s*/, '');
fs.writeFileSync(new URL('../src/messageTriageSkill.generated.ts',import.meta.url),'// Generated from skills/pm-message-triage/SKILL.md; edit the Skill source.\nexport const messageTriageSkill = '+JSON.stringify(text)+';\n');
