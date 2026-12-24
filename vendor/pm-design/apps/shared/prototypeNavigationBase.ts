/** Low-specificity defaults: authored themes and active/focus states take precedence. */
export const prototypeNavigationBase = `
:where(nav,[role="navigation"],.sidebar,.side-menu,.sidenav,.side-nav) :where(button){
 appearance:none;box-sizing:border-box;border:0;border-radius:0;background:transparent;
 color:inherit;font:inherit;cursor:pointer;
}
:where(.sidebar,.side-menu,.sidenav,.side-nav,aside nav,aside[role="navigation"]) :where(button:not([aria-label]),a[role="menuitem"],button[role="menuitem"]){
 display:flex;align-items:center;width:100%;text-align:left;
}
`;

/** Put defaults before authored CSS; safe to apply to already normalized drafts. */
export function withPrototypeNavigationBase(html:string):string {
 if(/<style\b[^>]*\bid=["']pm-navigation-base["']/i.test(html))return html;
 const style='<style id="pm-navigation-base">'+prototypeNavigationBase+'</style>';
 if(/<head\b[^>]*>/i.test(html))return html.replace(/<head\b[^>]*>/i,head=>head+style);
 if(/<html\b[^>]*>/i.test(html))return html.replace(/<html\b[^>]*>/i,root=>root+'<head>'+style+'</head>');
 return style+html;
}
