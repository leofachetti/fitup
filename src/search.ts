import { normalize, serving, type Food } from "./food";
export type Row = [number, string, number, number, number, number];
const tokens = (s: string) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((t) => t && !["de", "da", "do", "em"].includes(t));
export function brazilian(rows: Row[], name: string) {
  const query = tokens(name);
  if (!query.length) return [];
  const matches = rows.filter(([, title]) => {
    const words = tokens(title);
    return query.every((t) => words.includes(t));
  });
  return matches
    .sort((a, b) => tokens(a[1]).length - tokens(b[1]).length)
    .map(([id, title, ...numbers]) => ({
      name: title,
      source: "TACO 4 · " + id,
      aliases: [],
      numbers,
    }));
}
export function exact(food: Food, query: string) {
  return tokens(food.name).join(" ") === tokens(query).join(" ");
}
export function safeName(name: string) {
  return (
    name.length <= 60 &&
    /^[a-z]{2,}(?:[ -][a-z]{1,24}){0,4}$/.test(name) &&
    !/(^| )(eu|meu|minha|nome|cpf|email|telefone|rua|avenida|casa|ontem|hoje|comi|ingeri|tomei|estou|nao|sem|mais|menos|depois|antes|agora|as|no|na|para|por|me|ele|ela|sou|gramas?|kg|ml|g|mg|remedio|medicamento)( |$)/.test(
      name,
    )
  );
}
export type Query = {
  raw: string;
  name: string;
  amount: number;
  unit: "g" | "ml";
};
export type Match = {
  query: Query;
  choices: Food[];
  selected?: Food;
  error?: boolean;
};
export async function lookup(
  query: Query,
  rows: Row[],
  remote?: (name: string) => Promise<Food[]>,
): Promise<Match> {
  const local = query.unit === "g" ? brazilian(rows, query.name) : [];
  if (local.length)
    return {
      query,
      choices: local,
      selected:
        local.length === 1 && exact(local[0], query.name)
          ? local[0]
          : undefined,
    };
  if (remote && safeName(query.name)) {
    try {
      return {
        query,
        choices: (await remote(query.name)).filter(
          (f) => f.unit === query.unit,
        ),
      };
    } catch {
      return { query, choices: [], error: true };
    }
  }
  return { query, choices: [] };
}
export function resolved(matches: Match[]) {
  return matches.flatMap((m) =>
    m.selected ? [serving(m.selected, m.query.amount)] : [],
  );
}
