import {canvasSourceDocuments} from './prototypeCanvasDocumentPlan.js';
import {parsePrototypePages} from '../../shared/prototypePages.js';
export type PrototypeVisualReferences=Partial<Record<'web'|'mobile',string>>;
/** Read-only visual material from this project's authored source; never a default theme. */
export function prototypeVisualReferences(source:string):PrototypeVisualReferences {
 const result:PrototypeVisualReferences={};
 for(const document of canvasSourceDocuments(source)){
  const pages=parsePrototypePages(document.html).pages.filter(page=>page.kind==='screen');
  for(const platform of ['web','mobile'] as const){
   if(result[platform])continue;
   const page=pages.find(page=>(page.platform||document.platform||'web')===platform);
   if(!page&&(pages.length>0||(document.platform||'web')!==platform))continue;
   const css=[...document.html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style\s*>|<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)].map(match=>match[0]).join('\n');
   const body=page&&page.start>=0&&page.end>page.start?document.html.slice(page.start,page.end):document.html;
   const htmlTag=document.html.match(/<html\b[^>]*>/i)?.[0]||'<html>';
   const bodyTag=document.html.match(/<body\b[^>]*>/i)?.[0]||'<body>';
   result[platform]=page&&page.start>=0?htmlTag+'<head>'+css+'</head>'+bodyTag+body+'</body></html>':document.html;
  }
 }
 return result;
}
