export type PoolScreenshot={name:string;dataUrl:string};
export const MAX_POOL_SCREENSHOTS=6;
export const MAX_POOL_SCREENSHOT_BYTES=2*1024*1024;
export function validatePoolScreenshots(value:unknown):PoolScreenshot[]{
 if(!Array.isArray(value)||value.length>MAX_POOL_SCREENSHOTS)throw new Error('最多上传 6 张需求截图');
 return value.map(item=>{
  if(!item||typeof item.name!=='string'||!item.name.trim()||item.name.length>200||typeof item.dataUrl!=='string')throw new Error('截图信息无效');
  const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(item.dataUrl);
  if(!match||match[2].length%4!==0)throw new Error('截图仅支持 PNG、JPG、WebP');
  const bytes=match[2].length*3/4-(match[2].endsWith('==')?2:match[2].endsWith('=')?1:0);
  if(bytes>MAX_POOL_SCREENSHOT_BYTES)throw new Error('单张截图不能超过 2MB');
  return {name:item.name.trim(),dataUrl:item.dataUrl};
 });
}
