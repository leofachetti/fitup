import { test, expect, type Page } from "@playwright/test";

async function session(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "fitup-auth-v1",
      JSON.stringify({
        access_token: crypto.randomUUID(),
        refresh_token: crypto.randomUUID(),
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: "bearer",
        user: { id: crypto.randomUUID() },
      }),
    );
  });
}
test("início aceita texto antes do saldo e aguarda o diário para salvar", async ({
  page,
}) => {
  await session(page);
  await page.setViewportSize({ width: 320, height: 640 });
  const calls: string[] = [];
  let release!: () => void;
  const pause = new Promise<void>((resolve) => (release = resolve));
  await page.route("https://*.supabase.co/**", async (route) => {
    const table = new URL(route.request().url()).pathname.split("/").pop()!;
    calls.push(table);
    await pause;
    await route.fulfill({
      json: table === "diary_profiles" ? [{ zone: "UTC" }] : [],
    });
  });
  await page.goto("/");
  await expect(page.locator(".launch")).toHaveCount(0);
  await expect(page.getByText("Toque para falar")).toBeVisible();
  await expect.poll(() => calls).toEqual(["home_summary"]);
  await expect(page.getByText(/0 kcal consumidas/)).toHaveCount(0);
  await page.getByLabel("Digitar consumo").click();
  const input = page.getByRole("textbox");
  await input.fill("dois ovos");
  await expect(page.getByText("Carregando alimentos…")).toBeVisible();
  await expect(
    page.getByText("Registrar consumo", { exact: true }),
  ).toHaveCount(0);
  release();
  await expect(
    page.getByText("Registrar consumo", { exact: true }),
  ).toBeEnabled();
  await expect(input).toHaveValue("dois ovos");
  const before = calls.slice();
  await page.getByText("Corrigir itens").click();
  const field = page.getByRole("dialog").getByRole("textbox");
  await field.fill("acrescenta 100 g de produto desconhecido");
  await expect(page.getByText(/Não identifiquei a mudança/)).toBeVisible();
  await field.fill("na verdade foram três ovos");
  await page.getByText("Aplicar ao rascunho").click();
  await expect(page.getByText("232,5 kcal", { exact: true })).toBeVisible();
  expect(calls).toEqual(before);
});
test("uma consulta de saldo sem histórico ao abrir o menu", async ({
  page,
}) => {
  await session(page);
  const calls: string[] = [];
  await page.route("https://*.supabase.co/**", (route) => {
    calls.push(new URL(route.request().url()).pathname);
    return route.fulfill({
      json: {
        zone: "UTC",
        day: new Date().toISOString().slice(0, 10),
        consumed: 250,
        goal: 2000,
      },
    });
  });
  await page.goto("/");
  await expect(page.getByText("1.750 kcal restantes hoje")).toBeVisible();
  await page.getByLabel("Abrir menu").click();
  await expect(page.getByText("Configurações")).toBeVisible();
  expect(calls).toEqual(["/rest/v1/rpc/home_summary"]);
});

test("microfone inicia com a consulta em espera e mantém a fala", async ({
  page,
}) => {
  await session(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      value: class {
        start() {
          this.onresult({
            results: [
              {
                0: { transcript: "dois ovos", confidence: 0.5 },
                isFinal: true,
              },
            ],
          });
          this.onend();
        }
        abort() {}
      },
    });
  });
  let release!: () => void;
  const pause = new Promise<void>((resolve) => (release = resolve));
  await page.route("https://*.supabase.co/**", async (route) => {
    await pause;
    await route.fulfill({
      json: route.request().url().includes("diary_profiles")
        ? [{ zone: "UTC" }]
        : [],
    });
  });
  await page.goto("/");
  await page.getByText("Toque para falar").click();
  await expect(page.getByRole("textbox")).toHaveValue("dois ovos");
  await expect(page.getByText("Carregando alimentos…")).toBeVisible();
  release();
  await expect(
    page.getByText("Registrar consumo", { exact: true }),
  ).toBeEnabled();
  await expect(page.getByRole("textbox")).toHaveValue("dois ovos");
});
