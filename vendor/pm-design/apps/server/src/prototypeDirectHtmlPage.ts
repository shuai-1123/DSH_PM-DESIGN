import {MAX_PROTOTYPE_FILE_BYTES} from '../../desktop/src/contentLimits.cjs';
/** Keep the authored document byte-for-byte. Association lives in storage metadata. */
export function prepareDirectHtmlPage(source:string,page:{surfaceId:string;scopeId:string;title:string;platform:string}){
 if(Buffer.byteLength(source,'utf8')>MAX_PROTOTYPE_FILE_BYTES)throw Error('单页原型超过大小限制');
 if(!/<\/html\s*>/i.test(source))throw Error('页面尚未交付完整 HTML 文件');
 return {surfaceId:page.surfaceId,html:source,fragment:source};
}
