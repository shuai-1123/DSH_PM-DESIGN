// Private publisher: the signing key is never copied into the deployment ZIP.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const base=path.join(root,'deploy/team-server'),runtime=path.join(base,'runtime');
const keyFile=process.env.PM_TEAM_UPDATE_SIGNING_KEY;
if(!keyFile)throw new Error('Set PM_TEAM_UPDATE_SIGNING_KEY to the private release signing key');
const privateKey=crypto.createPrivateKey(fs.readFileSync(keyFile));
const publicKey=crypto.createPublicKey(privateKey).export({type:'spki',format:'pem'});
const trust=JSON.parse(fs.readFileSync(path.join(base,'update-trust.json'),'utf8'));
if(publicKey!==trust.publicKey)throw new Error('Signing key does not match the bootstrap trust key');
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const audit=JSON.parse(fs.readFileSync(path.join(runtime,'bundle-audit.json')));
if(digest(fs.readFileSync(path.join(runtime,'storage.cjs')))!==audit.runtimeSha256)throw new Error('Runtime audit mismatch');
const viewer=JSON.parse(fs.readFileSync(path.join(runtime,'viewer-audit.json'))).files;
const names=['storage.cjs','NOTICE.txt','release.json',...Object.keys(viewer).sort().map(n=>'viewer/'+n)];
const files=names.map(name=>{if(name.includes('..')||path.isAbsolute(name)||fs.lstatSync(path.join(runtime,name)).isSymbolicLink())throw new Error('Invalid release path');const content=fs.readFileSync(path.join(runtime,name)),sha256=digest(content);if(name.startsWith('viewer/')&&sha256!==viewer[name.slice(7)])throw new Error('Viewer audit mismatch');return {path:name,content:content.toString('base64'),sha256};});
const release=JSON.parse(fs.readFileSync(path.join(runtime,'release.json'))),bytes=gzipSync(JSON.stringify({files}),{level:9});
const name=`team-${release.version}-${release.sequence}.json.gz`,out=path.join(root,'apps/web/public/downloads/team-updates');fs.mkdirSync(out,{recursive:true});
// Immutable artifact first. latest.json must be uploaded last by the publisher.
fs.writeFileSync(path.join(out,name),bytes,{flag:'wx'});
const manifest={format:1,...release,bootstrap:1,rollbackCompatible:true,nodeMajor:22,url:new URL(name,trust.feed).href,bytes:bytes.length,sha256:digest(bytes)};
const payload=JSON.stringify(manifest),signature=crypto.sign(null,Buffer.from(payload),privateKey).toString('base64');
fs.writeFileSync(path.join(out,'latest.json.tmp'),JSON.stringify({payload,signature}));fs.renameSync(path.join(out,'latest.json.tmp'),path.join(out,'latest.json'));
console.log(JSON.stringify({version:release.version,sequence:release.sequence,artifact:name,bytes:bytes.length}));
