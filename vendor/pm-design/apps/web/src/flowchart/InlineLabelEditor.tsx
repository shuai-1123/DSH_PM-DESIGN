import { useEffect, useRef, useState } from "react";

type Props = {
  value: string;
  onCommit: (next: string) => void;
  onCancel: () => void;
  className?: string;
  placeholder?: string;
};

/**
 * 原地改名输入框。
 * Enter 提交、Esc 取消；避免「取消后 blur 又提交」导致闪一下。
 */
export function InlineLabelEditor({
  value,
  onCommit,
  onCancel,
  className,
  placeholder,
}: Props) {
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  const doneRef = useRef(false);
  const composingRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.select();
  }, []);

  const finishCommit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    // Read the live input: composition/blur may precede the React state render.
    onCommit(ref.current?.value ?? draft);
  };

  const finishCancel = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCancel();
  };

  return (
    <input
      ref={ref}
      className={`pm-flow-inline-edit nodrag nopan${className ? ` ${className}` : ""}`}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onCompositionStart={() => { composingRef.current = true; }}
      onCompositionEnd={(e) => {
        composingRef.current = false;
        setDraft(e.currentTarget.value);
      }}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onBlur={() => finishCommit()}
      onKeyDown={(e) => {
        e.stopPropagation();
        // Enter/Escape belong to the IME until its candidate is confirmed.
        if (composingRef.current || e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (e.key === "Enter") {
          e.preventDefault();
          finishCommit();
        } else if (e.key === "Escape") {
          e.preventDefault();
          finishCancel();
        }
      }}
    />
  );
}
