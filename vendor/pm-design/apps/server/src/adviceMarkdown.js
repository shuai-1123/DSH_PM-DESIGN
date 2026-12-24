"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeAdviceMarkdown = normalizeAdviceMarkdown;
exports.collectAdviceMarkdown = collectAdviceMarkdown;
/** Only unwrap transport envelopes; Markdown whitespace is meaningful. */
function normalizeAdviceMarkdown(text) {
    var content = text.trim();
    var artifact = content.match(/^<artifact\b[^>]*>([\s\S]*)<\/artifact>$/i);
    if (artifact)
        content = artifact[1].trim();
    var fenced = content.match(/^(`{3,}|~{3,})(?:markdown|md)?[ \t]*\r?\n([\s\S]*?)\r?\n\1$/i);
    if (fenced)
        content = fenced[2].trim();
    return content;
}
function collectAdviceMarkdown(current, event) {
    var _a;
    if (event.type === "artifact" && ((_a = event.content) === null || _a === void 0 ? void 0 : _a.trim()))
        return normalizeAdviceMarkdown(event.content);
    if (event.type === "delta")
        return current + (event.text || "");
    return current;
}
