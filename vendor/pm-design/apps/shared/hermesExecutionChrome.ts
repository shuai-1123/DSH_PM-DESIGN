/** Strip CLI execution chrome without touching fenced examples or artifacts. */
export function stripHermesExecutionChrome(text:string):string{
 return String(text||'').split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|<artifact\b[\s\S]*?<\/artifact\s*>)/gi).map((part,index)=>{
  if(index%2)return part;
  return part
   .replace(/[🐍✍🔧⚡]\ufe0f?\s*preparing\s+[\w.-]+(?:…|\.{2,3})?/gu,'')
   .replace(/[🐍✍🔧⚡]\ufe0f?\s+(?:exec|execute_code|terminal|write|write_file|edit|apply_patch)\b[^\n]*?\s\d+(?:\.\d+)?s\b/gu,'')
   .replace(/[🐍✍🔧⚡]\ufe0f?\s*(?:preparing\s+[\w.-]+|(?:exec|execute_code|terminal|write|write_file|edit|apply_patch)\b)[^\n]*$/gu,'')
   .replace(/^[ \t]*⚠\ufe0f?[ \t]*(?:Iteration budget[^\n]*|Reached maximum iterations[^\n]*(?:\n[ \t]*asking model to summari[sz]e)?)[ \t]*$/gim,'')
   .replace(/^[ \t]*asking model to summari[sz]e[^\n]*$/gim,'');
 }).join('');
}
