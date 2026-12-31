export type Part = { kind: "same" | "del" | "ins"; text: string };

// Palabras con sus apóstrofos y guiones; en chino, japonés y tailandés, carácter a carácter.
const TOKENS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]|[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*|\s+|[^\s]/gu;
const split = (text: string) => text.match(TOKENS) ?? [];

function push(parts: Part[], kind: Part["kind"], text: string) {
  if (!text) return;
  const last = parts.at(-1);
  if (last?.kind === kind) last.text += text;
  else parts.push({ kind, text });
}

/** Compara el texto original con el corregido, palabra a palabra. */
export function diff(before: string, after: string): Part[] {
  const a = split(before);
  const b = split(after);
  const w = b.length + 1;
  const lcs = new Uint16Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i * w + j] = a[i] === b[j] ? lcs[(i + 1) * w + j + 1] + 1 : Math.max(lcs[(i + 1) * w + j], lcs[i * w + j + 1]);

  const parts: Part[] = [];
  let del = "";
  let ins = "";
  const flush = () => {
    push(parts, "del", del);
    push(parts, "ins", ins);
    del = ins = "";
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      const changed = (i + 1 < a.length || j + 1 < b.length) && a[i + 1] !== b[j + 1];
      // Un espacio suelto entre dos cambios se une a ellos: se lee «frase tachada, frase nueva».
      if (del && ins && changed && /^\s+$/.test(a[i])) {
        del += a[i];
        ins += b[j];
      } else {
        flush();
        push(parts, "same", a[i]);
      }
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && lcs[(i + 1) * w + j] >= lcs[i * w + j + 1])) del += a[i++];
    else ins += b[j++];
  }
  flush();
  return parts;
}

export type Chunk = { text: string } | { del: string; ins: string; why: string };

/** Agrupa lo tachado con su corrección y le asigna la explicación que cae en el mismo sitio del texto. */
export function explain(before: string, after: string, changes: { before: string; after: string; why: string }[] = []): Chunk[] {
  let a = 0;
  let b = 0;
  const places = changes.map((change) => {
    const find = (text: string, part: string, from: number) => {
      if (!part) return [-1, -1];
      const start = text.indexOf(part, from) >= 0 ? text.indexOf(part, from) : text.indexOf(part);
      return [start, start < 0 ? -1 : start + part.length];
    };
    const old = find(before, change.before, a);
    const now = find(after, change.after, b);
    if (old[1] > a) a = old[1];
    if (now[1] > b) b = now[1];
    return { why: change.why, old, now };
  });
  const touches = ([start, end]: number[], from: number, text: string) => text.trim() !== "" && start < from + text.length && end > from;

  const chunks: Chunk[] = [];
  const parts = diff(before, after);
  let old = 0;
  let now = 0;
  for (let i = 0; i < parts.length; i++) {
    const { kind, text } = parts[i];
    if (kind === "same") {
      chunks.push({ text });
      old += text.length;
      now += text.length;
      continue;
    }
    const del = kind === "del" ? text : "";
    const ins = kind === "ins" ? text : parts[i + 1]?.kind === "ins" ? parts[++i].text : "";
    const reasons = places.filter((p) => touches(p.old, old, del) || touches(p.now, now, ins)).map((p) => p.why);
    chunks.push({ del, ins, why: [...new Set(reasons)].join(" ") });
    old += del.length;
    now += ins.length;
  }
  return chunks;
}
