export function collectionMessageParts(text:string){
 const pattern=/\[图片消息\]\(mediaId=([^\s)]+)\)|\(mediaId=([^\s)]+)\)|!\[[^\]]*\]\((img_[^\s)]+)\)/g;
 const parts:Array<{text?:string;imageKey?:string}>=[];let start=0;
 for(const match of text.matchAll(pattern)){if(match.index!>start)parts.push({text:text.slice(start,match.index)});parts.push({imageKey:match[1]||match[2]||match[3]});start=match.index!+match[0].length;}
 if(start<text.length)parts.push({text:text.slice(start)});return parts;
}
