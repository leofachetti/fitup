import { Panel, Icon } from "./Preferences";
import { Title, Macros } from "./Recipes";
import { Thumb } from "./Diary";
import { ResolveItem } from "./ResolveItem";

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
  totals,
  validName,
  labelFoods,
  type Part,
  type Recipe,
} from "./food";
import { EngineClass, type Recognition } from "./speech";
import { DraftEditor } from "./DraftEditor";
import { resizePart } from "./draft";
const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export function Voice({
  initialRecipe,
  keyboard,
  busy,
  online,
  labels,
  repeat,
  recipes,
  pending,
  loadError,
  saveRecipe,
  saveMeal,
  close,
  record,
  correction,
}: {
  pending: boolean;
  loadError: React.ReactNode;
  keyboard: boolean;
  busy: boolean;
  online: boolean;
  labels: import("./food").Label[];
  repeat: RepeatProps;
  recipes: Recipe[];
  saveRecipe: (r: Recipe) => void;
  saveMeal: (name: string, parts: Part[]) => void;
  close: () => void;
  initialRecipe?: Recipe;
  record: boolean;
  correction?: boolean;
}) {
  const recipe = !record;
  const [saved, keep] = useState<Part[]>(initialRecipe?.parts ?? []);
  const [name, setName] = useState(initialRecipe?.name ?? ""),
    [count, setCount] = useState(
      String(initialRecipe?.portions ?? 1).replace(".", ","),
    ),
    [text, setText] = useState(""),
    [message, say] = useState(""),
    [listening, hear] = useState(false);
  const [blocked, block] = useState(false);
  const [spoken, heard] = useState(false);
  const [lookupOnline, allow] = useState(false);
  const [confident, trust] = useState(false);
  const [fixes, fix] = useState<Record<number, Part>>({});
  const [amounts, adjust] = useState<Record<string, string>>({});
  const [draft, updateDraft] = useState<Part[]>();
  function resetItems() {
    updateDraft(undefined);
    fix({});
    adjust({});
  }
  const sent = useRef(false);
  const ref = useRef<Recognition | null>(null);
  function stop() {
    const old = ref.current;
    ref.current = null;
    old?.abort();
    hear(false);
  }
  function start() {
    block(false);
    resetItems();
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
        if (
          record &&
          (e.error === "not-allowed" || e.error === "service-not-allowed")
        )
          block(true);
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
  const local =
    recipe && !text.trim()
      ? { parts: [], queries: [], unknown: [], precise: false }
      : parse(text, recipes, labels);
  const needsAI =
    !pending &&
    online &&
    record &&
    !recipe &&
    !repeating &&
    !listening &&
    local.unknown.some((item) => !local.queries.some((q) => q.raw === item));
  const ai = useInterpreter(text, needsAI, spoken);
  const suggested = ai.suggestion
    ? parse(ai.suggestion, recipes, labels)
    : undefined;
  // Never replace a structured list with a shorter interpretation.
  // "Foi uma bebida, bebi 269 ml" is one drink, not two foods.
  const expected =
    local.parts.length +
    local.unknown.filter(
      (raw) =>
        !/^(?:(?:bebi|tomei|comi) )?\d+(?:[.,]\d+)? ?(?:g|gramas?|kg|ml|litros?|l)$/.test(
          raw,
        ),
    ).length;
  const dropped =
    suggested && suggested.parts.length + suggested.unknown.length < expected;
  const parsed = suggested && !dropped ? suggested : local;
  useEffect(() => resetItems(), [ai.suggestion]);
  const search = useMatches(
    ai.suggestion ?? text,
    parsed.queries,
    !pending && !listening && !repeating && !ai.pending,
    online && (spoken || lookupOnline || !!ai.suggestion),
  );
  const rows = (draft ?? parsed.parts).map((part, i) => ({
    key: "p" + i,
    part,
  }));
  const missing: {
    raw: string;
    i: number;
    query?: (typeof parsed.queries)[number];
  }[] = [];
  const seen = new Set<number>();
  let undecided = false;
  if (!draft)
    parsed.unknown.forEach((raw, i) => {
      const j = parsed.queries.findIndex(
        (q, k) => q.raw === raw && !seen.has(k),
      );
      if (j >= 0) seen.add(j);
      const match = search.matches[j];
      const part = fixes[i] ?? (match && resolved([match])[0]);
      if (part) rows.push({ key: "u" + i, part });
      else if (match?.choices.length) undecided = true;
      else missing.push({ raw, i, query: parsed.queries[j] });
    });
  const incomplete =
    missing.length > 0 || undecided || search.pending || ai.pending;
  let invalid = false;
  const parts = rows.map(({ part, key }) => {
    if (amounts[key] === undefined) return part;
    const amount = Number(amounts[key].replace(",", "."));
    if (!(amount >= 0.01 && amount <= 99999)) {
      invalid = true;
      return part;
    }
    return resizePart(part, amount);
  });
  const allParts = [...saved, ...parts];
  const yieldCount = Number(count.replace(",", "."));
  const yieldOk =
    /^\d+([.,]\d{1,2})?$/.test(count) &&
    yieldCount >= 0.01 &&
    yieldCount <= 9999;
  const mealName = parts
    .map((p) => p.name)
    .join(" + ")
    .slice(0, 80);

  const personal = labelFoods(labels);
  const allowed =
    !repeatCommand(name) &&
    validName(name) &&
    !personal.some((f) => recipeKey(f.name) === recipeKey(name));
  const total = totals(allParts);
  const existing = latest(recipes).find(
    (r) => recipeKey(r.name) === recipeKey(name),
  );
  const ready =
    !pending &&
    !listening &&
    allParts.length > 0 &&
    allParts.length <= 60 &&
    !incomplete &&
    !invalid &&
    Object.values(total).every((v) => v <= 99999);
  useEffect(() => {
    if (
      ready &&
      !draft &&
      !Object.keys(fixes).length &&
      !Object.keys(amounts).length &&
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
  if (blocked)
    return (
      <Panel title="Microfone bloqueado" back={close}>
        <div className="access access-mail">
          <Icon name="muted" />
          <p role="alert">
            Permita o acesso ao microfone nas configurações do site no
            navegador.
          </p>
          <button className="primary" onClick={start}>
            Tentar novamente
          </button>
          <button
            className="line"
            onClick={() => {
              block(false);
              say("");
              requestAnimationFrame(() =>
                document.querySelector("textarea")?.focus(),
              );
            }}
          >
            Digitar
          </button>
        </div>
      </Panel>
    );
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
      {record ? (
        <div className="flex items-center justify-between">
          <h2>
            {correction
              ? "Corrigir refeição"
              : keyboard
                ? "Digitar consumo"
                : "Registrar por voz"}
          </h2>
          <button onClick={close}>Voltar</button>
        </div>
      ) : (
        <>
          <Title>{initialRecipe ? "Editar receita" : "Nova receita"}</Title>
          <label>
            Nome da receita
            <input
              placeholder="Ex. Mingau de aveia"
              readOnly={!!initialRecipe}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {name && !allowed && (
            <p role="alert">
              Use um nome único, como “Meu café”. Evite juntar itens com “e”,
              “mais” ou “com”.
            </p>
          )}
          <label>
            Rendimento em porções
            <input
              inputMode="decimal"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </label>
          {!yieldOk && (
            <p role="alert">
              Informe de 0,01 a 9.999 porções, com até duas casas decimais.
            </p>
          )}
          {saved.map((p, i) => (
            <div key={i} className="k-row">
              <Thumb name={p.name} />
              <span>
                {p.name}
                <small>
                  {fmt(p.amount)} {p.unit} · {fmt(p.values.kcal)} kcal
                </small>
              </span>
              <button
                aria-label={"Remover " + p.name}
                onClick={() => keep(saved.filter((_, j) => i !== j))}
              >
                ×
              </button>
            </div>
          ))}
        </>
      )}
      {record && !correction && (
        <p className="mt-2 text-sm">Confira os itens antes de registrar.</p>
      )}
      {draft ? (
        <button
          className="w-full mt-3"
          onClick={() => {
            resetItems();
            setText("");
            heard(false);
            trust(false);
            ai.reset();
            allow(false);
          }}
        >
          Recomeçar descrição
        </button>
      ) : (
        <>
          <label>
            {recipe
              ? saved.length
                ? "Adicionar ingredientes"
                : "Ingredientes"
              : "O que você consumiu?"}
            <textarea
              className="w-full bg-white rounded-xl border border-green-900/30 p-3"
              autoFocus={keyboard}
              rows={recipe ? 2 : 3}
              readOnly={listening}
              placeholder={
                recipe
                  ? "Ex. 30 g de aveia e uma banana"
                  : "100 g de frango mais 200 g de arroz integral"
              }
              value={text}
              onChange={(e) => {
                resetItems();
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
        </>
      )}
      <p role="status">{message}</p>
      {pending ? (
        (loadError ?? <p role="status">Carregando alimentos…</p>)
      ) : repeating ? (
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
          {!draft && (
            <>
              <details className="my-2 text-sm">
                <summary className="cursor-pointer py-3 font-semibold underline underline-offset-4">
                  Como ditar?
                </summary>
                <ul className="list-disc space-y-2 pl-5 pb-3">
                  <li>“100 g de frango e 200 g de arroz integral”</li>
                  <li>“Meia porção de crepioca”</li>
                  {record && !correction && (
                    <li>“Repetir a última refeição”</li>
                  )}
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
                !Object.keys(fixes).length &&
                text.length <= 500 && (
                  <button className="w-full mb-3" onClick={ai.ask}>
                    Interpretar texto com a OpenAI
                  </button>
                )}
              {ai.suggestion && (
                <div className="bg-green-50 rounded-2xl p-3 mb-3 wrap-anywhere">
                  <strong>Confira o que a IA entendeu</strong>
                  <p>{ai.suggestion}</p>
                  <small>
                    Compare com o texto original antes de registrar.
                  </small>
                </div>
              )}
              <Results {...search} />
              {!listening &&
                online &&
                !spoken &&
                !lookupOnline &&
                !Object.keys(fixes).length &&
                search.matches.some((m) => !m.choices.length) && (
                  <button onClick={() => allow(true)}>
                    Buscar no Open Food Facts
                  </button>
                )}
              {dropped && (
                <p role="alert">
                  A IA retornou menos itens. Mantivemos a lista original.
                </p>
              )}
              {!listening &&
                !ai.pending &&
                !search.pending &&
                text &&
                missing.map(({ raw, i, query }) => (
                  <ResolveItem
                    key={JSON.stringify([text, ai.suggestion, i])}
                    raw={raw}
                    query={query}
                    online={online && record && !recipe}
                    labels={labels}
                    recipes={recipes}
                    apply={(part) => {
                      trust(false);
                      fix((prev) => ({ ...prev, [i]: part }));
                    }}
                  />
                ))}
            </>
          )}
          {allParts.length > 0 && (
            <>
              {parts.length > 0 && <Breakdown parts={parts} />}
              {recipe && parts.length > 0 && (
                <button
                  className="k-outline"
                  disabled={!ready}
                  onClick={() => {
                    keep(allParts);
                    resetItems();
                    setText("");
                    heard(false);
                    allow(false);
                    say("");
                  }}
                >
                  + Adicionar à lista
                </button>
              )}
              {record && ready && (
                <DraftEditor
                  {...repeat}
                  parts={parts}
                  apply={(next) => {
                    trust(false);
                    adjust({});
                    updateDraft(next);
                  }}
                />
              )}
              {!recipe && (
                <details className="mb-3">
                  <summary className="cursor-pointer py-2 underline">
                    Ajustar quantidades
                  </summary>
                  {rows.map(({ part, key }) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 justify-between wrap-anywhere"
                    >
                      {part.name} ({part.unit})
                      <input
                        className="w-24 shrink-0"
                        inputMode="decimal"
                        type="number"
                        min="0.01"
                        step="any"
                        max="99999"
                        value={amounts[key] ?? part.amount}
                        onChange={(e) => {
                          trust(false);
                          adjust({ ...amounts, [key]: e.target.value });
                        }}
                      />
                    </label>
                  ))}
                </details>
              )}
              {invalid && (
                <p role="alert">Revise as quantidades antes de salvar.</p>
              )}
              {incomplete && (
                <p role="status" className="mb-2">
                  Subtotal parcial · ainda há itens pendentes. Nada foi
                  registrado.
                </p>
              )}
              {recipe && yieldOk && !incomplete ? (
                <div className="k-summary">
                  <small>Por porção</small>
                  <strong>{fmt(total.kcal / yieldCount)} kcal</strong>
                  <Macros
                    values={{
                      kcal: total.kcal / yieldCount,
                      proteina: total.proteina / yieldCount,
                      carbo: total.carbo / yieldCount,
                      gordura: total.gordura / yieldCount,
                    }}
                  />
                  <small>Receita completa · {fmt(total.kcal)} kcal</small>
                </div>
              ) : (
                <div className="bg-green-900 text-white rounded-2xl p-4 mb-3">
                  <strong className="text-2xl">{fmt(total.kcal)} kcal</strong>
                  <p className="text-sm">
                    Proteínas {fmt(total.proteina)} g · Carboidratos{" "}
                    {fmt(total.carbo)} g · Gorduras {fmt(total.gordura)} g
                  </p>
                </div>
              )}
            </>
          )}
          {allParts.length > 60 && <p role="alert">Use até 60 itens.</p>}
          {allParts.some((p) => p.source.includes("IA")) && (
            <p className="my-3">
              Estimativa da IA · valores aproximados. Confira antes de
              registrar.
            </p>
          )}
          {existing && <p>Uma nova versão manterá os registros anteriores.</p>}
          <button
            className="primary disabled:opacity-50"
            disabled={!ready || (recipe && (!allowed || !yieldOk))}
            onClick={() => {
              if (recipe)
                saveRecipe({
                  id: crypto.randomUUID(),
                  name: name.trim(),
                  parts: allParts,
                  portions: yieldCount,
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
