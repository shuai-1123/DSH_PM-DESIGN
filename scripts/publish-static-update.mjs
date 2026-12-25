import path from'node:path';import{spawnSync}from'node:child_process';
const root=path.resolve(import.meta.dirname,'..'),result=spawnSync('python3',[root+'/scripts/sync-site-release.py'],{cwd:root,stdio:'inherit'});if(result.status!==0)throw Error('Original-site release publishing failed; see validation output');
