# FitUp • contrato do projeto

Marca aprovada: FitUp. Usar o bíceps e a seta verde-limão sobre fundo escuro da opção EvoluiFit. O novo visual aprovado é preto com verde-limão. Migrar por fluxo. Repositório leofachetti/fitup, site https://leofachetti.github.io/fitup/ e projeto Supabase nutri-diario.
Leia antes de alterar qualquer parte deste repositório. Atualize este arquivo quando houver nova decisão do usuário. Em conflito, vale a decisão explícita mais recente. Consulte README e histórico de releases para distinguir entregas de planos. Os critérios abaixo descrevem o produto, inclusive etapas ainda por fazer.

## Limites e entrega

- Português do Brasil, vírgula decimal, datas dd/mm/aaaa e horário de 24 h. Android primeiro, interface responsiva, PWA instalável pelo Chrome, também utilizável na web. O dono usa só o celular. Desenvolvimento, testes, deploy e migrations devem poder ser conduzidos remotamente. Sem exigir computador, APK, Play Store ou servidor local do usuário.
- Projeto independente. Nunca alterar infraestrutura do RSVP ou de outros aplicativos. Custo inicial zero. Não contratar APIs, banco ou planos pagos sem decisão explícita.
- React, TypeScript estrito, Vite, Tailwind, Supabase Auth e PostgreSQL, GitHub Actions e Pages. Base dinâmica em subdiretório. Edge Functions apenas quando necessário. Uma conta por usuário, dados e preferências isolados. Nenhuma chave secreta, dump, e-mail, dado corporal real, planilha, print pessoal ou áudio em Git, bundle, testes ou logs. Apenas URL e chave publicável no cliente. RLS e privilégios mínimos, validar com duas contas e anônimo. Nunca cachear respostas privadas no service worker.
- Migrations SQL versionadas, inspecionar destino antes de aplicar. Testar em banco descartável, preservar dados e registrar plano de recuperação. Não reescrever migrations aplicadas. Evitar duplicações em retry ou toque duplo. Nunca publicar se os testes falharem.
- Trabalhar em releases pequenas com critério verificável. npm ci, npm test, npm run build, npm run e2e. Testar largura pequena, toque, estados vazio/erro/carregando, contraste e leitores de tela. Revisar mudanças visuais no celular. Relatar o que rodou localmente, no CI e em produção separadamente.

## Navegação e alimentação

- A referência aprovada é a galeria FitUp de 36 telas, com a correção dos avatares. A tela inicial é focada na fala. Fundo preto, brilho esmeralda discreto na base, onda verde-limão, “O que você consumiu?”, saldo clicável, teclado, microfone e livro. Menu no topo e avatar para abrir Evolução. Diário, histórico, evolução, receitas e metas são secundários. Não voltar às cinco abas na tela inicial.
- 0.9 implementa início, menu e fluxo de voz. Exibir fala parcial, identificação durante a busca, conferência quando necessária e recibo temporário após sucesso. Desfazer continua no diário. O teclado não abre o microfone. Voltar cancela a escuta. Nunca registrar no dia histórico selecionado ao iniciar pela tela principal. O diário preserva o seletor de data, macros, horários, correções e repetição.
- Nas próximas etapas migrar as telas secundárias e de conta para o tema escuro. Consultas faladas de saldo são uma proposta futura. Manter exatamente os seis avatares 3D estilizados originais atleta-0 a atleta-5, masculino e feminino em preto, azul e verde. Sem substituição por fotos ou figuras realistas. Preservar pódio com peso, curvas com pontos nas medidas e estrelas de recorde.
- Um toque para ditar em pt-BR. Web Speech API quando disponível, alternativa por ditado do teclado e edição manual. Tratar permissão negada, indisponibilidade e transcrição parcial. Informar sobre processamento externo do navegador. Não armazenar áudio. Registro sem digitar inclui correções e esclarecimentos.
- Reconhecer múltiplos alimentos, números por extenso e decimais, g, ml, unidades, medidas caseiras, receitas, frações e comandos de repetir, corrigir e desfazer. Começar por regras, sinônimos e padrões de preparo escolhidos pelo usuário. Só salvar automaticamente com identificação e quantidades inequívocas, oferecer Desfazer e Corrigir por voz. Ambiguidade, estimativa ou alimento desconhecido pede esclarecimento antes de gravar. Nunca descartar parte da fala em silêncio.
- Cálculo determinístico por peso com fonte, versão, unidade e estado cru/cozido. Conversões específicas por alimento. Diferenciar ausente de zero. Arredondar só na exibição. Verificar licenças TBCA/TACO antes de distribuir. Permitir alimentos próprios e rótulos. IA opcional para interpretação futura, jamais inventar nutrientes.
- Receitas por voz ou formulário com nome, ingredientes, rendimento em porções ou peso final pronto. Calcular por grama/porção. Exemplo “minha crepioca”, “meia porção”, “com um ovo extra”, “sem banana”. Ajustar só desta vez afeta apenas o lançamento. Mudança permanente cria versão imutável. Preservar nutrientes e quantidades de cada ingestão mesmo após editar alimento ou receita.

