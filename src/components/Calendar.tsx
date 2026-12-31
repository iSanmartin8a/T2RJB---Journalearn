import { useState } from "react";
import { addDays, dateKey, monthWeeks, parseKey } from "@/utils/dates";
import type { Entries } from "@/utils/entries";
import type { Messages } from "@/utils/messages";

type Props = { today: string; selected: string; entries: Entries; lang: string; t: Messages; onSelect: (key: string) => void };

export default function Calendar({ today, selected, entries, lang, t, onSelect }: Props) {
  const [month, setMonth] = useState(() => parseKey(today));
  const [open, setOpen] = useState(false);
  const now = parseKey(today);
  const isThisMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const weeks = monthWeeks(month);
  // En el móvil, con el mes plegado, solo se ve la semana del día elegido.
  const visible = weeks.findIndex((week) => week.some((d) => dateKey(d) === selected));
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const full = new Intl.DateTimeFormat(lang, { dateStyle: "full" });
  const short = new Intl.DateTimeFormat(lang, { weekday: "narrow" });

  return (
    <div className={open ? "calendar open" : "calendar"}>
      <div className="month">
        <button type="button" className="icon" onClick={() => move(-1)} aria-label={t.prev}>
          <svg viewBox="0 0 12 12"><path d="M8 2 4 6l4 4" /></svg>
        </button>
        <h2 aria-live="polite">{new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }).format(month)}</h2>
        <button type="button" className="icon" onClick={() => move(1)} disabled={isThisMonth} aria-label={t.next}>
          <svg viewBox="0 0 12 12"><path d="m4 2 4 4-4 4" /></svg>
        </button>
      </div>
      <div className="week names" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => <span key={i}>{short.format(addDays(monday, i))}</span>)}
      </div>
      {weeks.map((week, i) => (
        <div key={dateKey(week[0])} className={i === Math.max(0, visible) ? "week current" : "week"}>
          {week.map((day) => {
            const key = dateKey(day);
            const written = key in entries;
            const name = [
              day.getMonth() === month.getMonth() ? "" : "out",
              written ? "written" : "",
              key === today ? "today" : "",
            ].join(" ");
            return (
              <button
                key={key}
                type="button"
                className={name}
                disabled={key !== today && !written}
                aria-pressed={key === selected}
                aria-label={full.format(day) + (written ? `, ${t.written}` : "")}
                onClick={() => onSelect(key)}
              >
                {day.getDate()}
              </button>
            );
          })}
        </div>
      ))}
      <button type="button" className="toggle" aria-expanded={open} onClick={() => { setOpen(!open); setMonth(parseKey(selected)); }}>
        {open ? t.hideMonth : t.showMonth}
      </button>
    </div>
  );
}
