import {preferSourceTypescriptEsbuild} from './source-resolution.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(path.join(root,'apps/server/package.json'));
const {build}=require('esbuild');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'pm-embedded-preview-'));
let requests=0;
const server=http.createServer((_req,res)=>{requests++;res.end('unexpected');});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(18774,'127.0.0.1',resolve);});
try{
 await fs.symlink(path.join(root,'apps/server/node_modules'),path.join(temp,'node_modules'),'dir');
 const fixture=path.join(temp,'fixture.mjs');
 await build({plugins:[preferSourceTypescriptEsbuild()],entryPoints:[path.join(root,'apps/server/test/desktopPreviewBrowser.fixture.ts')],outfile:fixture,bundle:true,platform:'node',format:'esm',packages:'external'});
 const electron=createRequire(path.join(root,'apps/desktop/package.json'))('electron');
 const code=await new Promise((resolve,reject)=>{
  const child=spawn(electron,[path.join(root,'apps/desktop/build/previewBrowserHarness.cjs'),'--user-data-dir='+path.join(temp,'profile')],{env:{...process.env,PM_TEST_NODE:process.execPath,PM_TEST_FIXTURE:fixture},stdio:'inherit'});
  child.once('error',reject);child.once('exit',resolve);
 });
 assert.equal(code,0,'embedded browser integration failed');assert.equal(requests,0,'prototype network must remain blocked');
 console.log('PASS no prototype network traffic');
}finally{server.close();await fs.rm(temp,{recursive:true,force:true});}
