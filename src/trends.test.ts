import { it, expect } from "vitest";
import { recovery, summary } from "./trends";
import type { Assessment } from "./measures";
function row(abdomen: number | null, day = "2026-04-02") {
  return { abdomen, day } as Assessment;
}
it("mede a retomada sem cortar regressão ou superação", () => {
  expect(recovery("abdomen", row(85), row(90), row(80))).toBe(50);
  expect(recovery("abdomen", row(78), row(90), row(80))).toBe(120);
  expect(recovery("abdomen", row(92), row(90), row(80))).toBe(-20);
  expect(recovery("abdomen", row(82), row(80), row(80))).toBeUndefined();
  expect(recovery("abdomen", row(null), row(90), row(80))).toBeUndefined();
  expect(
    recovery("abdomen", row(81, "2025-01-01"), row(90), row(80)),
  ).toBeUndefined();
});
const values = (kcal: number) => ({
  kcal,
  proteina: 10,
  carbo: 20,
  gordura: 15,
});
it("soma metas congeladas e vigentes sem aplicar meta retroativa", () => {
  const r = summary(
    "2027-01-01",
    "2027-01-01",
    "week",
    [{ date: "2026-12-28", values: values(500), id: "a", name: "Teste" }],
    [{ start: "2026-12-31", values: values(1900) }],
    { "2026-12-31": values(2100) },
  );
  expect(r.days[0].day).toBe("2026-12-28");
  expect(r.days).toHaveLength(5);
  expect(r.target.kcal).toBe(4000);
  expect(r.target.carbo).toBe(40);
  expect(r.consumption.kcal).toBe(500);
  expect(r.covered.kcal).toBe(0);
  expect(
    summary("2024-02-01", "2026-01-01", "month", [], [], {}).days,
  ).toHaveLength(29);
});
