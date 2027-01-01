# Identidade visual e UX

O FitUp é uma interface de voz. A referência vigente é a galeria escura de 36 telas, com duas decisões posteriores que prevalecem sobre as imagens. Manter os seis avatares ilustrados originais e entrar sem splash. O [contrato de produto](PRODUCT.md) resolve diferenças de conteúdo e comportamento.

## Referências públicas

As imagens a seguir ficam em docs, fora do site distribuído. A galeria pública combina recortes do protótipo aprovado com capturas reais da versão 0.13.1 em demonstração, com valores artificiais. Não reproduzir números, rostos, dados de conta ou informações de saúde de anexos privados. Não usar capturas como componentes.

| Telas da galeria | Referência | Como interpretar |
|---|---|---|
| 01, 09, 32 | [Início, menu, configurações](visual/inicio.jpg) | Implementação atual com avatar ilustrado. |
| 02–04 | [Escuta, identificação e registro](visual/voz.jpg) | Protótipo. Sucesso aparece como recibo temporário na tela principal. |
| 05–08 | [Escolha, quantidade e revisão](visual/duvidas.jpg) | Protótipo. A conversa por etapas e a consulta de proteína são ideias, sem compromisso de entrega. |
| 10–13 | [Diário, detalhe, entrada e calendário](visual/diario.jpg) | Protótipo. Preservar os atalhos reais do diário. |
| 14–16 | [Resumo, meta e vigências](visual/metas.jpg) | Protótipo. Valem as regras atuais dos três macros e da vigência. |
| 17–24 | [Avatares e critérios](visual/corpo.jpg) e [recordes, histórico e gráfico](visual/historico.jpg) | Implementação atual. Substitui as figuras realistas e as medidas ilustrativas antigas. O formulário usa os campos de Progress.tsx. |
| 25–28 | [Receitas, ingredientes, porções e rótulo](visual/receitas.jpg) | Protótipo. Ajustar textos à validação real de nomes. |
| 29–31 | [Acesso e verificação](visual/conta.jpg) | Protótipo. O logo distribuído é o de public. |
| 33–36 | [Microfone, rede, vazio e excesso](visual/estados.jpg) | Protótipo. Não repetir gravação incerta. |

Os cabeçalhos com retratos foram omitidos dos recortes. Não há dependência do PDF privado. As imagens antigas [abertura](abertura.png) e [evolução clara](evolucao.png) são **históricas**. A primeira saiu na 0.13.1 e a segunda foi substituída pelo tema escuro.

### Abertura e menu em produção

![Tela de voz, menu e configurações da demonstração](visual/inicio.jpg)

### Correção do rascunho na 0.14

[Prévia em 360 px](visual/correcao.png) com dados sintéticos. A janela mantém a revisão em segundo plano. A ação verde aplica a mudança ao rascunho. A confirmação de consumo continua na tela anterior.

### Progresso e escolha de avatar

![Avatares estilizados, conectores e comparação de recordes em demonstração](visual/corpo.jpg)

## Linguagem visual

- **Marca.** FitUp com U maiúsculo. Bíceps e seta ascendente da alternativa visual EvoluiFit. [SVG](../public/icon.svg), [192](../public/fitup-192.png), [512](../public/fitup-512.png) e [manifesto](../public/manifest.webmanifest). Não restaurar folha, nome Diário ou paleta creme como padrão.
- **Cores.** Fundo #000, brilho inferior esmeralda #003424, superfícies #151617, texto principal #fafafa e apoio em cinza claro. Ação, foco e saldo positivo em verde-limão #c1fc15. Coral #ff907d para excesso, tons coral para diferenças desfavoráveis, dourado #ffd357 para recorde. Esses valores são referências dos CSS atuais, sem pressupor que exista um tema centralizado.
- **Composição.** Coluna móvel com largura máxima de 32rem, respiro lateral, altura dinâmica e área segura. Tipografia system-ui. Campos legíveis, foco visível, alvos de toque amplos, botões arredondados, ícones com rótulos acessíveis. Não depender só de cor ou de animação. Português brasileiro, vírgula decimal, dd/mm/aaaa e hora de 24 h.
- **Padrões no código.** [style.css](../src/style.css) contém base e legados. Conferir estilos por fluxo em [voz](../src/voice.css), [diário](../src/diary.css), [metas](../src/goal.css), [evolução](../src/progress.css), [receitas](../src/kitchen.css) e [acesso](../src/access.css). Reutilizar os componentes correspondentes. Miniaturas de [meals.webp](../public/meals.webp) são ilustrativas, sem função nutricional.

## Interação

1. Início com menu, título e avatar no alto, onda e pergunta central, saldo tocável, teclado, microfone destacado e livro ao alcance do polegar. Diário e evolução são secundários. Não restaurar cinco abas, splash ou bloqueio pela carga completa.
2. Diferenciar ouvindo, identificando, pendência, revisão, confirmado e falha. Mostrar fala parcial, ação de cancelar e saída por texto. Ajuda “Como ditar?” recolhida, sem listão de códigos. Mostrar fonte junto ao item. Diferenciar “sem dado”, “carregando” e zero.
3. Em metas, realçar as kcal no cartão, placeholder discreto, foco no contorno arredondado inteiro, sem retângulo interno. Três macros editáveis abaixo. Saldo com unidade e texto “restantes” ou “acima”. Calendário começa na segunda, com registro indicado nas datas. Gráficos têm alternativa textual.
4. A navegação interna usa o histórico real. Botão e gesto Voltar andam uma etapa. O título do diário volta ao início. Cancelar o calendário não troca o dia. Não interceptar a borda do Android.

## Avatar e medidas

| Personagem | Preto | Azul | Verde |
|---|---|---|---|
| Masculino | [0](../public/atleta-0.webp) | [1](../public/atleta-1.webp) | [2](../public/atleta-2.webp) |
| Feminino | [3](../public/atleta-3.webp) | [4](../public/atleta-4.webp) | [5](../public/atleta-5.webp) |

Não substituir por fotos, figuras realistas ou novos desenhos. Miniatura do próprio personagem com lápis no topo abre as escolhas de personagem, cor e critérios. Roupa não muda os dados.

- Esquerda do observador com braço D, abdômen e coxa D. Direita com braço E, quadril e coxa E. Linha com saída horizontal, curva suave e ponto circular verde com borda branca. Nunca ponta de seta. Coxas logo abaixo do short, acima dos joelhos, em ambas as silhuetas.
- Peso e ícone de balança integrados ao pódio grafite, sem placa adicional. Nota editável abaixo, histórico, recordes e nova avaliação. Estrela, contorno dourado e selo para recorde. Braço abaixo do máximo e abdômen acima do mínimo são ambos desfavoráveis. Manter sinal e unidade.
- Revisar a 320 e 360 px, nomes longos, sem dados, medidas parciais, empate, todas as cores, sem rolagem horizontal. Verificar teclado virtual, foco, movimento reduzido, leitor de tela e Voltar. Registrar o que exigiu Android físico.
