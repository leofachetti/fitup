# Roadmap

**Base publicada 0.13.1.** A rodada atual organiza o repositório. Não há próxima funcionalidade aprovada, prazo ou orçamento adicional. A ordem abaixo é uma recomendação para decisão do titular. Consulte [entregas](CHANGELOG.md) e [itens abertos](BACKLOG.md).

## Antes de ampliar o escopo

- Conferir a abertura, o reconhecimento real, a volta do Android e a recuperação por e-mail em aparelho físico (B02). O teste automatizado continua obrigatório.
- Antes de qualquer alteração de banco, resolver o risco B01. Não é pré-requisito para uma mudança exclusivamente local na interface.
- Antes de liberar cadastro amplo ou novos consumidores de IA, resolver B08. Não há autorização para essa expansão.

## Candidata 0.14 • corrigir o ditado sem repetir tudo

**Problema.** A revisão atual resolve pendências e quantidades. Para mudar a composição por voz ainda pode ser preciso redizer a descrição completa. Começar pelo rascunho aberto limita risco, preserva versões e permite testar sem enviar histórico à IA.

**Recorte recomendado para aprovação.** Na revisão, aceitar um comando adicional para incluir, remover ou trocar a quantidade de um item identificado. Combinar regras locais com a resolução já existente. Manter edição por texto. Nenhuma escrita até confirmação. Definir antes se alterações valem só para itens de primeiro nível. Recomenda-se deixar ingredientes internos de uma receita para etapa posterior.

**Dependências.** B04. Ler Voice.tsx, food.ts, ResolveItem.tsx, Breakdown.tsx, repeat.ts e os testes de voz e abertura. Verificar as fontes, os limites de privacidade e a pilha de navegação. Sem nova dependência paga prevista. Avaliar design de revisão antes de alterar a hierarquia da tela.

**Critérios propostos**

1. Na revisão de ovos, queijo e pão, “tira o pão” mantém ovos e queijo com as mesmas fontes. “Acrescenta uma banana” indica o peso estimado. “Na verdade foram três ovos” muda só os ovos.
2. Um nome ambíguo pede escolha. Um trecho desconhecido mantém o rascunho e bloqueia o total. Cancelar a correção restaura a composição anterior.
3. Confirmar uma vez cria um único lançamento. Desfazer não apaga o original de uma repetição. Uma correção temporária não muda receita nem rótulo salvo.
4. Voz e teclado preservam rascunho durante a carga, sem autoenvio de correções. Nenhum dado novo é enviado à rede. Testar duplicatas, falas parciais, permissão negada, retorno e dia histórico.
5. Cobrir cálculo e transições com testes unitários e de navegador. Rodar o [protocolo](../AGENTS.md). Reversão prevista pelo frontend se o escopo ficar local.

## Depois, em ordem sugerida e sem versão reservada

| Possibilidade | Depende de | Critério para considerar pronta |
|---|---|---|
| Reconhecer rotina por nome (B05) | Definição de alias, colisões e versão usada | Distinguir receita atual de cópia histórica, oferecer escolha e não duplicar. |
| Rendimento por peso e variação só desta vez (B06) | Definir peso final e vínculo de versão | Fração, porção e gramas coerentes, sem inferir que massa crua é peso pronto. |
| Consultar saldo por voz (B07) | Separar consulta de registro, avaliar fonte de macros | Responder pelo dia correto sem criar ingestão e sem aumentar a consulta inicial sem justificativa. |
| Carregar detalhes por módulo (B09) | Medição em rede móvel e volume representativo | Reduzir leituras comprovadamente, preservar resumo inicial e evitar dados cruzados ou desatualizados. |

Não assumir que a próxima versão cobrirá todas essas linhas. Ao aprovar uma, registrar decisão, teste de aceite e exclusões antes da implementação.
