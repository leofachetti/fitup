import { useState } from "react";
import { Thumb } from "./Diary";
import { Breakdown } from "./Breakdown";
import { latest, normalize, portion, type Recipe, type Part } from "./food";
import { br, fmt } from "./measures";
import { fields, type Values } from "./domain";
import "./kitchen.css";

export function Title({
  children,
  box = false,
}: {
  children: string;
  box?: boolean;
}) {
  return (
    <div className="k-title">
      <svg
        width="34"
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path
          d={
            box
              ? "M16 2 29 9v14l-13 7L3 23V9zM3 9l13 7 13-7M16 16v14M10 5l13 7v5"
              : "M3 14h26q-1 11-13 12Q4 25 3 14ZM10 29h12M10 10C13 7 7 6 10 3M16 10C19 7 13 6 16 3M22 10C25 7 19 6 22 3"
          }
        />
      </svg>
      <h2>{children}</h2>
    </div>
  );
}
export function Macros({ values: v }: { values: Values }) {
  return (
    <div className="k-macros">
      {fields.slice(1).map((f, i) => (
        <div key={f}>
          <b>{fmt(v[f])} g</b>
          <small>{["Proteínas", "Carboidratos", "Gorduras"][i]}</small>
        </div>
      ))}
    </div>
  );
}
export function Recipes({
  recipes,
  choose,
}: {
  recipes: Recipe[];
  choose: (r?: Recipe) => void;
}) {
  const [query, set] = useState("");
  const list = latest(recipes)
    .reverse()
    .filter((r) => normalize(r.name).includes(normalize(query.trim())));
  return (
    <>
      <Title>Minhas receitas</Title>
      <p className="k-caption">Use o nome da receita ao ditar o que comeu.</p>
      {!!recipes.length && (
        <input
          type="search"
          aria-label="Buscar receita"
          placeholder="Buscar receita"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      )}
      {list.map((r) => (
        <button className="k-row" key={r.id} onClick={() => choose(r)}>
          <Thumb name={r.name} />
          <span>
            {r.name}
            <small>{fmt(portion(r, 1).values.kcal)} kcal por porção</small>
          </span>
          <i aria-hidden="true">›</i>
        </button>
      ))}
      {!list.length && (
        <p className="k-empty" role="status">
          {recipes.length
            ? "Nenhuma receita encontrada."
            : "Crie sua primeira receita com os ingredientes e o número de porções."}
        </p>
      )}
      <button className="primary mt-4" onClick={() => choose()}>
        + Nova receita
      </button>
    </>
  );
}
export function RecipeDetail({
  recipe: r,
  edit,
  register,
  date,
}: {
  recipe: Recipe;
  edit: () => void;
  register: (p: Part) => void;
  date: string;
}) {
  const [qty, set] = useState("1");
  const n = Number(qty.replace(",", "."));
  const part = portion(r, n);
  const valid =
    /^\d+([,.]\d{1,2})?$/.test(qty) &&
    n >= 0.01 &&
    n <= 9999 &&
    fields.every((k) => part.values[k] <= 99999);
  const step = (delta: number) =>
    set(
      String(
        Math.max(
          0.01,
          Math.round(((Number.isFinite(n) ? n : 0) + delta) * 100) / 100,
        ),
      ).replace(".", ","),
    );
  return (
    <div className="k-detail">
      <Thumb name={r.name} />
      <h2>{r.name}</h2>
      <p>{fmt(portion(r, 1).values.kcal)} kcal por porção</p>
      <div className="k-step">
        <button
          disabled={n <= 0.01}
          aria-label="Diminuir porções"
          onClick={() => step(-0.5)}
        >
          −
        </button>
        <input
          aria-label="Porções a registrar"
          inputMode="decimal"
          value={qty}
          onChange={(e) => set(e.target.value)}
        />
        <button aria-label="Aumentar porções" onClick={() => step(0.5)}>
          +
        </button>
      </div>
      <div aria-live="polite">
        {valid ? (
          <>
            <strong>{fmt(part.values.kcal)} kcal</strong>
            <p>
              {n === 0.5
                ? "Meia porção"
                : fmt(n) + (n === 1 ? " porção" : " porções")}
            </p>
            <Macros values={part.values} />
          </>
        ) : (
          <p role="alert">
            Confira a quantidade e use até duas casas decimais.
          </p>
        )}
      </div>
      <button
        className="primary"
        disabled={!valid}
        onClick={() => register(part)}
      >
        Registrar consumo · {br(date)}
      </button>
      <button className="k-outline" onClick={edit}>
        Editar receita
      </button>
      <details>
        <summary>Ingredientes da receita completa</summary>
        <p>
          Rendimento de {fmt(r.portions)}{" "}
          {r.portions === 1 ? "porção" : "porções"}
        </p>
        <Breakdown parts={r.parts} />
      </details>
    </div>
  );
}
