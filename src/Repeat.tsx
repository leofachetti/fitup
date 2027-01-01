import { useState } from "react";
import type { Entry } from "./domain";
import { br, fmt } from "./measures";
import { mealHistory, normalized } from "./repeat";
import { Breakdown } from "./Breakdown";

import { DraftEditor, type DraftContext } from "./DraftEditor";
import { totals, type Part } from "./food";

export type RepeatProps = DraftContext & {
  history: ReturnType<typeof mealHistory>;
  date: string;
  time: string;
  save: (source: Entry, time: string) => void;
};

export function Review({
  entry: original,
  date,
  time,
  save,
  ...context
}: { entry: Entry } & Omit<RepeatProps, "history">) {
  const [draft, change] = useState<Part[]>();
  const entry = draft
    ? {
        ...original,
        parts: draft,
        values: totals(draft),
        name: draft
          .map((p) => p.name)
          .join(" + ")
          .slice(0, 80),
      }
    : original;
  const v = entry.values;
  return (
    <form
      className="my-4"
      onSubmit={(e) => {
        e.preventDefault();
        save(entry, String(new FormData(e.currentTarget).get("time")));
      }}
    >
      <section className="rounded-3xl bg-white p-4 shadow-sm">
        <p className="text-sm">
          Original de {br(entry.date)} {entry.time && "às " + entry.time}
        </p>
        <h3 className="text-xl font-bold wrap-anywhere">{entry.name}</h3>
        {entry.parts?.length ? <Breakdown parts={entry.parts} /> : null}
        <p className="font-bold text-3xl mt-3">{fmt(v.kcal)} kcal</p>
        <div className="grid grid-cols-3 gap-1 text-center mt-3 text-xs">
          {(
            [
              ["Proteínas", v.proteina, "bg-green-100"],
              ["Carboidratos", v.carbo, "bg-amber-100"],
              ["Gorduras", v.gordura, "bg-blue-100"],
            ] as const
          ).map(([name, value, color]) => (
            <div
              key={name}
              className={color + " rounded-xl py-3 wrap-anywhere"}
            >
              {name}
              <strong className="block text-base">{fmt(value)} g</strong>
            </div>
          ))}
        </div>
      </section>
      <label className="flex items-center justify-between gap-2 mb-3 text-sm">
        Registrar em {br(date)}
        <input
          className="w-36 shrink-0 px-2"
          type="time"
          name="time"
          aria-label="Horário da cópia"
          defaultValue={time}
          required
        />
      </label>
      {entry.parts?.length ? (
        <DraftEditor {...context} parts={entry.parts} apply={change} />
      ) : null}
      <button className="primary">Confirmar repetição</button>
    </form>
  );
}
export function Repeat({
  history,
  close,
  ...props
}: RepeatProps & { close: () => void }) {
  const [frequent, sort] = useState(false);
  const [query, search] = useState("");
  const [limit, more] = useState(5);
  const [selected, pick] = useState<string>();
  const rows = (
    frequent
      ? history.filter((r) => r.count > 1).sort((a, b) => b.count - a.count)
      : history
  ).filter(({ entry }) => normalized(entry.name).includes(normalized(query)));
  const current = rows.find((r) => r.entry.id === selected) ?? rows[0];
  return (
    <>
      <div className="flex items-center justify-between">
        <h2>Repetir refeição</h2>
        <button onClick={close}>Voltar</button>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-4">
        {["Recentes", "Frequentes"].map((name, i) => (
          <button
            key={name}
            aria-pressed={frequent === !!i}
            className="aria-pressed:bg-green-900 aria-pressed:text-white"
            onClick={() => {
              sort(!!i);
              pick(undefined);
              more(5);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <input
        className="my-3"
        type="search"
        aria-label="Buscar refeição"
        placeholder="Buscar pelo nome"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          pick(undefined);
          more(5);
        }}
      />
      {current ? (
        <>
          <div className="space-y-1 max-h-56 overflow-y-auto">
            {rows.slice(0, limit).map(({ entry, count }) => (
              <button
                key={entry.id}
                className="w-full text-left bg-white border-2 border-transparent aria-pressed:border-green-800 aria-pressed:bg-green-50"
                aria-pressed={entry.id === current.entry.id}
                onClick={() => pick(entry.id)}
              >
                <span className="block wrap-anywhere">{entry.name}</span>
                <span className="text-sm font-normal">
                  {fmt(entry.values.kcal)} kcal · {br(entry.date)} · {count}×
                </span>
              </button>
            ))}
            {limit < rows.length && (
              <button onClick={() => more(limit + 5)}>Mostrar mais</button>
            )}
          </div>
          <Review key={current.entry.id} entry={current.entry} {...props} />
        </>
      ) : (
        <p role="status">
          {query
            ? "Nenhuma refeição encontrada."
            : frequent
              ? "Refeições registradas pelo menos duas vezes aparecem aqui."
              : "Nenhuma refeição até esta data."}
        </p>
      )}
    </>
  );
}
