# FitUp • protocolo obrigatório

Este repositório público é a fonte de continuidade entre chats. Trabalhe em português do Brasil, em releases pequenas e verificáveis. O titular usa Android e pode estar sem computador. Faça o trabalho remoto disponível, sem exigir execução local pelo titular.

## Ao iniciar

1. Leia este arquivo e [docs/CONTEXT.md](docs/CONTEXT.md), mesmo se a conversa vier de outra sessão.
2. Consulte os documentos relacionados no [mapa](README.md#documentação). Verifique instruções mais específicas nos diretórios envolvidos.
3. Confirme repositório, branch, SHA atual de `main`, diferenças locais, versão, histórico, Actions e última publicação. Confirme o ambiente e a infraestrutura pertinentes por leitura, sem acessar dados pessoais. Uma cópia antiga ou um resumo de conversa pode estar defasado. Preserve trabalho alheio.
4. Identifique em [ROADMAP](docs/ROADMAP.md) o escopo, o estado da decisão e as dependências. Cruze com [BACKLOG](docs/BACKLOG.md), código e testes. Uma sugestão, uma tela de protótipo ou um número de versão proposto não dão autorização. Uma decisão explícita mais recente do titular prevalece sobre orientação antiga. Documente a mudança. Em divergências, diferencie intenção, implementação e produção.
5. Planeje o menor incremento útil, com critérios observáveis, riscos, impacto em dados, custo e reversão. Apresente o plano breve antes de executar. Se faltar uma decisão material, peça só essa decisão e avance no que for independente.
6. Identifique os comportamentos que devem permanecer, os testes existentes e um caso de regressão para cada correção.

## Comandos de um novo chat

Todos começam pela leitura acima. Se o chat não conhecer o projeto, forneça o endereço do repositório.

| Comando | Resposta esperada |
|---|---|
| Continue o FitUp. | Retome trabalho aprovado pendente, conferindo o que já foi publicado. Sem tarefa aprovada, mostre o estado e planeje a primeira candidata. |
| Planeje a próxima release do FitUp. | Proponha objetivo, escopo e exclusões, dependências, riscos, testes, aceite, publicação e reversão. Somente planejamento. |
| Execute a próxima release do FitUp. | Se houver uma entrega aprovada e inequívoca, implemente, teste, documente e publique conforme a autorização. Se houver só candidatas, confirme o recorte antes de mudar o produto. Um pedido explícito com escopo definido já vale como decisão. |
| Mostre o roadmap do FitUp. | Separe entregue, compromisso, recomendação e ideia. Mostre bloqueios e critérios sem editar arquivos. |
| Revise a arquitetura do FitUp. | Confronte código, SQL, funções, ambiente verificável e ADRs. Reporte evidências, riscos, alternativas e prioridades. Não altere produção. |
| Faça uma análise de regressão do FitUp. | Compare com a última publicação boa, execute verificações isoladas e relate versão, passos, esperado, observado, gravidade e lacunas. Não corrija nem publique sem pedido. |

## Durante a implementação

- Respeite [produto](docs/PRODUCT.md), [arquitetura](docs/ARCHITECTURE.md) e [design](docs/DESIGN.md). Preserve a abertura direta, a voz, a edição histórica e o Voltar do sistema. Teste o que muda também em tela estreita.
- TypeScript estrito, componentes pequenos, lógica de domínio testável, versões travadas no lockfile. Evite complexidade, novas dependências sem necessidade e refatorações sem relação. Remova código morto comprovado. Registre decisões duráveis em [ADR](docs/adr/). Use o próximo número livre, motivo, decisão, consequências, estado e vínculo com a decisão substituída.
- Proteja registros anteriores e operações repetidas. Nunca grave um subtotal incompleto. Nunca envie nome de conta, áudio ou histórico ao modelo. Respeite os limites de envio e confirmação de [PRODUCT](docs/PRODUCT.md).
- Não publique segredos, dados pessoais, dumps, áudio, transcrições reais, prints privados ou identificadores de usuários em código, Git, logs, histórico de navegação, artefatos ou testes. Só exemplos sintéticos. Dados de autenticação pertencem ao SDK. Sem cache de respostas privadas em service worker.
- Projeto isolado. Não modificar RSVP, outras contas ou projetos. Não contratar serviço pago, ampliar acesso à IA, mudar de provedor ou elevar limites sem autorização. Não desativar confirmação global por causa de teste individual.
- Use SQL versionado e compatível com clientes anteriores. Não reescreva migrations aplicadas. Confira a [divergência de IDs](docs/ARCHITECTURE.md#migrations) antes de operar. Valide em banco descartável com duas identidades e anônimo, RLS, privilégios, integridade e reversão. Nunca use produção para testes destrutivos. Não usar service role no cliente.
- Diferencie leitura, alteração de código, publicação e alterações administrativas. Respeite a autorização da tarefa. Não force a branch nem sobrescreva divergências. Com conector, baseie a árvore no SHA lido, inclua somente arquivos pretendidos e atualize a referência com comparação de SHA e sem force.

## Ao finalizar cada release

1. Execute as verificações do [README](README.md#execução-e-testes), casos direcionados e inspeção visual pertinente. Relate testes simulados e lacunas físicas.
2. Valide o build de produção, a base relativa e os arquivos de `dist`. Não publique com testes falhando.
3. Confira versão em ambos os arquivos de pacote, plano de publicação e retorno. Para alterações só documentais não incremente a versão do app. Antes do envio, valide o diff, links, privacidade e impacto inesperado da varredura CSS.
4. Atualize no mesmo conjunto de mudanças os documentos afetados e referências visuais que mudaram. Evite copiar regras para vários arquivos.
5. Atualize [CHANGELOG](docs/CHANGELOG.md) com entrega, limitações e migrações. Não invente uma versão entregue.
6. Atualize [ROADMAP](docs/ROADMAP.md) e [BACKLOG](docs/BACKLOG.md). Mova itens concluídos, preserve pendências e diferencie proposta de aprovação.
7. Atualize obrigatoriamente [CONTEXT](docs/CONTEXT.md), curto, preferencialmente abaixo de 2.000 tokens. Não marque uma publicação como confirmada sem evidência.
8. Registre ADR quando uma decisão mudar limites técnicos, integrações, dados ou operação.
9. Valide CI/CD e publicação quando aplicável. Verifique o SHA do workflow, jobs e a versão servida pelo Pages. Um push em main só de documentação também reconstrói e publica o site. Se falhar, registre o estado real, corrija ou reverta com segurança. Informe entregas, resultados locais, CI, produção, limitações e próximos passos separadamente.
10. Faça uma leitura sem histórico. Outro agente deve conseguir localizar a próxima decisão, reproduzir o ambiente e validar a entrega sem pedir esta conversa.
