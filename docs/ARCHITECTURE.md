# Arquitetura e operação

## Mapa do sistema

O [repositório público](https://github.com/leofachetti/fitup) contém uma aplicação React 19, TypeScript estrito, Vite 7 e Tailwind 4. O Pages serve arquivos estáticos em [produção](https://leofachetti.github.io/fitup/). O backend é o Supabase dedicado `nutri-diario` em São Paulo. O nome interno anterior permanece válido. Não há servidor Node no Pages nem outro ambiente permanente documentado.

| Responsabilidade | Pontos de entrada em [src](../src/) |
|---|---|
| Sessão, prévia e estado da conta | Account.tsx, main.tsx, cloud.ts |
| Entrada, menu e pilha por sessão | Home.tsx, Preferences.tsx, navigation.ts |
| Reconhecimento, análise e revisão | Voice.tsx, speech.ts, DraftEditor.tsx, draft.ts, food.ts, catalog.ts, search.ts, Lookup.tsx, ResolveItem.tsx, interpret.ts, Breakdown.tsx |
| Diário, metas e resumos | Diary.tsx, domain.ts, GoalForm.tsx, macros.ts, Report.tsx, trends.ts |
| Repetição, receitas e produtos | Repeat.tsx, repeat.ts, Recipes.tsx, Catalog.tsx |
| Avaliação, gráficos e preferências | Progress.tsx, Trend.tsx, measures.ts |

### Caminho crítico da 0.13.1

1. [index.html](../index.html) mantém fundo preto enquanto a raiz está vazia. O SDK resolve a sessão e eventuais links PKCE. Sem conta, mostrar acesso ou prévia. A recuperação de senha precede o diário. A troca de titular recria o estado da aplicação.
2. Para a conta identificada, o início já recebe ações. Início e menu consultam apenas a RPC [home_summary(device_zone)](../supabase/migrations/20270101125500_home_summary.sql) para os dados do diário. Não contar JS, imagens e autenticação nesse limite. A função usa o usuário da sessão e RLS, consulta o fuso salvo ou o do dispositivo, retorna dia, consumo, meta em kcal, avatar e cor. Nenhuma escrita. Mostrar saldo pendente sem simular zero.
3. Sair de início/menu dispara a carga detalhada. A consulta de resumo pendente é cancelada. Voz e teclado recebem entrada imediatamente e preservam o rascunho. A resolução dependente da conta e a gravação esperam os dados. As demais telas de detalhe aguardam. Prazo de 20 s, erro e nova tentativa. O temporizador de troca de dia verifica a data a cada 15 s.
4. [loadDiary](../src/cloud.ts) busca ou cria o perfil no primeiro carregamento detalhado. Trata criação concorrente. Carrega em paralelo as coleções paginadas de 500 em 500 e a preferência individual. É uma carga conjunta sob demanda, ainda sem carregamento independente por módulo. Não há sincronização contínua entre dispositivos. Recarregar para obter alterações externas.
5. A escrita confere o titular da sessão e depende das políticas do banco. Bloquear envio duplo e não reenviar se a confirmação for incerta. Manter o uso de identificadores por operação. [navigation.ts](../src/navigation.ts) guarda telas em memória e só identificador opaco e profundidade na History API. O fluxo de acesso usa nomes de telas. Nenhuma informação de saúde na URL.

## Banco e limites de acesso

PostgreSQL 17, Supabase Auth por e-mail e senha com PKCE. O SDK usa a chave de armazenamento `fitup-auth-v1`. O front contém URL e chave publicável. Não copiar credenciais de servidor para variáveis Vite. O nome do cadastro é metadado de perfil, sem poder de autorização.

| Objeto público | Contrato |
|---|---|
| diary_profiles | Uma linha por owner_id vinculado a auth.users. Fuso IANA persistido na criação. |
| goal_versions | Inserção de revisões, starts, nutrients e plan. Sem backdating. Desempate por revision. |
| daily_targets | Uma linha por conta e dia, com version_id e valores. Somente leitura pelo cliente. |
| meals | ID por conta, day, eaten_at, name, nutrients e parts. Edição de horário, nome e composição. |
| recipe_versions e label_versions | Revisões imutáveis, composição e rendimento ou base do rótulo. Resolver última revisão por nome normalizado. |
| assessments | Uma linha por conta e dia, colunas numéricas opcionais, nota de até 600 caracteres. Mapeamento legado em measures.ts. |
| avatar_preferences | Chave user_id em vez de owner_id. Avatar, cor, critérios e referências à própria conta. Ao excluir avaliação, limpar vínculos relacionados. |

As oito tabelas têm RLS. Confirmar permissões e isolamento por operação além de verificar a flag. O schema `fitup_private` fica fora da API. O job `fitup-close-days` executa `fitup_private.close_days()` a cada 15 minutos. Preenche dias encerrados desde a primeira vigência, sem sobrescrever snapshots. [Regras de negócio](PRODUCT.md#metas-e-relatórios).

## Migrations

Inventário de leitura na revisão da 0.13.1. Projeto saudável em `sa-east-1`, RPC presente, job ativo e duas funções ativas com verificação JWT. Revalidar antes de operar. Os arquivos em [supabase/migrations](../supabase/migrations/) estão na ordem de uma base nova. Correspondência por finalidade, sem afirmar igualdade byte a byte.

| Arquivo local sem extensão | Versão registrada no projeto |
|---|---|
| 20261230000100_preferences | 20261230092942 avatar_preferences |
| 20261230134611_diary | 20261230134611 diary |
| 20261230134621_closure | 20261230134621 closure |
| 20261230153000_recipes | 20261230142737 recipes |
| 20261230180000_assessments | 20261230155455 assessments |
| 20261230200000_comparisons | 20261230165639 comparisons |
| 20261231090000_labels | 20261231084741 labels |
| 20261231210000_interpreter | 20261231221425 interpreter |
| 20270101125500_home_summary | 20270101125559 home_summary |

**Sete identificadores diferem.** Não executar sincronização automática sobre produção. Comparar histórico, DDL, grants, políticas, funções e Cron antes de propor conciliação. Não reaplicar pela diferença de número, não editar migrations antigas nem efetuar reparo de histórico nesta etapa.

### Reprodução isolada

- Para a interface e testes locais basta o [README](../README.md#execução-e-testes). A prévia não precisa de outro projeto. Testes de banco com PGlite simulam papéis e auth.uid. Não reproduzem o serviço gerenciado inteiro.
- Para integrar com banco descartável, usar Supabase isolado com Auth, PostgreSQL, papéis padrão e pg_cron. Validar o destino e executar os SQL acima, em ordem, uma vez. Conferir fechamento, RLS com dois titulares fictícios e anônimo, permissões das RPCs e as negações esperadas. Não usar dados reais. Não criar recursos pagos automaticamente.
- Apontar temporariamente o cliente de teste para URL e chave publicável do ambiente isolado em cópia não publicada. Não existe seleção automática por .env. Registrar URL de retorno exata inclusive subdiretório, ajustar origem permitida nas cópias de teste das funções. Use a origem de produção `https://leofachetti.github.io` e o retorno `https://leofachetti.github.io/fitup/`. Não usar localhost como destino em produção. Conferir SMTP e destinatários antes de abrir cadastro externo. Não presumir entrega pública.
- Publicar as funções com JWT no destino isolado somente se necessário. Preferir chamadas simuladas. A integração paga inicia desativada em base nova.

## Integrações e custos

[product-search](../supabase/functions/product-search/index.ts) e [interpret-consumption](../supabase/functions/interpret-consumption/index.ts) são Edge Functions Deno. As versões observadas no projeto foram 2 e 3 respectivamente. Ambas verificam a sessão pelo Auth, permitem a origem do Pages e respondem sem cache. O cliente não escolhe provedor, modelo ou instruções. Preservar o [contrato de envio mínimo](PRODUCT.md#limites-de-dados-e-ia).

- Fontes locais em [food.ts](../src/food.ts), [catalog.ts](../src/catalog.ts) e [taco-4.json](../public/taco-4.json). [USDA](https://fdc.nal.usda.gov/download-datasets/) SR27/SR28 e SR Legacy 2018, campos 1008, 1003, 1005 e 1004. [TACO 4, NEPA/Unicamp](https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/) com 544 linhas numéricas, número, descrição, kcal, proteína, carboidrato, lipídeos por 100 g. [Referência de bebida 0.0](https://www.heineken.com/br/pt/nossos-produtos/heineken-0-0/) por 100 ml. Verificar licença e atribuição antes de ampliar dados distribuídos.
- product-search consulta [Open Food Facts](https://br.openfoodfacts.org/) (ODbL) com nome normalizado de até 60 caracteres e formato restrito. Nove chamadas por minuto por instância. Nunca repassar a autorização do usuário ao provedor. Falha admite rótulo ou entrada manual.
- interpret-consumption usa [Responses e saída estruturada](../supabase/functions/interpret-consumption/provider.ts), modelo fixado em `gpt-4.1-mini-2025-04-14`, store desativado. Não registrar prompts, áudio, respostas ou credenciais em logs. Variáveis do runtime incluem SUPABASE_URL e SUPABASE_ANON_KEY. SUPABASE_SERVICE_ROLE_KEY é exclusivamente de servidor. FITUP_OPENAI_API_KEY fica somente em Secrets do Supabase.
- [Controle de custo](../supabase/migrations/20261231210000_interpreter.sql) em llm_access, llm_limits e llm_usage no schema privado. Restringir ao titular explicitamente verificado. Nunca adotar o primeiro cadastro. A função de servidor reserva antes da chamada via reserve_interpretation sob bloqueio e encerra via finish_interpretation. Ambas restritas a service_role. Telemetria de status, tokens, tempo e estimativa vinculada à conta, sem texto.
- Na revisão, controle habilitado, limites de 5/min e 50/dia por usuário, 200/dia global, dia em America/Sao_Paulo. Orçamento estimado de US$ 0,10/dia, reserva de US$ 0,002 por tentativa. Sem contagem final, mantém reserva. O SQL usa US$ 0,40 e 1,60 por milhão de tokens de entrada e saída. São constantes da implementação, não tarifa verificada nem limite da fatura. Não cobrem outros usos da chave. Conferir preços e consumo antes de propor alteração. Infra de baixo custo, sem contratação adicional autorizada.

## Matriz mínima de regressão

| Área tocada | Testes a localizar primeiro | Verificação complementar |
|---|---|---|
| Abertura e acesso | [homeSummary](../src/homeSummary.test.ts), [startup](../tests/startup.spec.ts), [access](../tests/access.spec.ts) | Rede lenta, retorno no mesmo navegador, troca de conta, saída e sessão expirada. |
| Consumo e integrações | [food](../src/food.test.ts), [correções](../src/draft.test.ts), [revisão](../tests/draft.spec.ts), [llm](../src/llm.test.ts), [home](../tests/home.spec.ts), [repeat](../src/repeat.test.ts) | Fala real, pouca confiança, ambiguidade, permissão, nenhuma chamada indevida. |
| Banco e metas | [diary](../src/diary.test.ts), [domain](../src/domain.test.ts), [macros](../src/macros.test.ts), [journal](../tests/journal.spec.ts) | Virada de dia, duas contas, anônimo, fechamento e edição retroativa. |
| Medidas e navegação | [measures](../src/measures.test.ts), [preferences](../src/preferences.test.ts), [trends](../src/trends.test.ts), [fluxos integrados](../tests/diary.spec.ts) | Alternar seis avatares, lacunas, empates e Voltar no dispositivo. |

## Publicação e recuperação

1. Confira `main`, aprovação, ambiente, permissões e [testes](../README.md#execução-e-testes). Documente reversão antes de mudar infraestrutura. Em mudança compatível, aplique apenas novas migrations já verificadas, depois funções com JWT e segredos no servidor, depois o front. Confirme a RPC home_summary antes de servir 0.13.1.
2. Pages usa origem GitHub Actions. [pages.yml](../.github/workflows/pages.yml) usa Node 24, verify e deploy. PR só verifica. Push em main ou workflow_dispatch nessa branch publica após verify. Verifique jobs do SHA, URL, HTML e assets relativos. Exercite prévia, volta e uma jornada afetada. Não confundir sucesso de CI com gravação real ou envio de e-mail.
3. Para reverter UI, reverta o commit defeituoso por nova alteração verificada, mantendo banco e versões. A UI anterior à 0.13.1 pode operar com a RPC mantida. Funções devem voltar a uma versão compatível. Corrigir banco com nova migration, sem apagar histórico.
4. Procedimentos administrativos somente quando autorizados. Para interromper novas reservas de IA, desabilitar enabled em fitup_private.llm_limits. Para recuperar fechamento, verificar Cron, pausar o job se necessário, corrigir, executar `select fitup_private.close_days()` como administrador, verificar faltantes e reativar o job. Não expor a função ao cliente.
