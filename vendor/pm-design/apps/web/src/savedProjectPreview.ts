import {isPlaceholderDocContent} from './docPlaceholder';
type SavedDoc={content:string;origin?:string};
/** Formal documents can exist without any project-chat artifact (e.g. Xiaop saves). */
export function savedProjectPreview(documents?:Partial<Record<'requirements'|'prd'|'prototype',SavedDoc>>):'requirements'|'prd'|'prototype'|null{
 if(documents?.prototype&&Boolean(documents.prototype.content.trim()))return 'prototype';
 if(documents?.requirements&&!isPlaceholderDocContent('requirements',documents.requirements.content))return 'requirements';
 if(documents?.prd&&!isPlaceholderDocContent('prd',documents.prd.content))return 'prd';
 return null;
}
export function requirementsBelongInDocumentTab(requirements:SavedDoc,prd?:SavedDoc):boolean{
 return requirements.origin==='xiaop'||(savedProjectPreview({requirements})==='requirements'&&(!prd||isPlaceholderDocContent('prd',prd.content)));
}
