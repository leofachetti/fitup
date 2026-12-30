import { test, expect } from "@playwright/test";
test("meta e correção no celular", async ({ page }) => {
  await page.goto("/");
  async function fill(kcal: string) {
    for (const [i, v] of [kcal, "10", "20", "30"].entries())
      await page.getByRole("spinbutton").nth(i).fill(v);
    await page.getByText("Salvar").click();
  }
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2000");
  await page.getByText("Salvar").click();
  await page.getByText("Registrar refeição").click();
  await page.getByRole("textbox").fill("Almoço");
  await fill("1800");
  await expect(page.getByText("200 kcal", { exact: true })).toBeVisible();
  await page.getByText(/Almoço/).click();
  await fill("2050");
  await expect(page.getByText("acima da meta")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("marca FitUp e ícones de instalação", async ({ page }) => {
  await page.goto("/");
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
