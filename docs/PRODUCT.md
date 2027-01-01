# Produto • regras vigentes

O FitUp ajuda a registrar o consumo do dia no celular e a acompanhar a evolução pessoal. A pergunta principal é **“O que você consumiu?”**. Serve tanto para um prato completo quanto para uma bebida avulsa. O saldo é relativo à meta de ingestão definida pela pessoa. O produto não mede gasto de exercício nem prescreve dieta.

As regras abaixo descrevem o contrato vigente. Limites e propostas estão no [backlog](BACKLOG.md). Telas ilustrativas não estabelecem novas regras.

## Entrar e navegar

- A conta usa e-mail e senha. O cadastro pede nome, confirmação de senha e pelo menos oito caracteres. Há reenvio, recuperação e saída local. Cada conta vê apenas seus dados. A demonstração é temporária, não migra para a conta e não usa a IA nem a consulta externa de produtos.
- Após identificar a sessão, abrir diretamente a tela de voz. O saldo pode chegar depois. Nunca mostrar zero como substituto de dado pendente. A tela principal sempre inicia um consumo de hoje, mesmo após consultar o passado. No diário, usar a data selecionada e impedir lançamentos futuros.
- O menu permite chegar a configurações, evolução, receitas, produtos, metas, diário e registro manual. Configurações oferece avatar, metas, ajuda de voz, privacidade, consulta do fuso e saída. O livro e o saldo abrem o diário. O teclado não liga o microfone.
- Voltar cancela a escuta e percorre a pilha da sessão. Preservar a avaliação de origem ao sair do gráfico. Um formulário descartado perde alterações. Avançar não deve reabrir envio concluído.

## De uma frase a um registro

1. Capturar por toque em pt-BR ou aceitar texto. A fala parcial serve para exibir progresso. Só a fala final pode disparar interpretação externa ou gravação. Sem permissão, oferecer nova tentativa e teclado.
2. Interpretar números, quantidades, preparo e unidades conhecidas. Resolver receitas, rótulos e alimentos locais. Procurar referências adicionais quando necessário. O usuário não precisa consultar a lista para ditar. A busca por nome aceita formas sem acentos.
3. Diferenciar preparo, marca e variante. Não inferir que produto zero e convencional são equivalentes. Converter kg para g e litro para ml. Não converter volume em massa. Valores nutricionais ausentes, traços ou campos inaplicáveis não valem zero.
4. Calcular cada valor proporcionalmente à quantidade e à base da fonte. Somar sem arredondar valores intermediários. Guardar quantidade, unidade, origem, versão quando houver, energia e três macros. Exibir em português, kcal e g.
5. A gravação automática exige fala final com confiança informada de pelo menos 90%, identificação local precisa, quantidades e unidades explícitas e todos os itens prontos. Uma busca complementar precisa ter uma opção TACO exata para esse caminho. Texto, hipóteses, fontes externas, correções, pesos estimados e ajustes exigem revisão. A confirmação aguarda o diário da conta.
6. Quando houver dúvida, mostrar o trecho pendente e permitir corrigi-lo. Mesmo que a transcrição esteja ótima, **subtotal parcial nunca é uma refeição pronta**. Bloquear o conjunto enquanto faltar um item. Não descartar complementos. Preservar itens reconhecidos. Limite atual de 60 itens.
7. Com a lista resolvida, **Corrigir itens** aceita uma mudança por vez, por voz ou teclado. Exemplos incluem “tira o pão”, “acrescenta uma banana”, “na verdade foram três ovos” e “150 g de frango”. Vale também para repetições com itens. Para ingredientes internos de uma receita, use o fluxo de receitas. A correção não modifica a receita, o rótulo nem a origem da cópia.
8. A mudança usa as fontes locais e a tabela TACO, sem enviar o comando às funções externas. O navegador pode processar a fala. Escolher entre duplicatas. Comando desconhecido ou incompleto não gera novo total. Cancelar ou voltar descarta a mudança em curso. **Aplicar ao rascunho** permite outras correções. Só a confirmação final salva. Manter de 1 a 60 itens.
7. Após sucesso pela tela principal, mostrar recibo temporário por seis segundos. Desfazer também está no diário para o último lançamento elegível da sessão. Se a escrita ficar sem confirmação, conferir o diário atualizado antes de repetir. Não há fila offline.

### Cenários de referência

| Entrada de teste | Resultado esperado |
|---|---|
| “100 g de frango mais 200 g de arroz integral” | Mostrar ambos, o preparo assumido, as fontes e o total. Resolver ambiguidades antes de gravar. |
| “Dois ovos e duas fatias de mussarela com um pão francês” | Três itens. Referências aproximadas de 50 g por ovo, 20 g por fatia e 50 g por pão. Permitir correção e confirmar. Se algo faltar, bloquear inclusive os ovos. |
| “Uma latinha de cerveja Heineken de 269 ml zero” | Preservar 269 ml e a variante 0.0. Aceitar bebida isolada e revisar. |
| “Meia porção de meu café” | Usar metade de uma porção da receita salva, se existir. Pedir correção se faltar informação. |
| “Repetir a última refeição” | Oferecer cópia para revisão. Se houver opções distintas no mesmo minuto, pedir escolha. |

### Limites de dados e IA

