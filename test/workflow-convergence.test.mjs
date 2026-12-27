import test from 'node:test';import assert from 'node:assert/strict';
import {createWorkflowConvergence} from '../src/workflow-convergence.mjs';
const input={agentId:'s',identity:'account-a',tool:'pm_design_preview_import',args:{projectId:'p'}};
test('two same-class failures stop retries and alternate commit paths; reads, other identities/projects and a new human task remain available',()=>{
 const c=createWorkflowConvergence();for(let i=0;i<2;i++)c.failure(c.begin(input),Error('页面缺少关联标记'));
 for(const tool of ['pm_design_preview_import','pm_design_import_documents'])assert.throws(()=>c.begin({...input,tool}),{code:'WORKFLOW_REPEATED_FAILURE'});
 assert.equal(c.begin({...input,tool:'pm_design_read_project'}),null);assert.ok(c.begin({...input,identity:'account-b'}));assert.ok(c.begin({...input,args:{projectId:'other'}}));
 c.event({id:'s'},{type:'user/message',data:{source:{kind:'context'}}});assert.throws(()=>c.begin(input));
 c.event({id:'s'},{type:'user/message',data:{source:{kind:'user'}}});assert.ok(c.begin(input));
});
test('successful correction clears the consecutive-error count, different categories get their own correction opportunity',()=>{
 const c=createWorkflowConvergence();c.failure(c.begin(input),Error('页面关联缺失'));c.success(c.begin(input),{});c.failure(c.begin(input),Error('页面关联缺失'));assert.ok(c.begin(input));c.failure(c.begin(input),Error('版本变化'));assert.ok(c.begin(input));c.failure(c.begin(input),Error('版本变化'));assert.throws(()=>c.begin(input));
});
test('same successful receipt is returned without another write, never across sessions, identities or turns',()=>{
 const c=createWorkflowConvergence(),request={...input,tool:'pm_design_import_documents',args:{projectId:'p',previewId:'receipt'}};const saved={content:[{type:'text',text:'{"ok":true,"documents":[{"revision":3}]}'}]};c.success(c.begin(request),saved);assert.deepEqual(c.begin(request).cached,saved);assert.equal(c.begin({...request,agentId:'other'}).cached,undefined);assert.equal(c.begin({...request,identity:'account-b'}).cached,undefined);c.event({id:'s'},{type:'turn/start'});assert.equal(c.begin(request).cached,undefined);
});
test('snapshot/candidate IDs inherit target brakes and timeout stops further writes immediately',()=>{
 const c=createWorkflowConvergence();c.remember({...input,tool:'pm_design_read_scope',result:{content:[{type:'text',text:'{"snapshotId":"snapshot"}'}]}});const patch={...input,tool:'pm_design_preview_patch',args:{snapshotId:'snapshot'}};c.remember({...patch,result:{content:[{type:'text',text:'{"candidateId":"candidate"}'}]}});c.failure(c.begin(patch),Error('预检超时，尚未确认'));assert.throws(()=>c.begin({...input,tool:'pm_design_commit_candidate',args:{candidateId:'candidate'}}));
});
