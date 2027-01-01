# FitUp • entrada para um chat novo

**Leia primeiro [AGENTS](../AGENTS.md).** Depois deste arquivo abra somente os documentos relevantes e confira o código real na [main](https://github.com/leofachetti/fitup). Português brasileiro. Titular usa Android, sem depender de computador. Trabalhe por entregas pequenas e verificadas.

## Ponto de partida

- FitUp é um diário alimentar por voz, com saldo de ingestão, metas de macros por vigência, receitas, rótulos, histórico e evolução corporal. O microfone é a ação principal. Livro e saldo abrem diário. Avatar abre evolução.
- Último produto publicado nesta revisão **0.13.1**, implementação [0b16abd](https://github.com/leofachetti/fitup/commit/0b16abd), teste posterior [c48489a](https://github.com/leofachetti/fitup/commit/c48489a), [execução verificada](https://github.com/leofachetti/fitup/actions/runs/53141745780). A reorganização documental não muda a versão. Confira SHA, package.json, [Actions](https://github.com/leofachetti/fitup/actions/workflows/pages.yml) e [site](https://leofachetti.github.io/fitup/) antes de atuar.
- **Sem próxima release aprovada.** Recomendação 0.14, correções por voz no rascunho aberto. Incluir, remover ou ajustar um item preservando os demais, com confirmação. Rotinas por nome, variações de receitas e consultas de saldo continuam separadas. Se receber apenas “Continue o FitUp”, siga a tabela de comandos do AGENTS.
- Não confundir o repositório público leofachetti/fitup com o nome interno do Supabase nutri-diario, região sa-east-1. Não tocar em outros projetos. Sem staging permanente documentado. Prévia temporária sem conta, sem migração de dados. O cliente de desenvolvimento aponta para produção.

## Regras para não regredir

1. Sem splash. Account.tsx resolve sessão. main.tsx mostra início e menu com uma RPC home_summary em segundo plano. Saldo desconhecido não é zero. Outras telas acionam loadDiary. Voz e texto já funcionam durante a carga. Preservar entrada e bloquear gravação prematura. Testes em tests/startup.spec.ts.
2. Não perder itens. Fala final precisa pode registrar automaticamente. Dúvida, estimativa, correção e IA exigem revisão. Nunca gravar subtotal. Teste ovos, fatias de mussarela e pão francês. Receitas, rótulos e cópias mantêm valores históricos. Repetição, correção por item pendente, edição de quantidades e desfazer já existem.
3. Meta muda de hoje em diante no fuso do perfil. Respeitar snapshots passados mesmo ao corrigir refeição antiga. Avaliações manuais, sete medidas, abdômen no umbigo. Preservar seis avatares estilizados, pontos curvos nas coxas, estrelas de recorde e peso no pódio. Tema preto e verde-limão. Voltar do Android percorre uma tela.
4. Não publicar dados pessoais ou segredos. Auth PKCE e RLS. Open Food Facts recebe só nome. OpenAI via Edge Function somente para titular autorizado, texto final limitado ou estimativa explícita por item. Sem áudio ou histórico. Não ampliar custos ou permissões.

## Onde aprofundar, nesta ordem

1. [Roadmap](ROADMAP.md) e [backlog](BACKLOG.md) para aprovação, critérios e riscos. B01 exige atenção antes de alterações de banco. Sete IDs de migrations divergem. Não reaplicar. B02 cobre Android físico e e-mails reais. B03 cobre nomes com conectivos.
2. [Produto](PRODUCT.md) para regras e cenários. [Design](DESIGN.md) para referências públicas e capturas. Os PNG antigos de splash e tema claro são históricos.
3. [Arquitetura](ARCHITECTURE.md) e [ADRs](adr/) para mapa do código, Supabase, permissões, limites, matriz de regressão e reversão. [Changelog](CHANGELOG.md) para localizar o commit de origem.
4. [README](../README.md#execução-e-testes) para reproduzir. React, TypeScript, Vite, Tailwind, Node 24. npm ci → npm test → npm run build → npx playwright install --with-deps chromium → npm run e2e. Base de referência de 37 testes Vitest e 27 Playwright. PGlite e serviços simulados não comprovam integração real.
5. Planeje o delta, preserve regressões, atualize documentos afetados, changelog, roadmap, backlog e este contexto. Registrar ADR se pertinente. Somente com testes verdes, publicar conforme autorização. Actions verifica PR e publica dist em main, sem SQL nem funções. Confirmar jobs e site, relatar limitações e próxima decisão.
