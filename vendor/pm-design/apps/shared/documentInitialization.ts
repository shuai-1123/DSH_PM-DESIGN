export const INITIAL_DOCUMENT_CONTENT={requirements:'# 需求分析\n',prd:'# PRD\n',prototype:''} as const;
/** Match only the complete built-in scaffold; authored content is returned byte-for-byte. */
export function normalizeDocumentInitialization(type:string,content:string):string{
 if(type!=='requirements'&&type!=='prd')return content;
 const text=content.replace(/\r\n/g,'\n').trim();
 const scaffold=type==='requirements'?/^#\s*(?:需求清单|需求分析)(?:\s*[（(]在此编辑，或用对话生成[）)])?$/u:/^#\s*PRD(?:\s*##\s*背景与目标)?(?:\s*[（(]在此编辑，或用对话生成[）)])?$/iu;
 return !text||scaffold.test(text)?INITIAL_DOCUMENT_CONTENT[type]:content;
}
