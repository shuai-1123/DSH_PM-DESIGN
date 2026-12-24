/** Dispatch only. The authored document owns state, layout and navigation. */
export function createDirectoryPageNavigation(doc:Document,win:Window,getIds:()=>string[]){
 return {focus(id:string){
  const target=doc.getElementById(id);
  if(!getIds().includes(id)||!target||target===doc.body||target===doc.documentElement||target.matches('dialog,[role="dialog"],.modal,.drawer'))return false;
  const navigation=(win as Window&{pmPrototypeNavigation?:{navigate?:(id:string)=>boolean}}).pmPrototypeNavigation;
  if(typeof navigation?.navigate!=='function')return false;
  return navigation.navigate(id)===true;
 }};
}
