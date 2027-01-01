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
  await page.getByText("Digitar", { exact: true }).click();
  await page.getByRole("textbox").fill("dois ovos");
  await expect(
    page.getByText("Registrar consumo", { exact: true }),
  ).toBeEnabled();
  await page.goBack();
  await expect(page.getByText(/0 kcal consumidas hoje/)).toBeVisible();
});

test("café da manhã completo e ajuste individual antes de gravar", async ({
  page,
}) => {
  await demo(page);
  await page.getByLabel("Digitar consumo").click();
  const text = page.getByLabel("O que você consumiu?");
  await text.fill(
    "comi no café da manhã dois ovos e duas fatias de mussarela com um pão francês",
  );
  await expect(page.getByText("424,51 kcal", { exact: true })).toBeVisible();
  await page.getByText("Ajustar quantidades").click();
  await page.getByLabel("Muçarela de leite integral (g)").fill("30");
  await expect(page.getByText("394,61 kcal", { exact: true })).toBeVisible();
  await page.getByText("Registrar consumo", { exact: true }).click();
  await expect(
    page.getByText(/Ovo cozido . Muçarela de leite integral . Pão francês/),
  ).toBeVisible();
  await page.getByText("Desfazer").click();
  await page.getByLabel("Digitar consumo").click();
  await text.fill("dois ovos e duas fatias de torta");
  const save = page.getByText("Registrar consumo", { exact: true });
  await expect(save).toBeDisabled();
  await expect(page.getByText(/Subtotal parcial/)).toBeVisible();
  await page.getByLabel("Corrigir só este item").fill("40 g de mussarela");
  await page.getByText("Aplicar correção").click();
  await expect(page.getByText("274,6 kcal", { exact: true })).toBeVisible();
  await expect(save).toBeEnabled();
});
