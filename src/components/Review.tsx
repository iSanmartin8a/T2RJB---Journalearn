import { useMemo, useState } from "react";
import { explain, type Chunk } from "@/utils/diff";
import type { Entry } from "@/utils/entries";
import type { Messages } from "@/utils/messages";
import { paragraphsOf } from "@/utils/text";
import Marked from "./Marked";

const VIEWS = ["marked", "clean", "original"] as const;

export default function Review({ entry, title, t }: { entry: Entry; title: string; t: Messages }) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("marked");
  const { text, correction } = entry;

  const rows = useMemo(() => {
    const before = paragraphsOf(text);
    if (!correction) return before.map((original) => ({ original, corrected: original, tip: "", parts: [] as Chunk[] }));
    const { paragraphs } = correction;
    // Si la corrección ha juntado o partido párrafos, se compara el texto entero.
    if (before.length === paragraphs.length)
      return paragraphs.map((p, i) => ({ original: before[i], corrected: p.corrected, tip: p.tip, parts: explain(before[i], p.corrected, p.changes) }));
    const original = before.join("\n");
    const corrected = paragraphs.map((p) => p.corrected).join("\n");
    const tip = paragraphs.map((p) => p.tip).filter(Boolean).join("\n");
    return [{ original, corrected, tip, parts: explain(original, corrected, paragraphs.flatMap((p) => p.changes ?? [])) }];
  }, [text, correction]);

  return (
    <article className="review">
      <header>
        <h1>{title}</h1>
        {correction && (
          <p className="score">
            <span className="hidden">{t.score}: </span>
            <strong>{correction.score}</strong>/10 <span>{correction.language}</span>
          </p>
        )}
      </header>
      {correction ? (
        <>
          {correction.feedback && <p className="feedback">{correction.feedback}</p>}
          <fieldset className="views">
            {VIEWS.map((v) => (
              <label key={v}>
                <input type="radio" name="view" checked={view === v} onChange={() => setView(v)} />
                <span>{t[v]}</span>
              </label>
            ))}
          </fieldset>
          {view === "marked" && rows.some((row) => row.parts.some((part) => "why" in part && part.why)) && <p className="hint">{t.hint}</p>}
        </>
      ) : (
        <p className="feedback">{t.notCorrected}</p>
      )}
      {rows.map((row, i) => (
        <div className="row" key={i}>
          {view === "marked" && correction ? (
            <Marked parts={row.parts} />
          ) : (
            <p>{view === "clean" ? row.corrected : row.original}</p>
          )}
          {row.tip && view !== "original" && <aside>{row.tip}</aside>}
        </div>
      ))}
    </article>
  );
}
