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
import { catalog } from "./catalog";
export type Label = Values & {
  id: string;
  name: string;
  amount: number;
  unit: "g" | "ml";
};
export type Food = {
  base?: number;
  unit?: "g" | "ml";
  name: string;
  aliases: string[];
  source: string;
  numbers: number[];
  piece?: number;
  slice?: number;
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
    numbers: [165, 31.02, 0, 3.57],
  },
  {
    name: "Arroz integral cozido",
    aliases: ["arroz integral"],
    source: "USDA SR28 · 20037",
    numbers: [123, 2.74, 25.58, 0.97],
  },
  {
    name: "Aveia crua",
    aliases: ["aveia"],
    source: "USDA SR28 · 20038",
    numbers: [389, 16.89, 66.27, 6.9],
  },
  {
    name: "Ovo cozido",
    aliases: ["ovo", "ovos", "ovos cozidos"],
    source: "USDA SR28 · 01129",
    numbers: [155, 12.58, 1.12, 10.61],
    piece: 50,
  },
  {
    name: "Banana crua",
    aliases: ["banana", "bananas"],
    source: "USDA SR28 · 09040",
    numbers: [89, 1.09, 22.84, 0.33],
    piece: 118,
  },
  {
    name: "Pão francês",
    aliases: ["pães franceses", "pão de sal", "pães de sal"],
    source: "TACO 4 · 53",
    numbers: [299.81015, 7.95357, 58.64643, 3.10333],
    piece: 50,
  },
  ...catalog,
  {
    name: "Heineken 0.0",
    aliases: [
      "heineken zero",
      "cerveja heineken zero",
      "heineken 0,0",
      "cerveja heineken 0.0",
      "heineken sem alcool",
    ],
    unit: "ml",
    numbers: [21, 0.4, 4.8, 0],
    source: "Heineken Brasil · 0.0",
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
  foods.find(
    (f) =>
      normalize(f.name) === name ||
      f.aliases.some((a) => normalize(a) === name),
  );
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
export function labelFoods(labels: Label[]): Food[] {
  return [...new Map(labels.map((l) => [recipeKey(l.name), l])).values()]
    .reverse()
    .map((l) => ({
      name: l.name,
      aliases: [recipeKey(l.name)],
      source: "Rótulo · " + l.id,
      base: l.amount,
      unit: l.unit,
      numbers: fields.map((k) => l[k]),
    }));
}
export function serving(food: Food, amount: number): Part {
  const [kcal, proteina, carbo, gordura] = food.numbers.map(
    (v) => (v * amount) / (food.base ?? 100),
  );
  return {
    name: food.name,
    source: food.source,
    amount,
    unit: food.unit ?? "g",
    values: { kcal, proteina, carbo, gordura },
  };
}
export function readQuantity(line: string) {
  const m = line.match(
    /^(\d+(?:[.,]\d+)?|[a-z]+)\s*(kg|ml|mililitros?|litros?|l|gramas?|g|unidades?|porcao|porcoes)?(?: de)? (.+)$/,
  );
  const n = m
    ? Object.hasOwn(words, m[1])
      ? words[m[1]]
      : Number(m[1].replace(",", "."))
    : NaN;
  const hasQty = Number.isFinite(n);
  const name = hasQty ? m![3].replace(/^minha /, "") : line;
  const unit = hasQty ? (m![2] ?? "") : "";
  return { n, hasQty, name, unit };
}
export function parse(text: string, recipes: Recipe[], labels: Label[] = []) {
  const personal = labelFoods(labels);
  const input = normalize(text.trim().replace(/\n+/g, " mais "))
    .replace(
      /^(?:eu )?(?:comi|ingeri|estou comendo|to comendo|registrar|corrigir) /,
      "",
    )
    .replace(/^(?:no cafe da manha|no almoco|no jantar|no lanche)[,:]? +/, "")
    .replace(/[.!]$/, "");
  const queries: import("./search").Query[] = [];
  let precise = true;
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
    let line = raw.replace(/^a minha |^minha /, "");
    const can = line.match(
      /^(?:(?:eu )?(?:tomei|bebi) )?(uma|duas|um|dois|\d+) (?:latinhas?|latas?|garrafas?|garrafinhas?|copos?) de (.+?) de (\d+(?:[.,]\d+)?) ?(ml|mililitros?|litros?|l)( zero)?$/,
    );
    if (can) {
      const count = words[can[1]] ?? Number(can[1]);
      const volume =
        Number(can[3].replace(",", ".")) * (can[4].startsWith("l") ? 1000 : 1);
      line =
        String(Number((count * volume).toFixed(6))) +
        " ml de " +
        can[2] +
        (can[5] ?? "");
      precise = false;
    }
    const { n, hasQty, name, unit } = readQuantity(line);
    if (!hasQty || !unit || unit.startsWith("unidade")) precise = false;
    const r = latest(recipes).find((r) => recipeKey(r.name) === name);
    if (r && (!hasQty || n > 0) && (!unit || unit.startsWith("por"))) {
      parts.push(portion(r, hasQty ? n : 1));
      continue;
    }
    const product = personal.find((f) => recipeKey(f.name) === name);
    if (product) {
      const amount = !hasQty
        ? product.base!
        : unit.startsWith("por")
          ? n * product.base!
          : product.unit === "ml"
            ? unit === "ml" || unit.startsWith("mililitro")
              ? n
              : unit.startsWith("l")
                ? n * 1000
                : 0
            : unit.startsWith("g")
              ? n
              : unit === "kg"
                ? n * 1000
                : 0;
      if (amount > 0) parts.push(serving(product, amount));
      else unknown.push(raw);
      continue;
    }
    const food = byFood(name);
    if (food?.unit === "ml") {
      const amount =
        unit === "ml" || unit.startsWith("mililitro")
          ? n
          : unit.startsWith("l")
            ? n * 1000
            : 0;
      if (amount > 0) parts.push(serving(food, amount));
      else unknown.push(raw);
      precise = false;
      continue;
    }
    const slice = name.match(/^fatias? de (.+)$/);
    if (slice && n > 0 && (!unit || unit.startsWith("unidade"))) {
      const cheese = byFood(slice[1]);
      const custom = personal.find((f) => recipeKey(f.name) === slice[1]);
      if (cheese?.slice && (!custom || custom.unit === "g")) {
        const part = serving(custom ?? cheese, n * cheese.slice);
        part.source += " · peso estimado (" + cheese.slice + " g por fatia)";
        parts.push(part);
        precise = false;
        continue;
      }
    }
    const grams = unit.startsWith("g")
      ? n
      : unit === "kg"
        ? n * 1000
        : (!unit || unit.startsWith("unidade")) && food?.piece
          ? n * food.piece
          : 0;
    if (
      !food &&
      hasQty &&
      n > 0 &&
      !latest(recipes).some((r) => recipeKey(r.name) === name)
    ) {
      const ml =
        unit === "ml" || unit.startsWith("mililitro")
          ? n
          : unit.startsWith("l")
            ? n * 1000
            : 0;
      if ((grams || ml) > 0 && (grams || ml) <= 99999)
        queries.push({
          raw,
          name,
          amount: grams || ml,
          unit: grams ? "g" : "ml",
        });
    }
    if (food && normalize(food.name) !== name) precise = false;
    if (!food || !(grams > 0)) {
      unknown.push(raw || "Quantidade e alimento");
      continue;
    }
    const part = serving(food, grams);
    if ((!unit || unit.startsWith("unidade")) && food.piece)
      part.source += " · peso estimado (" + food.piece + " g por unidade)";
    parts.push(part);
  }
  return { parts, unknown, queries, precise };
}
