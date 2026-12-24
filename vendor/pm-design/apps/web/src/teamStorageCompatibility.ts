import {abortSignalAny,abortSignalTimeout,throwIfSignalAborted} from './abortSignals';
/** Only a missing OSS endpoint on the actual data server proves this legacy capability gap. */
export function isLegacyLocalStorage(error:unknown,directDataServer:boolean):boolean {
 if(!directDataServer||!(error instanceof Error))return false;
 return (error as Error&{status?:number}).status===404&&/团队服务器尚未支持 OSS/.test(error.message);
}
export const OSS_UPGRADE_REQUIRED='当前服务器不支持 OSS；如需使用阿里云 OSS，请更新团队服务器部署包并重启。';

/** A missing management route is different from a failed pairing or a rejected login. */
export function storageManagementUnavailable(error:unknown,directDataServer:boolean):string {
 if(directDataServer||!(error instanceof Error))return '';
 const value=error as Error&{status?:number;data?:{error?:string}};
 if(value.status===401||value.status===403)return '';
 if(/当前团队服务器不支持个人版配置/.test(value.message))return '存储模式暂无法读取，请更新团队服务器部署包。';
 if(/账号平台配置接口返回 404/.test(value.message)||(value.status===404&&(!value.data?.error||/^(?:not found|cannot (?:get|post|put).*)$/i.test(value.data.error))))return '存储模式暂无法读取，请更新账号平台的存储管理接口。';
 return '';
}

export type DeploymentMode='local'|'oss'|'cos';
/** The trusted bound server reports its actual mode; capabilities alone are not its selected mode. */
export function deploymentModeFromHealth(value:unknown):DeploymentMode|null {
 const health=value as {ok?:boolean;name?:string;deploymentMode?:unknown;capabilities?:unknown};
 if(!health||health.ok!==true||health.name!=='PM Design Team Storage')return null;
 if(typeof health.deploymentMode==='string'&&['local','oss','cos'].includes(health.deploymentMode))return health.deploymentMode as DeploymentMode;
 if(Array.isArray(health.capabilities)&&!health.capabilities.includes('aliyun-oss')&&!health.capabilities.includes('tencent-cos'))return 'local';
 return null;
}
export async function readBoundDeploymentMode(base:string,signal?:AbortSignal):Promise<DeploymentMode|null>{
 const url=new URL(base);
 if(url.protocol!=='https:'||url.username||url.password||url.origin!==base.replace(/\/$/,''))throw new Error('无效的已绑定服务器地址');
 const response=await fetch(url.origin+'/api/health',{credentials:'omit',cache:'no-store',redirect:'error',signal:signal?abortSignalAny([signal,abortSignalTimeout(8000)]):abortSignalTimeout(8000)});
 if(!response.ok)return null;
 return deploymentModeFromHealth(await response.json());
}
