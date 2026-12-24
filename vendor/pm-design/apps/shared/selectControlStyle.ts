/** Geometry comes from the chosen style tokens; there is no unconditional preview override. */
export function selectControlGeometry(values: Record<string,string> = {}) {
  const number=(key:string)=>/^\d+(?:\.\d+)?$/.test(values[key]||'')?Number(values[key]):NaN;
  const inset=number('selectArrowInset'),size=number('selectArrowSize'),gap=number('selectTextGap');
  if(!Number.isFinite(inset)||!Number.isFinite(size)||!Number.isFinite(gap)||size<=0)return null;
  return {inset,size,gap,paddingRight:inset+size+gap};
}
export function selectControlCss(values: Record<string,string>) {
  const g=selectControlGeometry(values);if(!g)return '';
  const arrow="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m3 6 5 5 5-5' fill='none' stroke='%23909399' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";
  return `appearance:none;-webkit-appearance:none;box-sizing:border-box;background-image:${arrow};background-repeat:no-repeat;background-position:right ${g.inset}px center;background-size:${g.size}px ${g.size}px;padding-right:${g.paddingRight}px;`;
}
export function selectControlPrompt(values: Record<string,string>) {
  const g=selectControlGeometry(values);if(!g)return '';
  return `下拉控件规范（仅作用于本组件实际存在的下拉框）：箭头右边缘距控件右边框 ${g.inset}px，尺寸 ${g.size}×${g.size}px，垂直居中；文字与箭头至少间隔 ${g.gap}px，文字右侧留白至少 ${g.paddingRight}px。原生 select 使用以下局部 CSS，移除系统箭头后只显示一枚图标：${selectControlCss(values)} 自绘下拉框以本控件为定位容器，图标 right:${g.inset}px、width/height:${g.size}px、top:50%、transform:translateY(-50%)、pointer-events:none。长选中值在控件内省略，窄屏不能挤压或放大箭头。清空图标另留位置，不与箭头或文字重叠。只读详情仍为只读文本，不为应用此规范新增下拉框。`;
}
