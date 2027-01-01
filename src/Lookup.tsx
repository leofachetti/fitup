import { useEffect, useState } from "react";
import { client } from "./cloud";
import { lookup, type Match, type Row, type Query } from "./search";
import type { Food } from "./food";
import { fmt } from "./measures";
let database: Promise<Row[]> | undefined;
export function loadTable() {
  return (database ??= fetch("./taco-4.json", {
    signal: AbortSignal.timeout(6000),
  })
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .catch(() => {
      database = undefined;
      return [];
    }));
}
export function useMatches(
  text: string,
  queries: Query[],
  active: boolean,
  online: boolean,
) {
  const [state, set] = useState<{ text: string; matches: Match[] }>();
  useEffect(() => {
    if (!active || !queries.length) {
      set(undefined);
      return;
    }
    let live = true;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const rows = await loadTable();
      const results: Match[] = [];
      const memo = new Map<string, Food[]>();
      async function remote(name: string) {
        if (memo.has(name)) return memo.get(name)!;
        const { data, error } = await client.functions.invoke<Food[]>(
          "product-search",
          { body: { name }, signal: controller.signal },
        );
        if (error || !data) throw Error();
        memo.set(name, data);
        return data;
      }
      for (const q of queries.slice(0, 6)) {
        if (!live) return;
        results.push(
          await lookup(q, rows, online && rows.length > 0 ? remote : undefined),
        );
      }
      if (live) set({ text, matches: results });
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, active, online]);
  const matches = state?.text === text && active ? state.matches : [];
  return {
    matches,
    pending: active && queries.length > 0 && state?.text !== text,
    choose: (i: number, f: Food) =>
      set({
        text,
        matches: matches.map((m, j) => (i === j ? { ...m, selected: f } : m)),
      }),
  };
}
export function Results({
  matches,
  choose,
  pending,
}: ReturnType<typeof useMatches>) {
  if (pending) return <p role="status">Buscando alimentos…</p>;
  return (
    <>
      {matches.map(({ query, choices, selected, error }, i) => (
        <div className="my-3" key={i}>
          {error && (
            <p role="alert">
              Busca externa indisponível. Confira o nome ou cadastre o rótulo.
            </p>
          )}
          {choices.length > 0 && !selected && (
            <div className="rounded-2xl bg-white p-3">
              <strong>Qual opção corresponde a {query.raw}?</strong>
              <div className="max-h-56 overflow-auto">
                {choices.map((f, j) => (
                  <button
                    type="button"
                    key={j}
                    className="w-full mt-2 text-left wrap-anywhere"
                    onClick={() => choose(i, f)}
                  >
                    {f.name}
                    <small className="block">
                      {fmt(f.numbers[0])} kcal por 100 {query.unit}
                    </small>
                  </button>
                ))}
              </div>
            </div>
          )}
          {choices[0]?.source.startsWith("TACO") && (
            <a
              className="text-xs underline"
              href="https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/"
              target="_blank"
              rel="noreferrer"
            >
              TACO • NEPA/Unicamp, 4ª edição
            </a>
          )}
          {choices[0]?.source.startsWith("Open Food Facts") && (
            <p className="text-xs">
              Confira o rótulo. Dados de{" "}
              <a
                className="underline"
                href="https://br.openfoodfacts.org/"
                target="_blank"
                rel="noreferrer"
              >
                Open Food Facts (ODbL)
              </a>
              .
            </p>
          )}
        </div>
      ))}
    </>
  );
}
