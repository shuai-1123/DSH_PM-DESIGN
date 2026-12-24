type FullscreenDocument=Document&{webkitFullscreenElement?:Element|null;webkitExitFullscreen?:()=>void|Promise<void>};
type FullscreenTarget=HTMLElement&{webkitRequestFullscreen?:()=>void|Promise<void>};
export function fullscreenElement(doc:Document):Element|null{return doc.fullscreenElement||(doc as FullscreenDocument).webkitFullscreenElement||null;}
export async function requestCompatibleFullscreen(target:HTMLElement):Promise<boolean>{
 const method=target.requestFullscreen||(target as FullscreenTarget).webkitRequestFullscreen;
 if(typeof method!=='function')return false;await method.call(target);return true;
}
export async function exitCompatibleFullscreen(doc:Document):Promise<void>{
 const method=doc.exitFullscreen||(doc as FullscreenDocument).webkitExitFullscreen;
 if(typeof method==='function')await method.call(doc);
}