## Histórico e metas
- Calorias em destaque com placeholder discreto e foco visível no contorno arredondado do cartão inteiro, sem borda interna no campo. Manter três cartões com gramas e percentuais editáveis. Sugestões para adultos em proteínas/carboidratos/gorduras: manutenção 20/50/30, emagrecimento 25/45/30, hipertrofia 25/50/25, resistência 15/60/25. Perfis do produto, sem prescrever calorias. Exigir 100% no modo percentual, converter com 4/4/9 sem arredondar antes da exibição. Permitir gramas fixos com aviso de divergência. Preservar modo, proporções e valores por versão.

- Metas de ingestão independentes por usuário, energia e três macros. Nunca usar números do protótipo como prescrição. Cada alteração cria versão válida a partir de hoje ou data futura. Nada retroativo. Resolver pela data civil no fuso do perfil, inclusive virada de mês, sem depender do UTC do servidor. Mudança hoje vale pelo dia inteiro. Preservar agendamentos posteriores.
- Congelar snapshot diário da versão e valores ao fechar o dia, mesmo sem consumo e sem abrir o app. Reconstituição idempotente pela vigência original se necessário. Dia anterior à primeira meta fica sem meta. Permitir incluir, corrigir ou excluir refeições antigas recalculando só consumo e saldo contra a meta congelada. Calendário e relatórios semanais/mensais somam metas de cada dia. Exemplo sintético: consumir 2.000 com meta 2.100 deixa 100, no dia seguinte com meta 1.900 excede 100. Testar edição depois de trocar meta.

## Evolução corporal

- Avaliações parciais por voz ou formulário, inclusive retroativas, editáveis, com data e observação livre (academia, personal, contexto) editável por lápis ou voz. Peso em kg, abdômen na altura do umbigo, quadril, braços e coxas direito/esquerdo em cm. Estender para peitoral, panturrilhas D/E, gordura percentual e medidas personalizadas. O usuário digitará as avaliações antigas manualmente. Não implementar importador de planilha. Preservar datas, notas e lacunas. Não completar o peso ausente. O campo antigo Cintura corresponde ao Abdômen na altura do umbigo. Usar somente uma série, com prioridade ao valor antigo de Cintura se ambos estiverem preenchidos.
- Última avaliação como padrão. Mostrar data, diferenças assinadas para a melhor marca de cada região e contagem de recordes. Não combinar datas como se fossem uma avaliação real. Critério por medida configurável. Padrão maior para membros (negativo desfavorável), menor para abdômen/quadril (positivo desfavorável), peso conforme objetivo individual. Diferença = valor exibido menos referência. Usar coral sobre fundo escuro para desfavorável, verde para favorável, rótulos e sinais além da cor. Igualar ou superar melhor marca ganha estrela dourada, borda dourada e selo Recorde. Sem dados suficientes sinalizar ausência. Recalcular marcos após edição.
- Disponibilizar histórico em tabela e gráfico ao tocar na medida, deslizar entre avaliações. Comparações distintas com avaliação anterior, avaliação favorita e início da retomada. Proposta para retomada: percentual por medida (atual − início)/(referência − início) × 100, tratar denominador zero ou dados ausentes. Não apresentar isso como percentual de saúde ou massa muscular.
- Tela Meu progresso segue última revisão com marcadores nas coxas. Fundo preto com degradê verde discreto, data, avatar 3D ilustrativo central em regata clara no pódio. Miniatura do próprio avatar com lápis no alto à direita abre configuração simples na tela. Masculino/feminino e detalhes da roupa, calçado, relógio e logo em preto, azul ou verde. Preferência individual não afeta medições. Manter verde da interface.
- Cartões com braço D, abdômen e coxa D à esquerda do observador, braço E, quadril e coxa E à direita. Conectores verdes contornados de branco, trecho horizontal e curva suave na saída, ponto circular verde com borda branca no corpo. Nunca pontas de seta. Coxas acima dos joelhos, logo abaixo do shorts. Ícone de balança e valor em kg diretamente na frente do pódio, sem placa. Abaixo, observação editável, Ver histórico, Meus recordes e Nova avaliação verde-limão. Renderizar dados dinâmicos, sem embutir screenshot como tela.
- Referências privadas para consultar com o dono: “Diário alimentar com registro por voz”, “Metas nutricionais e histórico diário”, “Criar receita e registrar crepioca”, “Avaliação corporal com marcadores nas coxas”. Criar assets limpos sem valores pessoais.

