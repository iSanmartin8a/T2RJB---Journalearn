"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BASE } from "@/utils/base";
import { dateKey, parseKey, streak } from "@/utils/dates";
import { readEntries, type Correction, type Entries } from "@/utils/entries";
import { detect, isLang, type Lang } from "@/utils/language";
import { fill, MESSAGES, type Messages } from "@/utils/messages";
import { storage } from "@/utils/storage";
import { LANG_KEY, THEMES, THEME_KEY } from "@/utils/theme";
import Calendar from "./Calendar";
import Cat from "./Cat";
import Editor from "./Editor";
import Review from "./Review";

const DRAFT = "journal-text";
const ENTRIES = "journal-entries";

type RawEntries = Parameters<typeof readEntries>[0];

export default function Journal() {
  const [today, setToday] = useState("");
  const [selected, setSelected] = useState("");
  const [entries, setEntries] = useState<Entries>({});
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState("");
  const [ui, setUi] = useState<{ lang: Lang; t: Messages }>({ lang: "en", t: MESSAGES.en! });
  const { lang, t } = ui;
  const wanted = useRef<Lang>("en");
  const draft = useRef<{ text: string; timer: number } | null>(null);

  const speak = useCallback(async (next: Lang) => {
    if (wanted.current === next) return;
    wanted.current = next;
    try {
      let messages = MESSAGES[next];
      if (!messages) {
        const res = await fetch(`${BASE}/api/ui/${next}`);
        if (!res.ok) throw new Error(String(res.status));
        messages = { ...MESSAGES.en!, ...((await res.json()) as Messages) };
      }
      if (wanted.current !== next) return;
      setUi({ lang: next, t: messages });
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // Se queda en el idioma anterior: la aplicación sigue funcionando.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.tab;
  }, [lang, t]);

  /* Recuperar lo guardado */
  useEffect(() => {
    (async () => {
      const now = dateKey(new Date());
      const [savedText, raw] = await Promise.all([
        storage.get<string>(DRAFT),
        storage.get<RawEntries>(ENTRIES),
      ]).catch(() => [undefined, undefined] as const);
      const saved = readEntries(raw);
      // Un día que se quedó sin corregir por un fallo se puede volver a enviar.
      const start = savedText || (saved[now] && !saved[now].correction ? saved[now].text : "");
      const known = localStorage.getItem(LANG_KEY);
      const browser = navigator.language.slice(0, 2);
      const first = detect(start) ?? (isLang(known) ? known : isLang(browser) && MESSAGES[browser] ? browser : null);
      if (first) speak(first);
      setText(start);
      setEntries(saved);
      setToday(now);
      setSelected(now);
      setTheme(document.documentElement.dataset.theme ?? "");
    })();
  }, [speak]);

  /* Al volver a la pestaña puede ser otro día */
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      const now = dateKey(new Date());
      setToday((before) => {
        if (before && before !== now) setSelected((day) => (day === before ? now : day));
        return before ? now : before;
      });
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const saveDraft = useCallback(() => {
    if (!draft.current) return;
    clearTimeout(draft.current.timer);
    storage.set(DRAFT, draft.current.text).catch(() => {});
    draft.current = null;
  }, []);

  useEffect(() => {
    window.addEventListener("pagehide", saveDraft);
    return () => window.removeEventListener("pagehide", saveDraft);
  }, [saveDraft]);

  const write = useCallback(
    (next: string) => {
      setText(next);
      if (draft.current) clearTimeout(draft.current.timer);
      const timer = window.setTimeout(() => {
        saveDraft();
        const found = detect(next);
        if (found) speak(found);
      }, 400);
      draft.current = { text: next, timer };
    },
    [saveDraft, speak],
  );

  async function keep(written: string, correction: Correction) {
    const day = dateKey(new Date());
    const entry = { date: day, text: written, correction };
    setEntries((all) => ({ ...all, [day]: entry }));
    setToday(day);
    setSelected(day);
    const raw = (await storage.get<Record<string, unknown>>(ENTRIES)) ?? {};
    await storage.set(ENTRIES, { ...raw, [day]: entry });
    if (draft.current) clearTimeout(draft.current.timer);
    draft.current = { text: "", timer: 0 };
    saveDraft();
    setText("");
  }

  function paint(next: string) {
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
    setTheme(next);
  }

  const days = today ? streak({ has: (key) => key in entries }, parseKey(today)) : 0;
  const entry = entries[selected];
  const reading = entry && (selected !== today || entry.correction);
  const title = selected && new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(parseKey(selected));

  return (
    <div className="app">
      <header className="brand">
        <p className="name" title={t.about}>journalearn</p>
        <p className="streak">{days > 0 && (days === 1 ? t.streakOne : fill(t.streak, days))}</p>
      </header>

      <nav className="days">
        {today && <Calendar today={today} selected={selected} entries={entries} lang={lang} t={t} onSelect={setSelected} />}
      </nav>

      <main>
        <Cat busy={busy} />
        <div className="sheet" aria-busy={busy}>
          {reading ? (
            <Review key={selected} entry={entry} title={title} t={t} />
          ) : (
            <Editor text={text} lang={lang} t={t} busy={busy} setBusy={setBusy} onText={write} onCorrection={keep} />
          )}
        </div>
      </main>

      <footer>
        <fieldset className="themes">
          <legend className="hidden">{t.theme}</legend>
          {THEMES.map((name) => (
            <label key={name} data-theme={name} title={name}>
              <input type="radio" name="theme" checked={theme === name} onChange={() => paint(name)} aria-label={name} />
            </label>
          ))}
        </fieldset>
        <a href="https://sanmartin8a.dev/">
          @sanmartin8a
          <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4 3h5v5" /></svg>
        </a>
      </footer>
    </div>
  );
}
