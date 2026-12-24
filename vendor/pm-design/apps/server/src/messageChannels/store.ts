import {EventEmitter} from 'node:events';
export const channelMemberEvents=new EventEmitter();
import fs from 'node:fs';
import path from 'node:path';
import {createCipheriv,createDecipheriv,randomBytes,randomUUID,createHash,timingSafeEqual} from 'node:crypto';
import {getDb} from '../db.js';
import {DATA_DIR} from '../config.js';
export type Platform='dingtalk'|'feishu'|'weixin';
export type Channel={id:string;owner:string;platform:Platform;appId:string;enabled:number;sender:string;cursor:string;status:string;error:string;secret:string;pairHash:string;pairExpires:number};
export type Secrets={appSecret?:string;botToken?:string;baseUrl?:string;headers:Record<string,string>};
export function channelDb(){const db=getDb();db.exec(`CREATE TABLE IF NOT EXISTS message_channels(id TEXT PRIMARY KEY,owner TEXT NOT NULL,platform TEXT NOT NULL,appId TEXT NOT NULL DEFAULT '',enabled INTEGER NOT NULL DEFAULT 0,sender TEXT NOT NULL DEFAULT '',cursor TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'disconnected',error TEXT NOT NULL DEFAULT '',secret TEXT NOT NULL,pairHash TEXT NOT NULL DEFAULT '',pairExpires INTEGER NOT NULL DEFAULT 0,UNIQUE(owner,platform)); CREATE UNIQUE INDEX IF NOT EXISTS message_channels_app ON message_channels(platform,appId) WHERE appId<>''; CREATE TABLE IF NOT EXISTS message_channel_documents(jobId TEXT PRIMARY KEY,content TEXT NOT NULL); CREATE TABLE IF NOT EXISTS message_channel_jobs(id TEXT PRIMARY KEY,channelId TEXT NOT NULL,messageId TEXT NOT NULL,sender TEXT NOT NULL,conversation TEXT NOT NULL,input TEXT NOT NULL,status TEXT NOT NULL,output TEXT NOT NULL DEFAULT '',createdAt TEXT NOT NULL,updatedAt TEXT NOT NULL,UNIQUE(channelId,messageId));`);if(!(db.prepare('PRAGMA table_info(message_channel_jobs)').all() as {name:string}[]).some(column=>column.name==='workspaceKey'))db.exec("ALTER TABLE message_channel_jobs ADD COLUMN workspaceKey TEXT NOT NULL DEFAULT 'personal'");for(const [name,definition] of [['owner',"TEXT NOT NULL DEFAULT ''"],['bindingKey',"TEXT NOT NULL DEFAULT ''"]] as const)if(!(db.prepare('PRAGMA table_info(message_channel_jobs)').all() as {name:string}[]).some(c=>c.name===name))db.exec(`ALTER TABLE message_channel_jobs ADD COLUMN ${name} ${definition}`);
 db.exec(`CREATE TABLE IF NOT EXISTS message_channel_shares(channel_id TEXT PRIMARY KEY,enabled INTEGER NOT NULL DEFAULT 0);CREATE TABLE IF NOT EXISTS message_channel_members(channel_id TEXT NOT NULL,pm_user_id TEXT NOT NULL,secret TEXT NOT NULL,binding_key TEXT NOT NULL,PRIMARY KEY(channel_id,pm_user_id));CREATE TABLE IF NOT EXISTS message_channel_pairings(hash TEXT PRIMARY KEY,channel_id TEXT NOT NULL,pm_user_id TEXT NOT NULL,secret TEXT NOT NULL,expires INTEGER NOT NULL,UNIQUE(channel_id,pm_user_id));UPDATE message_channel_jobs SET owner=(SELECT owner FROM message_channels WHERE id=channelId) WHERE owner='' AND EXISTS(SELECT 1 FROM message_channels WHERE id=channelId);`);return db;}
