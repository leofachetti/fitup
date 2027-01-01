# Backlog aberto

A ordem de entrega sugerida fica no [roadmap](ROADMAP.md). Nenhum item abaixo autoriza implementação automática. Risco não equivale a incidente confirmado.

| ID | Estado e impacto | Evidência e ação de fechamento |
|---|---|---|
| B01 | Divergência verificada, alta antes de operar o banco | Sete versões diferentes no histórico remoto. [Mapa](ARCHITECTURE.md#migrations). Comparar DDL e privilégios, testar em cópia isolada, documentar conciliação sem repetir SQL. Nenhuma perda observada. |
| B02 | Validação pendente | Playwright simula fala e serviços. Verificar Chrome Android e PWA com microfone real, rede lenta, troca de dia, retorno, abertura imediata, leitor de tela e e-mail PKCE. Não declarar teste físico por emulação. |
| B03 | Limitação funcional reproduzível | O protótipo usa “Aveia com banana”. validName em food.ts rejeita conectivos como “com”, “mais” e “e” usados para separar itens. Hoje usar “Mingau de aveia”. Testar correspondência de nome completo e combinações sem engolir outros alimentos antes de liberar. |
| B04 | Oportunidade de UX | Ajuste individual e correção de pendências existem. Ditado complementar, edição incremental por fala e desfazer falado ainda não são uma conversa geral. Ver proposta 0.14. |
| B05 | Ideia | Recentes, frequentes e comando de repetir já existem. Avaliar apelidos e refeições recorrentes sem decidir silenciosamente entre versões. |
| B06 | Ideia | Rendimento atual em porções. Avaliar peso final em gramas e exceções em uma porção, como “sem banana” ou “com um ovo extra”, sem alterar receita original. |
| B07 | Protótipo | Perguntas de saldo, como “quanto falta de proteína?”, e desambiguação em etapas. A RPC inicial atual retorna energia, sem macros. |
| B08 | Condição para expansão | Verificar SMTP, URLs de retorno, licenças das fontes, custos de IA, atribuição e limites de chamadas. A restrição por instância de product-search não é uma cota global. Não abrir a lista de IA por padrão. |
| B09 | Dívida de desempenho | loadDiary carrega todas as coleções ao primeiro detalhe, em páginas de 500. Medir antes de fragmentar. Avaliar atualização entre dispositivos e carga de preferências. |
| B10 | Dívida visual | Base clara residual em style.css e estilos por fluxo. Revisar estados de carregamento secundário e erro, foco, textos grandes e contraste. Consolidar tokens só se reduzir inconsistência. |
| B11 | Limitação de busca | Termos longos, com números, marcas, unidades domésticas e preparos podem não resolver. Ampliar com fontes verificáveis e testes de omissão, sem mandar a frase ao buscador. |
| B12 | Ideias sem prioridade | Avaliações e notas por voz, peitoral, panturrilhas, gordura percentual e medidas personalizadas. Preservar as sete séries e as lacunas se aprovadas. |

## Tratamento de regressões

Casos relatados no passado com correção implementada incluem redirecionamento local na configuração do e-mail, Voltar saindo de fluxos internos, exibição de subtotal que parecia consumo completo, catálogo extenso na ajuda, foco das kcal, medidas duplicadas e splash. Conferir novamente se o ambiente ou fluxo mudar. O redirecionamento real e SMTP dependem de configuração externa. Não há evidência nesta revisão de incidente de produção aberto que impeça o uso.

## Fora do escopo vigente

- Importador de planilha descartado pelo titular. Usar entrada manual. Sem série de cintura separada. Não retomar nome antigo, folha, tema claro como padrão, avatar realista, setas nas coxas ou splash bloqueante.
- Fotos corporais, coroa, animação de troféu, leitura de código de barras, reconhecimento por imagem, água, Health Connect, sugestões automáticas e outros provedores pagos exigem nova decisão. Não são promessas.
- Aplicativo Android nativo não foi escolhido. Não há compromisso de sincronização offline. Não armazenar dados privados para simular esse recurso.

Para novo defeito, registrar ID, versão, estado, evidência sanitizada, reprodução, esperado, observado, impacto, teste de regressão e dependências. Ao resolver, mover o resultado para o changelog.
