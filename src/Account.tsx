import { defaults } from "./measures";
import { useState, useEffect, type ReactNode } from "react";
import { client, loadDiary, type Diary } from "./cloud";

function Login({ demo }: { demo: () => void }) {
  const [signup, set] = useState(false),
    [busy, wait] = useState(false),
    [message, say] = useState("");
  return (
    <div className="pt-8">
      <h1 className="flex gap-2 items-center">
        <img src="./fitup-192.png" alt="" width="44" />
        FitUp
      </h1>
      <h2 className="mt-8 text-3xl">
        {signup ? "Crie sua conta" : "Seu diário alimentar"}
      </h2>
      <p className="mt-2 mb-6">
        Acesse suas metas e refeições em qualquer dispositivo.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            credentials = {
              email: String(f.get("email")).trim(),
              password: String(f.get("password")),
            };
          wait(true);
          say("");
          try {
            const { error } = signup
              ? await client.auth.signUp({
                  ...credentials,
                  options: {
                    emailRedirectTo: location.origin + location.pathname,
                  },
                })
              : await client.auth.signInWithPassword(credentials);
            if (error)
              say(
                error.status === 429
                  ? "Muitas tentativas. Aguarde alguns minutos."
                  : signup
                    ? "Não foi possível criar a conta. Confira o e-mail e a senha ou tente entrar."
                    : "Confira o e-mail e a senha e confirme o cadastro pelo e-mail.",
              );
            else if (signup) {
              set(false);
              say(
                "Confira seu e-mail para confirmar a conta. Depois, volte aqui para entrar.",
              );
            }
          } catch {
            say("Confira sua conexão e tente de novo.");
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          E-mail
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Senha
          <input
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={signup ? 8 : 1}
            required
          />
        </label>
        {signup && <small>Use pelo menos 8 caracteres.</small>}
        {message && (
          <p className="my-3 rounded-xl p-3 bg-amber-100" role="status">
            {message}
          </p>
        )}
        <button className="primary mt-5" disabled={busy}>
          {busy ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}
        </button>
      </form>
      <button
        disabled={busy}
        className="mt-3 w-full"
        onClick={() => {
          set(!signup);
          say("");
        }}
      >
        {signup ? "Já tenho conta" : "Criar conta"}
      </button>
      <button
        className="mt-6 w-full bg-transparent underline"
        disabled={busy}
        onClick={demo}
      >
        Testar sem salvar
      </button>
    </div>
  );
}

export function Account({
  children,
}: {
  children: (owner: string, diary: Diary, exit: () => void) => ReactNode;
}) {
  const [owner, change] = useState<string>(),
    [demo, preview] = useState(false),
    [data, show] = useState<Diary>(),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let previous: string | undefined;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_, session) => {
      const next = session?.user.id ?? "";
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
    if (!owner) return;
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
  }, [owner, attempt]);
  const exit = async () => {
    if (!owner) {
      preview(false);
      return;
    }
    if ((await client.auth.signOut({ scope: "local" })).error)
      window.alert(
        "Não foi possível sair. Verifique a conexão e tente novamente.",
      );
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
  if (failed)
    return (
      <section className="min-h-[80dvh] grid content-center text-center gap-3">
        <img src="./fitup-192.png" alt="" className="mx-auto mb-2" width="64" />
        <h2>Seu diário não abriu</h2>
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
      </section>
    );
  if (!data) return null;
  return children(owner, data, exit);
}
