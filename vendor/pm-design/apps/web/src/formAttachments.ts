import type {AttachmentPick} from "./components/ChatContextBar";
type Message={id:string;role:string;content:string};
/** Only the user turn answered by this form supplies references. Never inherit
 * another project, a newer turn, or assistant-produced attachment links. */
export function formAttachmentsFromHistory(messages:Message[],formId:string,projectId:string):AttachmentPick[]{
 const index=messages.findIndex(m=>m.id===formId);
 if(index<0)return [];
 const user=messages.slice(0,index).reverse().find(m=>m.role==="user");
 if(!user)return [];
 const result:AttachmentPick[]=[];const seen=new Set<string>();
 const re=/!\[([^\]\n]*)\]\(\/api\/projects\/([^/\s)]+)\/attachments\/([A-Za-z0-9_-]+)\/file(?:\s+"[^"]*")?\)/g;
 for(const match of user.content.matchAll(re)){
  let owner:string;try{owner=decodeURIComponent(match[2]);}catch{continue;}
  if(owner!==projectId||seen.has(match[3]))continue;
  seen.add(match[3]);result.push({id:match[3],filename:match[1]||"reference.png",size:0,hasText:false});
 }
 return result.slice(0,8);
}
