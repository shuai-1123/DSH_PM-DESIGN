import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { findCachedHarness, harnessEnvironment, harnessWorkspace } from './harness.js';
import { agentSupportsPrototypeSourceWorkspace } from '../prototypeWorkspace.js';

test('Harness reads only the configured key without executing dotenv content', () => {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'harness-env-test-'));
 const old=process.env.DEEPSEEK_API_KEY; delete process.env.DEEPSEEK_API_KEY;
 try {
  fs.writeFileSync(path.join(dir,'.env'), 'OTHER_SECRET=do-not-copy\nexport DEEPSEEK_API_KEY="test-key"\n');
  assert.deepEqual(harnessEnvironment(dir),{DEEPSEEK_API_KEY:'test-key'});
  process.env.DEEPSEEK_API_KEY='environment-key';
  assert.deepEqual(harnessEnvironment(dir),{});
 } finally { if(old===undefined)delete process.env.DEEPSEEK_API_KEY;else process.env.DEEPSEEK_API_KEY=old;fs.rmSync(dir,{recursive:true,force:true}); }
});
test('Harness reuses file-edit workspace and is independent of DeepSeek API',()=>{
 assert.equal(harnessWorkspace('/tmp/explicit workspace'),'/tmp/explicit workspace');
 assert.equal(agentSupportsPrototypeSourceWorkspace('harness'),true);
 assert.equal(agentSupportsPrototypeSourceWorkspace('deepseek'),false);
});
test('cache detection ignores older incompatible CLI versions',()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'harness-cache-test-'));
 try {
  const root=path.join(home,'.npm/_npx/test/node_modules');
  fs.mkdirSync(path.join(root,'@deepseek-ai/dsh'),{recursive:true});fs.mkdirSync(path.join(root,'.bin'));
  const bin=path.join(root,'.bin',process.platform==='win32'?'dsh.cmd':'dsh');fs.writeFileSync(bin,'');
  const pkg=path.join(root,'@deepseek-ai/dsh/package.json');fs.writeFileSync(pkg,JSON.stringify({version:'0.1.2-rc.1'}));
  assert.deepEqual(findCachedHarness(home),[]);
  fs.writeFileSync(pkg,JSON.stringify({version:'0.2.2-rc.1'}));assert.deepEqual(findCachedHarness(home),[bin]);
 }finally{fs.rmSync(home,{recursive:true,force:true});}
});

test('headless launch sends large prompts through stdin and writes the supplied workspace', async () => {
 const {spawnAgentProcess}=await import('./spawn.js');
 const {loadAgentSettings}=await import('./settings.js');
 const {shouldUseAgentPromptStdin}=await import('./runner.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'harness-process-test-'));
 try {
  const config=loadAgentSettings().harness;
  assert.deepEqual(config.args,['--profile','headless','--permission-mode','workspace-write','--approval-policy','never']);
  assert.equal(shouldUseAgentPromptStdin({agent:'harness',configured:false}),true);
  fs.writeFileSync(path.join(dir,'input.txt'),'original');
  const fake=path.join(dir,'fake-cli.cjs');
  fs.writeFileSync(fake,`const fs=require('fs');let task='';process.stdin.on('data',c=>task+=c);process.stdin.on('end',()=>{if(!process.argv.includes('headless'))process.exit(2);fs.writeFileSync('output.txt',fs.readFileSync('input.txt','utf8')+':'+task.length);process.stdout.write('Completed');});`);
  const child=spawnAgentProcess(process.execPath,[fake,...config.args],{cwd:harnessWorkspace(dir),stdio:['pipe','pipe','pipe']});
  const output:Buffer[]=[];child.stdout?.on('data',c=>output.push(c));
  const closed=new Promise<number|null>((resolve,reject)=>{child.on('error',reject);child.on('close',resolve);});
  child.stdin?.end('x'.repeat(100000));
  assert.equal(await closed,0);assert.equal(Buffer.concat(output).toString(),'Completed');
  assert.equal(fs.readFileSync(path.join(dir,'output.txt'),'utf8'),'original:100000');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
