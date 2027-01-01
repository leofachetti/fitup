import type { View } from "./navigation";
import { toStorage } from "./measures";
import { Trend } from "./Trend";
import { useEffect, useRef, useState } from "react";
import { client, type Diary, type write } from "./cloud";
import {
  br,
  fmt,
  unit,
  labels,
  score,
  delta,
  keys,
  rule,
  type Assessment,
  type Key,
  type Pref,
  type Rule,
} from "./measures";
import "./progress.css";

const colors = ["preto", "azul", "verde"] as const;
export function image(p: Pref) {
  return (
    "./atleta-" +
    ((p.avatar === "feminino" ? 3 : 0) + colors.indexOf(p.color)) +
    ".webp"
  );
}
type Props = {
  onAvatar: (p: Pref) => void;
  view: View;
  go: (v: View) => void;
  backOne: () => void;
  owner: string;
  initial: Diary;
  today: string;
  persist: (action: Parameters<typeof write>[1], done: () => void) => void;
};
export function Progress({
  onAvatar,
  owner,
  initial,
  today,
  persist,
  view,
  go,
  backOne,
}: Props) {
  const [metric, pick] = useState<Key>("abdomen");
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [rows, setRows] = useState(initial.assessments);
  const [pref, setPref] = useState(initial.pref);
  const [draft, change] = useState(pref);
  useEffect(() => {
    if (view === "settings") change(pref);
  }, [view, pref]);
  const [chartId, choosePoint] = useState<string>();
  const [selected, select] = useState<string>();
  const [editing, edit] = useState<Assessment>();
  const [id, newId] = useState(() => crypto.randomUUID());
  const [error, warn] = useState("");
  const sorted = [...rows].sort((a, b) => b.day.localeCompare(a.day));
  const row = sorted.find((x) => x.id === selected) ?? sorted[0];
  const record = (k: Key) => score(sorted, k, pref);
  const count = keys.filter(
    (k) => row?.[k] != null && row[k] === record(k)?.[k],
  ).length;
  function begin(x?: Assessment) {
    edit(x);
    newId(crypto.randomUUID());
    warn("");
    go("edit");
  }
  const back = (
    <button
      type="button"
      className="back-arrow"
      aria-label="Voltar"
      onClick={backOne}
    >
      ‹
    </button>
  );
  function save(form: HTMLFormElement) {
    const data = new FormData(form),
      day = String(data.get("day")),
      note = String(data.get("note")).trim();
    if (rows.some((x) => x.day === day && x.id !== editing?.id))
      return warn(
        "Já existe uma avaliação nessa data. Abra o histórico para editá-la.",
      );
    const fields = Object.fromEntries(
      keys.map((k) => [
        k,
        data.get(k) ? Number(String(data.get(k)).replace(",", ".")) : null,
      ]),
    ) as Record<Key, number | null>;
    if (!keys.some((k) => fields[k] != null))
      return warn("Informe pelo menos uma medida.");
    if (
      keys.some(
        (k) => fields[k] != null && !(fields[k]! > 0 && fields[k]! < 10000),
      )
    )
      return warn(
        "Use medidas positivas de até quatro dígitos e duas casas decimais.",
      );
    const values = { day, note, ...fields },
      next = {
        ...values,
        legacyWaist: editing?.legacyWaist && fields.abdomen != null,
        id: editing?.id ?? id,
      };
    persist(
      () =>
        editing
          ? client
              .from("assessments")
              .update(toStorage(values, editing.legacyWaist))
              .eq("owner_id", owner)
              .eq("id", editing.id)
              .select()
              .single()
          : client
              .from("assessments")
              .insert({ ...values, id: next.id, owner_id: owner }),
      () => {
        setRows([...rows.filter((x) => x.id !== next.id), next]);
        select(next.id);
        go("show");
      },
    );
  }
  if (view === "chart" && row)
    return (
      <Trend
        rows={sorted}
        current={sorted.find((x) => x.id === chartId) ?? row}
        pref={pref}
        metric={metric}
        pick={pick}
        select={choosePoint}
        close={backOne}
        save={(next) =>
          persist(
            () =>
              client
                .from("avatar_preferences")
                .upsert({ ...next, user_id: owner }),
            () => setPref(next),
          )
        }
      />
    );
  if (view === "edit")
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(e.currentTarget);
        }}
      >
        <div className="proTitle">
          {back}
          <h2>{editing ? "Editar avaliação" : "Nova avaliação"}</h2>
        </div>
        <label>
          Data da avaliação
          <input
            name="day"
            type="date"
            required
            max={today}
            defaultValue={editing?.day ?? today}
          />
        </label>
        <p className="mt-3 text-sm">
          Meça o abdômen na altura do umbigo. Deixe em branco o que não mediu.
        </p>
        <div className="measurement-fields">
          {(
            [
              "weight",
              "abdomen",
              "hip",
              "arm_r",
              "arm_l",
              "thigh_r",
              "thigh_l",
            ] as Key[]
          ).map((k) => (
            <label key={k}>
              {labels[k]} ({unit(k)})
              <input
                inputMode="decimal"
                pattern="[0-9]{1,4}([.,][0-9]{1,2})?"
                name={k}
                defaultValue={editing?.[k]?.toString().replace(".", ",") ?? ""}
              />
            </label>
          ))}
        </div>
        <label>
          Observação
          <textarea
            name="note"
            className="bg-white rounded-xl p-3 w-full border border-green-900/30"
            maxLength={600}
            rows={2}
            placeholder="Academia, personal ou contexto"
            defaultValue={editing?.note}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="flex gap-2 my-3">
          <button className="primary">Salvar avaliação</button>
        </div>
        {editing && (
          <button
            type="button"
            className="text-red-900 bg-rose-100"
            onClick={() => {
              if (confirm("Excluir esta avaliação e recalcular os recordes?"))
                persist(
                  () =>
                    client
                      .from("assessments")
                      .delete()
                      .eq("owner_id", owner)
                      .eq("id", editing.id)
                      .select()
                      .single(),
                  () => {
                    setRows(rows.filter((x) => x.id !== editing.id));
                    setPref({
                      ...pref,
                      favorite_id:
                        pref.favorite_id === editing.id
                          ? null
                          : pref.favorite_id,
                      restart_id:
                        pref.restart_id === editing.id ? null : pref.restart_id,
                    });
                    select(undefined);
                    go("show");
                  },
                );
            }}
          >
            Excluir avaliação
          </button>
        )}
      </form>
    );
  if (view === "settings")
    return (
      <>
        <div className="proTitle">
          {back}
          <h2>Meu avatar</h2>
        </div>
        <div className="avatarChoices">
          {(["masculino", "feminino"] as const).map((avatar) => (
            <button
              key={avatar}
              aria-pressed={draft.avatar === avatar}
              onClick={() => change({ ...draft, avatar })}
            >
              <img alt="" src={image({ ...draft, avatar })} />
              {avatar === "masculino" ? "Masculino" : "Feminino"}
            </button>
          ))}
        </div>
        <div className="colors" role="group" aria-label="Cor da roupa">
          {colors.map((color) => (
            <button
              key={color}
              aria-pressed={draft.color === color}
              onClick={() => change({ ...draft, color })}
            >
              <i className={color} />
              {color}
            </button>
          ))}
        </div>
        <h3>Critérios de recorde</h3>
        <p className="hint">
          Escolha se a melhor marca é o maior ou o menor valor de cada medida.
        </p>
        {keys.map((k) => (
          <label key={k} className="flex justify-between items-center">
            {labels[k]}
            <select
              className="bg-white rounded-xl p-3"
              value={rule(draft, k)}
              onChange={(e) =>
                change({
                  ...draft,
                  criteria: { ...draft.criteria, [k]: e.target.value as Rule },
                })
              }
            >
              <option value="max">Maior valor</option>
              <option value="min">Menor valor</option>
              <option value="off">Sem comparação</option>
            </select>
          </label>
        ))}
        <div className="flex gap-2 mt-4">
          <button
            className="primary"
            onClick={() =>
              persist(
                () =>
                  client
                    .from("avatar_preferences")
                    .upsert({ ...draft, user_id: owner }),
                () => {
                  setPref(draft);
                  onAvatar(draft);
                  go("show");
                },
              )
            }
          >
            Salvar preferências
          </button>
        </div>
      </>
    );
  if (view === "history" || view === "best")
    return (
      <>
        <div className="proTitle">
          {back}
          <h2>{view === "history" ? "Histórico" : "Meus recordes"}</h2>
        </div>
        {!rows.length && <p>Cadastre sua primeira avaliação.</p>}
        {view === "best" && (
          <p className="hint">
            Cada recorde compara pelo menos duas avaliações com a mesma medida.
          </p>
        )}
        {view === "history"
          ? sorted.map((x) => (
              <div key={x.id} className="historyRow">
                <strong>{br(x.day)}</strong>
                {pref.favorite_id === x.id && <small>★ Favorita</small>}
                {pref.restart_id === x.id && <small>Início da retomada</small>}
                <p>
                  {keys
                    .filter((k) => x[k] != null)
                    .map((k) => labels[k] + " " + fmt(x[k]!) + " " + unit(k))
                    .join(" · ")}
                </p>
                <p className="wrap-anywhere">{x.note}</p>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => {
                      select(x.id);
                      go("show");
                    }}
                  >
                    Ver avaliação
                  </button>
                  <button onClick={() => begin(x)}>Editar</button>
                </div>
              </div>
            ))
          : keys.map((k) => {
              const best = record(k);
              return (
                <button
                  key={k}
                  disabled={!best}
                  className="bestRow"
                  onClick={() => {
                    select(best?.id);
                    go("show");
                  }}
                >
                  {labels[k]}
                  <span className="text-right">
                    {best ? (
                      <>
                        <i aria-hidden="true">★</i> {fmt(best[k]!)} {unit(k)}
                        <small className="block">{br(best.day)}</small>
                      </>
                    ) : rule(pref, k) === "off" ? (
                      "Sem comparação"
                    ) : (
                      "Faltam medidas"
                    )}
                  </span>
                </button>
              );
            })}
        {view === "history" && (
          <button className="primary" onClick={() => begin()}>
            ＋ Nova avaliação
          </button>
        )}
      </>
    );
  function marker(k: Key, i: number) {
    const v = row?.[k],
      b = record(k)?.[k],
      diff = b != null && v != null ? delta(v, b) : undefined;
    return (
      <button
        type="button"
        disabled={!row}
        aria-label={
          "Ver gráfico de " +
          labels[k] +
          (v == null ? ", sem dado" : ", " + fmt(v) + " " + unit(k)) +
          (diff === 0
            ? ", recorde"
            : diff != null
              ? ", diferença de " +
                fmt(diff) +
                " " +
                unit(k) +
                " para o recorde"
              : "")
        }
        onClick={() => {
          choosePoint(row?.id);
          pick(k);
          go("chart");
        }}
        key={k}
        className={"tag t" + i + (diff === 0 ? " gold" : "")}
      >
        <b>{labels[k]}</b>
        <strong>{v == null ? "—" : fmt(v) + " " + unit(k)}</strong>
        {diff === 0 ? (
          <>
            <span aria-hidden="true">★</span>
            <small>Recorde</small>
          </>
        ) : diff != null ? (
          <small className="loss">
            {diff > 0 ? "+" : ""}
            {fmt(diff)} {unit(k)}
          </small>
        ) : (
          <small>
            {v == null
              ? "Sem dado"
              : rule(pref, k) === "off"
                ? ""
                : "1ª medida"}
          </small>
        )}
      </button>
    );
  }
  const index = sorted.indexOf(row);
  function move(step: number) {
    const next = sorted[index + step];
    if (next) select(next.id);
  }
  const female = pref.avatar === "feminino";
  return (
    <section className="progressView">
      <div className="proTitle">
        {back}
        <h2>Meu progresso</h2>
        <button
          aria-label="Configurar avatar e recordes"
          onClick={() => {
            change(pref);
            go("settings");
          }}
        >
          <img alt="" src={image(pref)} />
          <span aria-hidden="true">✎</span>
        </button>
      </div>
      <div className="flex justify-center items-center">
        {sorted.length > 1 && (
          <button
            className="dateArrow"
            aria-label="Avaliação anterior"
            disabled={index === sorted.length - 1}
            onClick={() => move(1)}
          >
            ‹
          </button>
        )}
        <div aria-live="polite" className="proDate">
          {row ? "Avaliação de " + br(row.day) : "Sua primeira avaliação"}
        </div>
        {sorted.length > 1 && (
          <button
            className="dateArrow"
            aria-label="Avaliação seguinte"
            disabled={index === 0}
            onClick={() => move(-1)}
          >
            ›
          </button>
        )}
      </div>
      <p className="proSummary">
        {count
          ? "★ " + count + (count === 1 ? " melhor marca" : " melhores marcas")
          : rows.length < 2
            ? "Compare a partir da 2ª avaliação"
            : "Diferença para cada recorde"}
      </p>
      <div
        className="model"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0],
            origin = touch.current;
          touch.current = null;
          if (!origin) return;
          const dx = t.clientX - origin.x;
          if (
            Math.abs(dx) > 48 &&
            Math.abs(dx) > 1.6 * Math.abs(t.clientY - origin.y)
          )
            move(dx > 0 ? 1 : -1);
        }}
      >
        <img className="figure" src={image(pref)} alt="" />
        <svg viewBox="0 0 360 360" aria-hidden="true">
          {[
            [female ? 136 : 134, 112],
            [female ? 224 : 226, 112],
            [178, female ? 148 : 156],
            [206, 186],
            [154, female ? 225 : 245],
            [206, female ? 225 : 245],
          ].map(([x, y], i) => {
            const a = i % 2 ? 266 : 94,
              s = i % 2 ? -1 : 1,
              t = [93, 93, 173, 173, 272, 272][i];
            const d =
              "M" +
              a +
              " " +
              t +
              "h" +
              s * 12 +
              "q" +
              s * 5 +
              " 0 " +
              s * 9 +
              " " +
              (y > t ? 3 : -3) +
              "L" +
              x +
              " " +
              y;
            return (
              <g key={i}>
                <path d={d} stroke="#142014" strokeWidth="4" />
                <path d={d} stroke="#c1fc15" strokeWidth="2" />
                <circle
                  cx={x}
                  cy={y}
                  r="3.8"
                  fill="#8bc800"
                  stroke="white"
                  strokeWidth="1.7"
                />
              </g>
            );
          })}
        </svg>
        {keys.slice(0, 6).map(marker)}
        <div className="podium">
          <svg
            viewBox="0 0 24 24"
            width="23"
            stroke="currentColor"
            fill="none"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="20" height="20" rx="5" />
            <path d="M6 7Q12 3 18 7L16 11H8ZM12 11L14 7" />
          </svg>
          {marker("weight", 6)}
        </div>
      </div>

      {row && (
        <p className="hint text-center">
          Toque em uma medida para ver o gráfico
        </p>
      )}
      {row && (
        <button className="note" onClick={() => begin(row)}>
          <span>{row.note || "Adicionar observação"}</span>
          <b>✎ Editar</b>
        </button>
      )}
      {row && row !== sorted[0] && (
        <button className="w-full" onClick={() => select(undefined)}>
          Voltar à última avaliação
        </button>
      )}
      {!owner && (
        <p className="hint text-center">
          Prévia · Os dados serão apagados ao recarregar
        </p>
      )}
      <div className="proActions">
        <button onClick={() => go("history")}>Ver histórico</button>
        <button onClick={() => go("best")}>Meus recordes</button>
      </div>
      <button className="newMeasure" onClick={() => begin()}>
        ＋ Nova avaliação
      </button>
    </section>
  );
}
