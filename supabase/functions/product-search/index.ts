// Only authenticated FitUp sessions. Never log queries or forward auth headers.
const headers = {
  "Access-Control-Allow-Origin": "https://leofachetti.github.io",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) =>
  Response.json(body, { headers, status });
const recent: number[] = [];
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply([], 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization) return reply([], 401);
  try {
    const auth = await fetch(Deno.env.get("SUPABASE_URL") + "/auth/v1/user", {
      headers: { authorization, apikey: Deno.env.get("SUPABASE_ANON_KEY")! },
      signal: AbortSignal.timeout(4500),
    });
    await auth.body?.cancel();
    if (!auth.ok) return reply([], 401);
    const { name } = await req.json();
    if (
      typeof name !== "string" ||
      name.length > 60 ||
      !/^[a-z]{2,}(?:[ -][a-z]{1,24}){0,4}$/.test(name)
    )
      return reply([], 400);
    const now = Date.now();
    while (recent.length && recent[0] < now - 60000) recent.shift();
    if (recent.length >= 9) return reply([], 429);
    recent.push(now);
    const url = new URL("https://br.openfoodfacts.org/cgi/search.pl");
    url.search = new URLSearchParams({
      search_terms: name,
      search_simple: "1",
      action: "process",
      json: "1",
      page_size: "12",
      fields:
        "product_name,code,brands,nutriments,product_quantity_unit,quantity",
    }).toString();
    const response = await fetch(url, {
      headers: {
        "User-Agent": "FitUp/0.7 (https://github.com/leofachetti/fitup)",
      },
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok) return reply([], 502);
    const { products } = await response.json();
    const list = [];
    for (const product of products) {
      const n = product.nutriments;
      const numbers = ["energy-kcal", "proteins", "carbohydrates", "fat"].map(
        (k) => n?.[k + "_100g"],
      );
      if (
        !product.product_name ||
        !/^\d{4,18}$/.test(product.code) ||
        !numbers.every((v) => Number.isFinite(v) && v >= 0 && v <= 99999)
      )
        continue;
      const unit = String(
        product.product_quantity_unit ||
          String(product.quantity ?? "")
            .trim()
            .match(/[0-9]\s*(kg|g|ml|cl|l)$/i)?.[1] ||
          "",
      ).toLowerCase();
      if (!["g", "kg", "ml", "cl", "l"].includes(unit)) continue;
      list.push({
        name: [product.product_name, product.brands]
          .filter(Boolean)
          .join(" · ")
          .slice(0, 100),
        source: "Open Food Facts · " + product.code,
        unit: unit.endsWith("l") ? "ml" : "g",
        aliases: [],
        numbers,
      });
    }
    return reply(list);
  } catch {
    return reply([], 502);
  }
});
