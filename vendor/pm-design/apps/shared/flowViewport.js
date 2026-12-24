"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeFlowViewport = normalizeFlowViewport;
/** Invalid legacy or imported views fall back to fitting the graph. */
function normalizeFlowViewport(value) {
    if (!value || typeof value !== "object")
        return undefined;
    var _a = value, x = _a.x, y = _a.y, zoom = _a.zoom;
    if (![x, y, zoom].every(function (n) { return typeof n === "number" && Number.isFinite(n); }) || zoom < 0.05 || zoom > 3)
        return undefined;
    return { x: x, y: y, zoom: zoom };
}
