export type StreamingPageRequest={title:string;platform:'web'|'mobile';renderMode:'html'};
/** Only explicit page creation enters the fast lane. Existing edits and attachment tasks retain their workflow. */
export function streamingPageRequest(message:string):StreamingPageRequest[]|null {
 const text=message.trim();if(/^(?:请|帮我|请帮我|直接|现在|给我|为我|\s)*(?:生成|创建|制作)(?:一份|完整的)?(?:PRD|需求分析|需求文档|评审报告|流程图|思维导图)/i.test(text))return null;if(text.length>30000||! /^(?:请|帮我|请帮我|直接|现在|给我|为我|我想要|我需要|麻烦|先|\s)*(?:生成|创建|制作|画|设计|新增)/.test(text)||/修改|修复|调整|重做|还原|按照截图|根据截图|先讨论|先分析|不要生成|不生成|不创建|代码仓库/.test(text)||! /页面|页|界面/.test(text))return null;
 const mode='html' as const;
 const head=text.split(/[。；;\n]/)[0].replace(/^(?:请|帮我|请帮我|直接|现在|给我|为我|我想要|我需要|麻烦|先|\s)*(?:生成|创建|制作|画|设计|新增)\s*/,'').replace(/^(?:一个|两个|多个|一套|一下|的)\s*/,'');
 const segment=head.split(/以及|还有|和|与|及|、|\+|，|,/).map(s=>s.trim()).filter(Boolean),pages:StreamingPageRequest[]=[];
 const sharedSuffix=segment.at(-1)?.match(/(页面|界面|页)$/)?.[1]||'';
 for(const part of segment){
  // Chinese page lists often share the final suffix: Web会员管理和移动端会员管理页.
  const candidate=/页面|界面|页/.test(part)?part:sharedSuffix&&!/包含|支持|需要|字段|按钮|操作|功能|条件|导出|查询条件/.test(part)?part+sharedSuffix:part;
  if(!candidate.replace(/^(?:web|PC|桌面|网页|移动|手机|小程序|H5)(?:端)?(?:的)?/i,'').replace(/页面|界面|页/g,'').trim())return null;
  const match=candidate.match(/^(.{1,60}?(?:页面|界面|页))(?:$|[，,:：包含支持需带有])/);
  // Never silently discard a member of the requested page inventory.
  if(!match)return null;
  const title=match[1].trim();if(/功能|字段|按钮|查询|导出/.test(title)&&! /列表|管理|详情|订单|商品|用户|库存|移动/.test(title))return null;
  pages.push({title,platform:/移动|手机|小程序|mobile|H5/i.test(title)?'mobile':'web',renderMode:mode});
 }

 if(!pages.length||pages.length>6)return null;return pages.filter((p,i)=>pages.findIndex(x=>x.title===p.title)===i);
}

/** This only selects the prototype workflow; AI still identifies the actual pages. */
export function isScreenshotPrototypeRequest(message:string):boolean{
 const text=message.trim().split('\n')[0];
 if(/先讨论|先分析|不要生成|不生成|不创建|如何|为什么|能否|是否|PRD|需求分析|需求文档|评审报告|流程图|思维导图/i.test(text))return false;
 return /截图|图片|附件|按图|照图/.test(text)&&/生成|制作|绘制|还原|复刻|画(?:出|个|一|页面)|设计/.test(text);
}

/** Creation intent is independent of whether other pages already exist in the project. */
export function isNewPrototypePageRequest(message:string):boolean {
 const text=message.split('【已确认原型页面清单】')[0].trim();
 if(text.startsWith('[form answers — discovery]')&&/proto_only/.test(text))return true;
 if(/先讨论|先分析|不要生成|不生成|不创建/.test(text))return false;
 if(/^(?:请|帮我|请帮我|直接|现在|给我|为我|先|\s)*(?:修改|修复|调整|优化|编辑|更新|删除)/.test(text))return false;
 if(/(?:新增|添加|增加)(?:一个|一些|几个|查询)?(?:字段|菜单|按钮|筛选|条件|列|操作)/.test(text)&&!/(?:新增|创建|生成)(?:一个|一张|新的)?[^，。；\n]{0,30}(?:页面|界面|原型)/.test(text))return false;
 if(isScreenshotPrototypeRequest(text)||streamingPageRequest(text))return true;
 return /补(?:一个|一张|个|充)?[^，。；\n]{0,30}(?:页面|界面)/.test(text)||/\[next\s*[—–-]\s*generate_prototype\]/i.test(text)||(/生成|创建|绘制|新增|制作/.test(text)&&/原型|页面|界面/.test(text)&&! /PRD|需求文档|需求分析|评审报告|流程图|思维导图/i.test(text));
}

/** A selected formal page is edited in place unless the user explicitly asks for another page. */
export function prototypeRequestCreatesPage(message:string,hasCurrentPage:boolean):boolean{
 if(!hasCurrentPage)return isNewPrototypePageRequest(message);
 const text=message.split('【已确认原型页面清单】')[0].trim();
 if(/先讨论|先分析|不要生成|不生成|不创建/.test(text))return false;
 // Controls, table rows and menus are additions inside the current page.
 const creation=text.match(/(?:新增|新建|创建|添加|增加|补充)(?:一个|一张|一页|新的|全新的|独立的|另外一个|另外一张)?([^，。；\n]{0,30})(?:页面|界面)/);
 const explicitNew=Boolean(creation&&!/字段|菜单|按钮|筛选|条件|表格|列|操作|组件/.test(creation[1]));
 const separate=/(?:另(?:外)?|再)(?:生成|创建|制作|画)(?:一个|一张|一页|新的)?[^，。；\n]{0,30}(?:页面|界面)/.test(text);
 const inventory=streamingPageRequest(text);
 return explicitNew||separate||Boolean(inventory&&!/当前|现有|已有|这个|本页/.test(text)&&!/(?:新增|添加|增加)(?:一个|一些|几个|查询)?(?:字段|菜单|按钮|筛选|条件|列|操作|组件)/.test(text));
}
