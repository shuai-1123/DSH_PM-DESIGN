import {createHash} from 'node:crypto';
import type Database from 'better-sqlite3';
import type {Router,Request} from 'express';
import {requireShareOwner} from './publishAuth.js';
const initialized=new WeakSet<object>();
function init(db:Database.Database){if(initialized.has(db))return;db.exec('CREATE TABLE IF NOT EXISTS share_assets(owner TEXT NOT NULL,asset_key TEXT NOT NULL,filename TEXT NOT NULL,mime TEXT NOT NULL,bytes BLOB NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(owner,asset_key))');initialized.add(db);}
export function readShareAsset(db:Database.Database,owner:string,key:string){init(db);return db.prepare('SELECT filename,mime,bytes FROM share_assets WHERE owner=? AND asset_key=?').get(owner,key) as {filename:string;mime:string;bytes:Buffer}|undefined;}
export function validateShareAssets(db:Database.Database,owner:string,attachments:Record<string,{assetKey?:string}>){init(db);for(const [id,blob] of Object.entries(attachments)){if(blob.assetKey&&!db.prepare('SELECT 1 FROM share_assets WHERE owner=? AND asset_key=?').get(owner,blob.assetKey))return `附件 ${id} 尚未上传或不属于当前账号`; }return '';}
/** Grace period protects in-flight publications. Keep references even in disabled snapshots. */
export function collectUnusedShareAssets(db:Database.Database,owner:string,now=Date.now()){
 init(db);return db.transaction(()=>{
  const referenced=new Set<string>();
  const available=new Set((db.prepare('PRAGMA table_info(share_snapshots)').all() as {name:string}[]).map(c=>c.name));
  const columns=['payload_json','baseline_payload_json','previous_payload_json'].filter(c=>available.has(c));
  const rows=db.prepare(`SELECT ${columns.join(',')} FROM share_snapshots WHERE owner_user_id=?`).all(owner) as Record<string,string>[];
  for(const row of rows)for(const column of columns){if(!row[column])continue;let payload:any;try{payload=JSON.parse(row[column]);}catch{return 0;}
   for(const attachment of Object.values(payload?.attachments||{}) as Array<{assetKey?:string;thumbnailAssetKey?:string}>){if(attachment?.assetKey)referenced.add(attachment.assetKey);if(attachment?.thumbnailAssetKey)referenced.add(attachment.thumbnailAssetKey);}}
  const candidates=db.prepare('SELECT asset_key FROM share_assets WHERE owner=? AND created_at<?').all(owner,now-7*86400000) as {asset_key:string}[];
  let deleted=0;for(const candidate of candidates)if(!referenced.has(candidate.asset_key))deleted+=db.prepare('DELETE FROM share_assets WHERE owner=? AND asset_key=?').run(owner,candidate.asset_key).changes;
  return deleted;
 })();
}
export function registerShareAssets(router:Router,getDb:()=>Database.Database,checkKey:(req:Request)=>string|null){
 router.get('/asset-capabilities',(_req,res)=>res.json({independentAttachments:true,maxBytes:32*1024*1024}));
 router.post('/assets',requireShareOwner,(req,res)=>{
  const error=checkKey(req);if(error)return res.status(401).json({error});
  const owner=String(res.locals.shareOwner),filename=String(req.body?.filename||'attachment').slice(0,200),mime=String(req.body?.mime||'application/octet-stream').slice(0,120),data=req.body?.contentBase64;
  if(typeof data!=='string'||!data.length||data.length>45*1024*1024||data.length%4!==0||/[^A-Za-z0-9+/=]/.test(data))return res.status(400).json({error:'附件编码无效或超过 32 MB'});
  const bytes=Buffer.from(data,'base64');if(!bytes.length||bytes.length>32*1024*1024||bytes.toString('base64')!==data)return res.status(400).json({error:'附件编码无效或超过 32 MB'});
  const assetKey=createHash('sha256').update(JSON.stringify([filename,mime])).update(bytes).digest('hex'),db=getDb();init(db);
  collectUnusedShareAssets(db,owner);
  if(!db.prepare('SELECT 1 FROM share_assets WHERE owner=? AND asset_key=?').get(owner,assetKey)){
   const used=(db.prepare('SELECT COALESCE(SUM(length(bytes)),0) size FROM share_assets WHERE owner=?').get(owner) as {size:number}).size;
   if(used+bytes.length>1024*1024*1024)return res.status(413).json({error:'分享附件存储已达 1 GB，请联系管理员清理旧资源'});
   db.prepare('INSERT OR IGNORE INTO share_assets VALUES(?,?,?,?,?,?)').run(owner,assetKey,filename,mime,bytes,Date.now());
  }
  db.prepare('UPDATE share_assets SET created_at=? WHERE owner=? AND asset_key=?').run(Date.now(),owner,assetKey);
  res.setHeader('Cache-Control','no-store');return res.json({assetKey,filename,mime,size:bytes.length});
 });
}
