import {collectionMessageParts} from '../../shared/collectionMessageMedia.js';
import {downloadDwsCollectionImage} from './dingtalkCollection.js';
import {downloadFeishuCollectionImage} from './feishuCollection.js';
import type {CollectedMessage} from '../../shared/requirementCollection.js';
export function imageDataUrl(bytes:Buffer){let type='';if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))type='image/png';else if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)type='image/jpeg';else if(/^GIF8[79]a$/.test(bytes.subarray(0,6).toString()))type='image/gif';else if(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')type='image/webp';if(!type||bytes.length>8*1024*1024)throw Error('暂不支持该图片格式或图片超过8MB');return 'data:'+type+';base64,'+bytes.toString('base64');}
const cache=new Map<string,string>();
export async function loadCollectionImage(user:string,row:any,messageId:string,imageKey:string,history:CollectedMessage[]=[]){
 const messages=[JSON.parse(row.message),...JSON.parse(row.context||'[]'),...history] as CollectedMessage[];
 const message=messages.find(m=>m.messageId===messageId&&collectionMessageParts(m.text).some(p=>p.imageKey===imageKey));if(!message)throw Error('图片不属于这条消息或其已采集上下文');
 const key=JSON.stringify([user,row.profile,messageId,imageKey]);if(cache.has(key))return cache.get(key)!;
 const bytes=await (row.profile.startsWith('feishu:')?downloadFeishuCollectionImage:downloadDwsCollectionImage)(user,row.profile,message,imageKey);const value=imageDataUrl(bytes);if(cache.size>=20)cache.delete(cache.keys().next().value!);cache.set(key,value);return value;
}
