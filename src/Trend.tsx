import { useState } from "react";
import {
  br,
  fmt,
  keys,
  labels,
  unit,
  score,
  rule,
  delta,
  type Key,
  type Assessment,
  type Pref,
} from "./measures";
import { recovery } from "./trends";
type Props = {
  rows: Assessment[];
  current: Assessment;
  pref: Pref;
  metric: Key;
  pick: (k: Key) => void;
  select: (id: string) => void;
  close: () => void;
  save: (p: Pref) => void;
};

function Plot({
  rows,
  current,
  k,
  select,
}: Pick<Props, "rows" | "current" | "select"> & { k: Key }) {
  const ordered = rows.slice().reverse();
  const values = ordered.flatMap((r) => r[k] ?? []);
  if (!values.length)
    return <p className="my-4">Sem medidas para o gráfico.</p>;
  const min = Math.min(...values),
    max = Math.max(...values);
  const first = Date.parse(ordered[0].day),
    span = Date.parse(rows[0].day) - first;
  const points = ordered.map((r) => ({
    r,
    x: span ? 52 + (238 * (Date.parse(r.day) - first)) / span : 171,
    y:
      r[k] != null && max !== min
        ? 16 + (100 * (max - r[k]!)) / (max - min)
        : 66,
  }));
  const path = points
    .map(({ r, x, y }, i) =>
      r[k] == null
        ? ""
        : (i && points[i - 1].r[k] != null ? "L" : "M") + x + " " + y,
    )
    .join(" ");
  return (
    <svg
      className="mt-2 w-full"
      viewBox="0 0 306 148"
      role="img"
      aria-label={labels[k] + " por data. Valores na tabela abaixo."}
    >
      {(min === max ? [66] : [16, 66, 116]).map((y) => (
        <g key={y}>
          <path
            d={"M52 " + y + "H295"}
            stroke="#3b433e"
            strokeDasharray="3 4"
          />
          <text x="44" y={y + 4} textAnchor="end" fontSize="11" fill="#bbc4c0">
            {fmt(max - ((max - min) * (y - 16)) / 100)}
          </text>
        </g>
      ))}
      <defs>
        <linearGradient
          id="trendFill"
          gradientUnits="userSpaceOnUse"
          x2="0"
          y2="124"
        >
          <stop stopColor="#b8fa22" stopOpacity=".23" />
          <stop offset="1" stopColor="#b8fa22" stopOpacity="0" />
        </linearGradient>
      </defs>
      {points.slice(1).map(({ r, x, y }, i) => {
        const p = points[i];
        return p.r[k] != null && r[k] != null ? (
          <path
            key={r.id}
            fill="url(#trendFill)"
            d={`M${p.x} ${p.y}L${x} ${y}V124H${p.x}Z`}
          />
        ) : null;
      })}
      <path
        d={path}
        stroke="#c1fc15"
        strokeWidth="3"
        fill="none"
        strokeLinejoin="round"
      />
      {points
        .filter((p) => p.r[k] != null)
        .sort(
          (a, b) =>
            Number(a.r.id === current.id) - Number(b.r.id === current.id),
        )
        .map(({ r, x, y }) => (
          <g
            key={r.id}
            onClick={() => select(r.id)}
            style={{ cursor: "pointer" }}
          >
            <circle cx={x} cy={y} r="10" fill="transparent" />
            <circle
              cx={x}
              cy={y}
              r={current.id === r.id ? 6 : 4}
              fill={current.id === r.id ? "#c1fc15" : "#141f19"}
              stroke="#b9ed21"
              strokeWidth="2.5"
            />
          </g>
        ))}
      <text x="52" y="142" fontSize="11" fill="#bbc4c0">
        {br(ordered[0].day)}
      </text>
      {span > 0 && (
        <text x="295" y="142" textAnchor="end" fontSize="11" fill="#bbc4c0">
          {br(rows[0].day)}
        </text>
      )}
    </svg>
  );
}

