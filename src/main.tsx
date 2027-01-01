import { Preferences, Icon } from "./Preferences";
import { Recipes, RecipeDetail } from "./Recipes";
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
import "./diary.css";
import { Balance, Calendar, Thumb, GoalHistory } from "./Diary";
import { br, defaults } from "./measures";

const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const labels = [
  "Calorias (kcal)",
  "Proteínas (g)",
  "Carboidratos (g)",
  "Gorduras (g)",
];
import { Account } from "./Account";
import {
  loadSummary,
  loadDiary,
  type Summary,
  addGoal,
  civil,
  putMeal,
  removeMeal,
  write,
  type Diary,
} from "./cloud";
function App({ owner, exit }: { owner: string; exit: () => void }) {
  const [initial, hydrate] = useState<Diary>(() => ({
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    goals: [],
    targets: {},
    entries: [],
    labels: [],
    recipes: [],
    assessments: [],
    pref: defaults,
  }));
  const [loaded, markLoaded] = useState(!owner);
  const [summary, setSummary] = useState<Summary>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const nowInProfile = () =>
    civil(new Date(), loaded ? initial.zone : (summary?.zone ?? initial.zone));
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [request, renew] = useState(() => crypto.randomUUID());
  async function persist(
    action: Parameters<typeof write>[1],
    done: () => void,
  ) {
    if (busy) return;
    if (owner && !navigator.onLine)
      return warn(
        "Sem conexão. A alteração não foi enviada. Reconecte-se e tente salvar novamente.",
      );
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
  const [chosenRecipe, chooseRecipe] = useState<import("./food").Recipe>();
  const [recipes, setRecipes] = useState(initial.recipes);
  const [undo, setUndo] = useState<Entry>();
  const {
    screen,
    fromHome,
    correcting,
    mode,
    progress,
    view,
    draftNav,
    push: open,
    tab: toggle,
    go,
    back,
    finish,
  } = useNavigation();
  const [avatar, setAvatar] = useState(initial.pref);
  const [receipt, setReceipt] = useState<Entry>();
  const home =
    screen === "home" || screen === "menu" || screen === "preferences";
  const speaking = mode === "voice" || mode === "keyboard";
  const date = home ? today : selectedDate;
  const details = screen !== "home" && screen !== "menu";
  useEffect(() => {
    if (loaded || details || summary) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    let active = true;
    fail(false);
    loadSummary(initial.zone, controller.signal)
      .then((result) => {
        if (!active) return;
        setSummary(result);
        setToday(result.day);
        setAvatar({
          ...defaults,
          avatar: result.avatar ?? defaults.avatar,
          color: result.color ?? defaults.color,
        });
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [loaded, details, initial.zone, summary, attempt]);

  useEffect(() => {
    if (loaded || !details) return;
    let active = true;
    fail(false);
    const timeout = window.setTimeout(() => {
      active = false;
      fail(true);
    }, 20000);
    loadDiary(owner)
      .then((diary) => {
        if (!active) return;
        const day = civil(new Date(), diary.zone).day;
        setToday(day);
        select(day);
        hydrate(diary);
        setGoals(diary.goals);
        setEntries(diary.entries);
        setProducts(diary.labels);
        setRecipes(diary.recipes);
        setAvatar(diary.pref);
        markLoaded(true);
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [owner, loaded, details, attempt]);
  function leaveHome(to: Parameters<typeof open>[0]) {
    fail(false);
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
        setSummary(undefined);
        if (!mode && date === today) select(next);
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [today, mode, date, summary?.zone, initial.zone]);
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
  function discard(id: string, leave = false) {
    persist(
      () => removeMeal(owner, id),
      () => {
        setEntries(entries.filter((a) => a.id !== id));
        setReceipt(undefined);
        setUndo(undefined);
        if (leave) finish();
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
        parts:
          editing && fields.every((k) => values[k] === editing.values[k])
            ? editing.parts
            : undefined,
      };
      storeMeal(entry);
    }
  }
  const history = useMemo(() => mealHistory(entries, date), [entries, date]);
  const repeat = {
    draftNav,
    recipes,
    labels: products,
    history,
    date,
    time: nowInProfile().time,
    save: (entry: Entry, time: string) =>
      storeMeal(copyMeal(entry, request, date, time)),
  };
  const kitchen =
    mode === "catalog" ||
    mode === "label" ||
    mode === "recipes" ||
    mode === "recipeEdit" ||
    mode === "recipeDetail";
  const journal =
    kitchen ||
    screen === "diary" ||
    mode === "calendar" ||
    mode === "timeline" ||
    mode === "report" ||
    mode === "goal" ||
    mode === "entry" ||
    mode === "modify";
  const dayEntries =
    screen !== "diary"
      ? []
      : entries
          .filter((e) => e.date === date)
          .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  function viewDay(day: string) {
    select(day);
    finish();
  }
  const diff = (goal?.kcal ?? 0) - total.kcal;
  const status = failed ? (
    <div>
      <p role="alert">
        {navigator.onLine ? "Seu diário não abriu" : "Sem conexão"}
      </p>
      <button onClick={() => retry(attempt + 1)}>Tentar novamente</button>
      <button onClick={exit}>Sair</button>
    </div>
  ) : null;
  if (!loaded && details && !speaking)
    return (
      <section className="access">
        <button onClick={close}>Voltar</button>
        {status ?? <p role="status">Carregando dados…</p>}
      </section>
    );
  return (
    <>
      <fieldset
        disabled={busy}
        className={
          journal
            ? kitchen
              ? "journal kitchen min-w-0"
              : "journal min-w-0"
            : progress && !mode
              ? "evolution min-w-0"
              : "min-w-0"
        }
      >
        {screen === "preferences" ? (
          <Preferences
            zone={initial.zone}
            demo={!owner}
            avatar={image(avatar)}
            open={leaveHome}
            exit={exit}
            close={close}
          />
        ) : screen === "home" ? (
          <Home
            demo={!owner}
            open={leaveHome}
            avatar={image(avatar)}
            consumed={loaded ? total.kcal : summary?.consumed}
            remaining={
              loaded
                ? goal
                  ? diff
                  : undefined
                : summary?.goal != null
                  ? summary.goal - summary.consumed
                  : undefined
            }
            error={status}
            receipt={receipt?.date === today ? receipt : undefined}
            undo={() => receipt && discard(receipt.id)}
          />
        ) : screen === "menu" ? (
          <Menu demo={!owner} open={leaveHome} close={close} exit={exit} />
        ) : journal ? (
          <header className="journal-head">
            <button aria-label="Voltar" onClick={close}>
              ‹
            </button>
            <h1>
              <button onClick={() => back(0)} aria-label="FitUp · Início">
                {screen === "diary"
                  ? "Diário · " + (date === today ? "Hoje" : br(date))
                  : "FitUp"}
              </button>
            </h1>
            {screen === "diary" ? (
              <button onClick={() => toggle(true)} aria-label="Evolução">
                <img src={image(avatar)} alt="" />
              </button>
            ) : kitchen ? (
              <img alt="" src={image(avatar)} />
            ) : (
              <span />
            )}
          </header>
        ) : (
          !speaking &&
          !progress && (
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
            </>
          )
        )}
        {kitchen && !owner && (
          <p className="demo-note text-center">
            Prévia · Dados apagados ao recarregar
          </p>
        )}
        <div hidden={!progress || !!mode}>
          {loaded && (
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
          )}
        </div>
        {home || (progress && !mode) ? null : mode === "calendar" ? (
          <Calendar
            date={date}
            today={today}
            entries={entries}
            select={viewDay}
          />
        ) : mode === "report" ? (
          <Report
            date={date}
            today={today}
            entries={entries}
            goals={goals}
            targets={initial.targets}
            select={viewDay}
          />
        ) : mode === "timeline" ? (
          <GoalHistory
            goals={goals}
            today={today}
            create={() => open("goal")}
          />
        ) : mode === "goal" ? (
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
        ) : mode === "recipes" ? (
          <Recipes
            recipes={recipes}
            choose={(r) => {
              chooseRecipe(r);
              open(r ? "recipeDetail" : "recipeEdit");
            }}
          />
        ) : mode === "recipeDetail" && chosenRecipe ? (
          <RecipeDetail
            recipe={chosenRecipe}
            date={date}
            edit={() => open("recipeEdit")}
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
        ) : speaking || mode === "recipeEdit" ? (
          <Voice
            pending={!loaded}
            loadError={status}
            initialRecipe={speaking ? undefined : chosenRecipe}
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
            <h2>{editing ? "Editar refeição" : "Registro manual"}</h2>
            <p className="day-stamp">
              {br(date)} · {initial.zone.replaceAll("_", " ")}
            </p>
            {editing && (
              <div className="meal-hero">
                <Thumb name={editing.name} />
                <div>
                  <b>{editing.name}</b>
                  <p>
                    {fmt.format(editing.values.kcal)} kcal · {editing.time}
                  </p>
                </div>
              </div>
            )}
            {editing && (
              <>
                {editing.parts && (
                  <>
                    <Breakdown parts={editing.parts} />
                    <p className="text-sm">
                      Se alterar as calorias ou os macros, os novos totais
                      substituem a lista de ingredientes.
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
            {editing && (
              <button
                className="remove"
                type="button"
                onClick={() =>
                  confirm("Excluir esta refeição?") && discard(editing.id, true)
                }
              >
                Excluir refeição
              </button>
            )}
          </form>
        ) : (
          <>
            {!owner && (
              <p className="demo-note">
                Prévia · Os dados serão apagados ao recarregar
              </p>
            )}
            <div className="day-picker">
              <button onClick={() => open("calendar")}>Histórico</button>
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
            <Balance goal={goal} total={total} />
            {undo?.date === date && (
              <div className="flex items-center justify-between p-2 rounded-xl bg-green-100 mb-3">
                <span role="status">Refeição salva</span>
                <button className="underline" onClick={() => discard(undo.id)}>
                  Desfazer
                </button>
              </div>
            )}
            <div className="feed">
              <div className="feed-head">
                <h2>Refeições</h2>
                <button onClick={() => open("goal")}>Definir meta</button>
              </div>
              {!dayEntries.length && (
                <p className="empty-note">
                  <Icon name="calendar" />
                  Nenhum registro neste dia.
                </p>
              )}
              {dayEntries.map((e) => (
                <article key={e.id}>
                  <button
                    className="meal-link"
                    onClick={() => {
                      edit(e.id);
                      open("modify");
                    }}
                  >
                    <Thumb name={e.name} />
                    <span>
                      <b>{e.name}</b>
                      <small>
                        {e.time} · {fmt.format(e.values.kcal)} kcal
                      </small>
                    </span>
                    <span aria-hidden="true">›</span>
                  </button>
                </article>
              ))}
            </div>
            <div className="record-row">
              <button className="primary" onClick={() => open("voice")}>
                <svg
                  aria-hidden="true"
                  width="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="9" y="2" width="6" height="13" rx="3" />
                  <path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
                </svg>
                Registrar por voz
              </button>
              <button
                aria-label="Registrar refeição"
                onClick={() => open("entry")}
              >
                ＋
              </button>
            </div>
            {!dayEntries.length && (
              <button className="empty-type" onClick={() => open("keyboard")}>
                Digitar consumo
              </button>
            )}
            <div className="options">
              <button onClick={() => open("report")}>
                Resumo semanal e mensal
              </button>
              <button onClick={() => open("timeline")}>
                Histórico de metas
              </button>
              {history.length > 0 && (
                <button onClick={() => open("repeat")}>Repetir refeição</button>
              )}
              <button onClick={() => open("recipes")}>Receitas</button>
              <button onClick={() => open("catalog")}>
                Alimentos e rótulos
              </button>
            </div>
            <div className="diary-foot">
              <small>{initial.zone.replaceAll("_", " ")}</small>
              <button onClick={exit}>{owner ? "Sair" : "Entrar"}</button>
            </div>
            <details className="privacy">
              <summary>Privacidade da voz</summary>O navegador pode processar a
              fala online. O FitUp não guarda áudio.{" "}
              {owner &&
                "O nome pode ir ao Open Food Facts e a fala final à OpenAI, se necessário."}
            </details>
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
          <button onClick={() => warn("")}>Fechar</button>
        </p>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Account>
    {(owner, exit) => <App key={owner} owner={owner} exit={exit} />}
  </Account>,
);
