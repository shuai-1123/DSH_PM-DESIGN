"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCREENSHOT_RECONSTRUCTION_PROMPT = exports.SCREENSHOT_RECONSTRUCTION_ID = void 0;
exports.isScreenshotReconstructionRequest = isScreenshotReconstructionRequest;
exports.isImageInput = isImageInput;
/** Internal execution policy, never a user-selectable visual template. */
exports.SCREENSHOT_RECONSTRUCTION_ID = 'screenshot-reconstruction';
exports.SCREENSHOT_RECONSTRUCTION_PROMPT = '【截图还原硬规则】本轮不套用任何样式 Skill、官方视觉模板或组件默认视觉。以用户实际附图为布局、配色、字体、间距、菜单层级及组件外观的主要依据；优先用户明确的差异要求。不自行美化或更换样式，不遗漏可见菜单和字段。菜单无对应页面时仅展示。截图未展示的业务不编造；修改已有页面时保留本轮范围外内容。遵守页面身份、作用域、文件交付与绑定协议。必须读取实际图片，不得只靠文件名或OCR猜测。';
function isScreenshotReconstructionRequest(message) {
    var text = message.split('【已确认原型页面清单】')[0].trim();
    if (/先讨论|先分析|不要生成|不生成|不创建|为什么|如何|仅作参考|仅供参考|仅参考|只参考|只是参考|只作参考|参考样式/.test(text))
        return false;
    return /截图|图片|附件|按图|照图/.test(text) && /还原|复刻|生成|绘制|制作|修改|调整|照.*画/.test(text);
}
function isImageInput(file) { return /^image\//i.test(file.mime || '') || /\.(png|jpe?g|gif|webp|avif|bmp|svg|heic|heif)$/i.test(file.filename); }
