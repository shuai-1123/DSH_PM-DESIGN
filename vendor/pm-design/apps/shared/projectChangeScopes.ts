export function projectNewScopeTitles(value:unknown):string[]{
 if(typeof value!=="string")return [];
 return [...new Set(value.split(/[\n,，;；、]+/).map(s=>s.trim()).filter(s=>s&&!/^\((?:skipped|none)\)$/i.test(s)))].slice(0,20);
}
export const newScopeChoiceId=(title:string)=>`pending-new:${encodeURIComponent(title)}`;
