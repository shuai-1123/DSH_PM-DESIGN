/** Hermes 适配：非交互推荐 `hermes chat -Q --yolo --ignore-rules -q <prompt>` */
export const HERMES_DEFAULT = {
  command: "hermes",
  args: ["chat", "-Q", "--yolo", "--ignore-rules", "-q"],
  promptViaStdin: false,
};
