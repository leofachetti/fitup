export const labels = {
  arm_r: "Braço D",
  arm_l: "Braço E",
  waist: "Cintura",
  hip: "Quadril",
  thigh_r: "Coxa D",
  thigh_l: "Coxa E",
  abdomen: "Abdômen",
  weight: "Peso",
};
export type Key = keyof typeof labels;
export const keys = Object.keys(labels) as Key[];
export type Assessment = { id: string; day: string; note: string } & Record<
  Key,
  number | null
>;
export type Rule = "min" | "max" | "off";
export type Pref = {
  avatar: "masculino" | "feminino";
  color: "preto" | "azul" | "verde";
  criteria: Partial<Record<Key, Rule>>;
};
export const defaults: Pref = {
  avatar: "masculino",
  color: "preto",
  criteria: {},
};
export function rule(pref: Pref, k: Key): Rule {
  return (
    pref.criteria[k] ??
    (k === "weight"
      ? "off"
      : ["hip", "waist", "abdomen"].includes(k)
        ? "min"
        : "max")
  );
}
export function score(rows: Assessment[], k: Key, pref: Pref) {
  const choice = rule(pref, k);
  const valid = rows.filter((x) => x[k] != null);
  if (choice === "off" || valid.length < 2) return;
  return valid.reduce((a, b) =>
    (choice === "min" ? a[k]! <= b[k]! : a[k]! >= b[k]!) ? a : b,
  );
}
export function delta(value: number, best: number) {
  return Math.round((value - best) * 100) / 100;
}
export const unit = (k: Key) => (k === "weight" ? "kg" : "cm");
export const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export const br = (s: string) => s.split("-").reverse().join("/");
