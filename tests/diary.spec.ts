import { test, expect } from "@playwright/test";
test("meta e correção no celular", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Abrir diário").click();
  async function fill(kcal: string) {
    for (const [i, v] of [kcal, "10", "20", "30"].entries())
      await page.getByRole("spinbutton").nth(i).fill(v);
    await page.getByText("Salvar").click();
  }
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2000");
  await page.getByText("Salvar").click();
  await page.getByRole("button", { name: "Registrar refeição" }).click();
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
  await page.getByLabel("Abrir diário").click();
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
  await page.getByLabel("Abrir diário").click();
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
    label_versions: [],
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
    if (key === "home_summary") {
      await gate;
      return route.fulfill({
        json: {
          zone: "UTC",
          day: new Date().toISOString().slice(0, 10),
          consumed: 0,
          goal: data.goal_versions.at(-1)?.nutrients.kcal ?? null,
        },
      });
    }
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
  await expect(page.locator(".launch")).toHaveCount(0);
  await expect(page.getByText("Toque para falar")).toBeEnabled();
  await expect(page.getByLabel("Digitar consumo")).toBeEnabled();
  await page.screenshot({ path: "test-results/home.png" });
  resume();
  await expect(page.getByText("0 kcal consumidas hoje")).toBeVisible();
  await page.getByLabel("Abrir diário").click();
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2100");
  await page.getByText("Salvar").click();
  await page.getByLabel("Data do diário").fill("2024-01-01");
  await page.getByRole("button", { name: "Registrar refeição" }).click();
  await page.getByLabel("Refeição").fill("Lanche");
  for (const [i, v] of ["200", "5", "10", "15"].entries())
    await page.getByRole("spinbutton").nth(i).fill(v);
  await page.getByText("Salvar").click();
  await expect(page.getByText("1.500 kcal", { exact: true })).toBeVisible();
  await page.getByText("Alimentos e rótulos").click();
  await page.getByText("Novo rótulo").click();
  await page.getByLabel("Nome do produto").fill("Barra da casa");
  for (const label of [
    "Calorias (kcal)",
    "Proteínas (g)",
    "Carboidratos (g)",
    "Gorduras (g)",
  ])
    await page.getByLabel(label, { exact: true }).fill("10");
  await page.getByText("Salvar rótulo").click();
  await expect(page.getByText("Barra da casa")).toBeVisible();
  await page.reload();
  await page.getByLabel("Abrir diário").click();
  await page.getByText("Alimentos e rótulos").click();
  await expect(page.getByText("Barra da casa")).toBeVisible();
  await page.goBack();
  await expect(page.getByText("2.100 kcal", { exact: true })).toBeVisible();
  await page.getByLabel("Data do diário").fill("2024-01-01");
  await page.getByText(/Lanche/).click();
  await page.getByLabel("Calorias (kcal)").fill("400");
  await page.getByText("Salvar").click();
  await expect(page.getByText("1.300 kcal", { exact: true })).toBeVisible();
  const sent: unknown[] = [];
  await page.route("**/functions/v1/product-search", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({
      json: [
        {
          name: "Achocolatado teste",
          source: "Open Food Facts · 12345678",
          aliases: [],
          unit: "g",
          numbers: [300, 10, 50, 5],
        },
      ],
    });
  });
  await page.addInitScript(() => {
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        this.onresult({
          results: [
            {
              0: {
                confidence: 0.99,
                transcript: "100 g de aveia mais 20 g de achocolatado especial",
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
  await page.reload();
  await page.getByLabel("Abrir diário").click();
  await page.getByText("Registrar por voz").click();
  await page.getByRole("button", { name: /Achocolatado teste/ }).click();
  expect(sent).toEqual([{ name: "achocolatado especial" }]);
  await expect(page.getByText("449 kcal", { exact: true })).toBeVisible();
  await page.goBack();
  const ai: unknown[] = [];
  await page.route("**/functions/v1/interpret-consumption", async (route) => {
    ai.push(route.request().postDataJSON());
    await route.fulfill({
      json: {
        status: "ok",
        items: [{ name: "heineken zero", amount: 269, unit: "ml" }],
      },
    });
  });
  await page.getByRole("button", { name: "Registrar por voz" }).click();
  await page.getByRole("textbox").fill("Foi uma Heineken zero, bebi 269 ml");
  await page.getByText("Interpretar texto com a OpenAI").click();
  await expect(page.getByText("Confira o que a IA entendeu")).toBeVisible();
  await expect(page.getByText("56,49 kcal", { exact: true })).toBeVisible();
  expect(ai).toEqual([{ text: "Foi uma Heineken zero, bebi 269 ml" }]);
  await page.screenshot({ path: "test-results/ia.png", fullPage: true });
  await page.getByText("Registrar consumo").click();
  await expect(
    page.getByRole("button", { name: /Heineken 0.0.*56,49 kcal/ }),
  ).toBeVisible();
  await page.getByText("Desfazer").click();
  await page.goBack();
  await page.route("**/functions/v1/product-search", (route) =>
    route.fulfill({ json: [] }),
  );
  const estimates: unknown[] = [];
  await page.route("**/functions/v1/interpret-consumption", (route) => {
    estimates.push(route.request().postDataJSON());
    return route.fulfill({
      json: {
        status: "ok",
        items: [
          {
            name: "bolinho especial",
            amount: 60,
            unit: "g",
            per100: { kcal: 200, proteina: 5, carbo: 45, gordura: 0 },
          },
        ],
      },
    });
  });
  await page.getByLabel("Digitar consumo").click();
  await page
    .getByLabel("O que você consumiu?")
    .fill("dois ovos e uma fatia de bolinho especial");
  await page.getByText("Estimar este item com IA").click();
  await page.getByText("Usar estimativa").click();
  expect(estimates).toEqual([
    { text: "uma fatia de bolinho especial", estimate: true },
  ]);
  await expect(page.getByText("275 kcal", { exact: true })).toBeVisible();
  await expect(page.getByText(/valores aproximados/)).toBeVisible();
  await page.getByText("Registrar consumo", { exact: true }).click();
  await expect(page.getByText("Registrado", { exact: true })).toBeVisible();
  expect(data.meals.at(-1).parts[1].source).toContain("Estimativa da IA");
  await page.getByLabel("Abrir diário").click();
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
  await page.getByLabel("Abrir diário").click();
  await page.getByText("Registrar por voz").click();
  await expect(page.getByText("411 kcal", { exact: true })).toBeVisible();
  await expect(page.getByText("Alimentos e medidas disponíveis")).toHaveCount(
    0,
  );
  const example = page.getByText("“Repetir a última refeição”", {
    exact: true,
  });
  await expect(example).toBeHidden();
  await page.getByText("Como ditar?").click();
  await expect(example).toBeVisible();
  await expect(page.getByText(/USDA SR27/)).toBeVisible();
  await expect(page.getByText(/USDA SR28 · 09040/)).toHaveCount(0);
  await page.screenshot({ path: "test-results/voice.png", fullPage: true });
  const input = page.locator("textarea");
  await input.fill("um ovo mais salada");
  await expect(page.getByText("Registrar consumo")).toBeDisabled();
  await page.getByText("Ditar novamente").click();
  await page.getByText("Registrar consumo").click();
  await page.getByText("Desfazer").click();
  await expect(page.getByText("Nenhum registro neste dia.")).toBeVisible();
  await page.getByText("Receitas", { exact: true }).click();
  await page.getByText("Nova receita").click();
  await page.getByLabel("Nome da receita").fill("Meu café");
  await page.getByLabel("Rendimento").fill("2");
  await input.fill("dois ovos");
  await page.getByText("Salvar receita").click();
  await page.getByRole("button", { name: /Meu café/ }).click();
  await page.getByText("Registrar consumo").click();
  await expect(
    page.getByRole("button", { name: /Meu café.*77,5 kcal/ }),
  ).toBeVisible();
});
test("avaliações parciais, recordes, edição retroativa e avatar", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Abrir diário").click();
  await page.getByRole("button", { name: "Evolução", exact: true }).click();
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
  await page.getByText("Feminino", { exact: true }).click();
  await page.getByText("azul", { exact: true }).click();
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

test("HTML inicial dispensa a splash antes de executar JavaScript", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("#root")).toBeEmpty();
  await expect(page.locator(".launch")).toHaveCount(0);
  await expect(page.getByText(/Preparando seu diário/)).toHaveCount(0);
});
test("gráfico, comparação, retomada e resumo por mês", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Abrir diário").click();
  await page.getByText("Resumo semanal e mensal").click();
  await page.getByRole("button", { name: "Mês", exact: true }).click();
  await expect(
    page.getByRole("columnheader", { name: "Consumo" }),
  ).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: "Evolução", exact: true }).click();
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
  await page.getByLabel("Abrir diário").click();
  const home = page.getByRole("button", { name: "Registrar por voz" });
  await expect(home).toBeVisible();
  const base = await page.evaluate(() => history.state.depth);
  await page.getByRole("button", { name: "Evolução", exact: true }).click();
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
  await page.getByLabel("Abrir diário").click();
  const voice = page.getByRole("button", { name: "Registrar por voz" });
  await voice.click();
  await expect(page.getByRole("alert")).toHaveText(
    "Nenhuma refeição até esta data.",
  );
  await page.goBack();
  const day = page.getByLabel("Data do diário");
  await day.fill("2024-05-01");
  await page.getByRole("button", { name: "Registrar refeição" }).click();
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
    page.getByRole("button", { name: /Café da manhã.*08:25 · 400 kcal/ }),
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
  await expect(
    page.getByRole("button", { name: /Café da manhã.*400 kcal/ }),
  ).toBeVisible();
  await page.getByText("Repetir refeição").click();
  await page.getByText("Confirmar repetição").click();
  await expect(page.getByText("800 kcal", { exact: true })).toBeVisible();
});

test("rótulo em ml, registro, edição e ditado sem recalcular a refeição", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        this.onresult({
          results: [
            {
              0: { transcript: "100 ml de suco da casa mais 100 g de maçã" },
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
  await page.getByLabel("Abrir diário").click();
  const catalog = page.getByText("Alimentos e rótulos", { exact: true });
  await catalog.click();
  await page.getByText("Novo rótulo").click();
  await page.getByLabel("Nome do produto").fill("Suco da casa");
  await page.getByLabel("Quantidade do rótulo").fill("200");
  await page.getByLabel("Unidade do rótulo").selectOption("ml");
  for (const [label, value] of [
    ["Calorias (kcal)", "90"],
    ["Proteínas (g)", "1,5"],
    ["Carboidratos (g)", "21"],
    ["Gorduras (g)", "0"],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.screenshot({ path: "test-results/label.png" });
  await page.getByText("Salvar rótulo").click();
  await page.getByText("Suco da casa", { exact: false }).first().click();
  await page.getByLabel("Quantidade (ml)").fill("100");
  await expect(page.getByText("45 kcal", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.getByRole("button", { name: /Registrar em/ }).click();
  await expect(
    page.getByRole("button", { name: /Suco da casa.*45 kcal/ }),
  ).toBeVisible();
  await catalog.click();
  await page.getByText("Suco da casa").first().click();
  await page.getByText("Editar rótulo").click();
  await page.getByLabel("Calorias (kcal)").fill("120");
  await page.getByText("Salvar alteração").click();
  await expect(page.getByText("120 kcal por 200 ml")).toBeVisible();
  await page.goBack();
  await page.getByText("Registrar por voz").click();

  await expect(page.getByText("112 kcal", { exact: true })).toBeVisible();
  await page.getByText("Registrar consumo").click();
  await expect(page.getByText("157 kcal", { exact: true })).toBeVisible();
});
test("fala final precisa usa TACO e pergunta sobre preparo ambíguo", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let first = true;
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        this.onresult({
          results: [
            {
              0: {
                confidence: 0.98,
                transcript: first
                  ? "100 g de feijão carioca cozido"
                  : "100 g de feijão carioca",
              },
              isFinal: true,
            },
          ],
        });
        first = false;
        this.onend();
      }
      abort() {}
    };
  });
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Abrir diário").click();
  const button = page.getByRole("button", { name: "Registrar por voz" });
  await button.click();
  await expect(page.getByText(/Feijão, carioca, cozido/)).toBeVisible();
  await page.getByText("Desfazer").click();
  await button.click();
  await expect(page.getByText("Registrar consumo")).toBeDisabled();
  await page.getByRole("button", { name: /Feijão, carioca, cru/ }).click();
  await page.getByText("Registrar consumo").click();
  await expect(page.getByText(/Feijão, carioca, cru/)).toBeVisible();
});

test("seis avatares e critério do peso em tela estreita", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Minha evolução").click();
  for (const [date, weight] of [
    ["2024-02-01", "70"],
    ["2024-02-03", "71"],
  ]) {
    await page.getByText("Nova avaliação").click();
    await page.getByLabel("Data da avaliação").fill(date);
    await page.getByLabel("Peso (kg)").fill(weight);
    await page.getByText("Salvar avaliação").click();
  }
  const podium = page.getByLabel("Ver gráfico de Peso");
  await expect(podium).toContainText("71 kg");
  await expect(podium).not.toContainText("Recorde");
  let index = 0;
  for (const avatar of ["Feminino", "Masculino"]) {
    for (const color of ["preto", "azul", "verde"]) {
      await page.getByLabel("Configurar avatar").click();
      await page.getByText(avatar, { exact: true }).click();
      await page.getByText(color, { exact: true }).click();
      if (index === 0) await page.getByLabel("Peso").selectOption("max");
      await page.getByText("Salvar preferências").click();
      await expect(page.locator(".figure")).toHaveAttribute(
        "src",
        "./atleta-" + ((index + 3) % 6) + ".webp",
      );
      await page
        .locator(".figure")
        .evaluate((el: HTMLImageElement) => el.decode());
      await expect(podium).toContainText("Recorde");
      expect(
        await page.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(320);
      index++;
    }
  }
});

test("receita mantém o rótulo original, permite meia porção e volta ao diário", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/");
  const click = (s: string) => page.getByText(s, { exact: true }).click();
  await click("Testar sem salvar");
  await page.getByLabel("Abrir diário").click();
  await click("Alimentos e rótulos");
  await page.getByText("Novo rótulo").click();
  await page.getByLabel("Nome do produto").fill("Bebida");
  await page.getByLabel("Marca (opcional)").fill("Teste");
  await page.getByLabel("Unidade do rótulo").selectOption("ml");
  for (const [name, value] of [
    ["Calorias (kcal)", "80"],
    ["Proteínas (g)", "4"],
    ["Carboidratos (g)", "16"],
    ["Gorduras (g)", "0"],
  ])
    await page.getByLabel(name, { exact: true }).fill(value);
  await click("Salvar rótulo");
  await expect(page.getByText("Bebida Teste")).toBeVisible();
  await page.goBack();
  await click("Receitas");
  await page.getByText("Nova receita").click();
  await page.getByLabel("Nome da receita").fill("Meu café");
  await page.locator("textarea").fill("200 ml de bebida teste");
  await page.getByText("Adicionar à lista").click();
  await page.locator("textarea").fill("um alimento desconhecido");
  await expect(page.getByText("Salvar receita")).toBeDisabled();
  await page.locator("textarea").fill("");
  await click("Salvar receita");
  await page.getByLabel("Buscar receita").fill("cafe");
  await page.getByText("Meu café").click();
  await page.getByLabel("Diminuir porções").click();
  await expect(page.getByText("80 kcal", { exact: true })).toBeVisible();
  await page.getByText("Registrar consumo").click();
  await click("Alimentos e rótulos");
  await page.getByText("Bebida Teste").click();
  await click("Editar rótulo");
  await page.getByLabel("Calorias (kcal)").fill("100");
  await click("Salvar alteração");
  await expect(page.getByText("100 kcal por 100 ml")).toBeVisible();
  await page.goBack();
  await click("Receitas");
  await page.getByText("Meu café").click();
  await click("Editar receita");
  await page.getByLabel("Rendimento").fill("2,5");
  await expect(page.getByText("64 kcal", { exact: true })).toBeVisible();
  await click("Salvar nova versão");
  await expect(page.getByText("64 kcal por porção")).toBeVisible();
  await page.getByText("Meu café").click();
  await click("Editar receita");
  await page.getByLabel("Remover Bebida Teste").click();
  await expect(page.getByText("Salvar nova versão")).toBeDisabled();
  await page.goBack();
  await expect(page.getByText("Editar receita")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page.getByLabel("Buscar receita")).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("button", { name: /Meu café.*80 kcal/ }),
  ).toBeVisible();
});
