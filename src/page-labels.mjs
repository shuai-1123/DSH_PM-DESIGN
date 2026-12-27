// Display-only labels; stable page and document IDs remain unchanged.
export function flatPageTitles(pages){
 const totals=new Map(),used=new Set(),indices=new Map(),labels=new Map();
 for(const page of pages)totals.set(page.title,(totals.get(page.title)||0)+1);
 for(const page of pages)if(totals.get(page.title)===1)used.add(page.title);
 for(const page of pages){let title=page.title;if(totals.get(title)>1){let index=(indices.get(title)||0)+1;while(used.has(title+' '+index))index++;indices.set(title,index);title+=' '+index;used.add(title);}labels.set(page.id,title);}
 return labels;
}
