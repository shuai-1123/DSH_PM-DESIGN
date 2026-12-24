"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROGRESSIVE_PROTOTYPE_DELIVERY = void 0;
/** File agents must expose real work early; the host never invents draft pages. */
exports.PROGRESSIVE_PROTOTYPE_DELIVERY = [
    '【实时预览文件交付 — 必须执行】',
    '生成或重做页面时，读取必要依据后，先用一次独立的文件写入操作尽早把真实页面骨架、基础样式及首批可见内容写入 prototype.html，再用后续独立操作补充表单、列表等区域，最后补齐交互脚本并自检。不要先在内存或一个巨大的命令参数中拼完所有 HTML/CSS/JS 后才首次落盘。',
    '已有原型仅在授权目标中逐步修改，每次落盘仍保留完整文件、其它页面及未涉及的行为；不得清空现有页面来制造阶段效果。简单局部修改无需强行拆分。',
    '只发布实际完成的阶段；禁止为演示实时效果添加 sleep、虚假进度、重复写空壳或额外业务。每个阶段尽量保持标签闭合；不完整脚本可以最后一次写入。',
    '宿主统一执行浏览器和最终交互验收。Agent 不自行探测预览服务、不调用浏览器或创建模拟 DOM 测试框架；完成必要代码自检后交付候选，宿主报告具体缺陷时只定向修复该缺陷，不扩展业务功能。',
    '这些写入均发生在隔离工作目录，宿主只将其作为只读临时预览；完整候选仍须校验通过后才保存正式原型及绑定。'
].join('\n');
