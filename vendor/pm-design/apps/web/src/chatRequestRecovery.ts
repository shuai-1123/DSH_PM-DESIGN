/** An explicit HTTP rejection happened before the stream started; there is no run to recover. */
export function shouldProbeChatRun(responseStatus?:number):boolean{
 return responseStatus===undefined||(responseStatus>=200&&responseStatus<300);
}
export function shouldStopChatRecovery(error:unknown,failures:number):boolean{
 const status=(error as {status?:number}|null)?.status;
 return status!==undefined&&status>=400&&status<500||failures>=3;
}
