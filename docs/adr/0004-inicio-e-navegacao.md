# 0004 • Entrada direta e histórico do navegador

**Estado** — vigente desde a 0.13.1, substitui a abertura da 0.4.2.

**Motivo.** A tela de voz requer apenas resumo do dia e avatar. Aguardar todas as coleções antes de permitir falar prejudica o fluxo principal. No Android, sair do app ao voltar de um detalhe também interrompia o uso.

**Decisão.** Após resolver a sessão, iniciar diretamente na voz. Usar home_summary com privilégios do chamador. Adiar o histórico até sair de início e menu. Receber fala e digitação durante a carga detalhada e adiar a confirmação. Usar History API para telas internas com estado opaco e origem preservada.

**Consequências.** Separar pendente, erro, zero e ausência de meta. Rejeitar resultados obsoletos. Manter versões e rascunho ao completar a leitura. O custo da primeira abertura de detalhe permanece. Não reintroduzir tela de marca bloqueante para esconder latência. Ver [testes](../../tests/startup.spec.ts).
