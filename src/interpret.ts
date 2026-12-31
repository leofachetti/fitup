import { useEffect, useState } from "react";
import { client } from "./cloud";
type Suggestion = {
  status: string;
  items: { name: string; amount: number; unit: string }[];
};
const messages: Record<string, string> = {
  limit: "Limite de IA atingido. Informe a quantidade e o nome.",
  disabled: "IA ainda não ativada. Use a quantidade seguida do produto.",
  denied: "IA indisponível para esta conta.",
  unclear: "Faltam detalhes. Informe o produto e a quantidade.",
  invalid: "Descreva apenas o que você consumiu.",
  error:
    "IA indisponível agora. Você pode corrigir o texto ou registrar manualmente.",
};
export function useInterpreter(
  text: string,
  enabled: boolean,
  automatic: boolean,
) {
  const [requested, request] = useState("");
  const [result, set] = useState<{
    input: string;
    suggestion?: string;
    message?: string;
  }>();
  const run =
    enabled &&
    text.length <= 500 &&
    (automatic || requested === text) &&
    !!text.trim();
  useEffect(() => {
    if (!run) {
      set(undefined);
      return;
    }
    let live = true;
    const controller = new AbortController();
    async function invoke() {
      try {
        const { data, error } = await client.functions.invoke<Suggestion>(
          "interpret-consumption",
          { body: { text }, signal: controller.signal },
        );
        if (!live) return;
        if (error || !data) throw Error();
        if (data.status !== "ok" || !data.items.length) {
          set({
            input: text,
            message: messages[data.status] ?? messages.error,
          });
          return;
        }
        const suggestion = data.items
          .map((i) => [i.amount, i.unit, "de", i.name].join(" "))
          .join(" mais ");
        set({ input: text, suggestion });
      } catch {
        if (live) set({ input: text, message: messages.error });
      }
    }
    const timer = setTimeout(invoke, 150);
    return () => {
      live = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [run, text]);
  const active = run && result?.input === text ? result : undefined;
  return {
    pending: run && !active,
    suggestion: active?.suggestion,
    message: active?.message,
    ask: () => request(text),
    reset: () => {
      request("");
      set(undefined);
    },
  };
}
