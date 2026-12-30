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