export function channelShared(id:string){return !!(channelDb().prepare('SELECT enabled FROM message_channel_shares WHERE channel_id=?').get(id) as any)?.enabled;}
export function canUseChannel(channel:Channel,owner:string){return channel.owner===owner||channel.platform==='dingtalk'&&channelShared(channel.id);}
function key(){const file=path.join(DATA_DIR,'message-channels.key');if(!fs.existsSync(file)){fs.mkdirSync(DATA_DIR,{recursive:true});try{fs.writeFileSync(file,randomBytes(32),{mode:0o600,flag:'wx'});}catch(e){if(!fs.existsSync(file))throw e;}}const k=fs.readFileSync(file);if(k.length!==32)throw new Error('消息渠道密钥无效');return k;}
export function seal(data:Secrets){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv);return Buffer.concat([iv,cipher.update(JSON.stringify(data)),cipher.final(),cipher.getAuthTag()]).toString('base64');}
export function unseal(value:string):Secrets{const b=Buffer.from(value,'base64'),cipher=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));cipher.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([cipher.update(b.subarray(12,-16)),cipher.final()]).toString());}
export const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export function getChannel(id:string){return channelDb().prepare('SELECT * FROM message_channels WHERE id=?').get(id) as Channel|undefined;}
export function listChannels(owner?:string){return (owner?channelDb().prepare('SELECT * FROM message_channels WHERE owner=?').all(owner):channelDb().prepare('SELECT * FROM message_channels').all()) as Channel[];}
export function status(id:string,value:string,error=''){channelDb().prepare('UPDATE message_channels SET status=?,error=? WHERE id=?').run(value,error,id);}
export function pairing(id:string){const code=randomBytes(12).toString('hex');channelDb().prepare('UPDATE message_channels SET pairHash=?,pairExpires=? WHERE id=?').run(hash(code),Date.now()+600000,id);return code;}
export function acceptPair(channel:Channel,sender:string,text:string,privateChat:boolean){if(!privateChat||!sender||Date.now()>channel.pairExpires||!channel.pairHash)return false;const match=text.trim().match(/^绑定\s+([a-f0-9]{24})$/i);if(!match)return false;const expected=Buffer.from(channel.pairHash,'hex'),actual=Buffer.from(hash(match[1].toLowerCase()),'hex');if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return false;return channelDb().prepare("UPDATE message_channels SET sender=?,pairHash='',pairExpires=0 WHERE id=? AND pairHash=?").run(sender,channel.id,channel.pairHash).changes===1;}
export function createJob(channel:Channel,messageId:string,sender:string,conversation:string,input:string,identity?:{owner:string;key:string;headers:Record<string,string>}){const id=randomUUID(),date=new Date().toISOString();const result=channelDb().prepare("INSERT OR IGNORE INTO message_channel_jobs(id,channelId,messageId,sender,conversation,input,status,createdAt,updatedAt) VALUES(?,?,?,?,?,?,'queued',?,?)").run(id,channel.id,messageId,sender,conversation,input,date,date);if(result.changes)channelDb().prepare('UPDATE message_channel_jobs SET workspaceKey=?,owner=?,bindingKey=? WHERE id=?').run(channelWorkspaceKey(identity?.headers||unseal(channel.secret).headers),identity?.owner||channel.owner,identity?.key||'',id);return result.changes?id:null;}
export function finishJob(id:string,state:string,output:string){channelDb().prepare('UPDATE message_channel_jobs SET status=?,output=?,updatedAt=? WHERE id=?').run(state,output,new Date().toISOString(),id);}

export function channelDiagnostic(id:string,message?:string){
 const db=channelDb();db.exec('CREATE TABLE IF NOT EXISTS message_channel_diagnostics(channelId TEXT PRIMARY KEY,message TEXT NOT NULL,updatedAt TEXT NOT NULL)');
 if(message!==undefined)db.prepare('INSERT INTO message_channel_diagnostics VALUES(?,?,?) ON CONFLICT(channelId) DO UPDATE SET message=excluded.message,updatedAt=excluded.updatedAt').run(id,message,new Date().toISOString());
 return db.prepare('SELECT message,updatedAt FROM message_channel_diagnostics WHERE channelId=?').get(id) as {message:string;updatedAt:string}|undefined;
}

/** Refresh only this account's execution context; bot pairing is preserved. */
export function updateChannelWorkspace(owner:string,headers:Record<string,string>){
 const db=channelDb();
 db.transaction(()=>{channelMemberEvents.emit('changed',{owner});for(const member of db.prepare('SELECT channel_id FROM message_channel_members WHERE pm_user_id=?').all(owner) as {channel_id:string}[])db.prepare('UPDATE message_channel_members SET secret=?,binding_key=? WHERE channel_id=? AND pm_user_id=?').run(seal({headers}),randomUUID(),member.channel_id,owner);for(const channel of listChannels(owner)){
  const secrets=unseal(channel.secret);
  db.prepare('UPDATE message_channels SET secret=? WHERE id=?').run(seal({...secrets,headers}),channel.id);
 }})();
}
export function channelWorkspaceKey(headers:Record<string,string>){return headers['x-pm-cloud-data-base']||'personal';}
