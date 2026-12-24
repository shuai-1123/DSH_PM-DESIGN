import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const dir=mkdtempSync(path.join(tmpdir(),'pm-reservation-test-'));
const child=spawn(process.execPath,['apps/server/dist/index.js'],{env:{...process.env,PM_DESIGN_DATA_DIR:dir,PORT:'18458',HOST:'127.0.0.1',JWT_SECRET:'isolated-reservation-test-only',PM_DESIGN_LOGIN_INVITE_CODES:''},stdio:['ignore','pipe','pipe']});
let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
const base='http://127.0.0.1:18458';
async function request(p,body,token){const res=await fetch(base+p,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});return {status:res.status,data:await res.json()};}
try {
 let healthy=false;for(let i=0;i<60;i++){try{healthy=(await request('/api/health')).status===200;if(healthy)break;}catch{}await new Promise(r=>setTimeout(r,200));}
 if(!healthy)throw new Error('Test server did not start: '+logs.slice(-2000));
 const input={displayName:'HTTP 集成测试',phone:'13800123456'};
 assert.equal((await request('/api/reservations',{...input,phone:'123'})).status,400);
 const created=await request('/api/reservations',input);assert.equal(created.status,201);assert.equal(created.data.inviteCode,'123456');
 const duplicate=await request('/api/reservations',input);assert.equal(duplicate.status,409);assert.equal(duplicate.data.error,'您已参与预约');
 const login=await request('/api/auth/login',{username:input.phone,inviteCode:'123456'});assert.equal(login.status,200);assert.equal(login.data.user.accountRole,'user');
 assert.equal((await request('/api/auth/login',{username:input.phone,inviteCode:'000000'})).status,401);
 assert.equal((await request('/api/admin/reservations')).status,401);
 assert.equal((await request('/api/admin/reservations',undefined,login.data.token)).status,403);
 const admin=await request('/api/auth/register',{username:'13314293253',displayName:'Test admin',password:'test-only-admin-password'});assert.equal(admin.status,200);
 // Role is assigned in a fixture database, never in production.
 const {createRequire}=await import('node:module');const require=createRequire(path.resolve('apps/server/package.json'));const DB=require('better-sqlite3');const db=new DB(path.join(dir,'pm-design.sqlite'));
 db.prepare("UPDATE users SET account_role='admin' WHERE username='13314293253'").run();db.close();
 const list=await request('/api/admin/reservations',undefined,admin.data.token);assert.equal(list.status,200);assert.equal(list.data.total,1);assert.equal(list.data.items[0].phone,input.phone);
 assert.equal((await request('/api/admin/accounts')).status,401);
 assert.equal((await request('/api/admin/accounts',undefined,login.data.token)).status,403);
 const accounts=await request('/api/admin/accounts',undefined,admin.data.token);assert.equal(accounts.status,200);assert.equal(accounts.data.total,2);assert.ok(accounts.data.syncedAt);
 assert.ok(accounts.data.items.every(row=>!('password_hash' in row)&&!('login_invite_code_hash' in row)));
 const filtered=await request('/api/admin/accounts?search=13800123456',undefined,admin.data.token);assert.equal(filtered.data.total,1);assert.equal(filtered.data.items[0].source,'官网预约');
 // Skill source is private; generation receives only an opaque default ID.
 assert.equal((await request('/api/skill-templates/selection?kind=prd')).status,401);
 assert.equal((await request('/api/skill-templates',undefined,login.data.token)).status,403);
 for (const kind of ['requirements','prd','prototype','prd_review']) {
   const selection=await request('/api/skill-templates/selection?kind='+kind,undefined,login.data.token);
   assert.equal(selection.status,200);assert.deepEqual(Object.keys(selection.data),['templateId']);assert.ok(selection.data.templateId);
   assert.equal((await request('/api/skill-templates/'+selection.data.templateId,undefined,login.data.token)).status,403);
 }
 assert.equal((await request('/api/skill-templates/selection?kind=invalid',undefined,login.data.token)).status,400);
 assert.equal((await request('/api/projects/test-project/skill-templates',undefined,login.data.token)).status,403);
 for (const method of ['POST','PUT','DELETE']) {
   const response=await fetch(base+'/api/skill-templates'+(method==='POST'?'':'/test-template'),{method,headers:{Authorization:`Bearer ${login.data.token}`,'Content-Type':'application/json'},body:JSON.stringify({name:'blocked',content:'blocked',kind:'prd'})});
   assert.equal(response.status,403);
 }
 const skills=await request('/api/skill-templates?kind=prd',undefined,admin.data.token);
 assert.equal(skills.status,200);assert.ok(skills.data.templates.length);
 const detail=await request('/api/skill-templates/'+skills.data.templates[0].id,undefined,admin.data.token);
 assert.equal(detail.status,200);assert.ok(detail.data.template.content);
 console.log('PASS: Skill source and mutations restricted to admin; all four generation defaults available without source disclosure.');
 console.log('PASS: HTTP reservation, duplicate, invite login, invalid invite, 401/403, admin listing. Isolated DB: '+dir);
} finally {child.kill('SIGTERM');}
