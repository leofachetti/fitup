import { fields, type Entry, type Values } from "./domain";

export function normalized(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}
export function repeatCommand(text: string) {
  return /^(repetir|repita|repetir pra mim) (a )?ultima refeicao[.!?]?$/.test(
    normalized(text),
  );
}
const nutrients = (v: Values) => fields.map((k) => v[k]);
export function mealHistory(entries: Entry[], date: string) {
  const groups = new Map<string, { entry: Entry; count: number }>();
  for (const entry of entries
    .filter((e) => e.date <= date)
    .reverse()
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.time ?? "").localeCompare(a.time ?? ""),
    )) {
    const key = JSON.stringify([
      entry.name,
      nutrients(entry.values),
      entry.parts?.map((p) => [
        p.name,
        p.source,
        p.amount,
        p.unit,
        nutrients(p.values),
      ]),
    ]);
    const found = groups.get(key);
    if (found) found.count++;
    else groups.set(key, { entry, count: 1 });
  }
  return [...groups.values()];
}
export function copyMeal(
  entry: Entry,
  id: string,
  date: string,
  time: string,
): Entry {
  return { ...structuredClone(entry), id, date, time };
}
