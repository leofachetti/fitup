import { test, expect } from "@playwright/test";
test("meta e correção no celular", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  async function fill(kcal: string) {
    for (const [i, v] of [kcal, "10", "20", "30"].entries())
      await page.getByRole("spinbutton").nth(i).fill(v);
    await page.getByText("Salvar").click();
  }
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2000");
  await page.getByText("Salvar").click();
  await page.getByText("Registrar refeição").click();
  await page.getByLabel("Refeição").fill("Almoço");
  await fill("1800");
  await expect(page.getByText("200 kcal", { exact: true })).toBeVisible();
  await page.getByText(/Almoço/).click();
  await fill("2050");
  await expect(page.getByText("acima da meta", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("marca FitUp e ícones de instalação", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await expect(page).toHaveTitle("FitUp");
  await expect(page.getByRole("heading", { name: "FitUp" })).toBeVisible();
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await page.request.get(href!)).json();
  expect([manifest.name, manifest.short_name]).toEqual(["FitUp", "FitUp"]);
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(
      (i: { sizes: string }) => i.sizes === size + "x" + size,
    );
    const body = await (await page.request.get(icon.src)).body();
    expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([
      size,
      size,
    ]);
  }
});

test("perfis, edição e reabertura da meta", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2300");
  await expect(page.getByText("115 g", { exact: true })).toBeVisible();
  await page.getByRole("combobox").selectOption("Hipertrofia");
  await expect(page.getByText("143,75 g")).toBeVisible();
  await page.getByLabel("Proteínas (%)").fill("30");
  await expect(page.getByText("Salvar")).toBeDisabled();
  await page.getByLabel("Carboidratos (%)").fill("45");
  await page.getByText("Salvar").click();
  await page.getByText("Definir meta").click();
  await expect(page.getByLabel("Proteínas (%)")).toHaveValue("30");
  await page.getByText("Editar em g").click();
  await page.getByLabel("Proteínas (g)").fill("150");
  await expect(page.getByRole("status")).toContainText("abaixo");
  await page.getByText("Salvar").click();
  await expect(page.getByText("0 / 150", { exact: true })).toBeVisible();
});

