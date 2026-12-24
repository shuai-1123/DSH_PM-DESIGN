import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
/** Never ship a universal signing key. Keep one private key per data directory. */
export function loadSessionSecret(dataDir:string,configured?:string):string{
 if(configured?.trim()&&configured!=='pm-design-dev-secret-change-me')return configured;
 fs.mkdirSync(dataDir,{recursive:true});
 const file=path.join(dataDir,'session-signing.key');
 try{fs.writeFileSync(file,randomBytes(48).toString('hex'),{flag:'wx',mode:0o600});}
 catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;}
 const key=fs.readFileSync(file,'utf8').trim();
 if(!/^[a-f0-9]{96}$/.test(key))throw new Error('登录签名密钥无效，请恢复 session-signing.key，禁止使用默认密钥启动');
 return key;
}
