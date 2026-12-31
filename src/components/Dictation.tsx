import { useEffect, useRef, useState } from "react";
import type { Messages } from "@/utils/messages";

type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
};

type Props = { text: string; lang: string; disabled: boolean; t: Messages; onText: (text: string) => void; onError: (message: string) => void };

export default function Dictation({ text, lang, disabled, t, onText, onError }: Props) {
  const [on, setOn] = useState(false);
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => () => recognition.current?.abort(), []);
  useEffect(() => {
    if (disabled) recognition.current?.abort();
  }, [disabled]);

  function start() {
    onError("");
    const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
    const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Speech) return onError(t.micUnsupported);

    const before = text && !/\s$/.test(text) ? `${text} ` : text;
    const r = new Speech();
    r.continuous = true;
    r.interimResults = true;
    r.lang = lang;
    r.onresult = ({ results }) => {
      const said = Array.from(results, (result) => result[0].transcript.trim()).filter(Boolean);
      onText(before + said.join(" "));
    };
    r.onerror = ({ error }) => {
      if (error !== "aborted") onError(error === "not-allowed" ? t.micDenied : t.micError);
    };
    r.onend = () => {
      recognition.current = null;
      setOn(false);
    };
    recognition.current = r;
    r.start();
    setOn(true);
  }

  return (
    <button
      type="button"
      className={on ? "mic on" : "mic"}
      disabled={disabled}
      onClick={() => (on ? recognition.current?.stop() : start())}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {on ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />}
      </svg>
      {on ? t.stop : t.dictate}
    </button>
  );
}
