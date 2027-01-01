import { expect, it } from "vitest";
import { parse, totals } from "./food";
it("mantém itens desconhecidos para revisão", () => {
  const { parts, unknown } = parse(
    "Comi cem gramas de frango mais duzentos gramas de arroz integral e salada",
    [],
  );
  expect(unknown).toEqual(["salada"]);
  expect(totals(parts).kcal).toBe(411);
  expect(parse("100g de frango + 200 g arroz integral", []).parts).toEqual(
    parts,
  );
});
it("calcula frações da versão mais recente", () => {
  const r = {
    name: "Café especial",
    portions: 2,
    id: "1",
    parts: parse("dois ovos", []).parts,
  };
  const next = { ...r, id: "2", parts: parse("100,5 g de aveia", []).parts };
  const result = parse("meia porção de café especial", [r, next]);
  expect(result.parts[0].values.kcal).toBeCloseTo((389 * 1.005) / 4);
  expect(result.parts[0].source).toContain("2");
});
it("reconhece o nome com ou sem minha e quebra de linha", () => {
  const r = {
    name: "Minha vitamina",
    id: "r",
    portions: 1,
    parts: parse("uma banana\n30 g de aveia", []).parts,
  };
  expect(r.parts).toHaveLength(2);
  expect(parse("minha vitamina", [r]).parts[0].values).toEqual(totals(r.parts));
});

import { foods, type Label } from "./food";
const juice: Label = {
  id: "juice",
  name: "Suco da casa",
  amount: 200,
  unit: "ml",
  kcal: 90,
  proteina: 1,
  carbo: 21,
  gordura: 0,
};
it("reconhece todos os nomes do catálogo e preserva seus dados por 100 g", () => {
  expect(foods.length).toBe(47);
  for (const f of foods) {
    const part = parse("100 " + (f.unit ?? "g") + " de " + f.name, []).parts[0];
    expect(part?.source, f.name).toBe(f.source);
    expect(Object.values(part.values).map((v) => Number(v.toFixed(5)))).toEqual(
      f.numbers,
    );
  }
  expect(parse("100 g de feijão preto", []).parts[0].values.kcal).toBe(132);
});
it("respeita a base, sem converter volume em peso", () => {
  for (const text of [
    "100 ml de suco da casa",
    "meia porção de suco da casa",
    "0,1 litro de suco da casa",
    "cem mililitros de suco da casa",
  ]) {
    expect(parse(text, [], [juice]).parts[0].values.kcal).toBe(45);
  }
  expect(parse("100g de suco da casa", [], [juice]).unknown).toHaveLength(1);
  expect(parse("100 ml de aveia", []).unknown).toHaveLength(1);
});
it("mantém a receita salva ao trocar a versão do produto", () => {
  const initial = {
    ...juice,
    name: "Whey chocolate",
    unit: "g" as const,
    amount: 30,
    kcal: 110,
  };
  const recipe = {
    name: "Shake especial",
    id: "v1",
    parts: parse("15g de whey chocolate", [], [initial]).parts,
    portions: 1,
  };
  const parts = parse(
    "shake especial mais whey chocolate",
    [recipe],
    [initial, { ...initial, id: "new", kcal: 120 }],
  ).parts;
  expect(parts.map((p) => p.values.kcal)).toEqual([55, 120]);
  expect(parts[1].source).toContain("new");
});
import { readFileSync } from "node:fs";
import { lookup, safeName } from "./search";
it("pesquisa apenas o nome do item restante, sem peso ou texto da refeição", async () => {
  const rows = JSON.parse(readFileSync("public/taco-4.json", "utf8"));
  const { queries } = parse(
    "100 g de aveia mais 80 g de feijão carioca e 25 g de achocolatado especial",
    [],
  );
  const calls: string[] = [];
  const remote = async (q: string) => {
    calls.push(q);
    return [];
  };
  const matches = await Promise.all(
    queries.map((q) => lookup(q, rows, remote)),
  );
  expect(matches[0].selected).toBeUndefined();
  expect(matches[0].choices).toHaveLength(2);
  expect(calls).toEqual(["achocolatado especial"]);
  expect(safeName("suco ontem na rua")).toBe(false);
  expect(safeName("suco 5551234")).toBe(false);
  expect(parse("100 ml de aveia", []).queries).toEqual([]);
});

it.each([
  "comi no café da manhã dois ovos e duas fatias de mussarela com um pão francês",
  "2 unidade de ovos mais 2 unidade de fatias de mussarela mais 1 unidade de pão francês",
  "dois ovos, duas fatias de queijo muçarela e um pão francês",
])("resolve todas as medidas de %s sem registro automático", (text) => {
  const r = parse(text, []);
  expect(r.unknown).toEqual([]);
  expect(r.parts.map((p) => p.amount)).toEqual([100, 40, 50]);
  expect(totals(r.parts).kcal).toBeCloseTo(424.505075);
  expect(r.precise).toBe(false);
  expect(r.parts.every((p) => p.source.includes("peso estimado"))).toBe(true);
});
it("não inventa peso para qualquer fatia e não troca gramas por unidades", () => {
  expect(parse("duas fatias de torta", []).unknown).toHaveLength(1);
  expect(parse("70 g de pão francês", []).parts[0].amount).toBe(70);
  expect(parse("2 pães franceses", []).parts[0].amount).toBe(100);
});
