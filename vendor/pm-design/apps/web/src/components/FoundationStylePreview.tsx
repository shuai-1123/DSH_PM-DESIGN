import type {StyleTokens} from '../styleTokenSchema';
const color=(v:string|undefined,f:string)=>v && CSS.supports('color',v)?v:f;
const number=(v:string|undefined,f:number,max:number)=>Number.isFinite(parseFloat(v||''))?Math.max(0,Math.min(max,parseFloat(v!))):f;
export function FoundationStylePreview({tokens}:{tokens:StyleTokens}){
 const base=tokens.base||{},menu=tokens.sidebar||{},top=tokens.topbar||{},page=tokens.page||{},pagination=tokens.pagination||{},tabs=tokens.pageTabs||{};
 const tabLabels=(tabs.labels || '首页,ERP订单').split(/[,，、\n]/).map(label=>label.trim()).filter(Boolean).slice(0,8);
 const menuIcon=menu.icons==='semantic'?<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{verticalAlign:'middle',marginRight:6}}><path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8"/></svg>:null;
 const primary=color(base.primary,'#2f6fed');
 return <div className={`foundation-preview${base.platform==='mobile'?' is-mobile':''}`} style={{background:color(base.pageBg,'#f4f7fc'),color:color(tokens.layout?.textColor,'#34425a')}}>
  {base.platform!=='mobile'?<aside style={{background:color(menu.bg,'#fff'),color:color(menu.text,'#66758c')}}><strong>菜单导航</strong><span style={{background:color(menu.active,primary),color:'#fff'}}>{menuIcon}当前页面</span><span>{menuIcon}其他页面</span></aside>:null}
  <div className="foundation-preview-main">
   <header style={{background:color(top.bg,'#fff'),color:color(top.text,'#34425a'),borderBottom:`1px solid ${color(top.border,'#e5eaf2')}`}}>工作空间</header>
   {base.platform!=='mobile' && tabs.visible!=='false'?<div className="foundation-page-tabs" aria-label="页面页签预览" style={{background:color(tabs.barBg,top.bg || '#fff'),borderBottom:`1px solid ${color(tabs.border,'#e5eaf2')}`}}>
    {tabLabels.map((label,index)=>{const active=index===Math.min(1,tabLabels.length-1),line=tabs.variant==='line';return <span key={index} className="foundation-page-tab" style={{background:line?'transparent':active?color(tabs.activeBg,primary):color(tabs.bg,'#edf5ff'),color:active?color(tabs.activeText,line?primary:'#fff'):color(tabs.text,primary),border:line?'0':`1px solid ${active?color(tabs.activeBg,primary):color(tabs.border,'#dceaff')}`,borderBottom:line?`2px solid ${active?color(tabs.indicator,primary):'transparent'}`:undefined,borderRadius:line?0:number(tabs.radius,4,24),minHeight:number(tabs.height,30,64)}}>{label}{index>0 && tabs.closable!=='false'?<span aria-label="关闭图标">×</span>:null}</span>;})}
   </div>:null}
   <main style={{padding:number(page.padding,18,48)}}><small>{page.breadcrumb || '首页 / 当前页面'}</small><h4 style={{fontSize:number(page.titleSize,20,40)}}>页面标题</h4><div className="foundation-preview-content" style={{background:color(base.contentBg,'#fff'),borderRadius:number(base.radius,8,32),maxWidth:page.contentWidth?number(page.contentWidth,800,1800):undefined}}>页面内容区域<small>具体组件在各自分类中维护</small></div>
    <footer style={{justifyContent:pagination.position==='left'?'flex-start':pagination.position==='center'?'center':'flex-end'}}><small>共 30 条</small>{[1,2,3].map(n=><span key={n} style={{background:n===1?color(pagination.activeBg,primary):color(base.contentBg,'#fff'),color:n===1?color(pagination.activeText,'#fff'):undefined,border:`1px solid ${color(pagination.border,'#dce4f1')}`,borderRadius:number(pagination.radius,4,24),minWidth:number(pagination.size,24,48),height:number(pagination.size,24,48)}}>{n}</span>)}</footer>
   </main>
   {base.platform==='mobile'?<nav>首页　　工作　　我的</nav>:null}
  </div>
 </div>;
}