## Sequência proposta

0.1 Infra, testes e regras de cálculo. 0.2 Login, isolamento, metas, diário manual e histórico. 0.3 Voz, correções e receitas. 0.4 Avaliações manuais, avatar e recordes. 0.5 Gráficos, retomada e revisão no Android. Registrar mudanças de escopo no README.
Fora do escopo confirmado: fotos de evolução, coroa, animação de troféu, leitura de código de barras, reconhecimento por foto, água, Health Connect, sugestões automáticas e outros provedores de IA paga. Não habilitar sem decisão.

## Implementação 0.2
- Login por e-mail e senha. Modo Testar sem salvar separado da sessão. Nunca migrar registros da demonstração para uma conta. Manter as leituras e escritas limitadas ao titular por RLS e descartar estado ao trocar de usuário.
- Fuso inicial do dispositivo gravado uma vez no perfil. Histórico diário pelo seletor de data. Versões de meta somente por inserção, desempate pela revisão. Fechamento no pg_cron a cada 15 minutos com reconstrução por vigência até a materialização. Não permitir alteração de dias encerrados pelas APIs de metas.

## Implementação 0.3
- Na 0.7, confirmar apenas em caso de dúvida conforme a regra de busca abaixo. Mostrar preparo e unidades adotados, bloquear trechos desconhecidos e oferecer ditado pelo teclado. Não persistir transcrições nem áudio. Catálogo e limites no README.
- Cada receita tem rendimento em porções e versões somente por inserção. Ao consumir, congelar quantidades, fontes, identificadores de versões e totais no lançamento. Correção manual dos totais substitui os itens, com aviso. Manter testes com fala simulada e validar também no Android quando disponível.

## Implementação 0.4
- Lançamento manual, inclusive retroativo. Uma avaliação por dia civil e por conta. Para corrigir uma data existente, editar pelo histórico. Nunca preencher lacunas com outras datas. Preservar a avaliação selecionada ao editar e abrir a mais recente ao carregar.
- O recorde individual requer duas datas com aquela medida. Comparar com todo o histórico e contar empates. Abdômen começa com menor valor como referência. Peso começa sem comparação. O usuário pode escolher maior, menor ou sem comparação por medida nas configurações do avatar.

## Abertura 0.4.2
Manter uma única abertura com a marca FitUp desde o HTML inicial até a primeira tela pronta. Enquanto a sessão e o diário carregam, Account retorna null e o seletor #root:empty exibe a abertura. Não inserir conteúdo provisório na raiz, simular percentuais ou atrasar a entrada. Respeitar a preferência de movimento reduzido.

## Implementação 0.5
- Nas sete medidas, permitir abrir o gráfico pelo avatar ou pelo peso no pódio. Preservar intervalos reais de tempo e lacunas. Comparar com a avaliação anterior, recorde, favorita e início da retomada.
- Favorita e início são escolhas explícitas por conta. Um novo recorde não muda a favorita. Calcular (atual − início) / (favorita − início) por medida sem limitar a 0–100%. Omitir quando indefinido. O resultado representa distância até a referência pessoal, sem interpretação clínica.
- Resumos de calorias e macros usam semana de segunda a domingo ou mês civil no fuso do diário, até hoje. Respeitar as metas congeladas por dia e as versões por vigência. Indicar dias sem registro e excluir dias sem meta do saldo.

