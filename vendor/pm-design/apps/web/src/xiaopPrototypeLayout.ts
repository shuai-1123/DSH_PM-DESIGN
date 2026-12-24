export type XiaopPrototypeLayout='web-app'|'mobile'|'component';
/** Explicit layout wins. Old drafts fall back to authored platform or document name. */
export function isXiaopMobileDraft(content:string,layout?:XiaopPrototypeLayout,name=''):boolean{
 if(layout)return layout==='mobile';
 const platforms=[...content.matchAll(/data-pm-platform\s*=\s*["'](web|mobile)["']/gi)].map(m=>m[1].toLowerCase());
 if(platforms.length)return platforms.every(p=>p==='mobile');
 return /移动端|手机端|\bmobile\b/i.test(name)&&!/web端|桌面端|\bweb\b/i.test(name);
}
