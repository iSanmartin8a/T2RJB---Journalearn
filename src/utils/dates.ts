const pad = (n: number) => String(n).padStart(2, "0");

/** Fecha local como AAAA-MM-DD. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Días seguidos hasta hoy, o hasta ayer si hoy aún no se ha escrito. */
export function streak(days: { has(key: string): boolean }, today: Date) {
  let day = days.has(dateKey(today)) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(dateKey(day))) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** Semanas completas, de lunes a domingo, que tocan el mes. */
export function monthWeeks(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  let day = addDays(first, -((first.getDay() + 6) % 7));
  const weeks: Date[][] = [];
  do {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
    day = addDays(day, 7);
  } while (day.getMonth() === first.getMonth());
  return weeks;
}
