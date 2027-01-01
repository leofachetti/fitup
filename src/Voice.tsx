import { Wave } from "./Home";
import { useInterpreter } from "./interpret";
import { useMatches, Results } from "./Lookup";
import { resolved, exact } from "./search";
import { Breakdown } from "./Breakdown";
import { Review, type RepeatProps } from "./Repeat";
import { repeatCommand } from "./repeat";
import { useEffect, useRef, useState } from "react";
import {
  latest,
  recipeKey,
  parse,
  portion,
  totals,
  validName,
  labelFoods,
  type Part,
  type Recipe,
} from "./food";
type Recognition = {
  lang: string;
  interimResults: boolean;
  start(): void;
  abort(): void;
  stop?(): void;
  onresult: (event: {
    results: ArrayLike<{
      0: { transcript: string; confidence?: number };
      isFinal: boolean;
    }>;
  }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
};
type Engine = new () => Recognition;
const speech = window as Window & {
  SpeechRecognition?: Engine;
  webkitSpeechRecognition?: Engine;
};
const EngineClass = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export function Voice({
  keyboard,
  busy,
  online,
  labels,
  repeat,
  recipes,
  saveRecipe,
  saveMeal,
  close,
  record,
  correction,
}: {
  keyboard: boolean;
  busy: boolean;
  online: boolean;
  labels: import("./food").Label[];
  repeat: RepeatProps;
  recipes: Recipe[];
  saveRecipe: (r: Recipe) => void;
  saveMeal: (name: string, parts: Part[]) => void;
  close: () => void;
  record: boolean;
  correction?: boolean;
}) {
  const [recipe, setRecipe] = useState(!record),
    [name, setName] = useState(""),
    [count, setCount] = useState("1"),
    [text, setText] = useState(""),
    [message, say] = useState(""),
    [listening, hear] = useState(false);
  const [spoken, heard] = useState(false);
  const [lookupOnline, allow] = useState(false);
  const [confident, trust] = useState(false);
  const sent = useRef(false);
  const ref = useRef<Recognition | null>(null);
  function stop() {
    const old = ref.current;
    ref.current = null;
    old?.abort();
    hear(false);
  }
  function start() {
    setText("");
    ai.reset();
    heard(false);
    trust(false);
    allow(false);
    sent.current = false;
    if (!EngineClass) {
      say("Use o microfone do teclado ou digite a refeição.");
      return;
    }
    try {
      const mic = new EngineClass();
      ref.current = mic;
      mic.lang = "pt-BR";
      mic.interimResults = true;
      let final = false,
        clear = false;
      mic.onresult = (e) => {
        if (ref.current !== mic) return;
        const results = Array.from(e.results);
        final = results.length > 0 && results.every((r) => r.isFinal);
        clear = results.every((r) => (r[0].confidence ?? 0) >= 0.9);
        setText(results.map((r) => r[0].transcript).join(" "));
      };
      mic.onerror = (e) => {
        if (ref.current !== mic) return;
        stop();
        say(
          e.error === "not-allowed"
            ? "Microfone bloqueado. Libere a permissão ou use o teclado."
            : "Não consegui ouvir. Tente de novo ou use o teclado.",
        );
      };
      mic.onend = () => {
        if (ref.current !== mic) return;
        ref.current = null;
        hear(false);
        heard(final);
        trust(final && clear);
        if (!final) say("Fala incompleta. Confira o texto antes de salvar.");
      };
      say("");
      hear(true);
      mic.start();
    } catch {
      stop();
      say("Microfone indisponível. Use o teclado.");
    }
  }
  useEffect(() => {
    if (record && !keyboard) start();
    return () => {
      const old = ref.current;
      ref.current = null;
      old?.abort();
    };
  }, []);
  const repeating = record && !recipe && !correction && repeatCommand(text);
  const local = parse(text, recipes, labels);
  const needsAI =
    online &&
    record &&
    !recipe &&
    !repeating &&
    !listening &&
    local.unknown.some((item) => !local.queries.some((q) => q.raw === item));
  const ai = useInterpreter(text, needsAI, spoken);
  const parsed = ai.suggestion ? parse(ai.suggestion, recipes, labels) : local;
  const search = useMatches(
    ai.suggestion ?? text,
    parsed.queries,
    !listening && !repeating && !ai.pending,
    online && (spoken || lookupOnline || !!ai.suggestion),
  );
  const parts = [...parsed.parts, ...resolved(search.matches)];
  const unknown = parsed.unknown.filter(
    (raw) => !search.matches.some((m) => m.query.raw === raw && m.selected),
  );
  const mealName = parts
    .map((p) => p.name)
    .join(" + ")
    .slice(0, 80);

  const personal = labelFoods(labels);
  const allowed =
    validName(name) &&
    !personal.some((f) => recipeKey(f.name) === recipeKey(name));
  const total = totals(parts);
  const existing = latest(recipes).find(
    (r) => recipeKey(r.name) === recipeKey(name),
  );
  const ready =
    !listening &&
    parts.length > 0 &&
    parts.length <= 60 &&
    !search.pending &&
    !unknown.length &&
    parsed.queries.length === resolved(search.matches).length &&
    Object.values(total).every((v) => v <= 99999);
  useEffect(() => {
    if (
      ready &&
      !ai.suggestion &&
      spoken &&
      confident &&
      parsed.precise &&
      record &&
      !correction &&
      !recipe &&
      !repeating &&
      !sent.current &&
      search.matches.every(
        (m) =>
          m.selected?.source.startsWith("TACO") &&
          m.choices.length === 1 &&
          exact(m.selected, m.query.name),
      )
    ) {
      sent.current = true;
      saveMeal(mealName, parts);
    }
  }, [ready, spoken, confident]);
  if (
    record &&
    (listening || busy || (spoken && (ai.pending || search.pending)))
  ) {
    return (
      <div className="speak capture">
        <header>
          <button aria-label="Voltar" onClick={close}>
            ‹
          </button>
          <h1>Registrar consumo</h1>
        </header>
        <section role="status">
          <Wave />
          <h2>
            {listening
              ? "Ouvindo…"
              : busy
                ? "Salvando…"
                : "Identificando os alimentos…"}
          </h2>
          <p className="wrap-anywhere">{text}</p>
        </section>
        {listening && (
          <button
            className="talk"
            aria-label="Parar de ouvir"
            onClick={() => {
              const mic = ref.current;
              if (mic?.stop) mic.stop();
              else stop();
            }}
          >
            <span>
              <i />
            </span>
          </button>
        )}
        {!busy && <button onClick={close}>Cancelar</button>}
      </div>
    );
  }
  return (
    <div className={record ? "speak review" : undefined}>
      <div className="flex items-center justify-between">
        <h2>
          {recipe
            ? "Receitas"
            : correction
              ? "Corrigir refeição"
              : keyboard
                ? "Digitar consumo"
                : "Registrar por voz"}
        </h2>
        <button onClick={close}>Voltar</button>
      </div>
      {recipe &&
        latest(recipes).map((r) => (
          <div key={r.id} className="my-3 rounded-xl bg-white p-3">
            <b className="wrap-anywhere">{r.name}</b> ·{" "}
            {fmt(portion(r, 1).values.kcal)} kcal por porção
            <details>
              <summary>Ingredientes</summary>
              <Breakdown parts={r.parts} />
            </details>
            <button
              className="mt-2"
              onClick={() => {
                stop();
                setRecipe(false);
                setText(r.name);
              }}
            >
              Usar receita
            </button>
            <button
              className="mt-2 ml-2"
              onClick={() => {
                stop();
                setName(r.name);
                setCount(String(r.portions));
                setText(
                  r.parts
                    .map((p) => [p.amount, p.unit, "de", p.name].join(" "))
                    .join(" mais "),
                );
              }}
            >
              Editar
            </button>
          </div>
        ))}
      {recipe && (
        <>
          <h2 className="mt-4">
            {existing ? "Editar receita" : "Nova receita"}
          </h2>
          <label>
            Nome da receita
            <input
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {name && !allowed && (
            <p>Use um nome curto e distinto dos alimentos, como “Meu café”.</p>
          )}
          <label>
            Rendimento em porções
            <input
              type="number"
              min="0.01"
              max="9999"
              step="0.01"
              inputMode="decimal"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </label>
        </>
      )}
      {record && !correction && (
        <p className="mt-2 text-sm">Confira os itens antes de registrar.</p>
      )}
      <label>
        {recipe ? "Ingredientes" : "O que você consumiu?"}
        <textarea
          className="w-full bg-white rounded-xl border border-green-900/30 p-3"
          autoFocus={keyboard}
          rows={3}
          readOnly={listening}
          placeholder="100 g de frango mais 200 g de arroz integral"
          value={text}
          onChange={(e) => {
            ai.reset();
            heard(false);
            allow(false);
            trust(false);
            setText(e.target.value);
          }}
        />
      </label>
      <button className="w-full" onClick={listening ? stop : start}>
        {listening ? "Parar de ouvir" : text ? "Ditar novamente" : "Ditar"}
      </button>
      <p role="status">{message}</p>
      {repeating ? (
        listening ? null : repeat.history.length > 1 &&
          repeat.history[0].entry.date === repeat.history[1].entry.date &&
          repeat.history[0].entry.time === repeat.history[1].entry.time ? (
          <p role="alert">
            Há refeições diferentes nesse horário. Volte ao diário e escolha em
            Repetir refeição.
          </p>
        ) : repeat.history.length ? (
          <Review entry={repeat.history[0].entry} {...repeat} />
        ) : (
          <p role="alert">Nenhuma refeição até esta data.</p>
        )
      ) : (
        <>
          <details className="my-2 text-sm">
            <summary className="cursor-pointer py-3 font-semibold underline underline-offset-4">
              Como ditar?
            </summary>
            <ul className="list-disc space-y-2 pl-5 pb-3">
              <li>“100 g de frango e 200 g de arroz integral”</li>
              <li>“Meia porção de crepioca”</li>
              {record && !correction && <li>“Repetir a última refeição”</li>}
            </ul>
          </details>
          {ai.pending && <p role="status">Interpretando com a OpenAI…</p>}
          {ai.message && (
            <p role="status" className="mb-3">
              {ai.message}
            </p>
          )}
          {needsAI &&
            !spoken &&
            !ai.pending &&
            !ai.suggestion &&
            !ai.message &&
            text.length <= 500 && (
              <button className="w-full mb-3" onClick={ai.ask}>
                Interpretar texto com a OpenAI
              </button>
            )}
          {ai.suggestion && (
            <div className="bg-green-50 rounded-2xl p-3 mb-3 wrap-anywhere">
              <strong>Confira o que a IA entendeu</strong>
              <p>{ai.suggestion}</p>
              <small>Compare com o texto original antes de registrar.</small>
            </div>
          )}
          <Results {...search} />
          {!listening &&
            online &&
            !spoken &&
            !lookupOnline &&
            search.matches.some((m) => !m.choices.length) && (
              <button onClick={() => allow(true)}>
                Buscar no Open Food Facts
              </button>
            )}
          {!listening &&
            !search.pending &&
            !ai.pending &&
            !ai.message &&
            text &&
            unknown.some(
              (raw) =>
                !search.matches.some(
                  (m) => m.query.raw === raw && m.choices.length,
                ),
            ) && (
              <p
                role="alert"
                className="rounded-xl p-3 bg-amber-100 wrap-anywhere"
              >
                Confira a quantidade e o alimento em “{unknown.join("”, “")}”.
                Corrija o texto ou use o registro manual.
              </p>
            )}
          {parts.length > 0 && (
            <>
              <Breakdown parts={parts} />
              <div className="bg-green-900 text-white rounded-2xl p-4 mb-3">
                <strong className="text-2xl">{fmt(total.kcal)} kcal</strong>
                <p className="text-sm">
                  Proteínas {fmt(total.proteina)} g · Carboidratos{" "}
                  {fmt(total.carbo)} g · Gorduras {fmt(total.gordura)} g
                </p>
                {recipe && Number(count) > 0 && (
                  <p>{fmt(total.kcal / Number(count))} kcal por porção</p>
                )}
              </div>
            </>
          )}
          {existing && <p>Uma nova versão manterá os registros anteriores.</p>}
          <button
            className="primary disabled:opacity-50"
            disabled={
              !ready ||
              (recipe &&
                (!allowed || !(Number(count) >= 0.01 && Number(count) <= 9999)))
            }
            onClick={() => {
              if (recipe)
                saveRecipe({
                  id: crypto.randomUUID(),
                  name: name.trim(),
                  parts,
                  portions: Number(count),
                });
              else
                saveMeal(
                  parts
                    .map((p) => p.name)
                    .join(" + ")
                    .slice(0, 80),
                  parts,
                );
            }}
          >
            {recipe
              ? existing
                ? "Salvar nova versão"
                : "Salvar receita"
              : correction
                ? "Salvar correção"
                : "Registrar consumo"}
          </button>
        </>
      )}
    </div>
  );
}
