export type HelpDocument={id:string;slug:string;title:string;section:string;content:string;status:'draft'|'published';sortOrder:number;revision:number;updatedAt:string};
export function helpInput(body:Record<string,unknown>){
 const title=String(body.title||'').trim(),slug=String(body.slug||'').trim(),section=String(body.section||'').trim(),content=String(body.content||'');
 const status=body.status??'draft',sortOrder=Number(body.sortOrder??0);
 if(!title||title.length>120)throw new Error('请填写 1–120 字的标题');
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80)throw new Error('链接标识仅支持小写字母、数字和短横线');
 if(!section||section.length>60)throw new Error('请填写 1–60 字的目录分组');
 if(content.length>100000||status==='published'&&!content.trim())throw new Error('发布前请填写正文，正文不能超过 10 万字');
 if(!['draft','published'].includes(String(status)))throw new Error('发布状态无效');
 if(!Number.isInteger(sortOrder)||sortOrder<0||sortOrder>9999)throw new Error('排序须为 0–9999 的整数');
 return {title,slug,section,content,status:status as HelpDocument['status'],sortOrder};
}
