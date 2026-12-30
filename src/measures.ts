export const labels = {
  arm_r: "Braço D",
  arm_l: "Braço E",
  abdomen: "Abdômen",
  hip: "Quadril",
  thigh_r: "Coxa D",
  thigh_l: "Coxa E",
  weight: "Peso",
};
export type Key = keyof typeof labels;
export const keys = Object.keys(labels) as Key[];
export type Assessment = {
  legacyWaist?: boolean;
  id: string;
  day: string;
  note: string;
} & Record<Key, number | null>;
export type Rule = "min" | "max" | "off";
export type Pref = {
  favorite_id?: string | null;
  restart_id?: string | null;
  avatar: "masculino" | "feminino";
  color: "preto" | "azul" | "verde";
  criteria: Partial<Record<Key | "waist", Rule>>;
};
export const defaults: Pref = {
  avatar: "masculino",
  color: "preto",
  criteria: {},
};
export function rule(pref: Pref, k: Key): Rule {
  return (
    pref.criteria[k] ??
    (k === "abdomen" ? pref.criteria.waist : undefined) ??
    (k === "weight" ? "off" : ["hip", "abdomen"].includes(k) ? "min" : "max")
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

// The original waist series was measured at the navel. Keep old rows editable
// in their original column so a read never rewrites a historical assessment.
export function fromStorage({
  waist,
  ...row
}: Assessment & { waist: number | null }): Assessment {
  return { ...row, abdomen: waist ?? row.abdomen, legacyWaist: waist != null };
}
export function toStorage<T extends { abdomen: number | null }>(
  values: T,
  legacyWaist?: boolean,
) {
  if (!legacyWaist) return values;
  const { abdomen, ...rest } = values;
  return abdomen == null
    ? { ...rest, waist: null, abdomen: null }
    : { ...rest, waist: abdomen };
}
