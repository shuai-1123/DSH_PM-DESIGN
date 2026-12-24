import {chatPrototypeDirectory,type ChatPrototypeDirectory} from './chatPrototypeDirectory';
export function xiaopPrototypeDirectory(html:string,fallbackPlatform:'web'|'mobile'='web'):ChatPrototypeDirectory|undefined {
 const pages=chatPrototypeDirectory(html);
 if(!pages.length)return undefined;
 return {bindings:pages.map(page=>({scopeId:page.id,title:page.title||page.id,surfaceId:page.screenId,surfaceKind:'screen',platform:page.platform==='mobile'?'mobile':page.platform==='web'?'web':fallbackPlatform})),navOrder:pages.map(page=>page.id)};
}
