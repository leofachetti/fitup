# FitUp • 0.13.1

[Abrir FitUp](https://leofachetti.github.io/fitup/)
Entre com e-mail e senha ou escolha Testar sem salvar. A demonstração perde os dados ao recarregar ou sair. Os dados do diário conectado ficam no Supabase. O primeiro acesso fixa o fuso do dispositivo no perfil. Ao trocar de dispositivo, recarregue para atualizar os dados.

## 0.13.1 • Abertura direta

O início consulta apenas home_summary, com o saldo no fuso do perfil e a aparência do avatar. Voz e teclado aceitam entrada durante a leitura do diário. A confirmação espera os dados da conta. Aplicar a migration home_summary antes da publicação. Para reverter, republicar a interface anterior e manter a função de leitura.

## 0.13.0 • Conta e configurações

Na entrada, use Criar conta ou Esqueci minha senha. Abra o link do e-mail no mesmo navegador em que iniciou a solicitação. Você pode reenviar o e-mail pela tela de verificação. Para uma nova senha, use pelo menos oito caracteres e confirme antes de salvar.

Em Menu → Configurações, edite o avatar e as metas, consulte as informações de voz, privacidade e fuso horário ou saia da conta. Se o navegador bloquear o microfone, toque em Digitar. Se uma gravação ficar sem confirmação, confira o diário atualizado antes de repetir.

## 0.12.0 • Receitas e produtos

No menu ou no diário, abra Receitas → Nova receita. Dê um nome como “Meu café”, informe o rendimento em porções e dite ou digite os ingredientes. Adicionar à lista permite continuar em etapas. Salvar inclui também os ingredientes resolvidos no campo. Para registrar, diga “meia porção de meu café” ou abra a receita e ajuste a quantidade. O botão mostra a data de destino.

Em Alimentos e rótulos → Novo rótulo, a marca opcional passa a fazer parte do nome usado no ditado. Alterar um rótulo preserva receitas e consumos anteriores. Para atualizar um ingrediente, remova-o na edição da receita e inclua-o novamente. As imagens são ilustrativas.

## 0.11.0 • Evolução corporal

Toque no avatar para abrir Meu progresso. Em Nova avaliação, preencha apenas o que mediu. Toque em uma medida ou no peso do pódio para consultar o gráfico, o histórico e as diferenças para suas referências. As estrelas destacam as melhores marcas, inclusive empates.

O lápis na miniatura abre Meu avatar. Escolha o personagem, a cor da roupa e o critério de cada recorde. O peso começa sem comparação.

## 0.10.0 • Diário, histórico e metas

Toque no livro ou no saldo da tela inicial. No diário, o avatar abre a evolução e o título volta ao início. O botão + permite registrar manualmente na data selecionada. Toque em um lançamento para editar ou excluir. As miniaturas são ilustrações locais e não participam do cálculo.

Em Histórico, os pontos marcam dias com lançamentos. Escolha a data e toque em Ver diário. No resumo, alterne entre semana e mês e use as setas para mudar de período. A linha tracejada acompanha a meta de cada dia. A média considera dias com lançamentos, e as porcentagens representam a divisão da energia dos três macros. O saldo inclui os dias com meta, contando como zero o consumo sem registro.

Em Histórico de metas, consulte versões anteriores e agendamentos ou toque em Nova meta. Para reverter esta release, basta republicar a interface 0.9.1. Nenhuma alteração no banco ou nas funções.

## 0.9.1 • Medidas caseiras e subtotal

Ovos, pão francês e fatias de muçarela podem ser ditados juntos. Abra Ajustar quantidades para editar o peso total de cada alimento. A estimativa inicial usa 50 g por ovo, [50 g por pão francês](https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-vegetal/legislacao-programas-nacionais-e-seguranca-dos-alimentos-1/legislacao/legislacao-vinhos-e-bebidas/manual-de-orientacao-aos-consumidores_2008.pdf) e [20 g por fatia de muçarela](https://www.gliccare.com.br/carboidratos). Confira o preparo e, se disponível, o peso da embalagem ou balança.

Se faltar um alimento, corrija só esse item. O subtotal não pode ser salvo. Estimar este item com IA envia até 120 caracteres à OpenAI pela função interpret-consumption, dentro das cotas existentes. O modo de estimativa é separado da interpretação comum. O app usa a quantidade para procurar referências e só oferece nutrientes da IA na falta de correspondência. Confira a sugestão, toque em Usar estimativa e revise antes de registrar. As estimativas são aproximadas e podem conter erros. A demonstração funciona sem IA.

Publicar a função com JWT antes do Pages. Para reverter, restaurar o frontend e a função da 0.9.0. Não há migração.

## 0.9 • Início por voz

Toque no microfone para registrar o consumo de hoje. O teclado abre a edição sem iniciar a escuta. Em caso de dúvida, confira o preparo, a quantidade e a fonte. Após salvar, há seis segundos de confirmação na tela inicial e a opção Desfazer também no diário até outro lançamento ou recarga. O livro ou o saldo abre o diário. Use o menu para metas, receitas e rótulos. O avatar abre a evolução. Toque no título do diário para voltar ao início.

A nova aparência cobre início, menu e registro por voz. As telas secundárias continuam com a aparência anterior. Sem alterações no banco ou no serviço de interpretação.

## Configuração e recuperação

- Supabase Auth com e-mail e senha, confirmação via PKCE e URL de retorno https://leofachetti.github.io/fitup/ em URL Configuration. O SMTP padrão restringe os destinatários à equipe. Configurar SMTP próprio antes de abrir o cadastro externo.
- Diário manual com horário, histórico pelo seletor de data, correção e exclusão. Metas imutáveis por vigência e revisão. A cada 15 minutos o job fitup-close-days materializa dias encerrados desde a primeira meta. Durante a espera o diário resolve pela mesma regra de vigência.
- Para recuperar, reverter a interface sem remover tabelas. Se necessário, pausar o job no Cron do Supabase e corrigir com nova migration. Executar `select fitup_private.close_days()` como administrador para repor dias faltantes e reativar o job. Nunca expor o schema privado à API.
- Testes de interface usam demonstração e API simulada. Validar confirmação por e-mail em celular antes de ampliar o uso.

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
- Base inicial por 100 g de parte comestível em [USDA Standard Reference](https://fdc.nal.usda.gov/download-datasets/). SR27 05064 peito de frango assado sem pele, SR28 20037 arroz integral de grão longo cozido, 20038 aveia, 01129 ovo cozido e 09040 banana. Unidades aproximadas de 50 g por ovo e 118 g por banana. Sem óleo ou acompanhamentos adicionais. O catálogo ampliado está descrito na seção 0.7.
- A simulação de voz em CI não valida o reconhecimento real em Android. Sem microfone, use o teclado. A versão inicial não inclui comandos falados de desfazer, exclusão de ingredientes por fala, líquidos ou rendimento por peso.
- Em caso de falha, reverter o frontend para a versão anterior e preservar as tabelas. Não apagar versões ou ingredientes. Corrigir via migration adicional.

## 0.4.0 • Evolução
- Use Evolução → Nova avaliação para digitar dados de hoje ou do passado. A entrada é manual por escolha do usuário. Sem importação de planilha. Use Ver histórico para editar ou excluir uma avaliação. As observações são privadas.
- Toque no retrato para escolher entre seis visuais e definir os critérios de comparação. Cada medida precisa de dois registros para ganhar estrela. A melhor marca inclui empates e é recalculada após edição ou exclusão.
- Para recuperar a versão anterior, reverter a interface sem remover avaliações nem preferências. Corrigir o banco em migration posterior.

## 0.4.1 • Medidas
A série original de cintura representa o abdômen na altura do umbigo. A interface usa sete medidas. O histórico prioriza waist quando preenchido e usa abdomen nas demais datas. Sem migração destrutiva.

## 0.4.2 • Abertura
A tela de abertura acompanha a inicialização e a busca do diário, sem atraso mínimo. Se a leitura do diário falhar ou passar de 20 segundos, a tela oferece nova tentativa.

## Evolução e resumos • 0.5.0

Em Evolução, deslize sobre o avatar ou use os botões para mudar a data. Toque em uma medida ou no peso para abrir o gráfico. Em Definir referências, escolha a avaliação favorita e o início da retomada. A escolha vale para todas as medidas da conta. Toque em outra data no histórico para comparar.

A retomada indica a fração da distância percorrida entre o valor inicial (0%) e a favorita (100%). Pode ser negativa ou superar 100%. A comparação exige valores nas três avaliações, referências distintas em valor e uma data selecionada a partir do início.

No diário, abra Resumo semanal e mensal. A semana começa na segunda-feira. O período vai até hoje ou até o fim do período selecionado. O consumo soma todos os registros. O saldo considera apenas dias com meta, inclusive os dias sem registro, cujo consumo lançado é zero.

Aplicar a migration comparisons antes da interface. Para voltar, reverter apenas a interface e manter as colunas opcionais. Testes de tela em Chromium com largura de celular. A revisão em Android físico continua pendente.

## Navegação • 0.5.1

O gesto Voltar do Android e os botões Voltar percorrem o histórico da sessão. Ao sair do gráfico, a avaliação aberta no avatar é preservada. O Diário é a raiz. Nessa tela, Voltar mantém o comportamento normal do navegador. Voltar em um formulário descarta alterações ainda não salvas.

## Repetir refeições • 0.6.0

Depois de registrar uma refeição, escolha o dia de destino e toque em Repetir refeição. Busque pelo nome em Recentes ou Frequentes. A lista considera o histórico até o dia selecionado, inclusive. Frequentes mostra refeições idênticas registradas pelo menos duas vezes, em ordem de frequência. Versões diferentes de uma receita ficam separadas.

Em Registrar por voz, diga “repetir a última refeição”. O FitUp usa o dia e o horário de consumo mais recentes até a data selecionada. Se houver refeições diferentes no mesmo minuto, escolha pela lista. Confira o conteúdo, a data e o horário editável antes de confirmar. Desfazer exclui a cópia recém-criada.

A cópia conserva os valores, ingredientes e versões originais. Para consumir uma receita atualizada, abra Receitas e use a versão atual. A entrega usa as tabelas e permissões existentes. Para reverter, basta republicar a interface anterior.

## Alimentos e rótulos • 0.7.0

No Diário, abra Alimentos e rótulos. Busque um alimento, toque no nome e informe a quantidade para conferir os totais antes de registrar no dia selecionado. A busca aceita nomes sem acentos.

Em Novo rótulo, escolha um nome diferente de alimentos e receitas. Informe a quantidade de referência em g ou ml e copie energia em kcal e os três macros em gramas da mesma coluna. Há suporte a duas casas decimais. Para atualizar, expanda o produto e toque em Editar rótulo. Cada edição cria uma versão. Refeições e receitas já salvas mantêm os valores da época.

Exemplos para voz e ingredientes de receitas com produtos cadastrados pelo usuário: “15 g de whey baunilha”, “200 ml de leite da casa” ou “meia porção de whey baunilha”. Só o nome usa uma porção. Volume e peso não são intercambiáveis.

O catálogo passou de 5 para 45 itens. Os 40 novos registros vêm do [USDA FoodData Central, SR Legacy, abril de 2018](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip). Cada item indica seu identificador FDC. Os nutrientes são os campos 1008, 1003, 1005 e 1004 por 100 g, na ordem energia, proteínas, carboidratos e gorduras. São referências genéricas. Confira preparo e produto antes de salvar.

Aplicar a migration labels antes de publicar o frontend. Para reverter, republicar a interface anterior e manter a tabela de versões.

### Busca automática por voz

Além das referências rápidas do USDA, o FitUp consulta a [Tabela Brasileira de Composição de Alimentos, NEPA/Unicamp, 4ª edição](https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/). A tabela separada traz os 544 registros com energia, proteínas, carboidratos e lipídeos numéricos e não negativos. Valores ausentes, traços e campos não aplicáveis não viram zero. Cada linha contém número TACO, descrição e os quatro valores por 100 g nessa ordem.

Exemplo de fala: “100 g de feijão carioca cozido”. O preparo genérico pode trazer opções. Uma fala final com confiança de pelo menos 90% informada pelo navegador, medidas explícitas e correspondência exata pode registrar direto. Use Desfazer no diário. Texto digitado, correções, estimativas e seleção de produtos externos passam por revisão.

Na conta conectada, se a busca local não resolver, a função autenticada product-search envia somente o termo de produto extraído para [Open Food Facts](https://br.openfoodfacts.org/) (dados sob ODbL). O navegador pode usar seu próprio serviço de reconhecimento de voz. Não incluir informações pessoais no ditado. No teclado, toque em Buscar no Open Food Facts. Até seis itens desconhecidos por consulta. Nomes com números, termos longos e frases sem quantidade ou unidade podem exigir cadastro manual. Produtos sem dados completos ou sem unidade de referência identificável ficam fora. O modo de demonstração não faz busca externa.

Publicar a função product-search com verificação JWT habilitada antes da interface. Ela consulta a sessão, limita chamadas por instância e não repassa credenciais. Se a fonte estiver fora do ar, usar o cadastro manual. O script de publicação do Pages não publica funções nem migrations.

## 0.8.0 • Interpretação de consumo

O FitUp tenta regras locais primeiro. Uma fala final que não pôde ser estruturada pode ser enviada inteira à OpenAI pela função interpret-consumption, apenas para contas autorizadas. No teclado, use Interpretar texto com a OpenAI. A IA só sugere os itens e as quantidades. Confira o texto e os nutrientes antes de tocar em Registrar consumo. Se o modelo não estiver disponível ou faltar a informação nutricional, corrija o texto ou registre manualmente. A busca por nome conhecido continua independente.

O FitUp não grava o áudio e não salva o texto da consulta na telemetria. O navegador pode processar áudio online. A requisição usa store=false e está sujeita às políticas de dados da OpenAI. Não dite dados pessoais. O modelo recebe somente a descrição do consumo e as instruções de extração. Não recebe o diário.

Embalagens com volume explícito podem ser entendidas localmente. A referência de [Heineken 0.0 no Brasil](https://www.heineken.com/br/pt/nossos-produtos/heineken-0-0/) é por 100 ml e se aplica apenas à variante sem álcool.

### Operação

1. Aplicar a migration interpreter. Por padrão, a lista de acesso fica vazia e o serviço desligado. Como administrador, incluir explicitamente o UUID verificado do titular em fitup_private.llm_access e ajustar enabled em fitup_private.llm_limits. Não usar o primeiro cadastro como critério.
2. Cadastrar FITUP_OPENAI_API_KEY exclusivamente nos Secrets do projeto Supabase. Publicar interpret-consumption com verificação JWT ativa. O cliente não controla modelo, prompt ou URL.
3. Testar primeiro em ambiente simulado. Para testar a integração real com saldo da API, ditar uma frase fora do padrão e conferir o resultado e o status em fitup_private.llm_usage.
4. Desativar imediatamente novas reservas com `update fitup_private.llm_limits set enabled=false;`. Para reverter a interface, republicar a versão anterior sem apagar os registros.

Cotas por padrão de 5 tentativas por minuto, 50 por dia por usuário, 200 por dia no total. Dia civil em São Paulo. Reserva de US$ 0,002 por chamada contra orçamento estimado de US$ 0,10 por dia. Erros sem medição mantêm a reserva. O custo estimado usa [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini), US$ 0,40 e US$ 1,60 por milhão de tokens de entrada e saída. Não desconta cache. Conferir a fatura e atualizar preços e reserva ao trocar modelo. O limite vale para esta função, sem abranger outros usos da chave.
