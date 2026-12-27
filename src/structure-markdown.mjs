// Stable chapter markers survive title/body edits. Fenced examples are not links.
export function sectionForPage(markdown,page){
 const source=String(markdown||''),masked=source.replace(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[^\n]*(?:\n|$)/gm,m=>m.replace(/[^\n]/g,' '));
 const escaped=String(page.sectionId||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),markers=[...masked.matchAll(new RegExp('^[ \t]*<!-- pm-section:'+escaped+' -->[ \t]*$','gm'))];if(markers.length!==1)return null;const at=markers[0].index;
 const headings=[...masked.matchAll(/^(#{1,6})[ \t]+[^\n]+/gm)],heading=headings.filter(h=>h.index<at).at(-1);if(!heading)return null;
 const end=headings.find(h=>h.index>at&&h[1].length<=heading[1].length)?.index??source.length;
 return source.slice(heading.index,end).trim();
}
