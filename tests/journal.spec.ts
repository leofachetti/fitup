import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 320, height: 670 },
  locale: "pt-BR",
  timezoneId: "America/Sao_Paulo",
});
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2024-03-02T14:00:00Z"));
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Abrir diário").click();
});
test("calendário e resumo navegam entre meses, incluindo 29 de fevereiro", async ({
  page,
}) => {
  const date = page.getByLabel("Data do diário");
  await page.getByText("Histórico", { exact: true }).click();
  await expect(page.getByLabel("03/03/2024")).toBeDisabled();
  await page.getByLabel("Mês anterior").click();
  await page.getByLabel("29/02/2024").click();
  await page.getByText("Ver diário").click();
  await expect(date).toHaveValue("2024-02-29");
  await page.getByText("Resumo semanal e mensal").click();
  await page.getByRole("button", { name: "Mês", exact: true }).click();
  await expect(page.getByText("01/02/2024 a 29/02/2024")).toBeVisible();
  await page.getByLabel("Próximo período").click();
  await expect(page.getByText("01/03/2024 a 02/03/2024")).toBeVisible();
  await expect(page.getByLabel("Próximo período")).toBeDisabled();
  await page.getByLabel("Período anterior").click();
  await expect(page.getByText("01/02/2024 a 29/02/2024")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(date).toHaveValue("2024-02-29");
  await page.getByText("Hoje", { exact: true }).click();
  await expect(date).toHaveValue("2024-03-02");
});
test("revisão, agendamento e virada de dia mantêm a meta anterior", async ({
  page,
}) => {
  for (const [value, day] of [
    ["2000", "2024-03-02"],
    ["2100", "2024-03-02"],
    ["2300", "2024-03-03"],
  ]) {
    await page.getByText("Definir meta").click();
    await page.getByLabel("Calorias por dia").fill(value);
    await page.getByLabel("Válida a partir de").fill(day);
    await page.getByText("Salvar").click();
  }
  await page.getByText("Histórico de metas").click();
  for (const t of ["Atual", "Agendada", "Substituída"])
    await expect(page.getByText(t, { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByText("2.100 kcal", { exact: true })).toBeVisible();
  await page.clock.setFixedTime(new Date("2024-03-03T14:00:00Z"));
  await page.getByText("Definir meta").click();
  await page.getByLabel("Calorias por dia").fill("2400");
  await page.getByLabel("Válida a partir de").fill("2024-03-03");
  await page.getByText("Salvar").click();
  await expect(page.getByText("2.400 kcal", { exact: true })).toBeVisible();
  await page.getByLabel("Data do diário").fill("2024-03-02");
  await expect(page.getByText("2.100 kcal", { exact: true })).toBeVisible();
});
