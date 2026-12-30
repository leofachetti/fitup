export const fields = ["kcal", "proteina", "carbo", "gordura"] as const;
export type Values = Record<(typeof fields)[number], number>;
export type Goal = {
  plan?: import("./macros").Plan;
  start: string;
  values: Values;
};
export type Entry = {
  parts?: import("./food").Part[];
  time?: string;
  id: string;
  date: string;
  name: string;
  values: Values;
};
export function effective(goals: Goal[], date: string) {
  return goals.reduce<Goal | undefined>(
    (best, g) =>
      g.start <= date && (!best || best.start <= g.start) ? g : best,
    undefined,
  )?.values;
}
export function schedule(goals: Goal[], next: Goal, today: string) {
  if (next.start < today) throw new Error("Dia encerrado");
  return [...goals, next];
}
export function sum(entries: Entry[], date: string) {
  const total: Values = { kcal: 0, proteina: 0, carbo: 0, gordura: 0 };
  for (const entry of entries)
    if (entry.date === date)
      for (const f of fields) total[f] += entry.values[f];
  return total;
}
export function localDay(now: Date) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
