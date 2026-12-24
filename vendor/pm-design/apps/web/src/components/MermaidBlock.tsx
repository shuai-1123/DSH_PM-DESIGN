import { useEffect, useId, useRef, useState } from "react";
import { normalizeMermaidSource } from "../mermaidSource";

type Props = {
  source: string;
};

/**
 * 渲染 ```mermaid 代码块。
 * 节点文案里的 <br> 会在图里真正换行（不再显示成字面量）。
 */
export function MermaidBlock({ source }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reactId = useId().replace(/:/g, "");
  const [error, setError] = useState("");

  useEffect(() => {
    const raw = normalizeMermaidSource(source);
    const host = hostRef.current;
    if (!host) return;
    if (!raw) {
      host.innerHTML = "";
      setError("");
      return;
    }

    let cancelled = false;
    setError("");
    host.innerHTML = `<div class="pm-mermaid-loading">流程图生成中…</div>`;

    // 流式输出会连续改变 source；短暂等待可避免把未闭合的半段语法当错误展示。
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const mermaid = (await import("mermaid")).default;
          if (cancelled) return;
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: "loose",
            theme: "neutral",
            fontFamily: "inherit",
          });
          const valid = await mermaid.parse(raw, { suppressErrors: true });
          if (cancelled) return;
          if (!valid) throw new Error("invalid mermaid source");
          const id = `pm-mermaid-${reactId}-${Math.random().toString(36).slice(2, 8)}`;
          const { svg } = await mermaid.render(id, raw);
          if (cancelled || !hostRef.current) return;
          hostRef.current.innerHTML = svg;
        } catch {
          if (cancelled) return;
          setError("流程图暂时无法展示");
          if (hostRef.current) {
            hostRef.current.innerHTML = "";
          }
        }
      })();
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [source, reactId]);

  return (
    <div className="pm-mermaid-wrap">
      <div ref={hostRef} className="pm-mermaid" />
      {error ? (
        <div className="pm-mermaid-error" role="status">
          {error}，已保留原文内容。
        </div>
      ) : null}
    </div>
  );
}
