import cors from'cors';
/** Optional standalone gateway: deploy without upgrading the main cloud database/application. */
import express from 'express';
import {createXiaopGatewayRouter} from './routes/xiaopGateway.js';
const app=express();
app.use('/api/xiaop-gateway/admin',cors({origin:['https://work.pmhub.fun','https://pmhub.fun','http://localhost:5173','http://127.0.0.1:5173','http://localhost:7458','http://127.0.0.1:7458','http://localhost:7459','http://127.0.0.1:7459'],methods:['GET','PUT','POST','OPTIONS'],allowedHeaders:['Authorization','Content-Type']}));
const authPort=Number(process.env.PM_XIAOP_AUTH_PORT||7458);
app.use(express.json({limit:'4mb'}));
app.use('/api/xiaop-gateway',createXiaopGatewayRouter(async(req,res,next)=>{
 const authorization=req.headers.authorization;
 if(!authorization?.startsWith('Bearer '))return void res.status(401).json({error:'请先登录'});
 try{
  const response=await fetch(`http://127.0.0.1:${authPort}/api/auth/me`,{headers:{Authorization:authorization},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok){await response.body?.cancel();return void res.status(response.status===401?401:503).json({error:'无法验证云端账号'});}
  const value=await response.json();if(!value.user?.id)return void res.status(401).json({error:'请重新登录'});
  req.user=value.user;next();
 }catch{res.status(503).json({error:'暂时无法验证云端账号'});}
},undefined,(req,res,next)=>{if(req.user?.accountRole!=='admin')return void res.status(403).json({error:'需要管理员账号'});next();}));
const port=Number(process.env.PM_XIAOP_GATEWAY_PORT||7462);
app.listen(port,'127.0.0.1',()=>console.log('PM Design Xiaop gateway ready'));
