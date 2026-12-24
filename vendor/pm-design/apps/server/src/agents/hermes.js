"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HERMES_DEFAULT = void 0;
/** Hermes 适配：非交互推荐 `hermes chat -Q --yolo --ignore-rules -q <prompt>` */
exports.HERMES_DEFAULT = {
    command: "hermes",
    args: ["chat", "-Q", "--yolo", "--ignore-rules", "-q"],
    promptViaStdin: false,
};
