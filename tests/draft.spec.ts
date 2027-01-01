import { test, expect, type Page } from "@playwright/test";

async function start(page: Page, text: string) {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Digitar consumo").click();
  await page.getByLabel("O que você consumiu?").fill(text);
}
async function change(page: Page, text: string) {
  await page.getByText("Corrigir itens", { exact: true }).click();
  await page.getByRole("dialog").getByRole("textbox").fill(text);
}

test("corrige por voz e teclado, cancela e confirma uma vez em 320 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onresult({
          results: [
            {
              0: { transcript: "Na verdade foram três ovos", confidence: 1 },
              isFinal: true,
            },
          ],
        });
        this.onend();
      }
      abort() {}
    };
  });
  await start(page, "dois ovos e duas fatias de mussarela e um pão francês");
  const apply = page.getByText("Aplicar ao rascunho");
  const dialog = page.getByRole("dialog");
  await change(page, "tira o pão");
  await expect(dialog.getByText("Pão francês")).toHaveCount(0);
  await page.goBack();
  await expect(page.getByText("424,51 kcal", { exact: true })).toBeVisible();
  await change(page, "tira o pão");
  await apply.click();
  await change(page, "acrescenta uma banana");
  await expect(dialog.getByText(/118 g por unidade/)).toBeVisible();
  await apply.click();
  await page.getByText("Corrigir itens").click();
  await page.getByText("Ditar correção").click();
  await expect(dialog.getByText("457,12 kcal", { exact: true })).toBeVisible();
  expect(
    await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth),
  ).toBeTruthy();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.screenshot({ path: "test-results/draft.png" });
  await page.setViewportSize({ width: 320, height: 640 });
  await apply.click();
  await page.getByText("Registrar consumo", { exact: true }).click();
  await expect(
    page.getByText(/Ovo cozido . Muçarela de leite integral . Banana crua/),
  ).toBeVisible();
  await page.getByText("Desfazer").click();
  await expect(page.getByText(/0 kcal consumidas hoje/)).toBeVisible();
});

test("fala parcial, permissão negada e ambiguidade preservam o rascunho", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let denied = false;
    window.SpeechRecognition = class {
      start() {
        if (denied) return this.onerror({ error: "not-allowed" });
        denied = true;
        this.onresult({
          results: [{ 0: { transcript: "tira o ovo" }, isFinal: false }],
        });
        this.onend();
      }
      abort() {}
    };
  });
  await start(page, "um ovo e dois ovos");
  await page.getByText("Corrigir itens").click();
  await page.getByText("Ditar correção").click();
  const apply = page.getByText("Aplicar ao rascunho");
  await expect(page.getByText(/Fala incompleta/)).toBeVisible();
  await expect(apply).toBeDisabled();
  await page.getByText("Ditar correção").click();
  await expect(page.getByText(/Confira a permissão/)).toBeVisible();
  const input = page.getByRole("dialog").getByRole("textbox");
  await input.fill("acrescenta uma banana e algo");
  await expect(apply).toBeDisabled();
  await input.fill("tira os ovos");
  await expect(apply).toBeDisabled();
  await page.getByRole("button", { name: /2. Ovo cozido/ }).click();
  await expect(apply).toBeEnabled();
  await page.getByText("Cancelar correção").click();
  await expect(page.getByText("232,5 kcal", { exact: true })).toBeVisible();
});

test("corrigir uma repetição no passado e desfazer conserva o original", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onresult({
          results: [
            { 0: { transcript: "dois ovos e uma banana" }, isFinal: true },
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
  const day = page.getByLabel("Data do diário");
  await day.fill("2024-05-01");
  await page.getByText("Registrar por voz", { exact: true }).click();
  await page.getByText("Registrar consumo", { exact: true }).click();
  await day.fill("2024-05-02");
  await page.getByText("Repetir refeição", { exact: true }).click();
  await change(page, "tira a banana");
  await page.getByText("Aplicar ao rascunho").click();
  await page.getByText("Confirmar repetição").click();
  await expect(
    page.getByRole("button", { name: /Ovo cozido.*155 kcal/ }),
  ).toBeVisible();
  await page.getByText("Desfazer").click();
  await expect(page.getByText("Nenhum registro neste dia.")).toBeVisible();
  await day.fill("2024-05-01");
  await expect(
    page.getByRole("button", { name: /Ovo cozido . Banana crua/ }),
  ).toHaveCount(1);
});

test("Voltar interrompe a correção em curso sem abandonar a revisão", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onresult({
          results: [{ 0: { transcript: "tira a banana" }, isFinal: false }],
        });
      }
      abort() {
        document.body.dataset.aborted = "yes";
        this.onend();
      }
    };
  });
  await start(page, "uma banana e dois ovos");
  await page.getByText("Corrigir itens").click();
  await page.getByText("Ditar correção").click();
  await expect(page.getByText("Aplicar ao rascunho")).toBeDisabled();
  await page.goBack();
  await expect(page.locator("body")).toHaveAttribute("data-aborted", "yes");
  await expect(page.getByText("260,02 kcal", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Registrar consumo", { exact: true }),
  ).toBeEnabled();
});
