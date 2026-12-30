# FitUp • 0.4.2

[Abrir FitUp](https://leofachetti.github.io/fitup/)
Entre com e-mail e senha ou escolha Testar sem salvar. A demonstração perde os dados ao recarregar ou sair. Os dados do diário conectado ficam no Supabase. O primeiro acesso fixa o fuso do dispositivo no perfil. Ao trocar de dispositivo, recarregue para atualizar os dados.

## Configuração e recuperação

- Supabase Auth com e-mail e senha, confirmação via PKCE e URL de retorno https://leofachetti.github.io/fitup/ em URL Configuration. O SMTP padrão restringe os destinatários à equipe. Configurar SMTP próprio antes de abrir o cadastro externo.
- Diário manual com horário, histórico pelo seletor de data, correção e exclusão. Metas imutáveis por vigência e revisão. A cada 15 minutos o job fitup-close-days materializa dias encerrados desde a primeira meta. Durante a espera o diário resolve pela mesma regra de vigência.
- Para recuperar, reverter a interface sem remover tabelas. Se necessário, pausar o job no Cron do Supabase e corrigir com nova migration. Executar `select fitup_private.close_days()` como administrador para repor dias faltantes e reativar o job. Nunca expor o schema privado à API.
- Testes de interface usam demonstração e API simulada. Validar confirmação por e-mail em celular antes de ampliar o uso. Gráficos e relatórios agregados ficam para a etapa 0.5.

## Estado da entrega
- Em Definir meta, informe as calorias e escolha um perfil ou personalize os macros por percentual ou gramas. Os perfis são exemplos editáveis. Consulte [Health Canada](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html) e [USDA](https://www.nal.usda.gov/programs/fnic).

- Base React e TypeScript, manifesto, estilos e regras de vigência. GitHub Actions testa o código e publica o diretório dist no Pages após sucesso em main quando a hospedagem estiver habilitada. Pull requests apenas verificam.
- A migration de preferências do avatar tem teste de isolamento em PostgreSQL embarcado com auth.uid simulado. Aplicada ao projeto dedicado em São Paulo. Validada com duas identidades temporárias em transação revertida. Em caso de problema, desligar a integração e corrigir via nova migration preservando os dados.
- O manifesto é preliminar, sem suporte offline nesta entrega.

## Verificação

Node 24, npm ci, npm test, npm run build, npx playwright install --with-deps chromium e npm run e2e. CHROMIUM pode apontar para um executável já instalado. npm run dev inicia o ambiente de desenvolvimento.

## Publicação

Usar repositório próprio e selecionar GitHub Actions como origem do Pages. Não enviar dados pessoais ou segredos. O pipeline de frontend não aplica migrations. Para reverter a interface, reverter o commit com Git e executar novamente as verificações.

## 0.3.0 • Voz e receitas

- Em Registrar por voz, diga “100 gramas de frango mais 200 gramas de arroz integral”. Confira o preparo, as quantidades e o total antes de confirmar. Para corrigir, abra a refeição e dite a descrição completa novamente. Desfazer fica disponível para o último lançamento da sessão no mesmo dia.
- Receitas aceita nome, rendimento em porções e ingredientes ditados ou digitados. Exemplo de teste para duas porções de “Meu café” com dois ovos e uma banana. Diga “meia porção de meu café”. Editar com o mesmo nome cria nova versão. A versão anterior permanece vinculada às refeições registradas.
- Base inicial por 100 g de parte comestível em [USDA Standard Reference](https://fdc.nal.usda.gov/download-datasets/). SR27 05064 peito de frango assado sem pele, SR28 20037 arroz integral de grão longo cozido, 20038 aveia, 01129 ovo cozido e 09040 banana. Unidades aproximadas de 50 g por ovo e 118 g por banana. Sem óleo ou acompanhamentos adicionais. Outros alimentos exigem registro manual de nutrientes.
- A simulação de voz em CI não valida o reconhecimento real em Android. Sem microfone, use o teclado. A versão inicial não inclui comandos falados de desfazer, exclusão de ingredientes por fala, líquidos ou rendimento por peso.
- Em caso de falha, reverter o frontend para a versão anterior e preservar as tabelas. Não apagar versões ou ingredientes. Corrigir via migration adicional.

## 0.4.0 • Evolução
- Use Evolução → Nova avaliação para digitar dados de hoje ou do passado. A entrada é manual por escolha do usuário. Sem importação de planilha. Use Ver histórico para editar ou excluir uma avaliação. As observações são privadas.
- Toque no retrato para escolher entre seis visuais e definir os critérios de comparação. Cada medida precisa de dois registros para ganhar estrela. A melhor marca inclui empates e é recalculada após edição ou exclusão.
- Para recuperar a versão anterior, reverter a interface sem remover avaliações nem preferências. Corrigir o banco em migration posterior. Gráficos e comparação com a retomada ficam para 0.5.

## 0.4.1 • Medidas
A série original de cintura representa o abdômen na altura do umbigo. A interface usa sete medidas. O histórico prioriza waist quando preenchido e usa abdomen nas demais datas. Sem migração destrutiva.

## 0.4.2 • Abertura
A tela de abertura acompanha a inicialização e a busca do diário, sem atraso mínimo. Se a leitura do diário falhar ou passar de 20 segundos, a tela oferece nova tentativa.
