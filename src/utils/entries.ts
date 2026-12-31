import { paragraphsOf } from "./text";

export type Change = { before: string; after: string; why: string };

export type Correction = {
  language: string;
  score: number;
  paragraphs: { corrected: string; tip: string; changes?: Change[] }[];
  feedback: string;
};

export type Entry = { date: string; text: string; correction: Correction | null };
export type Entries = Record<string, Entry>;

type OldResult = {
  score?: number;
  language?: string;
  corrected_html?: string;
  corrected_markdown?: string;
  paragraph_feedback?: string[];
  overall_feedback?: string;
  summary?: string;
  __raw?: unknown;
};

/** Saca el texto corregido del HTML de las versiones anteriores, sin lo tachado. */
function textFromHtml(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  body.querySelectorAll("script, style, s, del, strike").forEach((el) => el.remove());
  body.querySelectorAll<HTMLElement>("[style*='line-through']").forEach((el) => el.remove());
  body.querySelectorAll("br").forEach((el) => el.replaceWith("\n"));
  body.querySelectorAll("p, div, li").forEach((el) => el.append("\n"));
  return (body.textContent ?? "").replace(/[ \t]{2,}/g, " ").replace(/ +([.,;:!?])/g, "$1");
}

function readResult(result: OldResult): Correction | null {
  // Antes, un fallo del servicio se guardaba como una entrada corregida con un 0.
  if ("__raw" in result || result.language === "unknown") return null;
  const corrected = result.corrected_html
    ? textFromHtml(result.corrected_html)
    : result.corrected_markdown?.replace(/~~[^~]*~~/g, "").replace(/\*\*/g, "");
  if (!corrected?.trim()) return null;
  return {
    language: result.language ?? "",
    score: Number(result.score) || 0,
    paragraphs: paragraphsOf(corrected).map((text, i) => ({ corrected: text, tip: result.paragraph_feedback?.[i] ?? "" })),
    feedback: result.overall_feedback ?? result.summary ?? "",
  };
}

/** Lee las entradas guardadas, también las de versiones anteriores. */
export function readEntries(raw: Record<string, Partial<Entry> & { result?: OldResult }> | undefined): Entries {
  const entries: Entries = {};
  for (const [key, value] of Object.entries(raw ?? {})) {
    if (!value) continue;
    const date = value.date ?? key;
    entries[date] = {
      date,
      text: value.text ?? "",
      correction: value.correction ?? (value.result ? readResult(value.result) : null),
    };
  }
  return entries;
}
