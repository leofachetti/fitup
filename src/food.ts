import { fields, type Values } from "./domain";
export type Part = {
  name: string;
  amount: number;
  unit: string;
  source: string;
  values: Values;
};
export type Recipe = {
  id: string;
  name: string;
  portions: number;
  parts: Part[];
};
type Food = {
  name: string;
  aliases: string[];
  source: string;
  per100: number[];
  piece?: number;
};
export const foods: Food[] = [
  {
    name: "Peito de frango assado sem pele",
    aliases: [
      "frango",
      "frango assado",
      "peito de frango",
      "peito de frango assado",
    ],
    source: "USDA SR27 · 05064",
    per100: [165, 31.02, 0, 3.57],
  },
  {
    name: "Arroz integral cozido",
    aliases: ["arroz integral"],
    source: "USDA SR28 · 20037",
    per100: [123, 2.74, 25.58, 0.97],
  },
  {
    name: "Aveia crua",
    aliases: ["aveia"],
    source: "USDA SR28 · 20038",
    per100: [389, 16.89, 66.27, 6.9],
  },
  {
    name: "Ovo cozido",
    aliases: ["ovo", "ovos", "ovos cozidos"],
    source: "USDA SR28 · 01129",
    per100: [155, 12.58, 1.12, 10.61],
    piece: 50,
  },
  {
    name: "Banana crua",
    aliases: ["banana", "bananas"],
    source: "USDA SR28 · 09040",
    per100: [89, 1.09, 22.84, 0.33],
    piece: 118,
  },
];
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ");
export function totals(parts: Part[]) {
  return Object.fromEntries(
    fields.map((f) => [f, parts.reduce((a, p) => a + p.values[f], 0)]),
  ) as Values;
}
export function portion(r: Recipe, n: number): Part {
  const v = totals(r.parts);
  for (const f of fields) v[f] = (v[f] * n) / r.portions;
  return {
    name: r.name,
    source: "Receita · " + r.id,
    amount: n,
    unit: "porção",
    values: v,
  };
}
const words: Record<string, number> = {
  um: 1,
  uma: 1,
  meia: 0.5,
  meio: 0.5,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  quinze: 15,
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
  cem: 100,
  cento: 100,
  duzentos: 200,
  duzentas: 200,
  trezentos: 300,
  quatrocentos: 400,
  quinhentos: 500,
};
const byFood = (name: string) =>
  foods.find((f) => normalize(f.name) === name || f.aliases.includes(name));
export const recipeKey = (s: string) =>
  normalize(s).replace(/^a minha |^minha /, "");
export function latest(recipes: Recipe[]) {
  return [...new Map(recipes.map((r) => [recipeKey(r.name), r])).values()];
}
export const validName = (s: string) =>
  !!recipeKey(s) &&
  !byFood(recipeKey(s)) &&
  !/(^\d|\s(e|mais|com)\s|[,+;.!])/.test(recipeKey(s)) &&
  !Object.hasOwn(words, recipeKey(s).split(" ")[0]);
export function parse(text: string, recipes: Recipe[]) {
  const input = normalize(text.trim().replace(/\n+/g, " mais "))
    .replace(
      /^(?:eu )?(?:comi|ingeri|estou comendo|to comendo|registrar|corrigir) /,
      "",
    )
    .replace(/[.!]$/, "");
  const parts: Part[] = [],
    unknown: string[] = [];
  const clean = input.replace(
    /\b(cento|duzentos|trezentos|quatrocentos|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa) e (\w+)\b/g,
    (s, a, b) =>
      Object.hasOwn(words, b) && words[b] < words[a]
        ? String(words[a] + words[b])
        : s,
  );
  for (const raw of clean.split(
    /\s+(?:e|mais|com)\s+|\s*[+;\n]\s*|,(?!\d)\s*/,
  )) {
    const line = raw.replace(/^a minha |^minha /, "");
    const m = line.match(
      /^(\d+(?:[.,]\d+)?|[a-z]+)\s*(kg|gramas?|g|unidades?|porcao|porcoes)?(?: de)? (.+)$/,
    );
    const n = m
      ? Object.hasOwn(words, m[1])
        ? words[m[1]]
        : Number(m[1].replace(",", "."))
      : NaN;
    const hasQty = Number.isFinite(n);
    const name = hasQty ? m![3].replace(/^minha /, "") : line;
    const unit = hasQty ? (m![2] ?? "") : "";
    const r = latest(recipes).find((r) => recipeKey(r.name) === name);
    if (r && (!hasQty || n > 0) && (!unit || unit.startsWith("por"))) {
      parts.push(portion(r, hasQty ? n : 1));
      continue;
    }
    const food = byFood(name);
    const grams = unit.startsWith("g")
      ? n
      : unit === "kg"
        ? n * 1000
        : (!unit || unit.startsWith("unidade")) && food?.piece
          ? n * food.piece
          : 0;
    if (!food || !(grams > 0)) {
      unknown.push(raw || "Quantidade e alimento");
      continue;
    }
    const [kcal, proteina, carbo, gordura] = food.per100.map(
      (v) => (v * grams) / 100,
    );
    parts.push({
      name: food.name,
      source: food.source,
      amount: grams,
      unit: "g",
      values: { kcal, proteina, carbo, gordura },
    });
  }
  return { parts, unknown };
}
