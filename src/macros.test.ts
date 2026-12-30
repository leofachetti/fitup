import { it, expect } from "vitest";
import { calculate, energy, presets, percentageTotal } from "./macros";
for (const [profile, amounts] of Object.entries(presets)) {
  it(profile + " distribui toda a energia sem arredondar", () => {
    expect(percentageTotal(amounts)).toBe(100);
    for (const kcal of [1750, 2300, 2600]) {
      const { proteina, carbo, gordura } = calculate(kcal, {
        profile,
        unit: "%",
        amounts,
      });
      expect(energy([proteina, carbo, gordura])).toBeCloseTo(kcal);
    }
  });
}
