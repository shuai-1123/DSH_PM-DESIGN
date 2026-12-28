import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../src/client.mjs',import.meta.url),'utf8');
const valid={url:'http://127.0.0.1:19000',workspacePath:'/private/tmp/pm-agent-workspace',version:'0.1.32'};
function load(extra={}){let module;const window={__ModuleLoader__:{load:entry=>{module=entry.factory(()=>({}));}}};vm.runInNewContext(source,{window,URL,setTimeout,clearTimeout,...extra});return {window,module};}

test('hot-installed plugin without boot metadata fails within the deadline and never fetches a removed endpoint',async()=>{
 const {module}=load({fetch(){throw new Error('Removed endpoint must not be used');}});
 await assert.rejects(module.waitForRuntimeInfo({timeoutMs:15,pollMs:2}),/完全退出 DSH/);
});
test('delayed boot metadata can arrive during startup',async()=>{
 const {window,module}=load();const pending=module.waitForRuntimeInfo({timeoutMs:200,pollMs:2});setTimeout(()=>{window.__PM_DESIGN_RUNTIME__=valid;},5);assert.equal((await pending).version,'0.1.32');
});
test('stale host version and malformed startup addresses are rejected',async()=>{
 const {window,module}=load();window.__PM_DESIGN_RUNTIME__={...valid,version:'0.1.0'};await assert.rejects(module.waitForRuntimeInfo(),/版本不一致/);
 window.__PM_DESIGN_RUNTIME__={...valid,url:'https://untrusted.example'};await assert.rejects(module.waitForRuntimeInfo(),/启动信息不完整/);
});
test('backend startup failure surfaces its diagnostic instead of waiting for a URL',async()=>{
 const {window,module}=load();window.__PM_DESIGN_RUNTIME__={version:'0.1.32',state:'failed',error:'Native SQLite failed to load',logPath:'C:\\fixture\\service.log'};await assert.rejects(module.waitForRuntimeInfo(),/后台启动失败.*SQLite.*service.log/);
});
test('closing the panel cancels pending startup discovery',async()=>{
 const {module}=load();const controller=new AbortController();const pending=module.waitForRuntimeInfo({signal:controller.signal});controller.abort();await assert.rejects(pending,/abort/i);
});
test('startup failure replaces the spinner, and retry recovers when valid metadata arrives',async()=>{
 const states=[],refs=[],slots=new Map();let cursor=0,refCursor=0,clock=0,module;
 const react={createElement:(type,props,...children)=>({type,props:props||{},children}),useSyncExternalStore:(_subscribe,snapshot)=>snapshot(),useState:initial=>{const id=cursor++;if(!(id in states))states[id]=initial;return [states[id],value=>{states[id]=typeof value==='function'?value(states[id]):value;}];},useRef:initial=>refs[refCursor++]??(refs[refCursor-1]={current:initial}),useEffect:callback=>callback()};
 const document={body:{classList:{toggle(){},remove(){}}},head:{append(){}},documentElement:{style:{setProperty(){},removeProperty(){}}},createElement:()=>({dataset:{},remove(){}})};
 const window={__ModuleLoader__:{load:entry=>{module=entry.factory(()=>react);}},addEventListener(){},removeEventListener(){}};
 vm.runInNewContext(source,{window,document,Date:{now:()=>clock+=5000},crypto:{randomUUID:()=> 'startup-fixture'},location:{origin:'null'},localStorage:{getItem:()=>null},URL,AbortController,setTimeout:(callback,ms)=>{const timer=setTimeout(callback,ms);if(ms>=1000)timer.unref();return timer;},clearTimeout,setInterval:()=>0,clearInterval(){}});
 module.apply({effect:callback=>callback(),slots:{inject:(_name,callback)=>callback(),register:(config,component)=>{slots.set(config.name,component);return()=>{};}},sessions:{}});
 slots.get('conversation.session.header.utilities')().props.onClick();
 const render=()=>{cursor=0;refCursor=0;const chrome=slots.get('shell.overlay')();return chrome.children.find(item=>typeof item?.type==='function'&&item.type.name==='Panel').type();};render();await new Promise(resolve=>setTimeout(resolve,130));
 let panel=render();const alert=panel.children.find(child=>child?.props?.role==='alert');assert.ok(alert);assert.equal(panel.children.some(child=>child?.props?.role==='status'),false);
 window.__PM_DESIGN_RUNTIME__=valid;alert.children.find(child=>child?.type==='button').props.onClick();render();await new Promise(resolve=>setImmediate(resolve));panel=render();const iframe=panel.children.find(child=>child?.type==='iframe');assert.ok(iframe);iframe.props.onLoad();
 panel=render();assert.equal(panel.children.some(child=>child?.props?.role==='alert'),false);assert.equal(panel.children.some(child=>child?.props?.role==='status'),false);
});
