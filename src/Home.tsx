import { useEffect, useState } from "react";
import type { Entry } from "./domain";

export function Wave() {
  return (
    <span className="sound" aria-hidden="true">
      {[14, 22, 33, 42, 29, 22, 14].map((h, i) => (
        <i key={i} style={{ height: h, animationDelay: -i * 0.19 + "s" }} />
      ))}
    </span>
  );
}

const icons = {
  menu: "M3 7h18M3 16h18",
  keyboard:
    "M2 5h20v14H2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8",
  book: "M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  mic: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      width={name === "mic" ? 40 : 26}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={icons[name]} />
    </svg>
  );
}
type Destination =
  | "preferences"
  | "menu"
  | "diary"
  | "voice"
  | "keyboard"
  | "show"
  | "goal"
  | "recipes"
  | "catalog"
  | "entry";
type Props = {
  open: (to: Destination) => void;
  avatar: string;
  demo: boolean;
  remaining?: number;
  consumed?: number;
  error?: React.ReactNode;
  receipt?: Entry;
  undo: () => void;
};
const kcal = (v: number) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " kcal";

export function Home({
  open,
  avatar,
  demo,
  remaining,
  consumed,
  error,
  receipt,
  undo,
}: Props) {
  const [notice, setNotice] = useState(receipt);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);
  const saved = receipt && receipt.id === notice?.id;
  const balance =
    consumed == null
      ? "…"
      : remaining == null
        ? kcal(consumed) + " consumidas hoje"
        : remaining < 0
          ? kcal(-remaining) + " acima da meta"
          : remaining === 0
            ? "Meta atingida"
            : kcal(remaining) + " restantes hoje";
  return (
    <div className="speak start-screen">
      <header>
        <button aria-label="Abrir menu" onClick={() => open("menu")}>
          <Icon name="menu" />
        </button>
        <h1>FitUp</h1>
        <button aria-label="Minha evolução" onClick={() => open("show")}>
          <img src={avatar} alt="" />
        </button>
      </header>
      {demo && <small>Prévia · Os dados serão apagados ao recarregar</small>}
      <section>
        <div role="status">
          {saved ? (
            <>
              <h2>Registrado</h2>
              <p className="wrap-anywhere">{receipt.name}</p>
              <strong>+ {kcal(receipt.values.kcal)}</strong>
            </>
          ) : (
            <>
              <Wave />
              <h2>O que você consumiu?</h2>
            </>
          )}
        </div>
        {error ?? (
          <button
            aria-live="polite"
            className="balance"
            data-over={(remaining ?? 0) < 0}
            onClick={() => open("diary")}
          >
            {balance} <span aria-hidden="true">›</span>
          </button>
        )}
        {saved && (
          <button className="undo" onClick={undo}>
            Desfazer
          </button>
        )}
      </section>
      <footer>
        <button aria-label="Digitar consumo" onClick={() => open("keyboard")}>
          <Icon name="keyboard" />
        </button>
        <button className="talk" onClick={() => open("voice")}>
          <span>
            <Icon name="mic" />
          </span>
          Toque para falar
        </button>
        <button aria-label="Abrir diário" onClick={() => open("diary")}>
          <Icon name="book" />
        </button>
      </footer>
    </div>
  );
}

export function Menu({
  open,
  close,
  demo,
  exit,
}: Pick<Props, "open" | "demo"> & { close: () => void; exit: () => void }) {
  return (
    <nav className="speak drawer" aria-label="Menu principal">
      <header>
        <button onClick={close} aria-label="Fechar menu">
          ×
        </button>
        <h1>FitUp</h1>
      </header>
      {(
        [
          ["diary", "Diário e histórico"],
          ["show", "Evolução"],
          ["recipes", "Receitas"],
          ["catalog", "Alimentos e rótulos"],
          ["goal", "Definir meta"],
          ["entry", "Registro manual"],
          ["preferences", "Configurações"],
        ] as const
      ).map(([to, title]) => (
        <button key={to} onClick={() => open(to)}>
          {title}
          <span aria-hidden="true">›</span>
        </button>
      ))}
      <button onClick={exit}>{demo ? "Entrar" : "Sair"}</button>
      <p>
        O navegador pode processar a fala online. O FitUp não guarda áudio.
        {!demo &&
          " O nome do produto pode ir ao Open Food Facts e a fala final à OpenAI quando necessário."}
      </p>
    </nav>
  );
}
