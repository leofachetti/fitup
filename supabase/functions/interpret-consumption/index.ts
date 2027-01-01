import { OpenAIInterpreter, type ConsumptionInterpreter } from "./provider.ts";
const headers = {
  "Access-Control-Allow-Origin": "https://leofachetti.github.io",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (status: string, code = 200, items: unknown[] = []) =>
  Response.json({ status, items }, { headers, status: code });
const url = Deno.env.get("SUPABASE_URL")!;
async function rpc(method: string, args: Record<string, unknown>) {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const res = await fetch(url + "/rest/v1/rpc/" + method, {
    method: "POST",
    signal: AbortSignal.timeout(5000),
    redirect: "error",
    headers: {
      apikey: key,
      authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw Error();
  return res.status === 204 ? null : await res.json();
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply("invalid", 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization) return reply("denied", 401);
  try {
    const session = await fetch(url + "/auth/v1/user", {
      headers: { authorization, apikey: Deno.env.get("SUPABASE_ANON_KEY")! },
      signal: AbortSignal.timeout(4500),
      redirect: "error",
    });
    if (!session.ok) return reply("denied", 401);
    const user = await session.json();
    if (!user.id || !user.email_confirmed_at || user.is_anonymous)
      return reply("denied", 403);
    if (Number(req.headers.get("content-length")) > 4096)
      return reply("invalid", 413);
    const body = await req.json();
    if (
      !body ||
      Object.keys(body).some((k) => k !== "text" && k !== "estimate") ||
      ("estimate" in body &&
        (body.estimate !== true || body.text?.length > 120)) ||
      typeof body.text !== "string" ||
      !body.text.trim() ||
      body.text.length > 500
    )
      return reply("invalid", 400);
    const key = Deno.env.get("FITUP_OPENAI_API_KEY");
    if (!key) return reply("disabled");
    const ticket = await rpc("reserve_interpretation", { actor: user.id });
    if (ticket === "limit" || ticket === "disabled" || ticket === "denied")
      return reply(ticket);
    if (typeof ticket !== "string" || !/^[-a-f0-9]{36}$/.test(ticket))
      throw Error();
    const start = Date.now();
    const engine: ConsumptionInterpreter = new OpenAIInterpreter(key);
    let outcome = "error",
      tin = null,
      tout = null;
    try {
      const result = await engine.interpret(body.text, body.estimate === true);
      outcome = result.status;
      tin = result.input;
      tout = result.output;
      return reply(outcome, 200, result.items);
    } finally {
      await rpc("finish_interpretation", {
        ticket,
        outcome,
        tin,
        tout,
        elapsed: Date.now() - start,
      }).catch(() => null);
    }
  } catch {
    return reply("error", 502);
  }
});
