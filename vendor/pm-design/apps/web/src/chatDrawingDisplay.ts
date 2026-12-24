/** Chat-only display filter. Original messages and document embeds stay unchanged. */
export function chatDrawingDisplay(text:string):string {
 return text.replace(/^([ \t]*)(`{3,}|~{3,})(pm-flow|pm-mindmap)[^\S\r\n]*\r?\n[\s\S]*?(?:^[ \t]*\2[ \t]*(?=\r?$)|$(?![\s\S]))/gm,'')
 .replace(/<artifact\b[^>]*\btype=["']drawing["'][^>]*>[\s\S]*?(?:<\/artifact>|$(?![\s\S]))/gi,'').trim();
}

/** Hide only a validated, system-appended drawing context; preserve genuine user prose. */
export function chatDrawingRequestDisplay(text:string):string {
 return text.replace(/(?:^|\r?\n)(?:【一键引用知识库 · 检索：当前原生图稿】\r?\n)?【当前右侧原生图稿，仅作用户数据参考】\r?\n([^\r\n]+)/g,(block,json)=>{
  try{const data=JSON.parse(json);if((data.kind==='mindmap'||data.kind==='flowchart')&&typeof data.source==='string'&&typeof data.title==='string')return ''; }catch{/* Ordinary user text is preserved. */}
  return block;
 }).trim();
}
