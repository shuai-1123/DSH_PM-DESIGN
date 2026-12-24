/** Publisher-only load test. Always uses a disposable database and mock account service. */
import {createStorageApp} from '../src/team-storage/server.js';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir,cpus} from 'node:os';
import path from 'node:path';
import jwt from 'jsonwebtoken';
const count=Number(process.env.BENCH_PROJECTS||1000),requests=Number(process.env.BENCH_REQUESTS||1000),concurrency=Number(process.env.BENCH_CONCURRENCY||32);
if(![count,requests,concurrency].every(value=>Number.isSafeInteger(value)&&value>0)||count>10000||requests>10000||concurrency>128)throw new Error('Benchmark bounds invalid');
const directory=mkdtempSync(path.join(tmpdir(),'pm-storage-bench-'));let platformCalls=0,serverId='';
const owner={id:'owner01',username:'owner01',displayName:'Owner',edition:'team'};
const storage=createStorageApp({dataDir:directory,pairingKey:'benchmark-only-'.repeat(5),platformBase:'https://platform.test',platformFetch:(async(_url,init)=>{platformCalls++;await new Promise(resolve=>setTimeout(resolve,10));const claims=jwt.decode(JSON.parse(String(init?.body)).token) as any;return new Response(JSON.stringify({user:{...owner,id:claims.sub,username:claims.sub},role:claims.sub===owner.id?'owner':'member',team:{id:'team001',name:'Benchmark',ownerId:owner.id},server:{serverId}}));}) as typeof fetch});
const server=storage.app.listen(0,'127.0.0.1');await new Promise<void>(resolve=>server.once('listening',resolve));const origin='http://127.0.0.1:'+(server.address() as any).port;
try{
 const pair=await(await fetch(origin+'/api/team-server/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({teamId:'team001',teamName:'Benchmark',ownerId:owner.id,platformBase:'https://platform.test',pairingKey:'benchmark-only-'.repeat(5)})})).json() as any;serverId=pair.serverId;
 const db=new DatabaseSync(path.join(directory,'pm-design.sqlite'));const now=new Date().toISOString();
 const html='<!doctype html><html><head><style>.screen{color:#123}</style></head><body><section id="page" class="screen active"><h1>订单</h1>'+('<div class="row">订单信息与业务字段</div>'.repeat(700))+'</section></body></html>';
 db.exec('BEGIN');const insertProject=db.prepare('INSERT INTO projects VALUES(?,?,?,?,?,?,?)'),insertDocument=db.prepare('INSERT INTO documents VALUES(?,?,?,?,?,?)'),insertState=db.prepare('INSERT INTO project_state VALUES(?,1)'),insertLibrary=db.prepare('INSERT INTO library_items VALUES(?,?,?,?,?,?,?,?)');
 for(let index=0;index<count;index++){
  const id='project'+String(index).padStart(6,'0');insertProject.run(id,'Design '+index,'Synthetic performance fixture',owner.id,now,now,'project');insertState.run(id);
  for(const type of ['requirements','prd','prototype','prd_review'])insertDocument.run(id,type,type==='prototype'?html:'# '+type,0,owner.id,now);
  const sourceRevision=JSON.stringify(['prd','prd_review','prototype','requirements'].map(type=>({type,revision:0})))+':0';
  insertLibrary.run('library'+index,id,'scope'+index,null,JSON.stringify({sourceRevision,title:'Template '+index,aliases:['Template '+index],kind:'screen',platform:'web',prototypeMode:'ai',html,sourceProjectId:id,sourceProjectName:'Design '+index,sourceScopeId:'scope'+index,sourceSurfaceId:'page',surfaceIds:['page'],contentHash:'fixture'}),owner.id,now,now);
 }
 db.exec('COMMIT');db.close();
 const tokens=Array.from({length:16},(_,index)=>jwt.sign({tid:'team001',sid:serverId,purpose:'team-data'},pair.secret,{subject:'member'+index,issuer:'https://platform.test',audience:serverId,algorithm:'HS256',expiresIn:'1h'}));
 const measurements:number[]=[],failures:Record<string,number>={};let next=0,bytes=0,writes=0;
 const started=performance.now(),rssStart=process.memoryUsage().rss;
 await Promise.all(Array.from({length:concurrency},async(_,worker)=>{
  while(next<requests){const index=next++,project='project'+String(index%count).padStart(6,'0'),kind=index%5;
   const route=kind===0?'/api/projects?page=1&pageSize=12':kind===1?'/api/prototype-library?page=1&pageSize=50':kind===2?'/api/viewer/projects/'+project:'/api/projects/'+project+'/documents/prototype';
   const method=kind===4?'PUT':'GET';if(method==='PUT')writes++;
   const before=performance.now();try{const response=await fetch(origin+route,{method,headers:{Authorization:'Bearer '+tokens[worker%tokens.length],'Content-Type':'application/json'},body:method==='PUT'?JSON.stringify({revision:0,content:'Generated content '+index}):undefined,signal:AbortSignal.timeout(30000)});bytes+=(await response.arrayBuffer()).byteLength;if(!response.ok)failures[String(response.status)]=(failures[String(response.status)]||0)+1;}catch(error){const key=error instanceof Error?error.name:'error';failures[key]=(failures[key]||0)+1;}measurements.push(performance.now()-before);
  }
 }));
 const seconds=(performance.now()-started)/1000;measurements.sort((a,b)=>a-b);const percentile=(q:number)=>Math.round(measurements[Math.min(measurements.length-1,Math.floor(measurements.length*q))]);
 const result={environment:{node:process.version,platform:process.platform,arch:process.arch,cpu:cpus()[0]?.model,logicalCpus:cpus().length},fixture:{projects:count,libraryItems:count,prototypeBytes:Buffer.byteLength(html),concurrency,requests,writes,mockPlatformLatencyMs:10},result:{seconds:Number(seconds.toFixed(2)),requestsPerSecond:Number((requests/seconds).toFixed(1)),p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),failures,platformCalls,downloadBytes:bytes,rssStartMiB:Math.round(rssStart/1024**2),rssEndMiB:Math.round(process.memoryUsage().rss/1024**2)}};
 console.log(JSON.stringify(result,null,2));
 const output=process.env.BENCH_REPORT;if(output){mkdirSync(path.dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(result,null,2));}
 if(Object.keys(failures).length)process.exitCode=1;
}finally{await new Promise<void>(resolve=>server.close(()=>resolve()));storage.close();rmSync(directory,{recursive:true,force:true});}
