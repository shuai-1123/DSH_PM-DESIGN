import test from 'node:test';import assert from 'node:assert/strict';import {registerPreviewWindowRoutes}from'../src/preview-window-server.mjs';
test('preview tickets expire, are one-use and stop working after an account or permission change',()=>{
 const routes=new Map();let clock=1000,session={userId:'user-a',token:'fixture-token',expiresAt:999999},allowed=true;const middleware=()=>{};
 registerPreviewWindowRoutes({post:(url,...handlers)=>routes.set(url,handlers.at(-1))},{authMiddleware:middleware,requireProjectRole:()=>middleware,getMemberRole:()=>allowed?'viewer':null,isLoopbackRequest:req=>req.local!==false,currentSession:()=>session,now:()=>clock});
 const request=(route,req)=>{const res={statusCode:200,setHeader(){},status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};routes.get(route)(req,res);return res;};
 const issue=()=>request('/local-plugin-session/preview/:projectId',{params:{projectId:'project-a'},user:{id:'user-a'}});const redeem=ticket=>request('/local-plugin-session/preview-redeem',{body:{ticket}});
 const first=issue().body.ticket;assert.equal(redeem(first).body.projectId,'project-a');assert.equal(redeem(first).statusCode,401);
 const expired=issue().body.ticket;clock+=90001;assert.equal(redeem(expired).statusCode,401);
 const switched=issue().body.ticket;session={...session,userId:'user-b'};assert.equal(redeem(switched).statusCode,401);session={...session,userId:'user-a'};
 const revoked=issue().body.ticket;allowed=false;assert.equal(redeem(revoked).statusCode,401);allowed=true;
 assert.equal(request('/local-plugin-session/preview-redeem',{local:false,body:{ticket:issue().body.ticket}}).statusCode,403);
});
