/** Display-only unwrap of the server's AI-routing envelope; execution keeps the original. */
export function recognizedUserRequestText(content:string):string{
 const command=content.match(/^\s*\[next\s*[—–-]\s*(?:generate_requirements|generate_prd|generate_prototype|review_prd)\]\s*\n/);
 if(!command)return content;
 const marker='【本轮识别的任务】',index=content.lastIndexOf(marker);
 if(index<command[0].length)return content;
 const request=content.slice(command[0].length,index).trim();
 if(!request)return content;
 // Uploaded images and citations are appended after the internal routing instructions.
 const tail=content.slice(index+marker.length);
 const attachment=tail.search(/(?:^|\n)【(?:附件|已引用知识库|一键引用知识库[^】]*)】\s*\n/);
 return [request,attachment>=0?tail.slice(attachment).trim():''].filter(Boolean).join('\n\n');
}
