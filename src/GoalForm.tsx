import { useState } from "react";
import { type Goal } from "./domain";
import {
  calculate,
  energy,
  factors,
  nutrients,
  percentageTotal,
  presets,
  type Plan,
  type Split,
} from "./macros";
import "./goal.css";

const titles = ["Proteínas", "Carboidratos", "Gorduras"];
const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const custom = "Personalizado";

export function GoalForm({
  today,
  current,
  cancel,
  save,
}: {
  today: string;
  current?: Goal;
  cancel: () => void;
  save: (goal: Goal) => void;
}) {
  const initial = current?.plan;
  const [start, setStart] = useState(today);
  const [cal, setCal] = useState(current?.values.kcal.toString() ?? "");
  const [profile, setProfile] = useState(initial?.profile ?? "Manutenção");
  const [unit, setUnit] = useState<Plan["unit"]>(initial?.unit ?? "%");
  const [inputs, setInputs] = useState(
    (initial?.amounts ?? presets["Manutenção"]).map(String),
  );
  const kcal = Number(cal);
  const amounts = inputs.map(Number) as Split;
  const plan = { profile, unit, amounts };
  const values = calculate(kcal, plan);
  const total = percentageTotal(amounts);
  const delta = energy(amounts) - kcal;
  const valid =
    inputs.every((v) => Number(v) > 0) && (unit === "g" || total === 100);
  function choose(name: string) {
    setProfile(name);
    if (name === custom) return;
    setInputs(presets[name].map(String));
    setUnit("%");
  }
  function switchUnit() {
    if (unit === "%") {
      setInputs(nutrients.map((k) => String(Number(values[k].toFixed(2)))));
      setUnit("g");
    } else {
      const parts = amounts.map(
        (v, i) => Math.round((10000 * v * factors[i]) / energy(amounts)) / 100,
      );
      parts[2] = Number((100 - parts[0] - parts[1]).toFixed(2));
      setInputs(parts.map(String));
      setUnit("%");
    }
    setProfile(custom);
  }
  return (
    <form
      className="goal"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && kcal > 0) save({ start, values, plan });
      }}
    >
      <h2>Meta diária</h2>
      <label className="calories">
        Calorias por dia
        <span>
          <input
            type="number"
            aria-label="Calorias por dia"
            min="1"
            max="99999"
            step="0.01"
            inputMode="decimal"
            required
            placeholder="Digite sua meta"
            value={cal}
            onChange={(e) => setCal(e.target.value)}
          />
          kcal
        </span>
      </label>
      <label className="objective">
        Objetivo
        <select value={profile} onChange={(e) => choose(e.target.value)}>
          {[...Object.keys(presets), custom].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <div className="macro-head">
        <h3>Macronutrientes</h3>
        <button type="button" disabled={!valid || !kcal} onClick={switchUnit}>
          {unit === "%" ? "Editar em g" : "Usar %"}
        </button>
      </div>
      <div className="macro-grid">
        {nutrients.map((k, i) => (
          <label key={k}>
            <span>{titles[i]}</span>
            <strong>
              {kcal && inputs[i]
                ? fmt(
                    unit === "%"
                      ? values[k]
                      : (amounts[i] * factors[i] * 100) / kcal,
                  )
                : "—"}
              <small>{unit === "%" ? " g" : "%"}</small>
            </strong>
            <span className="amount">
              <input
                aria-label={titles[i] + " (" + unit + ")"}
                type="number"
                step="0.01"
                min="0.01"
                max={unit === "%" ? 100 : 99999}
                required
                inputMode="decimal"
                value={inputs[i]}
                onChange={(e) => {
                  setProfile(custom);
                  setInputs(
                    inputs.map((v, j) => (i === j ? e.target.value : v)),
                  );
                }}
              />
              {unit}
            </span>
          </label>
        ))}
      </div>
      <div role="status" className="macro-status">
        {unit === "%" ? (
          <>
            <div className="split" aria-hidden="true">
              {amounts.map((v, i) => (
                <span key={i} style={{ width: Math.max(0, v) + "%" }} />
              ))}
            </div>
            {valid ? (
              "100% distribuídos · Edite os percentuais acima."
            ) : (
              <b>
                {fmt(total)}% no total. Use três valores positivos que somem
                100%.
              </b>
            )}
          </>
        ) : (
          <>
            Gramas fixos · {fmt(energy(amounts))} kcal
            {kcal > 0 && Math.abs(delta) > 1 ? (
              <b>
                {" "}
                · {fmt(Math.abs(delta))} kcal {delta > 0 ? "acima" : "abaixo"}{" "}
                da meta.
              </b>
            ) : null}
          </>
        )}
      </div>
      <label className="start">
        Válida a partir de
        <input
          required
          type="date"
          min={today}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <div className="flex gap-2 mt-4">
        <button type="button" onClick={cancel}>
          Cancelar
        </button>
        <button className="primary" disabled={!valid || !kcal || start < today}>
          Salvar
        </button>
      </div>
      <details>
        <summary>Como calculamos os macros?</summary>
        <p>
          Os perfis são sugestões editáveis do FitUp para adultos. O objetivo só
          muda a distribuição. Você define as calorias. Peso e treino também
          influenciam as necessidades.
        </p>
        <p>
          Dividimos as calorias de cada macro por 4 para proteínas e
          carboidratos e por 9 para gorduras. Em gramas, os valores ficam fixos.
          Voltar a % redistribui a meta na mesma proporção.
        </p>
        <a href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html">
          Faixas de referência
        </a>{" "}
        ·{" "}
        <a href="https://www.nal.usda.gov/programs/fnic">Conversão em gramas</a>
      </details>
    </form>
  );
}
