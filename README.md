# FitUp

[Usar no celular](https://leofachetti.github.io/fitup/) · [Ações de publicação](https://github.com/leofachetti/fitup/actions/workflows/pages.yml) · [Histórico](docs/CHANGELOG.md)

Diário alimentar em português com entrada por voz, metas diárias versionadas, receitas, rótulos e evolução corporal. Na **0.14.0**, abra **Corrigir itens** durante a revisão, diga ou digite “tira o pão”, confira a prévia e toque em **Aplicar ao rascunho**. Só a confirmação final registra o consumo.

Para experimentar, escolha **Testar sem salvar**. Toque no microfone ou no teclado e experimente “dois ovos, duas fatias de mussarela e um pão francês”. Confira os pesos estimados. O livro abre o diário, o retrato abre a evolução e o menu reúne as demais telas. A prévia perde tudo ao sair ou recarregar. Para sincronizar, entre com e-mail e senha. Abra links de confirmação e recuperação no navegador que iniciou a solicitação.

## Documentação

| Onde | Para quê |
|---|---|
| [AGENTS.md](AGENTS.md) → [Contexto](docs/CONTEXT.md) | Comece aqui em todo novo chat. Protocolo, comandos e estado. |
| [Produto](docs/PRODUCT.md) | Jornadas, regras, exemplos e limites atuais. |
| [Arquitetura](docs/ARCHITECTURE.md) · [ADRs](docs/adr/) | Código, banco, integrações, privacidade, implantação e recuperação. |
| [Design](docs/DESIGN.md) | Protótipos, capturas públicas, componentes e critérios mobile. |
| [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) | Prioridades propostas, aceite, ideias, riscos e pendências. |
| [Changelog](docs/CHANGELOG.md) | Entregas por versão com commits para consulta. |

## Execução e testes

Use Git, Node.js 24 e npm. A partir de uma pasta vazia com acesso ao GitHub e ao registro npm, execute

```sh
git clone https://github.com/leofachetti/fitup.git
cd fitup
npm ci
npm run dev
```

Abra a URL impressa pelo Vite. Para testes sem conta, use a prévia. **A configuração em [src/cloud.ts](src/cloud.ts) aponta para o Supabase real**, inclusive no servidor de desenvolvimento. Login, cadastro ou recuperação reais podem produzir efeitos no projeto. A prévia dispensa credenciais e não salva no Supabase. Para testar voz real, use HTTPS ou localhost com navegador compatível e permissão de microfone. Não há modo offline completo.

Na raiz, reproduza as etapas do CI em ambiente com suporte ao Chromium. O comando de instalação de dependências do navegador pode exigir privilégios de sistema.

```sh
npm ci
npm test
npm run build
npx playwright install --with-deps chromium
npm run e2e
```

- Se já houver Chromium funcional, pule a instalação e execute `CHROMIUM=/caminho/do/chromium npm run e2e`. O Playwright inicia o preview do **build**, em 127.0.0.1 na porta 4173. Reconstrua após editar.
- Para isolar a abertura, rode `npx vitest run src/homeSummary.test.ts` e, após o build, `npm run e2e -- tests/startup.spec.ts`. Os testes usam PGlite, dados fictícios, APIs e fala simuladas. Eles não validam o microfone físico, SMTP, a fatura ou Edge Functions em produção.
- Para inspecionar o resultado local, execute `npx vite preview --host 127.0.0.1`. Não envie `dist`, dependências, capturas de teste ou arquivos de ambiente ao Git.

## Publicação

O [workflow](.github/workflows/pages.yml) verifica PRs e publica o conteúdo de `dist` pelo GitHub Pages em push ou execução manual em `main`, após sucesso. Não há etapa de migração ou deploy de funções. Siga a [ordem de implantação](docs/ARCHITECTURE.md#publicação-e-recuperação) antes de integrar qualquer alteração de backend. Trabalhar no celular não requer instalar SDK ou servidor no dispositivo.

## Novo chat

> Continue o FitUp no GitHub leofachetti/fitup. Leia AGENTS.md e docs/CONTEXT.md da main atual, confira a última publicação e siga o protocolo do repositório.
