/** Render model clarifications as ordinary conversation; artifact payloads are untouched. */
export function freeChatPlainQuestions(text:string):string {
 return text.split(/(<artifact\b[^>]*>[\s\S]*?<\/artifact>)/gi).map(part=>/^<artifact\b/i.test(part)?part:part.replace(/<(question-form|ask-question)\b[^>]*>([\s\S]*?)<\/\1>/gi,(whole,_tag,body)=>{
  try{
   const form=JSON.parse(body);const parts:string[]=[];
   if(typeof form.title==='string'&&form.title.trim())parts.push(form.title.trim());
   if(typeof form.description==='string'&&form.description.trim())parts.push(form.description.trim());
   for(const question of Array.isArray(form.questions)?form.questions:[]){const label=question?.label||question?.title||question?.question;if(typeof label==='string'&&label.trim())parts.push('- '+label.trim());}
   return parts.length?parts.join('\n'):whole;
  }catch{return whole;}
 })).join('');
}
