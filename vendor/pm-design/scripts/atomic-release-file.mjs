import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
/** Readers see a complete old or new document, never the truncate/write interval. */
export function writeReleaseFileAtomic(file,content){
 fs.mkdirSync(path.dirname(file),{recursive:true});const temp=path.join(path.dirname(file),`.${path.basename(file)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);let fd;
 try{const mode=fs.existsSync(file)?fs.statSync(file).mode&0o777:0o644;fd=fs.openSync(temp,'wx',mode);fs.writeFileSync(fd,content);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temp,file);}finally{if(fd!==undefined)fs.closeSync(fd);fs.rmSync(temp,{force:true});}
}
