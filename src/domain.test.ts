import { expect, it } from "vitest";
import { effective, schedule, sum, localDay } from "./domain";
const values = { kcal: 2100, proteina: 130, carbo: 220, gordura: 60 };
const first = "2026-12-31",
  second = "2027-01-01";
const initial = { start: first, values };
const goals = schedule(
  [initial],
  { start: second, values: { ...values, kcal: 1900 } },
  first,
);
it("preserva a virada de ano mesmo sem refeições", () => {
  expect(effective(goals, first)).toEqual(values);
  expect(effective(goals, second)?.kcal).toBe(1900);
  expect(effective(goals, "2026-12-30")).toBeUndefined();
});
it("bloqueia retroatividade", () =>
  expect(() => schedule(goals, initial, second)).toThrow());
it("trocar hoje mantém o agendamento", () => {
  const updated = schedule(
    goals,
    { start: first, values: { ...values, kcal: 1800 } },
    first,
  );
  expect(effective(updated, first)?.kcal).toBe(1800);
  expect(effective(updated, second)?.kcal).toBe(1900);
});
it("soma apenas o dia selecionado", () => {
  const entry = { id: "1", name: "Teste", date: first, values };
  expect(sum([entry, { ...entry, date: second }], first)).toEqual(values);
});
it("respeita o calendário local", () =>
  expect(localDay(new Date(2026, 11, 31, 23, 59))).toBe(first));
