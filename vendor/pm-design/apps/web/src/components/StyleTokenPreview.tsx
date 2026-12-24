import { FoundationStylePreview } from "./FoundationStylePreview";
import { StyleListPreview } from "./StyleListPreview";
import type { StyleTokens, StyleComponent } from '../styleTokenSchema';

const color = (value: string | undefined, fallback: string) => value && CSS.supports('color', value) ? value : fallback;
const size = (value: string | undefined, fallback: number, max: number) => {
  const number = Number.parseFloat(value || '');
  return Number.isFinite(number) ? Math.max(0, Math.min(max, number)) : fallback;
};

export function StyleTokenPreview({ tokens, component = "foundation" }: { tokens: StyleTokens; component?: StyleComponent }) {
  const base = tokens.base || {}, button = tokens.button || {}, form = tokens.form || {};
  const primary = color(base.primary, '#2f6fed');
  const showButtons = ["action", "notice", "formDialog", "query"].includes(component);
  const showForm = ["formDialog", "query"].includes(component);
  const radius = size(base.radius, 8, 32);
  return <section className="style-component-preview" aria-label="组件样式预览">
    <header><strong>{component === "foundation" ? "基础风格预览" : "组件预览"}</strong><span>{component === "foundation" ? "菜单、页面页签与分页随规则实时更新" : "随规则实时更新 · 未配置项继承基础风格"}</span></header>
    {component === "foundation" ? <div className="style-color-swatches">{[['主色',base.primary],['成功',base.success],['危险',base.danger],['背景',base.pageBg]].map(([label,value]) => <div key={label}><i style={{background:color(value,'#edf1f7')}}/><span>{label}<small>{value || '未指定'}</small></span></div>)}</div> : null}
    {component === "foundation" ? <FoundationStylePreview tokens={tokens}/> : <div className="style-preview-canvas" style={{background:color(base.pageBg,'#f6f8fc'),color:color(tokens.layout?.textColor,'#263244')}}>
      <div style={{background:color(base.contentBg,'#fff'),borderRadius:radius,padding:18}}>
        {component === "notice" ? <div className="style-preview-notice"><strong>确认执行此操作？</strong><p>提示说明与操作影响</p></div> : null}
        {component === "detail" ? <div className="style-preview-detail"><strong>详情信息</strong><dl><dt>名称</dt><dd>示例记录</dd><dt>状态</dt><dd>进行中</dd><dt>说明</dt><dd>按信息分组展示字段与内容</dd></dl></div> : null}
        {component === "formDialog" ? <h4 style={{margin:"0 0 16px"}}>编辑信息</h4> : null}
        {showButtons ? <div className="style-preview-buttons"><span style={{background:color(button.primaryBg,primary),color:color(button.primaryText,'#fff'),borderRadius:size(button.radius,radius,32),minHeight:size(button.height,34,64)}}>{component === "query" ? "查询" : "主要按钮"}</span><span style={{background:'transparent',color:color(button.secondaryText,'#465166'),border:`1px solid ${color(button.secondaryBorder,'#dce2ec')}`,borderRadius:size(button.radius,radius,32)}}>{component === "query" ? "重置" : "次要按钮"}</span></div> : null}
        {showForm ? <div className="style-preview-input" style={{border:`1px solid ${color(form.border,'#dce2ec')}`,borderRadius:size(form.radius,radius,32),color:color(form.placeholder,'#8992a2'),minHeight:size(form.height,36,64)}}>{component === "query" ? "输入查询条件…" : "输入内容…"}</div> : null}
        {component === "list" ? <StyleListPreview tokens={tokens}/> : null}
      </div>
    </div>}
  </section>;
}
