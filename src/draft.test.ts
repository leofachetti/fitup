import { expect, test } from "vitest";
import { command, preview } from "./draft";
import { parse, portion, totals, type Part } from "./food";

const breakfast = parse(
  "dois ovos e duas fatias de mussarela e um pão francês",
  [],
).parts;
function apply(text: string, parts: Part[]) {
  const { options } = command(text, parts, [], []);
  expect(options).toHaveLength(1);
  return preview(parts, options[0])!;
}
test("preserva fontes, estimativas e valores dos demais itens", () => {
  const without = apply("Tira o pão.", breakfast);
  expect(without).toEqual(breakfast.slice(0, 2));
  const plus = apply("Acrescenta uma banana", without);
  expect(plus[2].source).toContain("peso estimado");
  const next = apply("Na verdade, foram três ovos", plus);
  expect(next[0].amount).toBe(150);
  expect(next[0].source).toBe(breakfast[0].source);
  expect(next.slice(1)).toEqual(plus.slice(1));
  expect(totals(next).kcal).toBeCloseTo(457.12);
  expect(apply("três fatias de mussarela", next)[1].amount).toBe(60);
  expect(apply("80 g de ovos", next)[0].source).toContain("peso ajustado");
  expect(breakfast[0].amount).toBe(100);
});
test("duplicatas exigem escolha e comandos incompletos não mudam o rascunho", () => {
  const twice = [...breakfast, breakfast[0]];
  const { options } = command("tira os ovos", twice, [], []);
  expect(options.map((o) => o.index)).toEqual([0, 3]);
  expect(preview(twice, options[1])).toEqual(breakfast);
  for (const text of [
    "acrescenta uma banana e algo",
    "tira o pão e os ovos",
    "zero ovos",
    "100 ml de ovos",
    "acrescenta um mistério",
    "3 ovos e nada",
  ]) {
    expect(command(text, twice, [], []).options).toHaveLength(0);
  }
  expect(preview([breakfast[0]], { index: 0 })).toBeUndefined();
  expect(
    apply("acrescenta uma banana", Array(60).fill(breakfast[0])),
  ).toBeUndefined();
});
test("muda porções e ml pela composição histórica sem acessar ingredientes", () => {
  const recipe = { name: "Meu café", id: "v1", parts: breakfast, portions: 2 };
  const drink = {
    ...breakfast[0],
    name: "Bebida vegetal",
    unit: "ml",
    source: "Rótulo · antigo",
  };
  const original = [portion(recipe, 1), drink];
  const copy = structuredClone(original);
  expect(command("tira o pão", original, [recipe], []).options).toEqual([]);
  const next = apply("duas porções de meu café", original);
  expect(next[0].values).toEqual(totals(breakfast));
  expect(next[0].source).toBe("Receita · v1");
  const last = apply("0,2 l de bebida vegetal", next);
  expect(last[1].amount).toBe(200);
  expect(last[1].values.kcal).toBe(310);
  expect(last[1].source).toBe(drink.source);
  expect(original).toEqual(copy);
});
