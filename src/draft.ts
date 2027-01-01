import { fields } from "./domain";
import {
  foods,
  readQuantity,
  normalize,
  parse,
  totals,
  type Part,
  type Recipe,
  type Label,
} from "./food";

export function resizePart(part: Part, amount: number, estimate?: string): Part {
  const values = { ...part.values };
  for (const f of fields) values[f] = (values[f] * amount) / part.amount;
  const source = part.source
    .replace(
      / · peso (?:estimado .+|ajustado)$/,
      estimate ? "" : " · peso ajustado",
    )
    .replace("quantidade estimada pela IA", "quantidade ajustada");
  return { ...part, amount, values, source: source + (estimate ?? "") };
}

function matches(part: Part, target: string) {
  if (/^(?:de|da|do|em|a|o|os|as|e|com)$/.test(target)) return false;
  const name = normalize(part.name);
  const food = foods.find((f) => normalize(f.name) === name);
  return [name, ...(food?.aliases ?? [])].some((alias) =>
    (" " + normalize(alias).replace(/, */g, " ") + " ").includes(
      " " + target.replace(/, */g, " ") + " ",
    ),
  );
}

type Change = { index: number; replacement?: Part };
export function command(
  text: string,
  parts: Part[],
  recipes: Recipe[],
  labels: Label[],
) {
  const input = normalize(text).replace(/[.!]$/, "");
  const add = input.match(
    /^(?:acrescent[ae]|adicion[ae]|inclu[ia]|coloca|mais) (.+)$/,
  );
  const remove = input.match(
    /^(?:tir[ae]|remov[ae]|retir[ae]|exclu[ia]|sem) (?:[oa]s? )?(.+)$/,
  );
  const quantity = input.replace(
    /^(?:na verdade,? )?(?:(?:foi|foram|era|eram|ajustar para|mudar para) )?/,
    "",
  );
  const parsed = parse(add?.[1] ?? quantity, recipes, labels);
  const options: Change[] = [];
  if (add) {
    if (parsed.parts.length === 1 && !parsed.unknown.length)
      options.push({ index: parts.length, replacement: parsed.parts[0] });
    return {
      options,
      queries:
        !parsed.parts.length && parsed.unknown.length === 1
          ? parsed.queries
          : [],
    };
  }
  if (remove) {
    parts.forEach((part, index) => {
      if (matches(part, remove[1])) options.push({ index });
    });
  } else {
    const { n, unit, name } = readQuantity(quantity);
    if (!Number.isFinite(n) || n <= 0) return { options, queries: [] };
    const item =
      parsed.parts.length === 1 && !parsed.unknown.length
        ? parsed.parts[0]
        : undefined;
    const estimate = item?.source.match(/ · peso estimado .+$/)?.[0];
    const household = !unit || unit.startsWith("unidade");
    if (household && !estimate && item?.unit !== "porção")
      return { options, queries: [] };
    const dest = household
      ? item!.unit
      : unit.startsWith("l") || unit.startsWith("m")
        ? "ml"
        : unit.startsWith("por")
          ? "porção"
          : "g";
    const amount = household
      ? item!.amount
      : n * (unit === "kg" || unit.startsWith("l") ? 1000 : 1);
    const target = name.replace(/^fatias? de /, "");
    parts.forEach((part, index) => {
      if (part.unit !== dest || !matches(part, target)) return;
      if (household && normalize(part.name) !== normalize(item!.name)) return;
      options.push({ index, replacement: resizePart(part, amount, estimate) });
    });
  }
  return { options, queries: [] };
}

export function preview(parts: Part[], change: Change) {
  const next = parts.slice();
  next.splice(
    change.index,
    1,
    ...(change.replacement ? [change.replacement] : []),
  );
  if (
    !next.length ||
    next.length > 60 ||
    next.some((p) => !(p.amount >= 0.01 && p.amount <= 99999)) ||
    Object.values(totals(next)).some((v) => !(v >= 0 && v <= 99999))
  )
    return;
  return next;
}
