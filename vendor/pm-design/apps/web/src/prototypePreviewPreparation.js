"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.preparePrototypePreviewHtml = preparePrototypePreviewHtml;
var prototypeCssPriority_1 = require("../../shared/prototypeCssPriority");
var prototypeSanitize_1 = require("./prototypeSanitize");
var scopeBuilder_1 = require("./scopeBuilder");
/** Component repair belongs to system-authored surfaces, not AI-free HTML. */
function preparePrototypePreviewHtml(source, manual) {
    if (!manual)
        return source;
    return (0, scopeBuilder_1.ensureBuilderAssets)((0, prototypeCssPriority_1.prioritizePrototypeComponentCss)((0, prototypeSanitize_1.cleanPrototypeHtmlForPreview)(source)));
}
