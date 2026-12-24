/** The preview renders available HTML independently of the delivery order. */
export const HTML_STREAM_DELIVERY = [
  '【原型交付】输出完整可运行的 HTML、CSS、JS 和必要依赖。消息交付使用 <artifact type="prototype"> 包裹完整 HTML。依赖优先内联，确保原型可独立运行。',
  '开始生成前读取本次选中的 Skill 和用户指定的参考原型。允许使用可用的文件读取工具读取本次参考材料及其必要依赖。无法读取时说明缺少的材料，不要根据文件名或摘要假装已复用。',
  '自行组织代码，确保样式和脚本完整。交付前检查全部页面、菜单切换、按钮、弹窗及其依赖。不要声称已保存。',
].join('\n');
