import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const baseline=JSON.parse(fs.readFileSync(path.join(root,'source-baseline.json'),'utf8'));
let checked=0;const changed=[];
for(const [file,digest] of Object.entries(baseline.files)){
 let actual=path.join(baseline.source,file);
 if(!fs.existsSync(actual))actual=path.join('/Users/apple/Library/Mobile Documents/com~apple~CloudDocs/PM Design 2',file);
 if(!fs.existsSync(actual)||createHash('sha256').update(fs.readFileSync(actual)).digest('hex')!==digest)changed.push(file);checked++;
}
if(changed.length){console.error('Source differs from snapshot baseline:',changed);process.exitCode=1;}else console.log('Original source unchanged: '+checked+' files verified.');
