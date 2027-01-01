# Roadmap

**0.14.0 implementada.** Nenhuma próxima release aprovada. A ordem abaixo é uma recomendação para decisão do titular. Consulte [entregas](CHANGELOG.md) e [itens abertos](BACKLOG.md).

## Antes de ampliar o escopo

- Conferir a abertura, o reconhecimento real, a volta do Android e a recuperação por e-mail em aparelho físico (B02). O teste automatizado continua obrigatório.
- Antes de qualquer alteração de banco, resolver o risco B01. Não é pré-requisito para uma mudança exclusivamente local na interface.
- Antes de liberar cadastro amplo ou novos consumidores de IA, resolver B08. Não há autorização para essa expansão.

## 0.14 • correção do rascunho implementada

O titular aprovou inclusão, remoção e ajuste de quantidade por voz e teclado apenas no primeiro nível da revisão. A prévia local pede escolha em caso de duplicata, bloqueia mudanças incompletas e exige confirmação separada. Cobre cópias com composição. Ingredientes internos, conversa geral e novas consultas externas ficaram de fora. Ver [produto](PRODUCT.md), [cálculos](../src/draft.test.ts) e [fluxos de aceite](../tests/draft.spec.ts). B02 continua pendente.

## Depois, em ordem sugerida e sem versão reservada

| Possibilidade | Depende de | Critério para considerar pronta |
|---|---|---|
| Reconhecer rotina por nome (B05) | Definição de alias, colisões e versão usada | Distinguir receita atual de cópia histórica, oferecer escolha e não duplicar. |
| Rendimento por peso e variação só desta vez (B06) | Definir peso final e vínculo de versão | Fração, porção e gramas coerentes, sem inferir que massa crua é peso pronto. |
| Consultar saldo por voz (B07) | Separar consulta de registro, avaliar fonte de macros | Responder pelo dia correto sem criar ingestão e sem aumentar a consulta inicial sem justificativa. |
| Carregar detalhes por módulo (B09) | Medição em rede móvel e volume representativo | Reduzir leituras comprovadamente, preservar resumo inicial e evitar dados cruzados ou desatualizados. |

Não assumir que a próxima versão cobrirá todas essas linhas. Ao aprovar uma, registrar decisão, teste de aceite e exclusões antes da implementação.
