"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPrototypePreviewPublisher = createPrototypePreviewPublisher;
var node_fs_1 = require("node:fs");
var artifactStreamParse_js_1 = require("../../web/src/artifactStreamParse.js");
var prototypeProgressivePreview_js_1 = require("../../shared/prototypeProgressivePreview.js");
/** Observe a disposable source file; never validate, write formal data, or stop an agent. */
function createPrototypePreviewPublisher(options) {
    var _a;
    if (options.enabled === false)
        return { pushText: function (_text) { }, flush: function () { }, close: function (_flush) {
                if (_flush === void 0) { _flush = true; }
            } };
    var closed = false, lastHtml = '', pendingText = '', lastText = '', stamp = '';
    var initialSource = options.baseSource;
    if (options.sourcePath) {
        try {
            var stat = node_fs_1.default.lstatSync(options.sourcePath);
            if (stat.isFile() && stat.size <= prototypeProgressivePreview_js_1.MAX_PROGRESSIVE_PREVIEW_BYTES)
                initialSource = node_fs_1.default.readFileSync(options.sourcePath, 'utf8');
        }
        catch ( /* A new workspace may not have produced its first file yet. */_b) { /* A new workspace may not have produced its first file yet. */ }
    }
    var publish = function (source) { if (closed || source === options.baseSource || source === initialSource || source.length > prototypeProgressivePreview_js_1.MAX_PROGRESSIVE_PREVIEW_BYTES)
        return; try {
        var html = (0, prototypeProgressivePreview_js_1.buildProgressivePrototypeDocument)(source);
        if (!html || html === lastHtml)
            return;
        lastHtml = html;
        options.emit({ type: 'prototype_preview', html: html });
    }
    catch ( /* A partial source must never interrupt generation. */_a) { /* A partial source must never interrupt generation. */ } };
    var poll = function () { if (closed)
        return; if (options.sourcePath) {
        try {
            var s = node_fs_1.default.lstatSync(options.sourcePath);
            if (!s.isFile() || s.size > prototypeProgressivePreview_js_1.MAX_PROGRESSIVE_PREVIEW_BYTES)
                return;
            var next = "".concat(s.ino, ":").concat(s.mtimeMs, ":").concat(s.size);
            if (next !== stamp) {
                stamp = next;
                publish(node_fs_1.default.readFileSync(options.sourcePath, 'utf8'));
            }
        }
        catch ( /* Atomic replacement/truncation may leave a short gap. */_a) { /* Atomic replacement/truncation may leave a short gap. */ }
    }
    else if (pendingText !== lastText) {
        lastText = pendingText;
        var hit = (0, artifactStreamParse_js_1.extractStreamArtifactFromText)(pendingText, 'prototype');
        if ((hit === null || hit === void 0 ? void 0 : hit.type) === 'prototype' && (options.allowStandalone || hit.source.startsWith('artifact-')))
            publish(hit.content);
    } };
    var timer = setInterval(poll, (_a = options.intervalMs) !== null && _a !== void 0 ? _a : 800);
    timer.unref();
    return { pushText: function (text) { if (!closed)
            pendingText = text.length <= prototypeProgressivePreview_js_1.MAX_PROGRESSIVE_PREVIEW_BYTES ? text : ''; }, flush: poll, close: function (flush) {
            if (flush === void 0) { flush = true; }
            if (flush)
                poll();
            closed = true;
            clearInterval(timer);
        } };
}
