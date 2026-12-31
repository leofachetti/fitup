import { loadTable } from "./Lookup";
import { brazilian, type Row } from "./search";
import { useEffect } from "react";
import { useState } from "react";
import { fields } from "./domain";
import {
  foods,
  normalize,
  labelFoods,
  validName,
  recipeKey,
  serving,
  type Food,
  type Label,
  type Recipe,
  type Part,
} from "./food";
import { fmt, br } from "./measures";
import { repeatCommand } from "./repeat";
const names = [
  "Calorias (kcal)",
  "Proteínas (g)",
  "Carboidratos (g)",
  "Gorduras (g)",
];
function decimal(s: string) {
  return /^\d+(?:[.,]\d{1,2})?$/.test(s.trim())
    ? Number(s.replace(",", "."))
    : NaN;
}
function display(v?: number) {
  return v == null ? "" : String(v).replace(".", ",");
}
function Heading({ title, close }: { title: string; close: () => void }) {
  return (
    <div className="flex items-center justify-between gap-1 mb-3">
      <h2>{title}</h2>
      <button type="button" onClick={close}>
        Voltar
      </button>
    </div>
  );
}
export function LabelForm({
  initial,
  labels,
  recipes,
  close,
  save,
}: {
  initial?: Label;
  labels: Label[];
  recipes: Recipe[];
  close: () => void;
  save: (l: Omit<Label, "id">) => void;
}) {
  const [name, set] = useState(initial?.name ?? "");
  const [error, warn] = useState("");
  const duplicate = [...recipes, ...labels].some(
    (l) => recipeKey(l.name) === recipeKey(name),
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const number = (k: string) => decimal(String(data.get(k)));
        const amount = number("amount");
        if (
          !initial &&
          (!validName(name) ||
            duplicate ||
            repeatCommand(name) ||
            /[\r\n]/.test(name) ||
            !/\p{L}/u.test(name))
        )
          return warn(
            "Use um nome único, como Whey baunilha. Evite juntar itens com “e”, “mais” ou “com”.",
          );
        if (
          !(amount >= 0.01 && amount <= 99999) ||
          !fields.every((k) => number(k) >= 0 && number(k) <= 99999)
        )
          return warn(
            "Informe uma base positiva e todos os valores de 0 a 99999 com até duas casas decimais.",
          );
        save({
          name: name.trim(),
          unit: data.get("unit") === "ml" ? "ml" : "g",
          amount,
          kcal: number("kcal"),
          proteina: number("proteina"),
          carbo: number("carbo"),
          gordura: number("gordura"),
        });
      }}
    >
      <Heading
        title={initial ? "Editar rótulo" : "Novo rótulo"}
        close={close}
      />
      <label>
        Nome do produto
        <input
          required
          readOnly={!!initial}
          maxLength={60}
          value={name}
          onChange={(e) => set(e.target.value)}
          placeholder="Ex. Whey baunilha"
        />
      </label>
      <div className="rounded-2xl bg-white p-4 my-4 shadow-sm">
        <strong>Valores do rótulo por</strong>
        <div className="flex gap-2 mt-2">
          <input
            aria-label="Quantidade do rótulo"
            name="amount"
            inputMode="decimal"
            required
            defaultValue={display(initial?.amount ?? 100)}
          />
          <select
            name="unit"
            aria-label="Unidade do rótulo"
            className="bg-green-100 px-4 rounded-xl"
            defaultValue={initial?.unit ?? "g"}
          >
            <option>g</option>
            <option>ml</option>
          </select>
        </div>
        {fields.map((k, i) => (
          <label key={k} className="flex justify-between items-center gap-2">
            {names[i]}
            <input
              required
              className="w-24 shrink-0 text-right"
              name={k}
              inputMode="decimal"
              defaultValue={display(initial?.[k])}
            />
          </label>
        ))}
      </div>
      <p className="text-sm mb-4">
        Copie os quatro valores da mesma coluna. Use zero apenas quando indicado
        no rótulo.{" "}
        {initial &&
          "A alteração vale para novos usos. Refeições e receitas salvas mantêm os valores anteriores."}
      </p>
      {error && (
        <p role="alert" className="mb-3 text-red-900">
          {error}
        </p>
      )}
      <button className="primary">
        {initial ? "Salvar alteração" : "Salvar rótulo"}
      </button>
    </form>
  );
}
function Quantity({
  food,
  register,
  date,
}: {
  food: Food;
  register: (part: Part) => void;
  date: string;
}) {
  const [qty, set] = useState(display(food.base ?? 100));
  const part = serving(food, decimal(qty));
  const ok =
    part.amount > 0 &&
    part.amount <= 99999 &&
    fields.every((k) => part.values[k] <= 99999);
  return (
    <form
      className="pb-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) register(part);
      }}
    >
      <label className="flex items-center justify-between gap-1">
        Quantidade ({part.unit})
        <input
          className="w-28"
          inputMode="decimal"
          required
          value={qty}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {ok ? (
        <div aria-live="polite" className="my-3 rounded-2xl p-3 bg-green-50">
          <strong className="text-xl">{fmt(part.values.kcal)} kcal</strong>
          {fields.slice(1).map((k, i) => (
            <div className="flex justify-between text-sm" key={k}>
              <span>{names[i + 1]}</span>
              <b>{fmt(part.values[k])}</b>
            </div>
          ))}
        </div>
      ) : (
        <p role="alert">Confira a quantidade. Use até duas casas decimais.</p>
      )}
      <button className="primary disabled:opacity-50" disabled={!ok}>
        Registrar em {br(date)}
      </button>
    </form>
  );
}
export function Catalog({
  labels,
  register,
  edit,
  date,
  close,
}: {
  labels: Label[];
  register: (part: Part) => void;
  edit: (label?: Label) => void;
  date: string;
  close: () => void;
}) {
  const [query, search] = useState("");
  const [selected, pick] = useState("");
  const [table, fill] = useState<Row[]>([]);
  useEffect(() => {
    loadTable().then(fill);
  }, []);
  const local = normalize(query).length >= 2 ? brazilian(table, query) : [];
  const matches = (f: Food) =>
    [f.name, ...f.aliases].some((n) => normalize(n).includes(normalize(query)));
  const own = labelFoods(labels).filter(matches);
  const general = foods
    .filter(matches)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  function card(f: Food) {
    const active = selected === f.source;
    const product = f.base
      ? labels.find((l) => f.source === "Rótulo · " + l.id)
      : undefined;
    return (
      <div key={f.source} className="bg-white rounded-2xl px-3 mb-2 shadow-sm">
        <button
          className="w-full bg-transparent text-left px-0 flex items-center justify-between gap-2"
          aria-expanded={active}
          onClick={() => pick(active ? "" : f.source)}
        >
          <span className="wrap-anywhere">
            {f.name}
            <span className="block text-sm font-normal">
              {fmt(f.numbers[0])} kcal por {fmt(f.base ?? 100)} {f.unit ?? "g"}
            </span>
          </span>
          <span aria-hidden="true" className="text-2xl">
            {active ? "−" : "+"}
          </span>
        </button>
        {active && (
          <>
            {product ? (
              <button onClick={() => edit(product)}>Editar rótulo</button>
            ) : (
              <small>{f.source}</small>
            )}
            <Quantity food={f} register={register} date={date} />
          </>
        )}
      </div>
    );
  }
  return (
    <>
      <Heading title="Alimentos" close={close} />
      <button className="primary" onClick={() => edit()}>
        + Novo rótulo
      </button>
      <input
        className="my-4"
        aria-label="Buscar alimento"
        type="search"
        placeholder="Buscar produto ou alimento"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          pick("");
        }}
      />
      {own.length > 0 && (
        <>
          <h3 className="font-bold mb-2">Meus rótulos</h3>
          {own.map(card)}
        </>
      )}
      {local.length > 0 && (
        <>
          <h3 className="font-bold mt-3 mb-2">
            TACO · NEPA/Unicamp, 4ª edição
          </h3>
          {local.map(card)}
        </>
      )}
      {general.length > 0 && (
        <>
          <h3 className="font-bold mt-4 mb-2">Referências nutricionais</h3>
          {general.map(card)}
        </>
      )}
      {!local.length && !own.length && !general.length && (
        <p role="status">
          Nenhum resultado. Você pode cadastrar um novo rótulo.
        </p>
      )}
    </>
  );
}
