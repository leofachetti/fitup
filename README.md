# FitUp • 0.1.0

[Abrir FitUp](https://leofachetti.github.io/fitup/)
Primeira prévia técnica para Android e web. A tela permite definir metas para hoje ou agendar mudanças, selecionar dias e adicionar, corrigir ou excluir refeições com valores manuais. Teste com dados fictícios. Tudo fica em memória até recarregar a página. O calendário da prévia usa o fuso do dispositivo.

## Estado da entrega
- Em Definir meta, informe as calorias e escolha um perfil ou personalize os macros por percentual ou gramas. Os perfis são exemplos editáveis. Consulte [Health Canada](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html) e [USDA](https://www.nal.usda.gov/programs/fnic).

- Base React e TypeScript, manifesto, estilos e regras de vigência. GitHub Actions testa o código e publica o diretório dist no Pages após sucesso em main quando a hospedagem estiver habilitada. Pull requests apenas verificam.
- A migration de preferências do avatar tem teste de isolamento em PostgreSQL embarcado com auth.uid simulado. Aplicada ao projeto dedicado em São Paulo. Validada com duas identidades temporárias em transação revertida. Em caso de problema, desligar a integração e corrigir via nova migration preservando os dados.
- Próxima entrega 0.2 com login, persistência individual, snapshots e histórico. Depois entram voz, receitas, medidas e gráficos conforme AGENTS.md. O manifesto é preliminar, sem suporte offline nesta entrega.

## Verificação

Node 24, npm ci, npm test, npm run build, npx playwright install --with-deps chromium e npm run e2e. CHROMIUM pode apontar para um executável já instalado. npm run dev inicia o ambiente de desenvolvimento.

## Publicação

Usar repositório próprio e selecionar GitHub Actions como origem do Pages. Não enviar dados pessoais ou segredos. O pipeline de frontend não aplica migrations. Para reverter a interface, reverter o commit com Git e executar novamente as verificações.
