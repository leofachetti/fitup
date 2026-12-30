import { GoalForm } from "./GoalForm";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  fields,
  effective,
  schedule,
  sum,
  type Goal,
  type Entry,
  type Values,
} from "./domain";
import "./style.css";

const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const labels = [
  "Calorias (kcal)",
  "Proteínas (g)",
  "Carboidratos (g)",
  "Gorduras (g)",
];
import { Account } from "./Account";
import {
  addGoal,
  civil,
  putMeal,
  removeMeal,
  write,
  type Diary,
} from "./cloud";
function App({
  owner,
  initial,
  exit,
}: {
  owner: string;
  initial: Diary;
  exit: () => void;
}) {
  const nowInProfile = () => civil(new Date(), initial.zone);
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [request, renew] = useState(() => crypto.randomUUID());
  async function persist(
    action: Parameters<typeof write>[1],
    done: () => void,
  ) {
    if (busy) return;
    warn("");
    wait(true);
    try {
      if (owner) await write(owner, action);
      done();
    } catch {
      warn(
        "Não foi possível confirmar a alteração. Confira sua conexão e recarregue o diário antes de repetir.",
      );
    } finally {
      wait(false);
    }
  }

  const [today, setToday] = useState(nowInProfile().day);
  const [date, select] = useState(today);
  const [goals, setGoals] = useState<Goal[]>(initial.goals);
  const [entries, setEntries] = useState<Entry[]>(initial.entries);
  const [mode, open] = useState<"goal" | "entry" | null>(null);
  const [editing, edit] = useState<Entry>();
  useEffect(() => {
    const timer = setInterval(() => {
      const next = nowInProfile().day;
      if (next !== today) {
        setToday(next);
        if (!mode && date === today) select(next);
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [today, mode, date]);
  const goal = initial.targets[date] ?? effective(goals, date),
    total = sum(entries, date);
  function close() {
    warn("");
    renew(crypto.randomUUID());
    open(null);
    edit(undefined);
  }
  const active = effective(goals, today);
  function save(form: HTMLFormElement) {
    const data = new FormData(form);
    const values = Object.fromEntries(
      fields.map((f) => [f, Number(data.get(f))]),
    ) as Values;
    {
      const entry = {
        id: editing?.id ?? request,
        time: String(data.get("time")),
        date,
        values,
        name: String(data.get("name")).trim(),
      };
      persist(
        () => putMeal(owner, entry, !!editing),
        () => {
          setEntries(
            editing
              ? entries.map((e) => (e.id === editing.id ? entry : e))
              : [...entries, entry],
          );
          close();
        },
      );
    }
  }
  const diff = (goal?.kcal ?? 0) - total.kcal;
  return (
    <>
      <fieldset disabled={busy} className="min-w-0">
        <header className="flex items-center justify-between">
          <h1 className="flex items-center gap-2">
            <img src="./fitup-192.png" alt="" width="38" height="38" />
            FitUp
          </h1>
          <button
            className="bg-transparent underline text-sm px-2"
            onClick={exit}
          >
            {owner ? "Sair" : "Entrar"}
          </button>
          <button disabled={!!mode} onClick={() => open("goal")}>
            Definir meta
          </button>
        </header>
        {!owner && (
          <p className="my-4 rounded-xl bg-amber-100 p-3 text-sm">
            Prévia • Use dados de teste. Ao recarregar, os registros serão
            apagados.
          </p>
        )}
        <div className="mt-4" />
        {mode === "goal" ? (
          <GoalForm
            today={today}
            current={goals.find((g) => g.values === active)}
            cancel={close}
            save={(next) => {
              const now = nowInProfile().day;
              setToday(now);
              if (next.start < now)
                return warn("O dia virou. Atualize a data de início.");
              persist(
                () => addGoal(owner, request, next),
                () => {
                  setGoals(schedule(goals, next, now));
                  select(now);
                  close();
                },
              );
            }}
          />
        ) : mode ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(e.currentTarget);
            }}
          >
            <h2>{editing ? "Editar refeição" : "Nova refeição"}</h2>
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
            <label>
              Horário
              <input
                type="time"
                required
                name="time"
                defaultValue={editing?.time ?? nowInProfile().time}
              />
            </label>
            {fields.map((f, i) => (
              <label key={f}>
                {labels[i]}
                <input
                  name={f}
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  required
                  min={0}
                  max={99999}
                  defaultValue={editing?.values[f]}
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
            <div className="flex items-baseline justify-between mb-2">
              <h2>{date === today ? "Hoje" : "Histórico"}</h2>
              <small>{initial.zone.replaceAll("_", " ")}</small>
            </div>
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
              .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""))
              .map((e) => (
                <div key={e.id} className="flex items-center gap-2 py-2">
                  <button
                    className="grow wrap-anywhere"
                    onClick={() => {
                      edit(e);
                      open("entry");
                    }}
                  >
                    {e.time} · {e.name} · {fmt.format(e.values.kcal)} kcal
                  </button>
                  <button
                    onClick={() =>
                      confirm("Excluir esta refeição?") &&
                      persist(
                        () => removeMeal(owner, e.id),
                        () => setEntries(entries.filter((a) => a.id !== e.id)),
                      )
                    }
                  >
                    Excluir
                  </button>
                </div>
              ))}
            {goals
              .filter(
                (g) =>
                  g.start > today && effective(goals, g.start) === g.values,
              )
              .map((g) => (
                <p key={g.start}>
                  Meta a partir de {g.start.split("-").reverse().join("/")}:{" "}
                  {fmt.format(g.values.kcal)} kcal
                </p>
              ))}
          </>
        )}
      </fieldset>
      {busy && <p role="status">Salvando…</p>}
      {error && (
        <p className="bg-amber-100 rounded-xl p-3" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Account>
    {(owner, initial, exit) => (
      <App key={owner} owner={owner} initial={initial} exit={exit} />
    )}
  </Account>,
);
