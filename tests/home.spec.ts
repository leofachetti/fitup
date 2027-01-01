import { test, expect, type Page } from "@playwright/test";

async function demo(page: Page) {
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await expect(page.getByText("O que você consumiu?")).toBeVisible();
}

test("fala em um toque, saldo de hoje, recibo e desfazer", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      value: class {
        start() {
          this.onresult({
            results: [
              {
                0: {
                  confidence: 0.98,
                  transcript: "100 g de feijão carioca cozido",
                },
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
  await demo(page);
  await page.getByLabel("Abrir menu").click();
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2300");
  await page.getByText("Salvar").click();
  await page.getByText("2.300 kcal restantes hoje").click();
  await page.getByLabel("Data do diário").fill("2024-01-01");
  await page.goBack();
  await page.getByText("Toque para falar").click();
  await expect(page.getByText("Registrado", { exact: true })).toBeVisible();
  await expect(page.getByText(/Feijão, carioca, cozido/)).toBeVisible();
  await page.getByText("Desfazer").click();
  await expect(page.getByText("2.300 kcal restantes hoje")).toBeVisible();
  await page.getByLabel("Abrir diário").click();
  await expect(page.getByText("Nenhum registro neste dia.")).toBeVisible();
});

test("voltar interrompe a fala parcial e o teclado não ativa o microfone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      value: class {
        start() {
          this.onresult({
            results: [{ 0: { transcript: "comi uma" }, isFinal: false }],
          });
        }
        abort() {
          document.title = "interrompido";
        }
      },
    });
  });
  await demo(page);
  await page.getByText("Toque para falar").click();
  await expect(page.getByText("Ouvindo…")).toBeVisible();
  await expect(page.getByText("comi uma")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveTitle("interrompido");
  await page.getByLabel("Digitar consumo").click();
  await page.getByRole("textbox").fill("dois ovos");
  await page.getByText("Registrar consumo", { exact: true }).click();
  await expect(page.getByText("Registrado", { exact: true })).toBeVisible();
  await page.getByLabel("Abrir diário").click();
  await page.getByText("Desfazer").click();
  await page.goBack();
  await page.getByLabel("Abrir menu").click();
  await page.getByRole("button", { name: "Evolução", exact: true }).click();
  await page.getByText("Ver histórico").click();
  await page.goBack();
  await expect(page.getByText("Nova avaliação")).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Toque para falar")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("permissão negada mantém uma saída por texto", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      value: class {
        start() {
          this.onerror({ error: "not-allowed" });
        }
        abort() {}
      },
    });
  });
  await demo(page);
  await page.getByText("Toque para falar").click();
  await expect(page.getByText(/Microfone bloqueado/)).toBeVisible();
  await page.getByRole("textbox").fill("dois ovos");
  await expect(
    page.getByText("Registrar consumo", { exact: true }),
  ).toBeEnabled();
  await page.goBack();
  await expect(page.getByText(/0 kcal consumidas hoje/)).toBeVisible();
});
