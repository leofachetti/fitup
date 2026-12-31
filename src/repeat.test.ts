import { describe, it, expect } from "vitest";
import { repeatCommand, mealHistory, copyMeal } from "./repeat";
import type { Entry } from "./domain";
const values = { kcal: 400, proteina: 20, carbo: 50, gordura: 13.33 };
const meal: Entry = {
  name: "Tigela",
  id: "a",
  date: "2024-05-01",
  time: "10:00",
  values,
  parts: [
    {
      name: "Tigela",
      amount: 1,
      unit: "porção",
      source: "Receita · v1",
      values,
    },
  ],
};
describe("Repetir", () => {
  it("considera apenas o histórico até a data selecionada e separa versões", () => {
    const later = { ...meal, id: "b", time: "14:00" };
    const version = {
      ...meal,
      id: "c",
      parts: [{ ...meal.parts![0], source: "Receita · v2" }],
    };
    const future = { ...meal, date: "2024-05-02" };
    const entries = [later, meal, version, future];
    const list = mealHistory(entries, meal.date);
    expect(list).toEqual([
      { entry: later, count: 2 },
      { entry: version, count: 1 },
    ]);
    expect(entries[0]).toBe(later);
    expect(mealHistory(entries, "2024-04-30")).toEqual([]);
  });
  it("copia o retrato da refeição sem compartilhar itens com o original", () => {
    const copy = copyMeal(meal, "novo", "2024-05-03", "07:30");
    expect(copy).toEqual({
      ...meal,
      id: "novo",
      date: "2024-05-03",
      time: "07:30",
    });
    expect(copy.parts?.[0]).not.toBe(meal.parts?.[0]);
  });
  it("exige comando completo sem descartar adicionais", () => {
    expect(repeatCommand("Repita a última refeição.")).toBe(true);
    expect(repeatCommand("repetir ultima refeicao")).toBe(true);
    expect(repeatCommand("repetir a última refeição mais um ovo")).toBe(false);
  });
});