- A fala pode ser processada pelo navegador. O FitUp não conserva áudio ou transcrição bruta como histórico. Nomes de itens e ingredientes confirmados integram o registro. Não incluir informações pessoais no ditado.
- O Open Food Facts recebe somente o nome extraído do produto. Na digitação, a consulta remota depende da ação correspondente. Confirmar rótulo e variante. A busca processa até seis consultas por rodada.
- A exceção autorizada é o envio da descrição final de consumo não compreendida, até 500 caracteres, à OpenAI via função protegida para o titular autorizado. No teclado, acionar explicitamente. A extração comum devolve itens e quantidades. Descartar nutrientes nessa modalidade.
- Para um único item pendente, o toque explícito em estimar permite enviar até 120 caracteres. Preferir fonte identificada. Se faltar correspondência, sinalizar valores aproximados por 100 g ou 100 ml, exigir aceitação e confirmação do registro. Manter indicação de estimativa após salvar. A IA não grava nem recebe o diário. Ver [operação e custos](ARCHITECTURE.md#integrações-e-custos).

## Diário, receitas e produtos

- Lançamentos manuais aceitam nome, horário, kcal e macros. Editar ou excluir inclusive em dias passados. Mudar só nome ou horário conserva itens e fontes. Alterar totais manualmente substitui a composição, com aviso. Na versão atual, a correção por voz de uma refeição já salva exige redizer a descrição completa.
- Recentes são ordenados pela data e hora de consumo até o dia selecionado. Frequentes exige pelo menos duas ocorrências iguais em nome, nutrientes, composição, fontes, versões, unidades e quantidades. A cópia tem ID novo, data de destino, horário editável e os valores originais. Desfazer a cópia não afeta o original.
- Em Receitas, criar um nome distinguível, informar rendimento em porções e ditar ou digitar ingredientes, inclusive por etapas. A lista permite remoção individual. Salvar inclui também itens resolvidos no campo. Para consumir, usar o nome ou o detalhe. Começar em uma porção, ajustar de meia em meia ou digitar uma fração decimal. Energia e macros são proporcionais ao total dividido pelo rendimento.
- Rótulos usam uma mesma coluna, base positiva em g ou ml e os quatro valores, inclusive zeros explícitos. Marca opcional compõe o nome. Nome isolado indica uma porção da base, com conferência. Nome e marca devem funcionar no ditado. Há restrições de conectivos em [B03](BACKLOG.md).
- Receita e rótulo são versionados por inserção. Para novos usos vale a última revisão pelo nome normalizado. Editar uma receita preserva ingredientes anteriores. Remover e reinserir para usar um novo rótulo. Nunca recalcular registros antigos com a versão nova.

## Metas e relatórios

**Saldo = meta de ingestão − consumo.** Positivo indica quanto resta. Negativo indica excedente. Antes da primeira vigência, mostrar ausência de meta. Não assumir uma meta de zero.

Cada alteração cria uma versão a partir de hoje ou de uma data futura no fuso do perfil. Vence a maior vigência aplicável, com desempate pela maior revisão. Uma troca hoje vale para o dia inteiro e preserva agendamentos posteriores. Depois do fechamento, prevalece a cópia diária congelada. Até materializá-la, resolver pela mesma vigência. Alterar refeições antigas muda consumo e saldo, nunca a meta. Com 2.000 kcal consumidas, uma meta de 2.100 deixa 100. Uma meta de 1.900 amanhã não altera esse saldo.

| Perfil editável | Proteínas | Carboidratos | Gorduras |
|---|---:|---:|---:|
| Manutenção | 20% | 50% | 30% |
| Emagrecimento | 25% | 45% | 30% |
| Hipertrofia | 25% | 50% | 25% |
| Resistência | 15% | 60% | 25% |

São exemplos de produto, não recomendações individuais. Em percentuais, exigir 100% e calcular gramas como kcal × fração ÷ fator (4, 4 e 9 respectivamente). Em gramas, permitir divergência com aviso. Conservar perfil, modo e valores. Referências de contexto do projeto incluem [Health Canada](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html) e [USDA](https://www.nal.usda.gov/programs/fnic).

Semana de segunda a domingo ou mês civil até hoje. Somar todo o consumo, calcular a média de energia dos dias com registro e o saldo dos dias com meta, incluindo os sem lançamento como consumo registrado zero. Mostrar histórico de revisões, inclusive futuras e substituídas.

## Evolução corporal

- Entrada manual, inclusive retroativa. Uma avaliação por conta e dia, com pelo menos uma medida. Editar ou excluir no histórico. Nota opcional para contexto, academia ou personal. Não combinar datas para completar uma avaliação.
- Peso em kg, abdômen na altura do umbigo, quadril, braços e coxas D/E em cm. A antiga cintura corresponde ao abdômen. Se ambas as colunas existirem, priorizar o valor de cintura e respeitar a coluna de origem ao editar. Não preencher lacunas.
- Abrir a mais recente, navegar por data e tocar numa medida para ver gráfico e tabela. Comparar com avaliação anterior, melhor marca em todo o histórico, favorita e início da retomada. Exigir duas datas com a medida para recorde. Empates contam. Recalcular após edição ou exclusão.
- Por padrão, maior valor para membros e menor para abdômen e quadril. Peso sem comparação. Configurar maior, menor ou desligado por medida. Diferença = medida exibida − referência. O sinal desfavorável depende do critério.
- Favorita e início são escolhas explícitas da conta. Retomada por medida = 100 × (atual − início) ÷ (favorita − início). Pode sair de 0–100%. Omitir se faltar dado, se o denominador for zero ou a avaliação anteceder o início. É distância para uma referência pessoal, sem interpretação clínica.
