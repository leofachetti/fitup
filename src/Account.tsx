import { defaults } from "./measures";
import { useState, useEffect, type ReactNode } from "react";
import { client, loadDiary, type Diary } from "./cloud";
import { Icon, Panel } from "./Preferences";
const redirect = location.origin + location.pathname;
type Step = "login" | "signup" | "verify" | "forgot" | "sent" | "reset";
function Password({
  confirm = false,
  fresh = false,
}: {
  confirm?: boolean;
  fresh?: boolean;
}) {
  const [visible, set] = useState(false);
  const label = confirm ? "Confirmar senha" : fresh ? "Nova senha" : "Senha";
  return (
    <div className="auth-input">
      <Icon name="lock" />
      <input
        aria-label={label}
        placeholder={label}
        name={confirm ? "confirm" : "password"}
        autoComplete={fresh || confirm ? "new-password" : "current-password"}
        type={visible ? "text" : "password"}
        minLength={fresh || confirm ? 8 : 1}
        required
      />
      <button
        type="button"
        aria-label={visible ? "Ocultar caracteres" : "Exibir caracteres"}
        aria-pressed={visible}
        onClick={() => set(!visible)}
      >
        <Icon name={visible ? "hidden" : "eye"} />
      </button>
    </div>
  );
}
function Login({
  demo,
  complete,
  exit,
}: {
  demo?: () => void;
  complete?: () => void;
  exit?: () => void;
}) {
  const [step, set] = useState<Step>(complete ? "reset" : "login"),
    [busy, wait] = useState(false),
    [message, say] = useState(""),
    [email, remember] = useState("");
  const login = step === "login",
    signup = step === "signup",
    reset = step === "reset",
    sent = step === "sent" || step === "verify";
  const title = {
    login: "FitUp",
    signup: "Criar conta",
    verify: "Verifique seu e-mail",
    forgot: "Recuperar senha",
    sent: "Verifique seu e-mail",
    reset: "Redefinir senha",
  }[step];
  useEffect(() => {
    if (complete) return;
    // Keep only a page name in history. Never carry credentials across reloads.
    if (history.state?.access) history.replaceState(null, "");
    if (
      new URLSearchParams(location.search).has("code") ||
      /[?#&]error=/.test(location.href)
    ) {
      say(
        "Não foi possível abrir o link. Tente entrar ou solicite um novo link neste navegador.",
      );
      history.replaceState(null, "", location.pathname);
    }
    function pop(e: PopStateEvent) {
      set(e.state?.access ?? "login");
      say("");
    }
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [complete]);
  function go(next: Step) {
    if (history.state?.access === undefined)
      history.pushState({ access: next }, "");
    else history.replaceState({ access: next }, "");
    set(next);
    say("");
    window.scrollTo(0, 0);
  }
  function back() {
    if (reset) exit?.();
    else if (history.state?.access) history.back();
    else {
      set("login");
      say("");
    }
  }
  return (
    <Panel title={login ? undefined : title} back={back}>
      <form
        className={login ? "access login" : "access"}
        key={step}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const f = new FormData(e.currentTarget),
            password = String(f.get("password")),
            address = email.trim();
          if ((signup || reset) && password !== f.get("confirm"))
            return say("As senhas não coincidem.");
          if (!navigator.onLine)
            return say("Sem conexão. Reconecte-se e tente novamente.");
          wait(true);
          say("");
          try {
            const { error } = reset
              ? await client.auth.updateUser({ password })
              : step === "verify"
                ? await client.auth.resend({
                    type: "signup",
                    email: address,
                    options: { emailRedirectTo: redirect },
                  })
                : step === "forgot" || step === "sent"
                  ? await client.auth.resetPasswordForEmail(address, {
                      redirectTo: redirect,
                    })
                  : signup
                    ? await client.auth.signUp({
                        email: address,
                        password,
                        options: {
                          emailRedirectTo: redirect,
                          data: { name: String(f.get("name")).trim() },
                        },
                      })
                    : await client.auth.signInWithPassword({
                        email: address,
                        password,
                      });
            if (error) {
              if (error.code === "email_not_confirmed" && login) {
                go("verify");
                return;
              }
              say(
                error.status === 429
                  ? "Muitas tentativas. Aguarde alguns minutos."
                  : error.status === 0
                    ? "Confira sua conexão e tente novamente."
                    : login
                      ? "Confira seu e-mail e senha."
                      : reset
                        ? "Não foi possível trocar a senha. Use outra senha ou solicite um novo link."
                        : signup
                          ? "Confira os dados ou tente entrar com seu e-mail."
                          : "Não foi possível enviar o e-mail. Tente novamente mais tarde.",
              );
            } else if (reset) complete?.();
            else if (sent)
              say("Solicitação de reenvio concluída. Confira também o spam.");
            else if (signup) go("verify");
            else if (step === "forgot") go("sent");
          } catch {
            say("Confira sua conexão e tente novamente.");
          } finally {
            wait(false);
          }
        }}
      >
        {login && (
          <div className="access-brand">
            <img src="./icon.svg" alt="" />
            <h1>FitUp</h1>
            <p>Seu diário alimentar por voz</p>
          </div>
        )}
        {sent ? (
          <div className="access-mail">
            <Icon name="mail" />
            <p>
              {step === "verify"
                ? "Confirme seu cadastro pelo link enviado para"
                : "Se houver uma conta, enviaremos o link para"}{" "}
              <b>{email.trim()}</b>.
            </p>
            <p>Abra o link neste mesmo navegador. Confira também o spam.</p>
          </div>
        ) : (
          <>
            {step === "forgot" && (
              <p>
                Informe o e-mail da conta para receber um link de recuperação.
              </p>
            )}
            {signup && (
              <div className="auth-input">
                <Icon name="user" />
                <input
                  name="name"
                  aria-label="Nome"
                  placeholder="Nome"
                  autoComplete="name"
                  maxLength={60}
                  required
                  pattern=".*\S.*"
                />
              </div>
            )}
            {!reset && (
              <div className="auth-input">
                <Icon name="mail" />
                <input
                  required
                  type="email"
                  aria-label="E-mail"
                  placeholder="E-mail"
                  value={email}
                  onChange={(e) => remember(e.target.value)}
                  name="email"
                  autoComplete="email"
                />
              </div>
            )}
            {step !== "forgot" && <Password fresh={reset || signup} />}
            {(signup || reset) && (
              <>
                <Password confirm />
                <small>Use pelo menos 8 caracteres.</small>
              </>
            )}
          </>
        )}
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy
            ? "Aguarde…"
            : sent
              ? "Reenviar e-mail"
              : reset
                ? "Salvar nova senha"
                : signup
                  ? "Criar conta"
                  : login
                    ? "Entrar"
                    : "Enviar link"}
        </button>
        {login ? (
          <>
            <button type="button" disabled={busy} onClick={() => go("forgot")}>
              Esqueci minha senha
            </button>
            <button
              type="button"
              disabled={busy}
              className="line"
              onClick={() => go("signup")}
            >
              Criar conta
            </button>
            <button type="button" disabled={busy} onClick={demo}>
              Testar sem salvar
            </button>
          </>
        ) : (
          <button className="line" type="button" disabled={busy} onClick={back}>
            {reset ? "Sair" : "Voltar para entrar"}
          </button>
        )}
      </form>
    </Panel>
  );
}
export function Account({
  children,
}: {
  children: (owner: string, diary: Diary, exit: () => void) => ReactNode;
}) {
  const [recovery, recover] = useState(false);
  const [owner, change] = useState<string>(),
    [demo, preview] = useState(false),
    [data, show] = useState<Diary>(),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let previous: string | undefined;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      const next = session?.user.id ?? "";
      if (event === "PASSWORD_RECOVERY" && next) recover(true);
      else if (next !== previous) recover(false);
      if (next !== previous) {
        show(undefined);
        fail(false);
        preview(false);
        change(next);
        previous = next;
      }
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!owner || recovery) return;
    let current = true;
    const timeout = window.setTimeout(() => {
      current = false;
      fail(true);
    }, 20000);
    loadDiary(owner)
      .then((d) => {
        if (current) show(d);
      })
      .catch(() => {
        if (current) fail(true);
      })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      current = false;
    };
  }, [owner, attempt, recovery]);
  const exit = async () => {
    if (!owner) {
      preview(false);
      return;
    }
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      window.alert(
        "Não foi possível sair. Verifique a conexão e tente novamente.",
      );
    }
  };
  if (owner === undefined) return null;
  if (!owner)
    return demo ? (
      children(
        "",
        {
          zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          goals: [],
          targets: {},
          entries: [],
          recipes: [],
          labels: [],
          assessments: [],
          pref: defaults,
        },
        exit,
      )
    ) : (
      <Login demo={() => preview(true)} />
    );
  if (recovery) return <Login complete={() => recover(false)} exit={exit} />;
  if (failed)
    return (
      <Panel>
        <div className="access access-mail">
          <Icon name="offline" />
          <h2>{navigator.onLine ? "Seu diário não abriu" : "Sem conexão"}</h2>
          <p role="alert">Confira sua conexão e tente novamente.</p>
          <button
            className="primary"
            onClick={() => {
              fail(false);
              retry(attempt + 1);
            }}
          >
            Tentar novamente
          </button>
          <button onClick={exit}>Sair</button>
        </div>
      </Panel>
    );
  if (!data) return null;
  return children(owner, data, exit);
}
