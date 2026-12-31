import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Chunk } from "@/utils/diff";

/** Deja fuera de la marca los espacios de los extremos. */
function around(text: string, mark: (word: string) => ReactNode) {
  const word = text.trim();
  if (!word) return text;
  const start = text.indexOf(word);
  return [text.slice(0, start), mark(word), text.slice(start + word.length)];
}

/** Párrafo con las correcciones marcadas. Al tocar una se abre su explicación justo debajo. */
export default function Marked({ parts }: { parts: Chunk[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open === null) return;
    const close = (e: Event) => {
      const target = e.target as Element;
      const inside = box.current?.contains(target) && target.closest(".change, .why");
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !inside) setOpen(null);
    };
    const events = ["pointerdown", "keydown"] as const;
    events.forEach((name) => document.addEventListener(name, close));
    return () => events.forEach((name) => document.removeEventListener(name, close));
  }, [open]);

  useLayoutEffect(() => {
    if (open === null) return;
    const place = () => {
      const frame = box.current!.getBoundingClientRect();
      const word = Array.from(box.current!.querySelector('[aria-expanded="true"]')!.getClientRects()).at(-1)!;
      const left = Math.min(word.left - frame.left, frame.width - note.current!.offsetWidth);
      note.current!.style.left = `${Math.max(0, left)}px`;
      note.current!.style.top = `${word.bottom - frame.top + 6}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  const current = open === null ? null : parts[open];

  return (
    <div className="marked" ref={box}>
      <p>
        {parts.map((part, i) => {
          if ("text" in part) return part.text;
          const { del, ins, why } = part;
          // Un cambio que solo afecta a los espacios no se marca.
          if (!del.trim() && !ins.trim()) return ins;
          const marks = (
            <>
              {!ins && /^\s/.test(del) && " "}
              {del.trim() && <del>{del.trim()}</del>}
              {ins && around(ins, (word) => <ins key="ins">{word}</ins>)}
              {!ins && /\s$/.test(del) && " "}
            </>
          );
          if (!why) return <span key={i}>{marks}</span>;
          const toggle = () => setOpen(open === i ? null : i);
          return (
            <span
              key={i}
              className="change"
              role="button"
              tabIndex={0}
              aria-expanded={open === i}
              onClick={toggle}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                toggle();
              }}
            >
              {marks}
            </span>
          );
        })}
      </p>
      <div aria-live="polite">
        {current && "why" in current && <div className="why" ref={note}>{current.why}</div>}
      </div>
    </div>
  );
}
