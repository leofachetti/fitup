import { useState } from "react";
import {
  effective,
  fields,
  sum,
  type Entry,
  type Goal,
  type Values,
} from "./domain";
import { br, fmt } from "./measures";
import { normalize } from "./food";

const names = ["Energia", "Proteínas", "Carboidratos", "Gorduras"];
export function Balance({ goal, total }: { goal?: Values; total: Values }) {
  const diff = Number(((goal?.kcal ?? 0) - total.kcal).toFixed(2));
  return (
    <section className="balance-card">
      {goal ? (
        <>
          <p className={diff < 0 ? "over" : ""} role="status">
            {diff === 0 ? (
              "Meta atingida"
            ) : (
              <>
                <span>{fmt(Math.abs(diff))} kcal</span>{" "}
                <span>{diff < 0 ? "acima da meta" : "restantes"}</span>
              </>
            )}
          </p>
          <h2>
            {fmt(total.kcal)} <small>de {fmt(goal.kcal)} kcal</small>
          </h2>
        </>
      ) : (
        <>
          <p>Sem meta para este dia</p>
          <h2>{fmt(total.kcal)} kcal</h2>
        </>
      )}
      {fields.map((k, i) => (
        <div className="track" key={k}>
          {i > 0 && (
            <div>
              <span>{names[i]}</span>
              <span>
                <b>
                  {fmt(total[k])}
                  {goal ? " / " + fmt(goal[k]) : ""}
                </b>{" "}
                g
              </span>
            </div>
          )}
          {goal && (
            <progress
              aria-label={names[i]}
              value={total[k]}
              max={goal[k]}
              className={total[k] > goal[k] ? "above" : ""}
            />
          )}
        </div>
      ))}
    </section>
  );
}

const pics = [
  /\b(ovos?|omelete|crepioca)\b/,
  /\bcafe\b/,
  /\b(aveia|mingau|granola)\b/,
  /\b(frango|almoco|arroz|feijao)\b/,
  /\b(carne|bife|picanha)\b/,
  /\b(salada|alface)\b/,
  /\b(frutas?|banana|maca|morango|kiwi)\b/,
  /\b(pao|paes|sanduiche)\b/,
  /\bsuco\b/,
];
export function Thumb({ name }: { name: string }) {
  const n = pics.findIndex((r) => r.test(normalize(name)));
  return (
    <span
      className="thumb"
      aria-hidden="true"
      style={
        n < 0
          ? {}
          : {
              backgroundImage: 'url("./meals.webp")',
              backgroundPosition:
                (n % 3) * 50 + "% " + Math.floor(n / 3) * 50 + "%",
            }
      }
    >
      {n < 0 && (
        <svg
          width="24"
          viewBox="0 0 24 24"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 3-4 11h4" />
        </svg>
      )}
    </span>
  );
}

export function Calendar({
  date,
  today,
  entries,
  select,
}: {
  date: string;
  today: string;
  entries: Entry[];
  select: (s: string) => void;
}) {
  const [day, set] = useState(date);
  const first = new Date(day.slice(0, 7) + "-01T00:00:00Z");
  const month = first.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const gap = (first.getUTCDay() + 6) % 7;
  const cursor = new Date(first);
  cursor.setUTCMonth(cursor.getUTCMonth() + 1, 0);
  const logged = new Set(entries.map((e) => e.date));
  function move(n: number) {
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + n);
    set(next.toISOString().slice(0, 10));
  }
  return (
    <section className="calendar">
      <h2>Histórico</h2>
      <div className="month">
        <button onClick={() => move(-1)} aria-label="Mês anterior">
          ‹
        </button>
        <b>{month}</b>
        <button
          aria-label="Próximo mês"
          disabled={day.slice(0, 7) >= today.slice(0, 7)}
          onClick={() => move(1)}
        >
          ›
        </button>
      </div>
      <div className="dates">
        {Array.from("STQQSSD", (c, i) => (
          <span key={i}>{c}</span>
        ))}
        {Array.from({ length: cursor.getUTCDate() }, (_, i) => {
          const d = day.slice(0, 8) + String(i + 1).padStart(2, "0");
          return (
            <button
              key={d}
              style={i ? {} : { gridColumnStart: gap + 1 }}
              aria-pressed={d === day}
              aria-label={br(d) + (logged.has(d) ? " com registro" : "")}
              className={logged.has(d) ? "logged" : ""}
              disabled={d > today}
              onClick={() => set(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="month-card">
        <span>{br(day)}</span>
        <h2>
          {logged.has(day)
            ? fmt(sum(entries, day).kcal) + " kcal"
            : "Sem registro"}
        </h2>
      </div>
      <button className="primary" onClick={() => select(day)}>
        Ver diário
      </button>
    </section>
  );
}

export function GoalHistory({
  goals,
  today,
  create,
}: {
  goals: Goal[];
  today: string;
  create: () => void;
}) {
  const current = effective(goals, today);
  const versions = [...goals]
    .reverse()
    .sort((a, b) => b.start.localeCompare(a.start));
  return (
    <section className="goal-history">
      <h2>Histórico de metas</h2>
      <p>Uma nova meta mantém os dias anteriores como estavam.</p>
      {versions.length === 0 && <p>Você ainda não definiu uma meta.</p>}
      {versions.map(({ values: v, start, plan }, i) => {
        const replaced = versions[i - 1]?.start === start;
        const status = replaced
          ? "Substituída"
          : v === current
            ? "Atual"
            : start > today
              ? "Agendada"
              : "Anterior";
        return (
          <article key={i} className={status === "Atual" ? "current" : ""}>
            <div>
              <strong>{fmt(v.kcal)} kcal</strong>
              <small>{status}</small>
            </div>
            <p>
              {start > today ? "A partir de" : "Desde"} {br(start)}
              {plan ? " · " + plan.profile : ""}
            </p>
            <p>
              Proteínas {fmt(v.proteina)} g · Carboidratos {fmt(v.carbo)} g ·
              Gorduras {fmt(v.gordura)} g
            </p>
          </article>
        );
      })}
      <button className="primary mt-4" onClick={create}>
        Nova meta
      </button>
    </section>
  );
}
