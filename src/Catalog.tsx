import { Title, Macros } from "./Recipes";
import { Thumb } from "./Diary";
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
export function LabelForm({
  initial,
  labels,
  recipes,

  save,
}: {
  initial?: Label;
  labels: Label[];
  recipes: Recipe[];

  save: (l: Omit<Label, "id">) => void;
}) {
  const [product, set] = useState(initial?.name ?? "");
  const [brand, setBrand] = useState("");
  const name = [product.trim(), brand.trim()].filter(Boolean).join(" ");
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
          (!product.trim() ||
            name.length > 60 ||
            !validName(name) ||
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
      <Title box>{initial ? "Editar rótulo" : "Novo produto"}</Title>
      <label>
        Nome do produto
        <input
          required
          readOnly={!!initial}
          maxLength={60}
          value={product}
          onChange={(e) => set(e.target.value)}
          placeholder="Ex. Whey baunilha"
        />
      </label>
      {!initial && (
        <label>
          Marca (opcional)
          <input
            maxLength={40}
            value={brand}
            placeholder="Ex. Marca do produto"
            onChange={(e) => setBrand(e.target.value)}
          />
        </label>
      )}
      {brand.trim() && <p className="k-caption">Para ditar, diga “{name}”.</p>}
      <div className="k-grid">
        <label>
          Porção
          <input
            aria-label="Quantidade do rótulo"
            name="amount"
            inputMode="decimal"
            required
            defaultValue={display(initial?.amount ?? 100)}
          />
        </label>
        <label>
          Unidade
          <select
            name="unit"
            aria-label="Unidade do rótulo"
            className="w-full px-4 rounded-xl"
            defaultValue={initial?.unit ?? "g"}
          >
            <option>g</option>
            <option>ml</option>
          </select>
        </label>
        {fields.map((k, i) => (
          <label key={k}>
            {names[i]}
            <input
              required
              placeholder={["Ex. 120", "Ex. 8", "Ex. 15", "Ex. 3"][i]}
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
          <Macros values={part.values} />{" "}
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
}: {
  labels: Label[];
  register: (part: Part) => void;
  edit: (label?: Label) => void;
  date: string;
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
  const general = !query.trim()
    ? []
    : foods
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
          <Thumb name={f.name} />
          <span className="wrap-anywhere flex-1">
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
      <Title box>Alimentos e rótulos</Title>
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
      {!query.trim() && !own.length && (
        <p className="k-empty">
          Busque um alimento ou cadastre um rótulo para usar pelo nome no
          próximo ditado.
        </p>
      )}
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
      {query.trim() && !local.length && !own.length && !general.length && (
        <p role="status">
          Nenhum resultado. Você pode cadastrar um novo rótulo.
        </p>
      )}
    </>
  );
}
