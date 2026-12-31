import { useMatches, Results } from "./Lookup";
import { resolved, exact } from "./search";
import { Breakdown } from "./Breakdown";
import { Review, type RepeatProps } from "./Repeat";
import { repeatCommand } from "./repeat";
import { useEffect, useRef, useState } from "react";
import {
  foods,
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
    if (record) start();
    return () => {
      const old = ref.current;
      ref.current = null;
      old?.abort();
    };
  }, []);
  const repeating = record && !recipe && !correction && repeatCommand(text);
  const parsed = parse(text, recipes, labels);
  const search = useMatches(
    text,
    parsed.queries,
    !listening && !repeating,
    online && (spoken || lookupOnline),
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
  return (
    <>
      <div className="flex items-center justify-between">
        <h2>
          {recipe
            ? "Receitas"
            : correction
              ? "Corrigir refeição"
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
        <p className="mt-2 text-sm">
          Diga o peso e o preparo ou “repetir a última refeição”. Falas
          inequívocas podem ser registradas automaticamente. Use Desfazer no
          diário.
        </p>
      )}
      <label>
        {recipe ? "Ingredientes" : "O que você comeu?"}
        <textarea
          className="w-full bg-white rounded-xl border border-green-900/30 p-3"
          rows={3}
          readOnly={listening}
          placeholder="100 g de frango mais 200 g de arroz integral"
          value={text}
          onChange={(e) => {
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
          <details className="my-3 text-sm">
            <summary>Alimentos e medidas disponíveis</summary>
            <p>
              Use g ou kg para peso e ml ou litros para rótulos em ml. Dizer
              apenas o nome do produto usa uma porção do rótulo. Um ovo equivale
              a 50 g e uma banana a 118 g. Confira o preparo.
            </p>
            {personal.map((f) => (
              <p key={f.source}>
                {f.name} · {f.base} {f.unit} por porção
              </p>
            ))}
            {foods.map((f) => (
              <p key={f.name}>
                {f.name} · {f.source}
              </p>
            ))}
            <p>
              Para receitas, diga o nome ou “meia porção de” e o nome. Separe os
              itens com “mais”.
            </p>
          </details>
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
                : "Confirmar refeição"}
          </button>
        </>
      )}
    </>
  );
}
