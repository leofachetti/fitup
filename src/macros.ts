import type { Values } from "./domain";

export const nutrients = ["proteina", "carbo", "gordura"] as const;
export const factors = [4, 4, 9] as const;
export type Split = [number, number, number];
// Percentuais de energia, na ordem de nutrients. Sugestões do produto.
export const presets: Record<string, Split> = {
  Manutenção: [20, 50, 30],
  Emagrecimento: [25, 45, 30],
  Hipertrofia: [25, 50, 25],
  Resistência: [15, 60, 25],
};
export type Plan = { profile: string; unit: "%" | "g"; amounts: Split };
export function energy(grams: number[]) {
  return grams.reduce((sum, g, i) => sum + g * factors[i], 0);
}
export function calculate(kcal: number, plan: Plan): Values {
  const [proteina, carbo, gordura] = plan.amounts.map((v, i) =>
    plan.unit === "%" ? (kcal * v) / (100 * factors[i]) : v,
  );
  return { kcal, proteina, carbo, gordura };
}
export function percentageTotal(values: number[]) {
  return Math.round(values.reduce((a, b) => a + b, 0) * 100) / 100;
}
