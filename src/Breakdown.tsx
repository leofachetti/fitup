import type { Part } from "./food";
const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export function Breakdown({ parts }: { parts: Part[] }) {
  return (
    <ul className="my-3">
      {parts.map((p, i) => (
        <li key={i} className="border-b border-green-900/15 py-2 wrap-anywhere">
          <b>{p.name}</b> · {fmt(p.amount)} {p.unit}
          <div className="text-sm">
            {fmt(p.values.kcal)} kcal ·{" "}
            {p.source.startsWith("Receita")
              ? "Receita salva"
              : p.source.startsWith("Rótulo")
                ? "Rótulo cadastrado"
                : p.source}
          </div>
        </li>
      ))}
    </ul>
  );
}