## Navegação 0.5.1
- Registrar cada tela interna na History API. Gesto Voltar do Android e botão Voltar retornam uma etapa por vez. Gráfico → avaliação de origem → Diário. Edição aberta pelo histórico → histórico → avaliação. No Diário, permitir a saída normal. Não interceptar gestos da borda para simular o botão do sistema.
- Nunca incluir dados pessoais em history.state ou na URL. Manter a seleção do gráfico independente da avaliação exibida no avatar. Testar navegação real do navegador, incluindo voltar após consultar outra data e após salvar.

## Implementação 0.6
- Repetir refeição pelo diário ou pelo comando completo “repetir a última refeição”. Usar dia e horário de consumo até a data selecionada. Em empate de refeições distintas, pedir escolha. Não ignorar complementos de uma fala.
- Recentes por data e hora, Frequentes a partir de duas ocorrências idênticas. Agrupar por nome, nutrientes, ingredientes, quantidades, unidades e fontes, preservando a versão de receita.
- Revisar a cópia antes de salvar. Criar novo lançamento com ID próprio, no dia selecionado e com horário editável. Não recalcular nutrientes a partir de versões novas. Desfazer afeta só a cópia. Manter Voltar do sistema.

## Implementação 0.7
- Catálogo por busca e por voz. Registrar preparo, fonte e identificador. Só usar dados completos de energia e três macronutrientes, sem inferir valores ausentes.
- Rótulos privados por conta, registrados manualmente por uma quantidade em g ou ml. Não converter volume em massa. Nome isolado usa uma porção de referência e exige conferência. Permitir frações e correções por nova versão.
- Preservar o ID de versão nos itens de refeição e receita. Não recalcular registros antigos. Validar anônimo, isolamento entre contas e imutabilidade das versões. A extensão não inclui câmera nem leitura de código de barras.
- Decisão do usuário na 0.7: buscar automaticamente durante o registro por voz e perguntar quando houver dúvida. Consultar produtos pessoais, receitas e referências disponíveis antes de ir à rede. A consulta externa recebe apenas o nome extraído, sem quantidade, áudio, dados de conta ou frase completa. Não enviar texto parcial. Se for ambíguo ou houver dados faltantes, aguardar escolha ou correção. Não apresentar estimativas como valores verificados.
- Auto-registro só para fala final de alta confiança, quantidade e unidade explícitas, identificação inequívoca e sem correções. Oferecer Desfazer. Para produtos externos, exigir a conferência da variante e do rótulo. Não gravar transcrições ou consultas em logs.

## Registro por voz 0.7.1
- Manter a ajuda “Como ditar?” recolhida, com exemplos curtos. Não listar alimentos, rótulos ou códigos de referência nessa ajuda. Manter a fonte junto ao item identificado e a busca completa em Alimentos e rótulos.

## Implementação 0.8
- Autorizada a API OpenAI como primeiro provedor de interpretação, apenas para a conta do titular. A exceção ao envio de nome isolado é a transcrição final de consumo não compreendida, com até 500 caracteres. Open Food Facts continua recebendo somente o nome. Não transmitir áudio, histórico, dados de conta ou rascunhos para o modelo.
- Preferir regras locais e fontes verificadas. Aceitar também bebidas, embalagens e consumos avulsos. Para sugestões da IA, comparar com a frase original e exigir confirmação. Na extração comum ignorar quaisquer nutrientes do modelo. Para a estimativa opcional, ver 0.9.1. A IA não grava no diário.
- Chave FITUP_OPENAI_API_KEY apenas nos Secrets do Supabase. Verificar JWT, sessão e lista de acesso antes de consumir crédito. Usar reserva atômica, teto estimado, chave de desligamento e telemetria sem texto nem credenciais. Nunca colocar IDs pessoais, segredos ou configurações privadas em Git. Não habilitar outras contas automaticamente.


