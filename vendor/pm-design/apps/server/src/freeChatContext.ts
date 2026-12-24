import {estimateChatTokens, fitChatText, chatContextBudget, type ChatContextReport} from '../../shared/chatContextBudget.js';
import {questionPrototypeContext} from './prompts/questionPrototypeContext.js';
import type {ContextMessage} from './chatContextMemory.js';
import {substantiveQuestionDocs, type ChatPromptExtras} from './prompts/odChat.js';
export type ContextDocs = {requirements?:string; prd?:string; prototype?:string};
export type FreeChatPromptParts = {history:ContextMessage[]; memory:string; docs:ContextDocs; extras:ChatPromptExtras};
export function configuredChatWindows(): Record<string,number> {
  try {
    const raw = JSON.parse(process.env.PM_CHAT_MODEL_WINDOWS || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch { return {}; }
}
function terms(query:string) {
  const clean=query.toLowerCase().replace(/请|帮我|分析|一下|当前|这个|继续|文档|原型|需求|问题|怎么|如何|生成|prd/gi,' ');
  const words=clean.match(/[a-z0-9_-]{3,}|[\u3400-\u9fff]{2,}/g)||[];
  return [...new Set(words.flatMap(word=>/^[\u3400-\u9fff]+$/.test(word)&&word.length>3 ? Array.from({length:word.length-1},(_,i)=>word.slice(i,i+2)) : [word]))].slice(0,40);
}
export function selectFreeChatDocuments(request:string, docs:ContextDocs, recent:ContextMessage[], tokenBudget:number):ContextDocs {
  const command=request.match(/^\[next — (?:generate_)?(requirements|prd|prototype|review_prd)\]/)?.[1];
  docs=substantiveQuestionDocs(docs);
  const query=request+(/^(?:继续|这个|这些|它|那|再|还有|这里|上述|上面|刚才|然后)/.test(request.trim())?' '+recent.filter(m=>m.role==='user').slice(-2).map(m=>m.content).join(' '):'');
  const keywords=terms(query);
  const explicitAll=/整体|全部|一致性|对照/.test(request);
  const candidates:Array<{type:keyof ContextDocs;score:number;content:string;index:number}>=[];
  for(const type of ['requirements','prd','prototype'] as const){
    const raw=docs[type]?.trim();if(!raw)continue;
    const explicitlyRequested=explicitAll|| (type==='requirements'?/需求分析|需求清单/.test(request):type==='prd'?/prd/i.test(request):/原型|页面/.test(request));
    const commandNeeds=command==='requirements'?type==='requirements':command==='prd'?type!=='prototype':command==='prototype'?type==='prd':command==='review_prd';
    const source=type==='prototype'?questionPrototypeContext(raw):raw;
    const chunks=source.replace(/(?=<section\b|<div\b[^>]*(?:id=|data-scope))/gi,'\n').split(/\n(?=#{1,6}\s|<section\b|<div\b)/);
    chunks.forEach((chunk,index)=>{
      const score=keywords.reduce((n,word)=>n+(chunk.toLowerCase().includes(word)?1:0),0);
      if(explicitlyRequested||commandNeeds||score>=2)candidates.push({type,score:score+(explicitlyRequested||commandNeeds?20:0),content:chunk,index});
    });
  }
  candidates.sort((a,b)=>b.score-a.score||a.index-b.index);
  const result:ContextDocs={};let remaining=tokenBudget;
  for(const part of candidates){
    if(remaining<100)break;
    const excerpt=fitChatText(part.content, Math.min(remaining, Math.max(800, Math.floor(tokenBudget/2))));
    if(!excerpt)continue;
    result[part.type]=(result[part.type]?result[part.type]+'\n\n':'')+excerpt;
    remaining-=estimateChatTokens(excerpt);
  }
  // A generated replacement must see its complete existing target or refuse, never overwrite from excerpts.
  const target=command==='requirements'?'requirements':command==='prd'?'prd':null;
  if(target&&docs[target]?.trim()) result[target]=docs[target];
  return result;
}
export function boundedExtras(extras:ChatPromptExtras, tokens:number):ChatPromptExtras {
  const result={...extras};
  let remaining=tokens;
  result.citedContext=fitChatText(extras.citedContext||'',Math.floor(remaining*.45));
  remaining-=estimateChatTokens(result.citedContext);
  const citations=extras.citations||[];
  result.citations=citations.map(c=>{const content=fitChatText(c.content,Math.min(remaining,Math.floor(tokens/Math.max(citations.length,1)/2)));remaining-=estimateChatTokens(content);return {...c,content};});
  const attachments=extras.attachments||[];
  result.attachments=attachments.map((a,index)=>{
    const text=a.isImage||a.attachedViaCli?'':fitChatText(a.text,Math.max(0,Math.floor(remaining/(attachments.length-index))));
    remaining-=estimateChatTokens(text);return {...a,text};
  });
  return result;
}
export function buildBudgetedFreeChatPrompt(input:{
  model:string; budgetScale?:number; windows?:Record<string,number>; originalHistory?:ContextMessage[]; request:string; docs:ContextDocs; history:ContextMessage[];
  memory:string; mode:ChatContextReport['summaryMode']; extras?:ChatPromptExtras;
  render:(parts:FreeChatPromptParts)=>string;
}):{prompt:string;report:ChatContextReport} {
  const profile=chatContextBudget(input.model,input.windows||configuredChatWindows());
  const budget={...profile,inputBudgetTokens:Math.floor(profile.inputBudgetTokens*(input.budgetScale===0.5 ? 0.5 : 1))};
  const history=input.history;
  const originalDocs=selectFreeChatDocuments(input.request,input.docs,history,Math.floor(budget.inputBudgetTokens*.32));
  const context:FreeChatPromptParts={history:history.map(m=>({...m})),memory:input.memory,docs:originalDocs,extras:boundedExtras(input.extras||{},Math.floor(budget.inputBudgetTokens*.16))};
  const target=input.request.startsWith('[next — generate_prd]')?'prd':input.request.startsWith('[next — generate_requirements]')?'requirements':null;
  // Historical comparisons retrieve bounded original quotes, not a claim that the summary contains old document bodies.
  if(/旧版|上一版|历史|之前|对比|比较|回滚|恢复/.test(input.request)) {
    const originals=(input.originalHistory||input.history).filter(m=>/<artifact\b/.test(m.content)).slice(-2);
    if(originals.length)context.memory+='\n【历史原文节选，非当前正式版本】\n'+fitChatText(JSON.stringify(originals),2000);
  }
  let prompt=input.render(context);
  let changed=false;
  for(let attempt=0;estimateChatTokens(prompt)>budget.inputBudgetTokens&&attempt<32;attempt++){
    changed=true;
    const shrink=.7;
    if(attempt<6){
      for(const type of ['requirements','prd','prototype'] as const)if(type!==target&&context.docs[type])context.docs[type]=fitChatText(context.docs[type]!,Math.floor(estimateChatTokens(context.docs[type]!)*shrink));
      context.extras=boundedExtras(context.extras,Math.floor(budget.inputBudgetTokens*.12*Math.pow(shrink,attempt+1)));
    }else if(context.history.length>2){const removed=context.history.shift()!;context.memory+='\n【较早原文节选，非已确认规则】'+removed.role+':'+fitChatText(removed.content,300);}
    else {
      context.history=context.history.map(m=>({...m,content:fitChatText(m.content,Math.floor(estimateChatTokens(m.content)*shrink))}));
      context.memory=fitChatText(context.memory,Math.floor(estimateChatTokens(context.memory)*shrink));
    }
    prompt=input.render(context);
  }
  const estimatedInputTokens=estimateChatTokens(prompt);
  if(estimatedInputTokens>budget.inputBudgetTokens)throw new Error('本次输入、生成规范或完整目标文档超过模型上下文预算。请缩小处理范围或缩短当前输入；系统未截断当前请求，也未修改正式文档。');
  return {prompt,report:{...budget,estimatedInputTokens,compressed:input.mode!=='none'||changed,summaryMode:input.mode,referencedDocuments:Object.keys(context.docs)}};
}
