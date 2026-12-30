import { expect, it } from "vitest";
import { score, defaults, delta, type Assessment } from "./measures";
const rows: Assessment[] = [30, 31, 31].map((arm_r, i) => ({
  id: String(i),
  day: "2025-02-0" + (i + 1),
  note: "",
  arm_r,
  arm_l: null,
  thigh_r: null,
  thigh_l: null,
  waist: 86 - i,
  weight: 70 + i,
  abdomen: i === 1 ? 93 : null,
  hip: null,
}));
it("não mistura lacunas e não presume um objetivo para peso", () => {
  expect(score(rows, "weight", defaults)).toBeUndefined();
  expect(score(rows, "abdomen", defaults)).toBeUndefined();
  expect(score(rows, "hip", defaults)).toBeUndefined();
  expect(
    score(rows, "weight", { ...defaults, criteria: { weight: "max" } })?.weight,
  ).toBe(72);
});
it("compara a cintura e membros em sentidos opostos e aceita empate", () => {
  expect(score(rows, "waist", defaults)?.waist).toBe(84);
  expect(score(rows, "arm_r", defaults)?.arm_r).toBe(31);
  expect(delta(30.9, 31)).toBe(-0.1);
  expect(delta(31, 31)).toBe(0);
});
