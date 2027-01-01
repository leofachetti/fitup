import { useState } from "react";
import { summary, type Period } from "./trends";
import { br, fmt } from "./measures";
import { fields, type Goal, type Entry, type Values } from "./domain";

export function Report({
  date,
  today,
  entries,
  goals,
  targets,
  select,
}: {
  date: string;
  today: string;
  entries: Entry[];
  goals: Goal[];
  targets: Record<string, Values>;
  select: (day: string) => void;
}) {
  const [period, set] = useState<Period>("week");
  const [anchor, move] = useState(date);
  const { days, consumption, target, covered } = summary(
    anchor,
    today,
    period,
    entries,
    goals,
    targets,
  );
  function step(direction: number) {
    const start = new Date(days[0].day + "T00:00:00Z");
    if (period === "week") start.setUTCDate(start.getUTCDate() + 7 * direction);
    else start.setUTCMonth(start.getUTCMonth() + direction);
    move(start.toISOString().slice(0, 10));
  }
  const count = days.filter((d) => d.goal).length;
  const balance = Number((target.kcal - covered.kcal).toFixed(2));
  const logged = days.filter((d) => d.logged).length;
  const max = Math.max(
    1,
    ...days.map((d) => Math.max(d.values.kcal, d.goal?.kcal ?? 0)),
  );
  const energy =
    consumption.proteina * 4 + consumption.carbo * 4 + consumption.gordura * 9;
  return (
    <section className="report">
      <h2>Resumo {period === "week" ? "semanal" : "mensal"}</h2>
      <div className="grid grid-cols-2 gap-2 my-3">
        {(["week", "month"] as const).map((p) => (
          <button
            key={p}
            aria-pressed={p === period}
            className="aria-pressed:text-white aria-pressed:bg-green-900"
            onClick={() => set(p)}
          >
            {p === "week" ? "Semana" : "Mês"}
          </button>
        ))}
      </div>
      <div className="month">
        <button aria-label="Período anterior" onClick={() => step(-1)}>
          ‹
        </button>
        <strong>
          {br(days[0].day)} a {br(days[days.length - 1].day)}
        </strong>
        <button
          aria-label="Próximo período"
          disabled={days[days.length - 1].day >= today}
          onClick={() => step(1)}
        >
          ›
        </button>
      </div>
      <p className="text-sm mb-2">
        {days.filter((d) => d.logged).length} de {days.length} dias com
        registros · {count} com meta
      </p>
      <div
        className="plot"
        style={{
          gridTemplateColumns:
            "repeat(" + (period === "week" ? 7 : days.length) + ",1fr)",
        }}
        aria-hidden="true"
      >
        {days.map((d, i) => (
          <div key={d.day}>
            {d.logged && (
              <i style={{ height: (100 * d.values.kcal) / max + "%" }} />
            )}
            {d.goal && (
              <span style={{ bottom: (100 * d.goal.kcal) / max + "%" }} />
            )}
            <small>
              {period === "week" ? "STQQSSD"[i] : i % 5 === 0 ? i + 1 : ""}
            </small>
          </div>
        ))}
      </div>
      <p className="legend">Consumo {count > 0 && <span>Meta do dia</span>}</p>
      <div className="month-card">
        <span>Média dos dias com registro</span>
        <h2>
          {logged ? fmt(consumption.kcal / logged) + " kcal" : "Sem registros"}
        </h2>
        {energy > 0 && (
          <div className="shares">
            {(["proteina", "carbo", "gordura"] as const).map((k, i) => (
              <div key={k}>
                {["Proteínas", "Carboidratos", "Gorduras"][i]}
                <b>
                  {Math.round(
                    (consumption[k] * (i === 2 ? 9 : 4) * 100) / energy,
                  )}
                  %
                </b>
              </div>
            ))}
          </div>
        )}
      </div>
      <h3>Totais do período</h3>
      <table className="w-full text-sm text-right">
        <thead>
          <tr>
            <th></th>
            <th>Consumo</th>
            <th>Meta</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((k, i) => (
            <tr key={k}>
              <th className="text-left">
                {
                  [
                    "Energia (kcal)",
                    "Proteínas (g)",
                    "Carboidratos (g)",
                    "Gorduras (g)",
                  ][i]
                }
              </th>
              <td>{fmt(consumption[k])}</td>
              <td>{count ? fmt(target[k]) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {count > 0 && (
        <div className="my-3 p-3 rounded-xl bg-green-50">
          <b>
            {balance === 0
              ? "Meta atingida"
              : fmt(Math.abs(balance)) +
                " kcal " +
                (balance > 0 ? "abaixo da meta" : "acima da meta")}
          </b>
          <p className="text-sm">
            Saldo dos dias com meta. Dias sem registros contam como zero no
            diário.
          </p>
        </div>
      )}
      <p className="font-bold mt-3">
        Consumo por dia · kcal {count > 0 && "/ meta"}
      </p>
      {days.map((d) => (
        <button
          key={d.day}
          className="flex justify-between w-full items-center text-sm bg-transparent border-b border-green-900/10 rounded-none px-0"
          onClick={() => {
            select(d.day);
          }}
        >
          <span>{br(d.day).slice(0, 5)}</span>
          <span>
            {(d.logged ? fmt(d.values.kcal) + " kcal" : "Sem registro") +
              (d.goal ? " / " + fmt(d.goal.kcal) : "")}{" "}
            ›
          </span>
        </button>
      ))}
    </section>
  );
}
