# 0001 • Web móvel e Supabase

**Estado** — vigente, reconstruída da implantação e do contrato original.

**Motivo.** O titular opera pelo celular, sem depender de máquina local. O código pode ser público. Os registros pessoais devem ficar isolados. A infraestrutura inicial deveria caber nos planos gratuitos.

**Decisão.** PWA React no Pages, com publicação testada por Actions e backend dedicado Supabase em São Paulo. Auth por e-mail, PKCE e autorização por RLS. Projetos familiares são independentes. A marca e o repositório mudaram para FitUp ainda em prévia. O projeto interno nutri-diario foi preservado para manter dados e integrações.

**Consequências.** Sem APK ou servidor Node mantido pelo usuário. O cliente é público e não pode custodiar segredos. Migrações e funções têm implantação separada. O subdiretório /fitup/ faz parte do contrato de assets e links. A instalação não garante operação offline. Custos de IA são uma exceção explícita e controlada, ver [0003](0003-voz-e-ia.md).
