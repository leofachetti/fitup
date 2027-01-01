import type { ReactNode } from "react";
import "./access.css";
const paths = {
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 6 0 0 1 16 0v2",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  eye: "M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  hidden: "M2 2l20 20M5 6q-2 2-3 6 6 9 14 6M9 5q8-2 13 7l-2 3",
  mail: "M2 5h20v14H2zM2 6l10 8L22 6",
  target: "M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12 22 2M17 3v4h4",
  mic: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4",
  muted:
    "M3 3l18 18M9 5a3 3 0 0 1 6 0v6M5 10v1a7 7 0 0 0 11 6M19 10v1l-.5 2M12 18v4",
  offline:
    "M3 21 21 3M4 16a5 5 0 0 1 2-9 7 7 0 0 1 10-3M18 8a5 5 0 0 1-1 10h-6",
  shield: "M12 2 3 5v5q0 7 9 12 9-5 9-12V5zM8 11l3 3 5-5",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  exit: "M11 4H3v16h8M9 12h12l-5-5M21 12l-5 5",
  calendar: "M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M8 15h.1M12 15h.1M16 15h.1",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Panel({
  title,
  back,
  children,
}: {
  title?: string;
  back?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="account-panel">
      {title && (
        <header>
          <button aria-label="Voltar" onClick={back}>
            ‹
          </button>
          <h1>{title}</h1>
        </header>
      )}
      {children}
    </section>
  );
}
export function Preferences({
  avatar,
  demo,
  zone,
  open,
  exit,
  close,
}: {
  avatar: string;
  demo: boolean;
  zone: string;
  open: (to: "settings" | "goal" | "voice") => void;
  exit: () => void;
  close: () => void;
}) {
  return (
    <Panel title="Configurações" back={close}>
      <img className="profile-photo" src={avatar} alt="" />
      {demo && (
        <p className="text-center text-sm">
          Prévia · Os dados são temporários.
        </p>
      )}
      <div className="profile-list">
        <button onClick={() => open("settings")}>
          <Icon name="user" />
          Meu avatar
        </button>
        <button onClick={() => open("goal")}>
          <Icon name="target" />
          Metas
        </button>
        <details>
          <summary>
            <Icon name="mic" />
            Registro por voz
          </summary>
          <p>
            O ditado usa português do Brasil. Permita o microfone no navegador
            ou use o teclado. Falas inequívocas podem ser registradas
            automaticamente. Use Desfazer no diário.
          </p>
          <button onClick={() => open("voice")}>Registrar por voz</button>
        </details>
        <details>
          <summary>
            <Icon name="shield" />
            Privacidade
          </summary>
          <p>
            O FitUp não salva áudio. O navegador pode processar a fala online.
            {!demo &&
              " O nome de um alimento pode ser consultado no Open Food Facts. A transcrição final pode ser enviada à OpenAI para interpretar o consumo. Os dados do diário ficam na sua conta no Supabase."}
          </p>
        </details>
        <details>
          <summary>
            <Icon name="clock" />
            <span>
              Fuso horário<small>{zone.replaceAll("_", " ")}</small>
            </span>
          </summary>
          <p>
            {demo
              ? "A prévia usa o fuso deste dispositivo."
              : "O fuso foi definido no primeiro acesso e determina quando começa cada dia do seu diário."}
          </p>
        </details>
        <button className="signout" onClick={exit}>
          <Icon name="exit" />
          {demo ? "Entrar" : "Sair"}
        </button>
      </div>
    </Panel>
  );
}
