import path from 'node:path';
import {createMultiTeamStorageApp as createStorageApp} from './multiTenant.js';
const dataDir=path.resolve(process.env.PM_DESIGN_DATA_DIR||'/data');
const {app,close}=createStorageApp({dataDir,pairingKey:process.env.PM_DESIGN_TEAM_PAIRING_KEY||'',platformBase:process.env.PM_DESIGN_PLATFORM_PUBLIC_BASE||'https://work.pmhub.fun',viewerDir:process.env.PM_DESIGN_VIEWER_DIR||path.join(path.dirname(path.resolve(process.argv[1])),'viewer')});
const port=Number(process.env.PORT||7458),host=process.env.HOST||'0.0.0.0';
const server=app.listen(port,host,()=>console.log(`[pm-team-storage] 服务已启动 http://${host}:${(server.address() as any).port}`));
for(const signal of ['SIGTERM','SIGINT'] as const)process.on(signal,()=>server.close(()=>{close();process.exit(0);}));
