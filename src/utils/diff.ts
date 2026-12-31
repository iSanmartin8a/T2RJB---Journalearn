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
