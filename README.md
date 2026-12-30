# FitUp • 0.2.0

[Abrir FitUp](https://leofachetti.github.io/fitup/)
Entre com e-mail e senha ou escolha Testar sem salvar. A demonstração perde os dados ao recarregar ou sair. Os dados do diário conectado ficam no Supabase. O primeiro acesso fixa o fuso do dispositivo no perfil. Ao trocar de dispositivo, recarregue para atualizar os dados.

## Configuração e recuperação

- Supabase Auth com e-mail e senha, confirmação via PKCE e URL de retorno https://leofachetti.github.io/fitup/ em URL Configuration. O SMTP padrão restringe os destinatários à equipe. Configurar SMTP próprio antes de abrir o cadastro externo.
- Diário manual com horário, histórico pelo seletor de data, correção e exclusão. Metas imutáveis por vigência e revisão. A cada 15 minutos o job fitup-close-days materializa dias encerrados desde a primeira meta. Durante a espera o diário resolve pela mesma regra de vigência.
- Para recuperar, reverter a interface sem remover tabelas. Se necessário, pausar o job no Cron do Supabase e corrigir com nova migration. Executar `select fitup_private.close_days()` como administrador para repor dias faltantes e reativar o job. Nunca expor o schema privado à API.
- Testes de interface usam demonstração e API simulada. Validar confirmação por e-mail em celular antes de ampliar o uso. Próxima etapa 0.3 com voz e receitas. Gráficos e relatórios agregados ficam para a etapa 0.5.

## Estado da entrega
- Em Definir meta, informe as calorias e escolha um perfil ou personalize os macros por percentual ou gramas. Os perfis são exemplos editáveis. Consulte [Health Canada](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html) e [USDA](https://www.nal.usda.gov/programs/fnic).

- Base React e TypeScript, manifesto, estilos e regras de vigência. GitHub Actions testa o código e publica o diretório dist no Pages após sucesso em main quando a hospedagem estiver habilitada. Pull requests apenas verificam.
- A migration de preferências do avatar tem teste de isolamento em PostgreSQL embarcado com auth.uid simulado. Aplicada ao projeto dedicado em São Paulo. Validada com duas identidades temporárias em transação revertida. Em caso de problema, desligar a integração e corrigir via nova migration preservando os dados.
- O manifesto é preliminar, sem suporte offline nesta entrega.

## Verificação

Node 24, npm ci, npm test, npm run build, npx playwright install --with-deps chromium e npm run e2e. CHROMIUM pode apontar para um executável já instalado. npm run dev inicia o ambiente de desenvolvimento.

## Publicação

Usar repositório próprio e selecionar GitHub Actions como origem do Pages. Não enviar dados pessoais ou segredos. O pipeline de frontend não aplica migrations. Para reverter a interface, reverter o commit com Git e executar novamente as verificações.
