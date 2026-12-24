declare module "vditor" {
  export default class Vditor {
    constructor(id: HTMLElement | string, options?: Record<string, unknown>);
    getValue(): string;
    setValue(value: string): void;
    html2md(value: string): string;
    /** 将 Markdown 转成编辑器节点后插入当前选区 */
    insertMD(value: string): void;
    /** 插入 HTML，并可触发编辑器渲染 */
    insertValue(value: string, render?: boolean): void;
    focus(): void;
    destroy(): void;
    disabled(): void;
    enable(): void;
  }
}
