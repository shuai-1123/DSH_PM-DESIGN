import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

for(const modern of [false,true])test(`Harness ${modern?'retained':'legacy'} handoff validates frame identity, project binding and duplicate tasks`,async()=>{
 const slots=new Map(),events=new Map(),storage=new Map(),prompts=[],created=[],opened=[],replies=[],titles=[];
 const states=[];let cursor=0,module;
 const react={createElement:(type,props,...children)=>({type,props:props||{},children}),useSyncExternalStore:(_subscribe,snapshot)=>snapshot(),useState:initial=>{const id=cursor++;if(!(id in states))states[id]=initial;return [states[id],value=>{states[id]=typeof value==='function'?value(states[id]):value;}];},useRef:()=>({current:null}),useEffect:callback=>{callback();}};
 const classes=new Map();const body={classList:{toggle:(key,value)=>classes.set(key,value),remove:(...keys)=>keys.forEach(key=>classes.delete(key))}};const document={body,head:{append(){}},documentElement:{style:{setProperty(){},removeProperty(){}}},createElement:()=>({dataset:{},remove(){}})};
 const window={__ModuleLoader__:{load:entry=>{module=entry.factory(()=>react);}},addEventListener:(key,callback)=>events.set(key,callback),removeEventListener:()=>{}};
 window.__PM_DESIGN_RUNTIME__={url:'http://127.0.0.1:19000',workspacePath:'/private/tmp/pm-agent-workspace',version:'0.1.23'};
 const sandbox={window,document,crypto:{randomUUID:()=> 'fixture-channel'},location:{origin:'http://harness.test'},localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},fetch:()=>{throw new Error('No legacy HTTP discovery endpoint');},URL,Map,Set,JSON,console,AbortController,setTimeout,clearTimeout,requestAnimationFrame:callback=>callback()};
 vm.runInNewContext(fs.readFileSync(new URL('../src/client.mjs',import.meta.url),'utf8'),sandbox);
 const ctx={
  effect:callback=>callback(),
  slots:{inject:(_name,callback)=>callback(),register:(config,component)=>{slots.set(config.name,component);return()=>{};}},
  sessions:{
   create:async options=>{created.push(options);return 'session-'+created.length;},
   open:id=>opened.push(id),
   binding:id=>({session:{
    rename:async title=>{titles.push(title);return {ok:true,value:{title}};},
    beginSubmission:input=>{assert.equal(input.mode,'queue');assert.equal(input.attachments.length,0);return {requestId:'submission-1'};},
    prompt:async(content,mode,_signal,requestId)=>{prompts.push({content,mode,requestId,id});return {ok:true,value:{accepted:true}};}
   }})
  }
 };
 if(modern){delete ctx.sessions.open;ctx.uiWorkspace={openSession:id=>opened.push(id)};ctx.sessions.retain=id=>({ready:Promise.resolve(),binding:ctx.sessions.binding(id),release(){}});}
 module.apply(ctx);
 slots.get('conversation.session.header.utilities')().props.onClick();const renderPanel=()=>{const chrome=slots.get('shell.overlay')();return chrome.children.find(item=>typeof item?.type==='function'&&item.type.name==='Panel').type();};cursor=0;renderPanel();await new Promise(resolve=>setImmediate(resolve));cursor=0;const panel=renderPanel();
 const iframe=panel.children.find(item=>item?.type==='iframe');assert.ok(iframe);
 iframe.props.onLoad();
 const guest={postMessage:(value,origin)=>replies.push({value,origin})};iframe.props.ref({contentWindow:guest});
 assert.equal(classes.get('pm-design-project-list-open'),true,'project list is the default workspace view');
 await events.get('message')({source:guest,origin:'https://untrusted.test',data:{type:'pm-design:view',channel:'fixture-channel',projectId:'project-a'}});assert.equal(classes.get('pm-design-project-list-open'),true);
 await events.get('message')({source:guest,origin:'http://127.0.0.1:19000',data:{type:'pm-design:view',channel:'fixture-channel',projectId:'project-a'}});assert.equal(classes.get('pm-design-project-list-open'),false);
 await events.get('message')({source:guest,origin:'http://127.0.0.1:19000',data:{type:'pm-design:view',channel:'fixture-channel',projectId:null}});assert.equal(classes.get('pm-design-project-list-open'),true);
 assert.equal(created.length,0,'viewing projects must not create a Harness conversation');assert.equal(opened.length,0,'viewing projects must not switch the active conversation');assert.equal(prompts.length,0,'viewing projects must not send a task');
 const task={message:'请讨论订单列表，暂不保存',projectId:'project-a',projectName:'订单列表设计',workspaceKey:'personal:user-a',focusScopeId:'scope-a'};
 const event={source:guest,origin:'http://127.0.0.1:19000',data:{type:'pm-design:task',channel:'fixture-channel',id:'task-1',task}};
 await events.get('message')({...event,origin:'https://untrusted.test'});assert.equal(created.length,0);
 await events.get('message')({...event,source:{}});assert.equal(created.length,0);
 await events.get('message')(event);await events.get('message')(event);
 assert.equal(created.length,1);assert.equal(created[0].cwd,'/private/tmp/pm-agent-workspace');assert.equal(prompts.length,1);assert.equal(prompts[0].mode,'queue');assert.match(prompts[0].content[0].text,/project-a/);assert.match(prompts[0].content[0].text,/scope-a/);assert.equal(replies[0].value.result.accepted,true);
 assert.equal(titles[0],'订单列表设计');assert.ok(prompts[0].content[0].text.startsWith(task.message));
 await events.get('message')({...event,data:{...event.data,id:'task-2',task:{...task,projectId:'project-b'}}});assert.equal(created.length,2);assert.equal(prompts.length,2);assert.ok(storage.get('pm-design-harness-session-bindings').includes('project-b'));
 await events.get('message')({...event,data:{...event.data,id:'task-3',task:{...task,action:'open',message:''}}});assert.equal(prompts.length,2,'opening a design must not add a placeholder user message');
 await events.get('message')({...event,data:{...event.data,id:'new-chat',task:{action:'new',message:'',workspaceKey:'personal:user-a'}}});assert.equal(created.length,3);assert.equal(prompts.length,2);assert.equal(classes.get('pm-design-panel-open'),false);
 await events.get('message')({...event,data:{...event.data,id:'attach-chat',task:{action:'attach',message:'',projectId:'created-in-harness',sessionId:'session-3',workspaceKey:'personal:user-a'}}});assert.equal(created.length,3);assert.equal(prompts.length,2);assert.equal(classes.get('pm-design-panel-open'),true);assert.ok(storage.get('pm-design-harness-session-bindings').includes('created-in-harness'));
 await events.get('message')({...event,data:{...event.data,id:'bad-attach',task:{action:'attach',message:'',projectId:'bad',sessionId:'unknown-session'}}});assert.match(replies.at(-1).value.error,/未知的新建会话/);

});
