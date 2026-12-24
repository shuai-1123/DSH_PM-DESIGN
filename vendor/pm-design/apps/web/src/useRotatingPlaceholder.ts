import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

type PlaceholderInput = HTMLTextAreaElement | HTMLInputElement;

/**
 * 空输入框打字机式轮换占位。
 * 传入 inputRef 时只改 DOM 的 placeholder，避免整页跟着每个字重绘。
 */
export function useRotatingPlaceholder(
  phrases: readonly string[],
  active: boolean,
  inputRef?: RefObject<PlaceholderInput | null>,
) {
  const [text, setText] = useState(phrases[0] ?? "");
  const phraseIdx = useRef(0);
  const charIdx = useRef(0);
  const deleting = useRef(false);
  const phrasesRef = useRef(phrases);
  const currentRef = useRef(phrases[0] ?? "");
  phrasesRef.current = phrases;

  useLayoutEffect(() => {
    const el = inputRef?.current;
    if (el) el.placeholder = currentRef.current;
  });

  useEffect(() => {
    const apply = (value: string) => {
      currentRef.current = value;
      const el = inputRef?.current;
      if (el) {
        el.placeholder = value;
        return;
      }
      setText(value);
    };

    const list = phrasesRef.current;
    if (!active || list.length === 0) {
      apply(list[0] ?? "");
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = (fn: () => void, ms: number) => {
      timer = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
    };

    const tick = () => {
      const current = phrasesRef.current;
      const phrase = current[phraseIdx.current] ?? "";
      if (!deleting.current) {
        charIdx.current = Math.min(charIdx.current + 1, phrase.length);
        apply(phrase.slice(0, charIdx.current));
        if (charIdx.current >= phrase.length) {
          schedule(() => {
            deleting.current = true;
            tick();
          }, 1800);
          return;
        }
        schedule(tick, 90);
        return;
      }

      charIdx.current = Math.max(charIdx.current - 1, 0);
      apply(phrase.slice(0, charIdx.current));
      if (charIdx.current <= 0) {
        deleting.current = false;
        phraseIdx.current = (phraseIdx.current + 1) % current.length;
        schedule(tick, 320);
        return;
      }
      schedule(tick, 45);
    };

    schedule(tick, 400);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [active, inputRef]);

  return text;
}
