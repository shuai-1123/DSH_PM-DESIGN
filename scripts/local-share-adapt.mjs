import fs from 'node:fs';import path from 'node:path';
export function adaptLocalShare(root){
 const vendor=path.join(root,'vendor/pm-design');const edit=(file,fn)=>{const p=path.join(vendor,file);fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));};
 const shareFile=path.join(vendor,'apps/web/share-builtin.json');const example=path.join(vendor,'apps/web/share-builtin.example.json');
 const config=JSON.parse(fs.readFileSync(fs.existsSync(shareFile)?shareFile:example,'utf8'));
 if(process.env.PM_DESIGN_SHARE_SERVER)config.serverBaseUrl=process.env.PM_DESIGN_SHARE_SERVER;
 if(process.env.PM_DESIGN_SHARE_PUBLISH_KEY)config.publishKey=process.env.PM_DESIGN_SHARE_PUBLISH_KEY;
 // Credentials stay in an ignored local config or build environment, never in Git.
 fs.writeFileSync(shareFile,JSON.stringify(config,null,2));
 edit('apps/web/src/api.ts',text=>{
  if(text.includes('HARNESS_LOCAL_DATA'))return text;
  text=text.replace('return (edition || getAccountEdition()) !== "team";','return true; // HARNESS_LOCAL_DATA: account entitlement never changes data routing.');
  text=text.replace('return v === "team" ? "team" : "personal";','return "personal";');
  text=text.replace('export function setAccountEdition(edition: AccountEdition | null | undefined) {','export function setAccountEdition(edition: AccountEdition | null | undefined) {\n  edition = "personal";');
  return text;
 });
 edit('apps/web/src/workspaceSession.ts',text=>text.includes('DSH 插件使用本地数据')?text:text.replace("return value==='team'?'team':'personal';","return 'personal';").replace(" const result=await request<TeamWorkspaceResponse>"," throw new Error('DSH 插件使用本地数据，不支持切换团队数据空间');\n const result=await request<TeamWorkspaceResponse>"));
 edit('apps/web/src/auth.tsx',text=>text.includes('HARNESS_LOCAL_RESTORE')?text:text.replace('    const token = getToken();',`    // HARNESS_LOCAL_RESTORE: do not restore a previous remote team session.\n    clearTeamDataSession();setAccountEdition('personal');localStorage.setItem(WORKSPACE_MODE_KEY,'personal');\n    const token = getToken();`));
 edit('apps/server/src/routes/auth.ts',text=>text.replace('edition: cloudUser.edition || "personal",','edition: "personal", // HARNESS_LOCAL_DATA: identity is remote; design storage is local.').replace(/const requestedDataBase = normalizeCloudBase\(req.body\?\.dataBaseUrl\);(?!\n  if\(requestedDataBase\)return res\.status\(409\))/,  'const requestedDataBase = normalizeCloudBase(req.body?.dataBaseUrl);\n  if(requestedDataBase)return res.status(409).json({code:"HARNESS_LOCAL_STORAGE_ONLY",error:"DSH 插件只使用本地设计数据"});'));
 edit('apps/server/src/index.ts',text=>text.includes('HARNESS_LOCAL_STORAGE_GUARD')?text:text.replace('app.use(cors());',`app.use(cors());\n// HARNESS_LOCAL_STORAGE_GUARD: reject remote data routing before any project middleware.\napp.use((req,res,next)=>{\n if((req.headers['x-pm-cloud-data-base']&&req.path!=='/api/auth/adopt-cloud-session')||req.path==='/api/auth/trust-team-session'||req.path==='/api/me/team-workspace'||req.path==='/api/auth/local-plugin-session/activate'&&String(req.body?.dataBaseUrl||'').trim())return res.status(409).json({code:'HARNESS_LOCAL_STORAGE_ONLY',error:'DSH 插件仅使用本地设计数据，不连接团队数据服务器'});\n next();\n});`));
 edit('apps/web/src/components/ShareDialog.tsx',text=>{
  if(text.includes('HARNESS_EXPLICIT_SHARE'))return text;
  text=text.replace('          if (canManage) {\n            await publishRemote(cancelled);\n          }','          // HARNESS_EXPLICIT_SHARE: opening the dialog never uploads documents.');
  text=text.replace('        {!useRemote ? (', '        {(').replace('        ) : null}\n\n        {error ?', '        )}\n\n        {error ?');
  text=text.replace('生成只读链接，对方打开后可查看原型与 PRD，无需登录。开启分享时会记录当前内容版本。','设计保存在本地。点击“上传并生成链接”后，才会将当前已保存的原型、PRD 和引用附件上传到原分享服务器；后续修改需重新上传。');
  return text;
 });
}