export function Trend({
  rows,
  current,
  pref,
  metric: k,
  pick,
  select,
  close,
  save,
}: Props) {
  const favorite = rows.find((x) => x.id === pref.favorite_id),
    start = rows.find((x) => x.id === pref.restart_id);
  const [fav, setFav] = useState(favorite?.id ?? ""),
    [base, setBase] = useState(start?.id ?? "");
  const previous = rows[rows.indexOf(current) + 1],
    best = score(rows, k, pref);
  const progress = recovery(k, current, start, favorite);
  const v = current[k],
    u = unit(k);
  const refs = [
    ["Anterior", previous],
    ["Recorde", best],
    ["Favorita", favorite],
    ["Início da retomada", start],
  ] as const;
  return (
    <section className="trend">
      <div className="flex items-center justify-between">
        <h2>Minha evolução</h2>
        <button onClick={close}>Voltar</button>
      </div>
      <div className="graphCard">
        <div className="flex items-center justify-between gap-2">
          <select
            aria-label="Medida"
            className="rounded-xl bg-green-50 p-3 font-bold"
            value={k}
            onChange={(e) => pick(e.target.value as Key)}
          >
            {keys.map((key) => (
              <option key={key} value={key}>
                {labels[key]}
              </option>
            ))}
          </select>
          <div className="text-right">
            <strong className="graphValue">
              {v == null ? "Sem dado" : fmt(v) + " " + u}
            </strong>
            <small>{br(current.day)}</small>
          </div>
        </div>
        <Plot rows={rows} current={current} k={k} select={select} />
      </div>
      <h3 className="mt-5 mb-2 font-bold">Diferença em {u}</h3>
      <div className="grid grid-cols-2 gap-2">
        {refs.map(([title, ref]) => {
          const d = v != null && ref?.[k] != null ? delta(v, ref[k]!) : null;
          const direction = rule(pref, k);
          const tone =
            !d || direction === "off"
              ? "text-green-950"
              : (direction === "min" ? d < 0 : d > 0)
                ? "text-emerald-800"
                : "text-red-800";
          return (
            <div className="comparison" key={title}>
              <b>{title}</b>
              {ref?.[k] != null && (
                <span>
                  {fmt(ref[k]!)} {u}
                </span>
              )}
              <strong className={"block text-xl " + tone}>
                {d == null ? "—" : (d > 0 ? "+" : "") + fmt(d) + " " + u}
              </strong>
              <small>{ref ? br(ref.day) : "Sem referência"}</small>
            </div>
          );
        })}
      </div>
      <div className="recovery">
        <div className="flex justify-between">
          <b>Retomada</b>
          {progress != null && (
            <strong className="text-lime-300">{fmt(progress)}%</strong>
          )}
        </div>
        {progress != null ? (
          <>
            <div className="rounded-full bg-white/20 h-2 my-3 overflow-hidden">
              <div
                className="bg-lime-300 h-full"
                style={{ width: Math.max(0, Math.min(100, progress)) + "%" }}
              />
            </div>
            <p className="text-sm">
              De {fmt(start![k]!)} {u} até {fmt(favorite![k]!)} {u} na favorita.{" "}
              {progress > 100
                ? "Você passou da referência."
                : progress < 0
                  ? "Você se afastou da referência."
                  : ""}
            </p>
          </>
        ) : (
          <p className="text-sm mt-1">
            {!start || !favorite
              ? "Escolha o início e a avaliação favorita para comparar esta medida."
              : current.day < start.day
                ? "Esta avaliação é anterior à retomada."
                : start[k] == null || favorite[k] == null || v == null
                  ? "Falta esta medida em uma das avaliações."
                  : "Início e favorita têm a mesma medida."}
          </p>
        )}
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer py-2 font-bold">
            Definir referências
          </summary>
          {(
            [
              ["Avaliação favorita", fav, setFav],
              ["Início da retomada", base, setBase],
            ] as const
          ).map(([title, value, set]) => (
            <label key={title}>
              {title}
              <select
                className="block p-3 bg-white rounded-xl w-full text-green-950"
                value={value}
                onChange={(e) => set(e.target.value)}
              >
                <option value="">Sem referência</option>
                {rows.map((r) => (
                  <option value={r.id} key={r.id}>
                    {br(r.day)} ·{" "}
                    {r[k] == null ? "Sem dado" : fmt(r[k]!) + " " + u}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button
            className="primary mt-3"
            onClick={(e) => {
              e.currentTarget.closest("details")!.open = false;
              save({
                ...pref,
                favorite_id: fav || null,
                restart_id: base || null,
              });
            }}
          >
            Salvar referências
          </button>
        </details>
      </div>
      <table className="w-full text-right mt-5 text-sm">
        <caption className="text-left font-bold text-base mb-2">
          Histórico de {labels[k].toLowerCase()}
        </caption>
        <thead>
          <tr>
            <th className="text-left">Avaliação</th>
            <th>Medida</th>
            <th>Variação¹</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const prev = rows[i + 1]?.[k],
              d = r[k] != null && prev != null ? delta(r[k]!, prev) : null;
            return (
              <tr key={r.id} className={r === current ? "bg-green-100" : ""}>
                <td className="text-left">
                  <button
                    className="bg-transparent underline px-1"
                    aria-pressed={r === current}
                    onClick={() => select(r.id)}
                  >
                    {br(r.day)}
                  </button>
                </td>
                <td>{r[k] == null ? "—" : fmt(r[k]!) + " " + u}</td>
                <td>
                  {d == null ? "—" : (d > 0 ? "+" : "") + fmt(d) + " " + u}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <small>
        ¹ Em relação à avaliação anterior. Toque na data para comparar.
      </small>
    </section>
  );
}