test("sessão, gravação, recarga, correção antiga e saída com API simulada", async ({
  page,
}) => {
  const owner = crypto.randomUUID();
  let resume!: () => void;
  const gate = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const data: Record<string, any[]> = {
    diary_profiles: [],
    recipe_versions: [],
    assessments: [],
    avatar_preferences: [],
    goal_versions: [],
    daily_targets: [
      {
        day: "2024-01-01",
        nutrients: { kcal: 1700, proteina: 100, carbo: 200, gordura: 55 },
      },
    ],
    meals: [],
  };
  await page.route("https://*.supabase.co/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    const key = url.pathname.split("/").pop()!;
    if (key === "diary_profiles") await gate;
    if (key === "token")
      return route.fulfill({
        json: {
          access_token: crypto.randomUUID(),
          refresh_token: crypto.randomUUID(),
          token_type: "bearer",
          expires_in: 3600,
          user: { id: owner },
        },
      });
    if (key === "logout") return route.fulfill({ status: 204 });
    if (key === "user") return route.fulfill({ json: { id: owner } });
    if (!data[key]) return route.abort();
    if (req.method() === "POST") {
      data[key].push(req.postDataJSON());
      return route.fulfill({ status: 201, body: "" });
    }
    if (req.method() === "PATCH") {
      Object.assign(data[key][0], req.postDataJSON());
      return route.fulfill({ json: data[key][0] });
    }
    return route.fulfill({ json: data[key] });
  });
  await page.goto("/");
  await page.getByLabel("E-mail").fill(owner + "@example.invalid");
  await page.getByLabel("Senha").fill(crypto.randomUUID());
  await page.getByText("Entrar", { exact: true }).click();
  await expect(page.locator(".launch")).toBeVisible();
  await page
    .locator(".launch img")
    .evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: "test-results/launch.png" });
  resume();
  await expect(page.locator(".launch")).toBeHidden();
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2100");
  await page.getByText("Salvar").click();
  await page.getByLabel("Data do diário").fill("2024-01-01");
  await page.getByText("Registrar refeição").click();
  await page.getByLabel("Refeição").fill("Lanche");
  for (const [i, v] of ["200", "5", "10", "15"].entries())
    await page.getByRole("spinbutton").nth(i).fill(v);
  await page.getByText("Salvar").click();
  await expect(page.getByText("1.500 kcal", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("2.100 kcal", { exact: true })).toBeVisible();
  await page.getByLabel("Data do diário").fill("2024-01-01");
  await page.getByText(/Lanche/).click();
  await page.getByLabel("Calorias (kcal)").fill("400");
  await page.getByText("Salvar").click();
  await expect(page.getByText("1.300 kcal", { exact: true })).toBeVisible();
  await page.getByText("Sair").click();
  await expect(page.getByLabel("E-mail")).toBeVisible();
});
test("ditado, trecho desconhecido, desfazer e receita", async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        this.onresult({
          results: [
            {
              0: {
                transcript:
                  "100 gramas de frango mais 200 gramas de arroz integral",
              },
              isFinal: true,
            },
          ],
        });
        this.onend();
      }
      abort() {}
    };
  });
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByText("Registrar por voz").click();
  await expect(page.getByText("411 kcal", { exact: true })).toBeVisible();
  const input = page.locator("textarea");
  await input.fill("um ovo mais salada");
  await expect(page.getByText("Confirmar refeição")).toBeDisabled();
  await page.getByText("Ditar novamente").click();
  await page.getByText("Confirmar refeição").click();
  await page.getByText("Desfazer").click();
  await expect(page.getByText("Nenhum registro neste dia.")).toBeVisible();
  await page.getByText("Receitas", { exact: true }).click();
  await page.getByLabel("Nome da receita").fill("Meu café");
  await page.getByLabel("Rendimento").fill("2");
  await input.fill("dois ovos");
  await page.getByText("Salvar receita").click();
  await page.getByText("Receitas", { exact: true }).click();
  await page.getByText("Usar receita").click();
  await page.getByText("Confirmar refeição").click();
  await expect(page.getByText(/Meu café · 77,5 kcal/)).toBeVisible();
});
test("avaliações parciais, recordes, edição retroativa e avatar", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByText("Evolução").click();
  for (const [day, v] of [
    ["2022-02-10", "32,1"],
    ["2022-03-03", "31"],
  ]) {
    await page.getByText("Nova avaliação").click();
    await page.getByLabel("Data da avaliação").fill(day);
    await page.getByLabel("Braço D").fill(v);
    await expect(page.getByLabel("Cintura")).toHaveCount(0);
    await page.getByLabel("Abdômen (cm)").fill("90");
    await page.getByText("Salvar avaliação").click();
  }
  await expect(page.getByText("-1,1 cm")).toBeVisible();
  await expect(page.getByText("Recorde", { exact: true })).toHaveCount(1);
  await page
    .locator(".progressView")
    .screenshot({ path: "test-results/progress.png" });
  await page.getByText("Ver histórico").click();
  await page.getByText("Editar", { exact: true }).last().click();
  await page.getByLabel("Braço D").fill("30");
  await page.getByText("Salvar avaliação").click();
  await page.getByText("Voltar à última avaliação").click();
  await expect(page.getByText("Recorde", { exact: true })).toHaveCount(2);
  await page.getByLabel("Configurar avatar").click();
  await page.getByLabel("feminino azul").click();
  await page.getByText("Salvar preferências").click();
  await page.locator(".figure").evaluate((el: HTMLImageElement) => el.decode());
  await page
    .locator(".progressView")
    .screenshot({ path: "test-results/female.png" });
  await expect(page.locator(".figure")).toHaveAttribute(
    "src",
    "./atleta-4.webp",
  );
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("abertura antes do JavaScript respeita movimento reduzido", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Preparando seu diário");
  await expect(page.locator(".launch")).toBeVisible();
  expect(
    await page
      .locator(".launch-track")
      .evaluate((el) => getComputedStyle(el, "::after").animationName),
  ).toBe("none");
});
test("gráfico, comparação, retomada e resumo por mês", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByText("Resumo semanal e mensal").click();
  await page.getByRole("button", { name: "Mês", exact: true }).click();
  await expect(
    page.getByRole("columnheader", { name: "Consumo" }),
  ).toBeVisible();
  await page.getByText("Evolução", { exact: true }).click();
  for (const [date, value] of [
    ["2024-01-01", "80"],
    ["2024-02-01", "90"],
    ["2024-03-01", "85"],
  ]) {
    await page.getByText("Nova avaliação").click();
    await page.getByLabel("Data da avaliação").fill(date);
    await page.getByLabel("Abdômen (cm)").fill(value);
    await page.getByText("Salvar avaliação").click();
  }
  await page.getByLabel("Avaliação anterior").click();
  await expect(page.getByText("Avaliação de 01/02/2024")).toBeVisible();
  await page.getByLabel("Avaliação seguinte").click();
  await page.getByLabel("Ver gráfico de Abdômen").click();
  await page.getByText("Definir referências").click();
  await page.getByLabel("Avaliação favorita").selectOption({ index: 3 });
  await page.getByLabel("Início da retomada").selectOption({ index: 2 });
  await page.getByText("Salvar referências").click();
  await expect(page.getByText("50%", { exact: true })).toBeVisible();
  await page.locator(".trend").screenshot({ path: "test-results/chart.png" });
  await page.getByRole("button", { name: "01/02/2024" }).click();
  await expect(page.getByText("0%", { exact: true })).toBeVisible();
  await page.getByLabel("Medida", { exact: true }).selectOption("weight");
  await expect(page.getByText("Sem medidas para o gráfico.")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("Voltar do sistema preserva avaliação e percorre uma tela por vez", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  const home = page.getByRole("button", { name: "Registrar por voz" });
  await expect(home).toBeVisible();
  const base = await page.evaluate(() => history.state.depth);
  await page.getByText("Evolução", { exact: true }).click();
  for (const day of ["2024-01-01", "2024-02-01"]) {
    await page.getByText("Nova avaliação").click();
    await page.getByLabel("Data da avaliação").fill(day);
    await page.getByLabel("Braço D").fill("32");
    await page.getByText("Salvar avaliação").click();
  }
  await page.getByLabel("Avaliação anterior").click();
  const original = page.getByText("Avaliação de 01/01/2024");
  await expect(original).toBeVisible();
  await page.getByLabel("Ver gráfico de Braço D").click();
  await page.getByRole("button", { name: "01/02/2024" }).click();
  await page.goBack();
  await expect(original).toBeVisible();
  await page.goForward();
  await expect(page.getByText("Minha evolução")).toBeVisible();
  await page.getByText("Voltar", { exact: true }).click();
  await expect(original).toBeVisible();
  await page.getByText("Ver histórico").click();
  await page.getByText("Editar", { exact: true }).first().click();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Histórico" })).toBeVisible();
  await page.goBack();
  await expect(original).toBeVisible();
  await page.goBack();
  await expect(home).toBeVisible();
  for (const title of [
    "Definir meta",
    "Registrar refeição",
    "Receitas",
    "Registrar por voz",
  ]) {
    await page.getByRole("button", { name: new RegExp(title) }).click();
    await expect(home).toBeHidden();
    await page.goBack();
    await expect(home).toBeVisible();
  }
  expect(await page.evaluate(() => history.state.depth)).toBe(base);
});

test("repetição por voz e por frequência preserva o original", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        this.onresult({
          results: [
            { 0: { transcript: "Repetir a última refeição." }, isFinal: true },
          ],
        });
        this.onend();
      }
      abort() {}
    };
  });
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  const voice = page.getByRole("button", { name: "Registrar por voz" });
  await voice.click();
  await expect(page.getByRole("alert")).toHaveText(
    "Nenhuma refeição até esta data.",
  );
  await page.goBack();
  const day = page.getByLabel("Data do diário");
  await day.fill("2024-05-01");
  await page.getByText("Registrar refeição").click();
  await page.getByLabel("Refeição").fill("Café da manhã");
  for (const [i, v] of ["400", "20", "50", "13"].entries())
    await page.getByRole("spinbutton").nth(i).fill(v);
  await page.getByText("Salvar").click();
  await day.fill("2024-05-02");
  await voice.click();
  await expect(page.getByText("Café da manhã", { exact: true })).toBeVisible();
  await page.getByLabel("Horário da cópia").fill("08:25");
  await page.getByText("Confirmar repetição").click();
  await expect(
    page.getByText("08:25 · Café da manhã · 400 kcal"),
  ).toBeVisible();
  await page.getByText("Repetir refeição").click();
  await page.getByText("Frequentes").click();
  await page.getByLabel("Buscar refeição").fill("cafe");
  await expect(page.getByText(/· 2×/)).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.screenshot({ path: "test-results/repeat.png", fullPage: true });
  await page.goBack();
  await page.getByText("Desfazer").click();
  await expect(page.getByText("Nenhum registro neste dia.")).toBeVisible();
  await day.fill("2024-05-01");
  await expect(page.getByText(/Café da manhã · 400 kcal/)).toBeVisible();
  await page.getByText("Repetir refeição").click();
  await page.getByText("Confirmar repetição").click();
  await expect(page.getByText("800 kcal", { exact: true })).toBeVisible();
});
