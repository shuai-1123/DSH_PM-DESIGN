import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../vendor/pm-design/apps/server/package.json',import.meta.url));
const {transformSync}=require('esbuild');

test('opaque desktop origins require exact parent, channel and response origin',async()=>{
 const source=fs.readFileSync(new URL('../src/bridge.ts',import.meta.url),'utf8');const code=transformSync(source,{loader:'ts',format:'cjs'}).code;
 const events=new Map(),sent=[],local=new Map(),session=new Map();
 const parent={postMessage:(message,target)=>sent.push({message,target})};
 const window={parent,addEventListener:(name,listener)=>events.set(name,listener),fetch:async()=>new Response('{}')};
 const storage=map=>({getItem:key=>map.get(key)||null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)});
 const module={exports:{}};
 vm.runInNewContext(code,{module,exports:module.exports,window,location:{search:'?harnessChannel=desktop-fixture&harnessParent=null',origin:'http://127.0.0.1:19000'},localStorage:storage(local),sessionStorage:storage(session),URL,URLSearchParams,crypto:{randomUUID:()=> 'desktop-task'},setTimeout,clearTimeout,Request,Response,Headers,atob,console});
 module.exports.installHarnessBridge();let resolved=false;
 const operation=module.exports.sendHarnessTask({message:'讨论当前项目',projectId:'project-a'}).then(value=>{resolved=true;return value;});
 assert.equal(sent[0].target,'*');assert.equal(sent[0].message.channel,'desktop-fixture');
 const reply={type:'pm-design:task-result',channel:'desktop-fixture',id:'desktop-task',result:{accepted:true}};
 events.get('message')({source:parent,origin:'https://untrusted.example',data:reply});await Promise.resolve();assert.equal(resolved,false);
 events.get('message')({source:{},origin:'null',data:reply});await Promise.resolve();assert.equal(resolved,false);
 events.get('message')({source:parent,origin:'null',data:{...reply,channel:'wrong'}});await Promise.resolve();assert.equal(resolved,false);
 events.get('message')({source:parent,origin:'null',data:reply});assert.equal((await operation).accepted,true);module.exports.notifyHarnessView(null);assert.equal(sent.at(-1).target,'*');assert.equal(sent.at(-1).message.type,'pm-design:view');assert.equal(sent.at(-1).message.projectId,null);
});
