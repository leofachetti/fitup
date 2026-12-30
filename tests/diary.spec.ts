import { test, expect } from "@playwright/test";
test("meta e correção no celular", async ({ page }) => {
  await page.goto("/");
  async function fill(kcal: string) {
    for (const [i, v] of [kcal, "10", "20", "30"].entries())
      await page.getByRole("spinbutton").nth(i).fill(v);
    await page.getByText("Salvar").click();
  }
  await page.getByText("Definir meta").click();
  await fill("2000");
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
