import { useState } from "react";
import { BASE } from "@/utils/base";
import type { Correction } from "@/utils/entries";
import { fill, type Messages } from "@/utils/messages";
import { MAX_CHARS, MIN_CHARS } from "@/utils/text";
import Dictation from "./Dictation";

type Props = {
  text: string;
  lang: string;
  t: Messages;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onText: (text: string) => void;
  onCorrection: (text: string, correction: Correction) => Promise<void>;
};

export default function Editor({ text, lang, t, busy, setBusy, onText, onCorrection }: Props) {
  const [error, setError] = useState("");
  const missing = MIN_CHARS - text.length;
  const extra = text.length - MAX_CHARS;
  const ready = missing <= 0 && extra <= 0;

  async function submit() {
    if (!ready || busy) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`${BASE}/api/check_journal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(String(res.status));
      await onCorrection(text, await res.json());
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label htmlFor="entry">{t.greeting}</label>
      <textarea
        id="entry"
        value={text}
        placeholder={t.placeholder}
        readOnly={busy}
        aria-describedby="count"
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submit();
        }}
      />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="bar">
        <progress max={MIN_CHARS} value={Math.min(text.length, MIN_CHARS)} aria-hidden="true" />
        <p id="count">{extra > 0 ? fill(t.tooLong, extra) : missing > 0 ? fill(t.missing, missing) : t.ready}</p>
        <Dictation text={text} lang={lang} disabled={busy} t={t} onText={onText} onError={setError} />
        <button className="primary" disabled={!ready || busy}>{busy ? t.sending : t.submit}</button>
      </div>
    </form>
  );
}
