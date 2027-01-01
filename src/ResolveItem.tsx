import { useState, useEffect } from "react";
import { client } from "./cloud";
import { parse, serving, type Part, type Recipe, type Label } from "./food";
import { fields } from "./domain";
import { useMatches, Results } from "./Lookup";
import type { Query } from "./search";
import type { Item } from "../supabase/functions/interpret-consumption/provider";

type Props = {
  raw: string;
  query?: Query;
  labels: Label[];
  recipes: Recipe[];
  online: boolean;
  apply: (p: Part) => void;
};

export function ResolveItem({
  raw,
  query,
  labels,
  recipes,
  online,
  apply,
}: Props) {
  const [draft, edit] = useState("");
  const [estimate, set] = useState<Item>();
  const [pending, wait] = useState(false);
  const [error, warn] = useState("");
  const [controller] = useState(() => new AbortController());
  useEffect(() => () => controller.abort(), [controller]);
  async function ask() {
    wait(true);
    warn("");
    try {
      const { data, error } = await client.functions.invoke<{
        status: string;
        items: Item[];
      }>("interpret-consumption", {
        body: { text: raw, estimate: true },
        signal: controller.signal,
      });
      if (
        error ||
        data?.status !== "ok" ||
        data.items.length !== 1 ||
        !data.items[0].per100
      ) {
        warn(
          data?.status === "limit"
            ? "Limite de IA atingido. Corrija este item."
            : "Não consegui estimar com segurança. Corrija este item.",
        );
        return;
      }
      const i = data.items[0];
      if (query && query.unit !== i.unit) {
        warn(
          "A unidade sugerida não corresponde ao consumo. Corrija este item.",
        );
        return;
      }
      set(
        query
          ? { ...i, name: query.name, amount: query.amount, unit: query.unit }
          : i,
      );
    } catch {
      warn("Sem resposta da IA. Tente novamente.");
    } finally {
      wait(false);
    }
  }
  const phrase = estimate
    ? [estimate.amount, estimate.unit, "de", estimate.name].join(" ")
    : draft;
  const parsed = parse(phrase, recipes, labels);
  const single =
    parsed.queries.length === 1 &&
    parsed.unknown.length === 1 &&
    !parsed.parts.length;
  const search = useMatches(
    phrase,
    parsed.queries,
    single,
    online && !!estimate,
  );
  const match = search.matches[0];
  let item =
    parsed.parts.length === 1 && !parsed.unknown.length
      ? parsed.parts[0]
      : undefined;
  if (match?.selected) item = serving(match.selected, match.query.amount);
  if (
    estimate?.per100 &&
    match &&
    !match.choices.length &&
    !match.error &&
    estimate.unit === match.query.unit
  ) {
    const v = estimate.per100;
    item = serving(
      {
        name: estimate.name,
        unit: match.query.unit,
        source: "Estimativa da IA · nutrientes",
        aliases: [],
        numbers: fields.map((k) => v[k]),
      },
      match.query.amount,
    );
  }
  if (item && estimate && !query)
    item = { ...item, source: item.source + " · quantidade estimada pela IA" };
  return (
    <div className="my-3 rounded-xl border border-amber-300/40 p-3 wrap-anywhere">
      <strong>Confira “{raw}”</strong>
      <label>
        Corrigir só este item
        <input
          placeholder="Ex. 40 g de muçarela"
          value={draft}
          disabled={pending}
          onChange={(e) => {
            edit(e.target.value);
            set(undefined);
            warn("");
          }}
        />
      </label>
      {online && !draft && !estimate && raw.length <= 120 && (
        <>
          <small className="block mt-2">
            Envia apenas este item à OpenAI para estimar a porção e os
            nutrientes.
          </small>
          <button disabled={pending} className="w-full mt-2" onClick={ask}>
            {pending ? "Estimando…" : "Estimar este item com IA"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <Results {...search} />
      {item ? (
        <div>
          <p>
            {item.name} · {item.amount} {item.unit} ·{" "}
            {item.values.kcal.toLocaleString("pt-BR", {
              maximumFractionDigits: 2,
            })}{" "}
            kcal
          </p>
          <small>{item.source}</small>
          <button className="w-full mt-2" onClick={() => apply(item)}>
            {estimate ? "Usar estimativa" : "Aplicar correção"}
          </button>
        </div>
      ) : (
        phrase &&
        !search.pending &&
        !match?.choices.length && (
          <p>Informe um alimento com quantidade e unidade.</p>
        )
      )}
    </div>
  );
}
