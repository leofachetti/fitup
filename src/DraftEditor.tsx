import { useEffect, useRef, useState } from "react";
import { command, preview } from "./draft";
import { EngineClass, type Recognition } from "./speech";
import { Results, useMatches } from "./Lookup";
import { resolved } from "./search";
import { Breakdown } from "./Breakdown";
import { totals, type Part, type Recipe, type Label } from "./food";
import { fmt } from "./measures";

export type DraftContext = {
  draftNav: { active: boolean; open: () => void; close: () => void };
  recipes: Recipe[];
  labels: Label[];
};
type Props = DraftContext & { parts: Part[]; apply: (next: Part[]) => void };

export function DraftEditor(props: Props) {
  return (
    <>
      <button
        type="button"
        className="w-full mb-3"
        onClick={props.draftNav.open}
      >
        Corrigir itens
      </button>
      {props.draftNav.active && <Editor {...props} />}
    </>
  );
}

function Editor({ parts, recipes, labels, apply, draftNav }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const mic = useRef<Recognition | null>(null);
  const [text, edit] = useState("");
  const [choice, choose] = useState<number>();
  const [message, say] = useState("");
  const [listening, hear] = useState(false);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => {
      const old = mic.current;
      mic.current = null;
      old?.abort();
      node.close();
    };
  }, []);
  function input(value: string) {
    edit(value);
    choose(undefined);
    say("");
  }
  function dictate() {
    if (!EngineClass) return say("Microfone indisponível. Digite a correção.");
    try {
      const engine = new EngineClass();
      mic.current = engine;
      engine.lang = "pt-BR";
      engine.interimResults = true;
      let final = false;
      input("");
      hear(true);
      engine.onresult = (e) => {
        if (mic.current !== engine) return;
        const results = Array.from(e.results);
        final = results.length > 0 && results.every((r) => r.isFinal);
        edit(results.map((r) => r[0].transcript).join(" "));
      };
      engine.onerror = () => {
        if (mic.current !== engine) return;
        mic.current = null;
        hear(false);
        say("Não consegui ouvir. Confira a permissão ou digite a correção.");
      };
      engine.onend = () => {
        if (mic.current !== engine) return;
        mic.current = null;
        hear(false);
        if (!final) say("Fala incompleta. Edite o texto ou dite novamente.");
      };
      engine.start();
    } catch {
      mic.current = null;
      hear(false);
      say("Microfone indisponível. Digite a correção.");
    }
  }
  const phrase = listening || message ? "" : text.trim();
  const { queries, options } = command(phrase, parts, recipes, labels);
  const search = useMatches(phrase, queries, !!phrase, false);
  const extra = resolved(search.matches)[0];
  const selected = extra
    ? { index: parts.length, replacement: extra }
    : options.length === 1
      ? options[0]
      : options.find((o) => o.index === choice);
  const next = selected && preview(parts, selected);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="draft-title"
      className="draft-editor review"
      onCancel={(e) => {
        e.preventDefault();
        draftNav.close();
      }}
    >
      <h2 id="draft-title" tabIndex={-1}>
        Corrigir itens
      </h2>
      {!phrase && (
        <p className="text-sm">
          Diga ou digite uma mudança por vez. Por exemplo, “tira o pão”,
          “acrescenta uma banana” ou “na verdade foram três ovos”.
        </p>
      )}
      <label>
        Correção
        <textarea
          className="w-full rounded-xl p-3"
          rows={2}
          value={text}
          readOnly={listening}
          maxLength={500}
          onChange={(e) => input(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="w-full"
        disabled={listening}
        onClick={dictate}
      >
        {listening ? "Ouvindo…" : "Ditar correção"}
      </button>
      <p role="status">{message}</p>
      <Results {...search} />
      {options.length > 1 && (
        <>
          <p>Qual item?</p>
          {options.map(({ index }) => {
            const p = parts[index];
            return (
              <button
                type="button"
                className="w-full mt-2 wrap-anywhere"
                key={index}
                aria-pressed={index === choice}
                onClick={() => choose(index)}
              >
                {index + 1}. {p.name} · {fmt(p.amount)} {p.unit} ·{" "}
                {fmt(p.values.kcal)} kcal
              </button>
            );
          })}
        </>
      )}
      {phrase &&
        !options.length &&
        !search.pending &&
        !search.matches.some((m) => m.choices.length) && (
          <p role="alert">
            Não identifiquei a mudança. Confira o nome, a quantidade e a
            unidade. O rascunho foi mantido.
          </p>
        )}
      {selected && !next && (
        <p role="alert">
          Confira as quantidades e mantenha entre 1 e 60 itens.
        </p>
      )}
      {next && (
        <div aria-live="polite">
          <Breakdown parts={next} />
          <div className="flex justify-between">
            <span>Novo total</span>
            <strong>{fmt(totals(next).kcal)} kcal</strong>
          </div>
        </div>
      )}
      <button
        type="button"
        className="primary mt-3 disabled:opacity-50"
        disabled={!next}
        onClick={() => {
          if (next) {
            apply(next);
            draftNav.close();
          }
        }}
      >
        Aplicar ao rascunho
      </button>
      <button type="button" className="w-full mt-2" onClick={draftNav.close}>
        Cancelar correção
      </button>
    </dialog>
  );
}
