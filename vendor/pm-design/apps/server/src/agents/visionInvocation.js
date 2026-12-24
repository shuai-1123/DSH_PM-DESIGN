"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.visionWorkingDirectory = visionWorkingDirectory;
exports.visionImageMetrics = visionImageMetrics;
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
/** Standalone image reads must not inherit the application repository as context. */
function visionWorkingDirectory(agent, images, explicitCwd) {
    if (explicitCwd || agent !== 'codex' || !images.length)
        return explicitCwd;
    var directory = node_path_1.default.join(node_os_1.default.tmpdir(), 'pm-design-codex-vision');
    node_fs_1.default.mkdirSync(directory, { recursive: true });
    return directory;
}
function visionImageMetrics(images) {
    return images.map(function (file) {
        try {
            return { bytes: node_fs_1.default.statSync(file).size };
        }
        catch (_a) {
            return { bytes: null };
        }
    });
}
