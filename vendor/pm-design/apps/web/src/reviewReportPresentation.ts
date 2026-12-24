export function cleanReviewReportNotices(content:string){
 return content.replace(/^\s*[-*]?\s*(?:生成的)?评审基于进入空间时的材料快照[；;，,。\s]*(?:意见已采纳不代表问题已解决[。.]?)?\s*$/gm,'').replace(/^\s*[-*]?\s*意见已采纳不代表问题已解决[。.]?\s*$/gm,'');
}
function sections(content:string,level:number){
 const blocks:{title:string;body:string}[]=[];let title='',lines:string[]=[],fence='';
 const flush=()=>{if(title||lines.join('\n').trim())blocks.push({title,body:lines.join('\n').trim()});lines=[];};
 for(const line of content.split('\n')){
  const marker=/^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
  if(marker){if(!fence)fence=marker;else if(marker[0]===fence[0]&&marker.length>=fence.length)fence='';lines.push(line);continue;}
  const heading=!fence?new RegExp(`^${'#'.repeat(level)} (.+)$`).exec(line):null;
  if(heading){flush();title=heading[1];}else lines.push(line);
 }
 flush();return blocks;
}
export type ReviewReportBlock={kind:'text'|'role'|'archive';title:string;body:string;verdict?:string};
export function reviewReportBlocks(content:string):ReviewReportBlock[]{
 return sections(cleanReviewReportNotices(content),2).flatMap((section):ReviewReportBlock[]=>{
  if(/^(评审思考|分角色结论)$/.test(section.title))return sections(section.body,3).map(role=>{
   const match=/^(产品总监|技术总监|测试总监)[：:]\s*(通过|有条件通过|不通过)$/.exec(role.title);
   return match?{kind:'role' as const,title:match[1],verdict:match[2],body:role.body}:{kind:'text' as const,...role};
  });
  return [{kind:/^统一问题与建议/.test(section.title)?'archive' as const:'text' as const,...section}];
 });
}

export function reviewReportChecks(body:string){return sections(body,4).map(section=>{const status=/^\*\*(通过|有缺口|待确认|不适用)\*\*\s*/.exec(section.body);return {...section,status:status?.[1],body:status?section.body.slice(status[0].length):section.body};});}
