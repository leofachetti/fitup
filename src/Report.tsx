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
  const { days, consumption, target, covered } = summary(
    date,
    today,
    period,
    entries,
    goals,
    targets,
  );
  const count = days.filter((d) => d.goal).length;
  const balance = Number((target.kcal - covered.kcal).toFixed(2));
  return (
    <details className="mt-4 rounded-2xl bg-white p-3 shadow-sm">
      <summary className="font-bold cursor-pointer">
        Resumo semanal e mensal
      </summary>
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
      <b>
        {br(days[0].day)} a {br(days[days.length - 1].day)}
      </b>
      <p className="text-sm mb-2">
        {days.filter((d) => d.logged).length} de {days.length} dias com
        registros · {count} com meta
      </p>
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
      <p className="font-bold mt-3">Consumo por dia</p>
      {days.map((d) => (
        <button
          key={d.day}
          className="flex justify-between w-full items-center text-sm bg-transparent border-b border-green-900/10 rounded-none px-0"
          onClick={(e) => {
            e.currentTarget.closest("details")!.open = false;
            select(d.day);
          }}
        >
          <span>{br(d.day).slice(0, 5)}</span>
          <span>
            {d.logged ? fmt(d.values.kcal) + " kcal" : "Sem registro"} ›
          </span>
        </button>
      ))}
    </details>
  );
}
