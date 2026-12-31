import { Fragment, useMemo, useState } from "react";
import { diff, type Part } from "@/utils/diff";
import type { Entry } from "@/utils/entries";
import type { Messages } from "@/utils/messages";
import { paragraphsOf } from "@/utils/text";

const VIEWS = ["marked", "clean", "original"] as const;

const Marked = ({ parts }: { parts: Part[] }) =>
  parts.map(({ kind, text }, i) => {
    const Tag = kind === "del" ? "del" : "ins";
    const word = text.trim();
    if (kind === "same" || !word) return kind === "del" ? null : text;
    // Los espacios de los extremos quedan fuera de la marca.
    const start = text.indexOf(word);
    return (
      <Fragment key={i}>
        {text.slice(0, start)}
        <Tag>{word}</Tag>
        {text.slice(start + word.length)}
      </Fragment>
    );
  });

export default function Review({ entry, title, t }: { entry: Entry; title: string; t: Messages }) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("marked");
  const { text, correction } = entry;

  const rows = useMemo(() => {
    const before = paragraphsOf(text);
    if (!correction) return before.map((original) => ({ original, corrected: original, tip: "", parts: [] as Part[] }));
    const { paragraphs } = correction;
    // Si la corrección ha juntado o partido párrafos, se compara el texto entero.
    if (before.length === paragraphs.length)
      return paragraphs.map((p, i) => ({ original: before[i], corrected: p.corrected, tip: p.tip, parts: diff(before[i], p.corrected) }));
    const original = before.join("\n");
    const corrected = paragraphs.map((p) => p.corrected).join("\n");
    const tip = paragraphs.map((p) => p.tip).filter(Boolean).join("\n");
    return [{ original, corrected, tip, parts: diff(original, corrected) }];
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
        </>
      ) : (
        <p className="feedback">{t.notCorrected}</p>
      )}
      {rows.map((row, i) => (
        <div className="row" key={i}>
          <p>{view === "original" || !correction ? row.original : view === "clean" ? row.corrected : <Marked parts={row.parts} />}</p>
          {row.tip && view !== "original" && <aside>{row.tip}</aside>}
        </div>
      ))}
    </article>
  );
}
