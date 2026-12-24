export type XiaopIconName='analysis'|'prototype'|'document'|'data'|'learning'|'delete'|'new'|'news'|'review';
export function XiaopActionIcon({name}:{name:XiaopIconName}){
 const paths={
  review:<><path d="M6 3h9l4 4v14H6Z"/><path d="m9 13 2 2 5-5M15 3v5h4"/></>,
  news:<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h10M7 11h4m-4 4h10m-4-4h4"/></>,
  analysis:<><path d="M9 4H6a2 2 0 0 0-2 2v14h16V6a2 2 0 0 0-2-2h-3"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 11 1 1 2-2m2 1h3m-8 5h8"/></>,
  prototype:<><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11"/></>,
  document:<><path d="M14 3H5v18h14V8l-5-5Zm0 0v5h5M8 12h8m-8 4h6"/></>,
  data:<><path d="M4 3v17h17M8 15v-4m5 4V7m5 8v-6"/></>,
  learning:<><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/></>,
  delete:<><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></>,
  new:<><path d="M21 11v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8m4-1v8m-4-4h8"/></>,
 };
 return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
