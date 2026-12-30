import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  fields,
  effective,
  schedule,
  localDay,
  sum,
  type Goal,
  type Entry,
  type Values,
} from "./domain";
import "./style.css";

const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const labels = [
  "Calorias (kcal)",
  "Proteínas (g)",
  "Carboidratos (g)",
  "Gorduras (g)",
];
function App() {
  const [today, setToday] = useState(localDay(new Date()));
  const [date, select] = useState(today);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [mode, open] = useState<"goal" | "entry" | null>(null);
  const [editing, edit] = useState<Entry>();
  useEffect(() => {
    const timer = setInterval(() => setToday(localDay(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);
  const goal = effective(goals, date),
    total = sum(entries, date);
  function close() {
    open(null);
    edit(undefined);
  }
  const defaults = mode === "goal" ? effective(goals, today) : editing?.values;
  function save(form: HTMLFormElement) {
    const data = new FormData(form);
    const values = Object.fromEntries(
      fields.map((f) => [f, Number(data.get(f))]),
    ) as Values;
    if (mode === "goal") {
      const start = String(data.get("start")),
        now = localDay(new Date());
      if (start < now) {
        setToday(now);
        return;
      }
      setGoals(schedule(goals, { start, values }, now));
      select(now);
    } else {
      const entry = {
        id: editing?.id ?? crypto.randomUUID(),
        date,
        values,
        name: String(data.get("name")).trim(),
      };
      setEntries(
        editing
          ? entries.map((e) => (e.id === editing.id ? entry : e))
          : [...entries, entry],
      );
    }
    close();
  }
  const diff = (goal?.kcal ?? 0) - total.kcal;
  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="flex items-center gap-2">
          <img src="./fitup-192.png" alt="" width="38" height="38" />
          FitUp
        </h1>
        <button disabled={!!mode} onClick={() => open("goal")}>
          Definir meta
        </button>
      </header>
      <p className="my-4 rounded-xl bg-amber-100 p-3 text-sm">
        Prévia • Use dados de teste. Ao recarregar, os registros serão apagados.
      </p>
      {mode ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(e.currentTarget);
          }}
        >
          <h2>
            {mode === "goal"
              ? "Meta diária"
              : editing
                ? "Editar refeição"
                : "Nova refeição"}
          </h2>
          {mode === "goal" ? (
            <label>
              Válida a partir de
              <input
                required
                type="date"
                name="start"
                min={today}
                defaultValue={today}
              />
            </label>
          ) : (
            <label>
              Refeição
              <input
                required
                name="name"
                pattern=".*\S.*"
                maxLength={80}
                defaultValue={editing?.name}
              />
            </label>
          )}
          {fields.map((f, i) => (
            <label key={f}>
              {labels[i]}
              <input
                name={f}
                type="number"
                step="0.01"
                inputMode="decimal"
                required
                min={mode === "goal" ? 0.01 : 0}
                max={99999}
                defaultValue={defaults?.[f]}
              />
            </label>
          ))}
          <div className="flex gap-2 mt-5">
            <button type="button" onClick={close}>
              Cancelar
            </button>
            <button className="primary">Salvar</button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              aria-label="Data do diário"
              type="date"
              max={today}
              value={date}
              onChange={(e) => {
                if (e.target.value && e.target.value <= today)
                  select(e.target.value);
              }}
            />
            <button onClick={() => select(today)}>Hoje</button>
          </div>
          <section className="my-6">
            <h2 className="text-4xl">
              {fmt.format(goal ? Math.abs(diff) : total.kcal)} kcal
            </h2>
            <p>
              {goal
                ? diff < 0
                  ? "acima da meta"
                  : diff > 0
                    ? "restantes"
                    : "Meta atingida"
                : "consumidas • Sem meta para este dia"}
            </p>
            {fields.map((f, i) => (
              <div className="mt-4" key={f}>
                <div className="flex justify-between">
                  <strong>{labels[i]}</strong>
                  <span>
                    {fmt.format(total[f])}
                    {goal ? " / " + fmt.format(goal[f]) : ""}
                  </span>
                </div>
                {goal && (
                  <progress
                    aria-label={labels[i]}
                    max={goal[f]}
                    value={total[f]}
                  />
                )}
              </div>
            ))}
          </section>
          <button className="primary" onClick={() => open("entry")}>
            + Registrar refeição
          </button>
          <h2 className="mt-6">Refeições</h2>
          {!entries.some((e) => e.date === date) && (
            <p>Nenhum registro neste dia.</p>
          )}
          {entries
            .filter((e) => e.date === date)
            .map((e) => (
              <div key={e.id} className="flex items-center gap-2 py-2">
                <button
                  className="grow wrap-anywhere"
                  onClick={() => {
                    edit(e);
                    open("entry");
                  }}
                >
                  {e.name} · {fmt.format(e.values.kcal)} kcal
                </button>
                <button
                  onClick={() =>
                    setEntries(entries.filter((a) => a.id !== e.id))
                  }
                >
                  Excluir
                </button>
              </div>
            ))}
          {goals
            .filter(
              (g) => g.start > today && effective(goals, g.start) === g.values,
            )
            .map((g) => (
              <p key={g.start}>
                Meta a partir de {g.start.split("-").reverse().join("/")}:{" "}
                {fmt.format(g.values.kcal)} kcal
              </p>
            ))}
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
