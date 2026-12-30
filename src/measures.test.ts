import { expect, it } from "vitest";
import {
  fromStorage,
  toStorage,
  keys,
  score,
  defaults,
  delta,
  type Assessment,
} from "./measures";
const rows: Assessment[] = [30, 31, 31].map((arm_r, i) => ({
  id: String(i),
  day: "2025-02-0" + (i + 1),
  note: "",
  arm_r,

  thigh_r: null,
  thigh_l: null,
  abdomen: 86 - i,
  weight: 70 + i,
  arm_l: i === 1 ? 93 : null,
  hip: null,
}));
it("não mistura lacunas e não presume um objetivo para peso", () => {
  expect(score(rows, "weight", defaults)).toBeUndefined();
  expect(score(rows, "arm_l", defaults)).toBeUndefined();
  expect(score(rows, "hip", defaults)).toBeUndefined();
  expect(
    score(rows, "weight", { ...defaults, criteria: { weight: "max" } })?.weight,
  ).toBe(72);
});
it("compara o abdômen e membros em sentidos opostos e aceita empate", () => {
  expect(score(rows, "abdomen", defaults)?.abdomen).toBe(84);
  expect(score(rows, "arm_r", defaults)?.arm_r).toBe(31);
  expect(delta(30.9, 31)).toBe(-0.1);
  expect(delta(31, 31)).toBe(0);
});

it("mantém sete medidas e compara cada avaliação uma única vez", () => {
  expect(keys).toHaveLength(7);
  const old = fromStorage({ ...rows[0], waist: 81, abdomen: 93 });
  const recent = fromStorage({ ...rows[1], waist: null, abdomen: 85 });
  expect(score([old, recent], "abdomen", defaults)?.abdomen).toBe(81);
  expect(toStorage({ abdomen: 82 }, old.legacyWaist)).toEqual({ waist: 82 });
  expect(toStorage({ abdomen: 86 }, recent.legacyWaist)).toEqual({
    abdomen: 86,
  });
  expect(
    fromStorage({ ...rows[0], waist: null, abdomen: null }).abdomen,
  ).toBeNull();
});
