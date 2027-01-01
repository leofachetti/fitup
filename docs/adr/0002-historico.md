# 0002 • Histórico por vigência e cópias de consumo

**Estado** — vigente.

**Motivo.** Alterar a meta na próxima semana, corrigir um rótulo ou ajustar uma receita não deve reescrever o que ocorreu antes. O usuário precisa poder corrigir refeições antigas.

**Decisão.** Usar data civil do perfil e revisões de meta por inserção, sem retroatividade. Congelar a versão diária com job idempotente, mesmo sem acesso ao app. Enquanto não materializada, resolver por vigência e revisão. Manter nutrientes e composição no lançamento, com versão das fontes pessoais. Repetir cria nova identidade.

**Consequências.** O custo de armazenamento cresce, mas a leitura histórica é reproduzível. Corrigir consumo altera o saldo daquele dia. A avaliação corporal segue regra distinta, pois editar uma avaliação recalcula as melhores marcas. Uma série de abdômen representa também a antiga cintura. Não copiar medidas entre datas. Ver [contrato](../PRODUCT.md).
