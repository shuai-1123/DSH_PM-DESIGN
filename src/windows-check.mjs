import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {BusinessRuntime,pluginVersion} from './runtime.mjs';
import {McpConnection} from './mcp-client.mjs';

const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'pm-design-dsh-check-'));
const report={pluginVersion,platform:process.platform,arch:process.arch,node:process.version,ok:false,checks:[]};
const runtime=new BusinessRuntime({dataDir});const mcp=new McpConnection(runtime);
try{
 if(process.platform!=='win32'||process.arch!=='x64')throw new Error('此自检适用于 Windows x64');
 const url=await runtime.start();report.checks.push('business-service-started');
 const request=async(route,body,token)=>{const response=await fetch(url+route,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const result=await response.json();if(!response.ok)throw new Error(result.error||'HTTP '+response.status);return result;};
 const registered=await request('/api/auth/register',{username:'19990000003',password:'temporary-diagnostic-only',displayName:'插件自检临时账号'});
 await request('/api/auth/local-plugin-session/activate',{},registered.token);
 await mcp.start();
 const result=await mcp.call('tools/call',{name:'pm_design_health',arguments:{}});
 if(result.isError)throw new Error('工具连接失败');report.checks.push('mcp-connected');
 const project=await request('/api/projects',{name:'Windows 插件自检',description:'仅存在于临时数据库中'},registered.token);
 await request(`/api/projects/${project.id}/documents/prd`,undefined,registered.token);report.checks.push('sqlite-project-read-write');
 const canvas=await import('../runtime/node_modules/@napi-rs/canvas/index.js');
 const createCanvas=canvas.createCanvas||canvas.default?.createCanvas;
 const image=createCanvas(10,10);image.getContext('2d').fillRect(0,0,10,10);if(!image.toBuffer('image/png').length)throw new Error('绘图编码失败');report.checks.push('native-canvas-loaded');
 report.ok=true;
}catch(error){report.error=error.message;process.exitCode=1;}
finally{
 await mcp.stop();await runtime.stop();
 // Keep diagnostics, remove temporary account and database.
 const log=path.join(dataDir,'service.log');const logText=fs.existsSync(log)?fs.readFileSync(log,'utf8'):'';
 fs.rmSync(dataDir,{recursive:true,force:true});fs.mkdirSync(dataDir,{recursive:true});
 fs.writeFileSync(path.join(dataDir,'report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(dataDir,'service.log'),logText);
 console.log(JSON.stringify(report,null,2));console.log('Diagnostic report: '+path.join(dataDir,'report.json'));
}
