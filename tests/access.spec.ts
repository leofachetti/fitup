import { test, expect } from "@playwright/test";

test("cadastro, confirmação e reenvio com retorno à tela inicial", async ({
  page,
}) => {
  const hits: string[] = [];
  await page.route("https://*.supabase.co/**", (route) => {
    const url = new URL(route.request().url());
    hits.push(url.pathname + " " + url.searchParams.get("redirect_to"));
    return route.fulfill({ json: { id: crypto.randomUUID() } });
  });
  await page.goto("/");
  await page.getByText("Criar conta").click();
  await page.getByLabel("Nome").fill("Teste");
  await page.getByLabel("E-mail").fill("preview@example.invalid");
  const secret = crypto.randomUUID();
  await page.getByLabel("Nova senha", { exact: true }).fill(secret);
  await page.getByLabel("Confirmar senha").fill("outro-valor");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("As senhas não coincidem.")).toBeVisible();
  expect(hits).toHaveLength(0);
  await page.getByLabel("Confirmar senha").fill(secret);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.getByText("Reenviar e-mail").click();
  await expect(page.getByText(/Solicitação de reenvio/)).toBeVisible();
  expect(hits).toEqual([
    "/auth/v1/signup " + page.url(),
    "/auth/v1/resend " + page.url(),
  ]);
  await page.goBack();
  await expect(page.getByText("Entrar", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Senha", { exact: true })).toHaveValue("");
});
test("recuperação por link PKCE abre a troca de senha antes do diário", async ({
  page,
}) => {
  const id = crypto.randomUUID();
  let updated = false,
    redirect = "";
  await page.route("https://*.supabase.co/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/recover")) {
      redirect = url.searchParams.get("redirect_to") ?? "";
      return route.fulfill({ json: {} });
    }
    if (url.pathname.endsWith("/token"))
      return route.fulfill({
        json: {
          user: { id },
          access_token: crypto.randomUUID(),
          refresh_token: crypto.randomUUID(),
          expires_in: 3600,
          token_type: "bearer",
        },
      });
    if (url.pathname.endsWith("/user")) {
      if (route.request().method() === "PUT") updated = true;
      return route.fulfill({ json: { id } });
    }
    return route.fulfill({ status: 400, json: { message: "teste" } });
  });
  await page.goto("/");
  await page.getByText("Esqueci minha senha").click();
  await page.getByLabel("E-mail").fill("teste@example.invalid");
  await page.getByText("Enviar link").click();
  await expect(page.getByText("Verifique seu e-mail")).toBeVisible();
  expect(redirect).toBe(page.url());
  await page.goto(redirect + "?code=" + crypto.randomUUID());
  await expect(page.getByText("Redefinir senha")).toBeVisible();
  const secret = crypto.randomUUID();
  await page.getByLabel("Nova senha", { exact: true }).fill(secret);
  await page.getByLabel("Confirmar senha").fill(secret);
  await page.getByText("Salvar nova senha").click();
  await expect(page.getByText("Seu diário não abriu")).toBeVisible();
  expect(updated).toBe(true);
  expect(page.url()).toBe(redirect);
  await page.getByText("Tentar novamente").click();
  await expect(page.getByText("Seu diário não abriu")).toBeVisible();
});
test("configurações no celular mantêm o histórico de navegação", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 660 });
  await page.goto("/");
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Abrir menu").click();
  await page.getByText("Configurações").click();
  await page.getByText("Meu avatar").click();
  await page.getByText("Feminino").click();
  await page.getByText("Salvar preferências").click();
  await expect(page.locator(".profile-photo")).toHaveAttribute(
    "src",
    /atleta-[345]/,
  );
  await page.getByText("Metas", { exact: true }).click();
  await page.goBack();
  await page.getByText("Privacidade", { exact: true }).click();
  await expect(page.getByText(/O FitUp não salva áudio/)).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page.getByLabel("Abrir menu")).toBeVisible();
});

test("sem rede preserva o formulário, sem enviar credenciais", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByLabel("E-mail").fill("teste@example.invalid");
  await page.getByLabel("Senha", { exact: true }).fill(crypto.randomUUID());
  await context.setOffline(true);
  await page.getByText("Entrar", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Sem conexão");
  await expect(page.getByLabel("E-mail")).toHaveValue("teste@example.invalid");
  await context.setOffline(false);
  await page.getByText("Testar sem salvar").click();
  await page.getByLabel("Abrir diário").click();
  await page.getByText("Digitar consumo").click();
  await expect(page.getByLabel("O que você consumiu?")).toBeVisible();
});
