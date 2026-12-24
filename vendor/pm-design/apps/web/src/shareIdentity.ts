type ShareIdentityFailure={error?:string;code?:string};
const CLOUD_ACCOUNT_TOKEN='pm-design-cloud-account-token';
/** Share publishing is authenticated by the account cloud, never a local/team JWT. */
export function shareAccountAuthorization(store:Pick<Storage,'getItem'>=localStorage):string{
 const token=store.getItem(CLOUD_ACCOUNT_TOKEN)?.trim();
 if(!token)throw new Error('未同步云端登录状态，请重新登录后管理分享；本地文档不受影响。');
 return `Bearer ${token}`;
}
export function assertShareAccountUnchanged(authorization:string,store:Pick<Storage,'getItem'>=localStorage){
 if(shareAccountAuthorization(store)!==authorization)throw new Error('云端登录状态已变化，请重新打开分享窗口后重试。');
}
export function shareFailureMessage(status:number,body:ShareIdentityFailure,fallback:string):string{
 if(body.code==='SHARE_ACCOUNT_EXPIRED'||status===401&&/登录.*过期|重新登录/.test(body.error||''))return '云端账号登录已过期，请重新登录后管理分享；本地文档仍可继续编辑。';
 if(body.code==='SHARE_AUTH_UNAVAILABLE')return '分享身份验证服务暂不可用，请稍后重试，无需退出当前账号。';
 return body.error||fallback;
}

export class ShareIdentityError extends Error{constructor(message:string,readonly code:string){super(message);}}
/** Read-only preflight; never refresh, clear or reinterpret local credentials. */
export async function verifyCloudShareIdentity(authorization:string,ownerUserId:string,authBase:string,transport:typeof fetch=fetch):Promise<void>{
 const unavailable=()=>new ShareIdentityError('云端身份验证服务暂不可用，请稍后重试，无需退出当前账号。','SHARE_AUTH_UNAVAILABLE');
 let response:Response;
 try{response=await transport(authBase.replace(/\/$/,'')+'/api/auth/me',{headers:{Authorization:authorization},redirect:'error',signal:AbortSignal.timeout(10000)});}catch{throw unavailable();}
 if(response.status===401)throw new ShareIdentityError('云端账号登录已过期，请重新登录后管理分享；本地文档仍可继续编辑。','SHARE_ACCOUNT_EXPIRED');
 if(response.status===403)throw new ShareIdentityError('云端账号暂无分享管理权限，请检查账号状态。','SHARE_ACCOUNT_FORBIDDEN');
 if(!response.ok)throw unavailable();
 let data:{user?:{id?:unknown}};try{data=await response.json();}catch{throw unavailable();}
 if(typeof data.user?.id!=='string'||!data.user.id.trim())throw unavailable();
 if(data.user.id!==ownerUserId)throw new ShareIdentityError('分享账号与云端登录身份不一致，请重新打开分享窗口后重试。','SHARE_OWNER_MISMATCH');
}
/** Older share hosts return 401 for upstream outages too. Confirm with the account
 * service before telling the user to sign in again; never repeat a publishing POST. */
export async function diagnoseShareFailure(status:number,body:ShareIdentityFailure,fallback:string,context:{authorization:string;ownerUserId:string;authBase:string;transport?:typeof fetch}):Promise<string>{
 const accountFailure=body.code==='SHARE_ACCOUNT_EXPIRED'||body.code==='SHARE_ACCOUNT_REQUIRED'||status===401&&/登录.*过期|重新登录/.test(body.error||'');
 if(!accountFailure)return shareFailureMessage(status,body,fallback);
 try{await verifyCloudShareIdentity(context.authorization,context.ownerUserId,context.authBase,context.transport);return '云端登录仍有效，但分享服务暂时无法验证身份。请稍后重试，无需重新登录。';}
 catch(error){return error instanceof ShareIdentityError?error.message:'暂时无法确认云端登录状态，请稍后重试。';}
}
