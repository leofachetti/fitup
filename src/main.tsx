import { Catalog, LabelForm } from "./Catalog";
import { useNavigation } from "./navigation";
import { Report } from "./Report";
import { Home, Menu } from "./Home";
import { Progress, image } from "./Progress";
import "./progress.css";
import { copyMeal, mealHistory } from "./repeat";
import { Repeat } from "./Repeat";
import { Breakdown } from "./Breakdown";
import { Voice } from "./Voice";
import { totals } from "./food";
import { addRecipe, addLabel } from "./cloud";
import { GoalForm } from "./GoalForm";
import { useMemo, useState, useEffect } from "react";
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
import "./voice.css";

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
  const [selectedDate, select] = useState(today);
  const [goals, setGoals] = useState<Goal[]>(initial.goals);
  const [entries, setEntries] = useState<Entry[]>(initial.entries);
  const [products, setProducts] = useState(initial.labels);
  const [product, chooseProduct] = useState<import("./food").Label>();
  const [recipes, setRecipes] = useState(initial.recipes);
  const [undo, setUndo] = useState<Entry>();
  const {
    screen,
    fromHome,
    correcting,
    mode,
    progress,
    view,
    push: open,
    tab: toggle,
    go,
    back,
    finish,
  } = useNavigation();
  const [avatar, setAvatar] = useState(initial.pref);
  const [receipt, setReceipt] = useState<Entry>();
  const home = screen === "home" || screen === "menu";
  const speaking = mode === "voice" || mode === "keyboard";
  const date = home ? today : selectedDate;
  function leaveHome(to: Parameters<typeof open>[0]) {
    select(nowInProfile().day);
    setReceipt(undefined);
    open(to);
  }
  const [editId, edit] = useState<string>();
  const editing = correcting ? entries.find((e) => e.id === editId) : undefined;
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
  useEffect(() => {
    warn("");
    renew(crypto.randomUUID());
  }, [mode, view, progress]);
  function close() {
    back();
  }
  const active = effective(goals, today);
  function storeMeal(entry: Entry) {
    persist(
      () => putMeal(owner, entry, !!editing),
      () => {
        setEntries(
          editing
            ? entries.map((e) => (e.id === editing.id ? entry : e))
            : [...entries, entry],
        );
        if (fromHome) setReceipt(entry);
        setUndo(editing ? undefined : entry);
        finish();
      },
    );
  }
  function discard(id: string) {
    persist(
      () => removeMeal(owner, id),
      () => {
        setEntries(entries.filter((a) => a.id !== id));
        setReceipt(undefined);
        setUndo(undefined);
      },
    );
  }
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
      storeMeal(entry);
    }
  }
  const history = useMemo(() => mealHistory(entries, date), [entries, date]);
  const repeat = {
    history,
    date,
    time: nowInProfile().time,
    save: (entry: Entry, time: string) =>
      storeMeal(copyMeal(entry, request, date, time)),
  };
  const diff = (goal?.kcal ?? 0) - total.kcal;
  return (
    <>
      <fieldset disabled={busy} className="min-w-0">
        {screen === "home" ? (
          <Home
            demo={!owner}
            open={leaveHome}
            avatar={image(avatar)}
            consumed={total.kcal}
            remaining={goal ? diff : undefined}
            receipt={receipt?.date === today ? receipt : undefined}
            undo={() => receipt && discard(receipt.id)}
          />
        ) : screen === "menu" ? (
          <Menu demo={!owner} open={leaveHome} close={close} exit={exit} />
        ) : (
          !speaking && (
            <>
              <header className="flex items-center justify-between">
                <h1>
                  <button
                    className="flex items-center gap-2 bg-transparent p-0"
                    aria-label="FitUp · Início"
                    onClick={() => back(0)}
                  >
                    <img src="./fitup-192.png" alt="" width="38" height="38" />
                    FitUp
                  </button>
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
              {!mode && (
                <nav className="grid grid-cols-2 gap-2 mb-4">
                  {["Diário", "Evolução"].map((title, i) => (
                    <button
                      aria-pressed={progress === !!i}
                      className="aria-pressed:bg-green-900 aria-pressed:text-white"
                      key={title}
                      onClick={() => {
                        warn("");
                        toggle(!!i);
                      }}
                    >
                      {title}
                    </button>
                  ))}
                </nav>
              )}
            </>
          )
        )}
        <div hidden={!progress || !!mode}>
          <Progress
            onAvatar={setAvatar}
            owner={owner}
            initial={initial}
            today={today}
            persist={persist}
            view={view}
            go={go}
            backOne={close}
          />
        </div>
        {home || (progress && !mode) ? null : mode === "goal" ? (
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
                  finish();
                },
              );
            }}
          />
        ) : mode === "catalog" ? (
          <Catalog
            labels={products}
            date={date}
            close={close}
            edit={(l) => {
              chooseProduct(l);
              open("label");
            }}
            register={(part) =>
              storeMeal({
                id: request,
                date,
                time: nowInProfile().time,
                name: part.name,
                parts: [part],
                values: part.values,
              })
            }
          />
        ) : mode === "label" ? (
          <LabelForm
            initial={product}
            labels={products}
            recipes={recipes}
            close={close}
            save={(l) => {
              const next = { ...l, id: request };
              persist(
                () => addLabel(owner, next),
                () => {
                  setProducts([...products, next]);
                  finish();
                },
              );
            }}
          />
        ) : mode === "repeat" ? (
          <Repeat {...repeat} close={close} />
        ) : speaking || mode === "recipes" ? (
          <Voice
            keyboard={mode === "keyboard"}
            busy={busy}
            online={!!owner}
            labels={products}
            repeat={repeat}
            close={close}
            record={speaking}
            recipes={recipes}
            correction={!!editing}
            saveRecipe={(r) =>
              persist(
                () => addRecipe(owner, { ...r, id: request }),
                () => {
                  setRecipes([...recipes, { ...r, id: request }]);
                  finish();
                },
              )
            }
            saveMeal={(name, parts) =>
              storeMeal({
                id: editing?.id ?? request,
                name,
                parts,
                values: totals(parts),
                date,
                time: editing?.time ?? nowInProfile().time,
              })
            }
          />
        ) : mode ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(e.currentTarget);
            }}
          >
            <h2>{editing ? "Editar refeição" : "Nova refeição"}</h2>
            {editing && (
              <>
                {editing.parts && (
                  <>
                    <Breakdown parts={editing.parts} />
                    <p className="text-sm">
                      Ao salvar manualmente, os totais substituem a lista de
                      ingredientes.
                    </p>
                  </>
                )}
                <button type="button" onClick={() => open("voice")}>
                  Corrigir por voz
                </button>
              </>
            )}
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
                  step="any"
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
            <Report
              date={date}
              today={today}
              entries={entries}
              goals={goals}
              targets={initial.targets}
              select={select}
            />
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
            {undo?.date === date && (
              <div className="flex items-center justify-between p-2 rounded-xl bg-green-100 mb-3">
                <span role="status">Refeição salva</span>
                <button className="underline" onClick={() => discard(undo.id)}>
                  Desfazer
                </button>
              </div>
            )}
            <button
              className="primary flex items-center justify-center gap-2"
              onClick={() => open("voice")}
            >
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="9" y="2" width="6" height="13" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
              </svg>{" "}
              Registrar por voz
            </button>
            <p className="text-xs my-2">
              O navegador pode processar a fala online. O FitUp não guarda
              áudio. Para buscar produtos desconhecidos, o FitUp pode enviar o
              nome ao Open Food Facts.{" "}
              {owner &&
                "Se necessário, a transcrição final pode ser enviada à OpenAI para interpretação."}
            </p>
            <div className="flex gap-2">
              <button className="grow" onClick={() => open("entry")}>
                + Registrar refeição
              </button>
              <button onClick={() => open("recipes")}>Receitas</button>
            </div>
            <button className="w-full mt-2" onClick={() => open("catalog")}>
              Alimentos e rótulos
            </button>
            {history.length > 0 && (
              <button
                className="w-full mt-2 bg-white border border-green-900/20"
                onClick={() => open("repeat")}
              >
                <span aria-hidden="true">↻ </span>Repetir refeição
              </button>
            )}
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
                      edit(e.id);
                      open("modify");
                    }}
                  >
                    {e.time} · {e.name} · {fmt.format(e.values.kcal)} kcal
                  </button>
                  <button
                    onClick={() =>
                      confirm("Excluir esta refeição?") && discard(e.id)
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
      {busy && !speaking && <p role="status">Salvando…</p>}
      {error && (
        <p className="bg-amber-100 rounded-xl p-3 save-error" role="alert">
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