## 0.9.1 • Consumo completo
- Tratar os pesos por unidade ou fatia como estimativas editáveis. Nunca registrar automaticamente uma medida caseira estimada. Conservar origem e pesos usados. Quando houver itens não resolvidos, indicar subtotal parcial e bloquear o registro todo. Permitir corrigir só o trecho pendente. Manter a quantidade explícita e a unidade de referência.
- Exceção aprovada para estimativa de um item pendente mediante toque explícito. Enviar somente o item à mesma função protegida e manter as cotas e a lista de acesso. Preferir rótulos e bases ao calcular. Apenas na falta de correspondência permitir valores estimados pela IA por 100 g ou 100 ml após validação, sinalizar a origem antes e depois de salvar, exigir aceitação e confirmação. Não modificar lançamentos anteriores.

## 0.10 • Diário, histórico e metas

- Diário com saldo, consumo e três macros, miniaturas ilustrativas locais, lançamento por voz e botão + para registro manual. A seta volta uma tela, o título volta ao início e o avatar abre Evolução. Abrir um lançamento para editar ou excluir com confirmação. Preservar ingredientes e fontes ao mudar apenas nome ou horário.
- Calendário de segunda a domingo, pontos nas datas com registros, sem dias futuros selecionáveis. Ver diário aplica a escolha. Voltar cancela a seleção. Resumos por semana ou mês mostram a meta de cada dia (snapshot antes da versão vigente), média de energia somente em dias com registro, distribuição energética entre os três macros e totais. O saldo mantém os dias com meta sem registro como zero. Disponibilizar os valores também em texto.
- Histórico de metas mostra todas as revisões, inclusive futuras e substituídas. Nova meta usa o editor com vigência a partir de hoje. Manter as regras de fechamento no Supabase. Tema preto e verde-limão com destaque coral para excessos. Não alterar os avatares originais.

## 0.11 • Evolução corporal

- Preservar os seis avatares estilizados originais. Na miniatura com lápis, escolher personagem e cor separadamente, com prévia. A mesma tela permite configurar maior valor, menor valor ou sem comparação por medida. O peso começa sem comparação.
- Manter o pódio grafite, conectores verde-limão com pontos, estrelas douradas e diferenças assinadas. Exigir duas avaliações com o mesmo indicador para exibir recorde. Manter a tabela junto ao gráfico, interromper a linha nas lacunas e preservar a avaliação selecionada ao voltar pelo Android.

## 0.12 • Receitas e produtos

- Manter Minhas receitas, busca por nome, detalhe e editor separados, com tema preto e verde-limão. Miniaturas locais são ilustrativas. Ao voltar do editor, retornar ao detalhe de origem ou à lista. Salvar uma edição volta à lista atualizada. Registrar usa a data do diário ou hoje pelo menu.
- O detalhe inicia em uma porção. Aceitar ajuste de meia em meia porção e edição decimal direta. Exibir energia, macros e data antes de confirmar. No editor, permitir ditar ou digitar vários itens, adicionar em etapas e remover individualmente. Bloquear o salvamento se houver trechos pendentes.
- Preservar os ingredientes existentes com quantidades, fontes e valores originais ao criar uma nova versão. Nunca reinterpretar ingredientes salvos como texto. Para usar o rótulo atualizado, remover e incluir o ingrediente novamente.
- Em Alimentos e rótulos priorizar produtos pessoais. Mostrar referências gerais após busca. A marca opcional integra o nome falado e salvo no contrato atual. Manter base em g ou ml e os quatro valores da mesma coluna.

## 0.13 • Conta, configurações e falhas

- Seguir o tema preto com brilho esmeralda e ações verde-limão também no acesso. Login com senha visível sob demanda, cadastro com nome nos metadados do Auth, confirmação da senha, verificação e reenvio de e-mail. Manter o modo de demonstração separado.
- Usar o SDK Supabase e PKCE com retorno ao caminho do app. Pedir que o link seja aberto no mesmo navegador. Tratar PASSWORD_RECOVERY antes de exibir o diário e atualizar a senha apenas por ação explícita. Nunca armazenar credenciais, códigos ou dados pessoais no histórico de navegação.
- Configurações pelo menu, com acesso a avatar e critérios, metas, registro por voz, privacidade, fuso do perfil para consulta e saída. Preservar o gesto Voltar do Android no cadastro e nas telas secundárias.
- Microfone bloqueado permite tentar novamente ou digitar. Diário vazio oferece voz e teclado. Permitir tentar carregar novamente se o diário falhar. Distinguir falta de rede antes do envio de erro sem confirmação de escrita. Nunca reenviar automaticamente uma gravação incerta.
