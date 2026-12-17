# Auditoria especializada — nascimento 2026-12-17 (AUD-01–09)

Vereditos do construtor único na passada de nascimento; reprovação corrige na mesma passada.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Menta bancário + uva, cartões de calendário, faixa da janela; guarda anti-paleta-armadaine/resíduo em teste; screenshots 3 viewports olhados |
| AUD-02 Layout visual | PASSA | Gate visual 1440/820/390 com baseline pixelmatch versionada (data congelada 2026-12-17): overflow 0, diff 0,000% local, screenshots desktop/celular olhados sem sobreposição/corte |
| AUD-03 UX/responsivo | PASSA | Fluxo agenda→gerar→registrar→modelo exercitado no console-check; demo rotulada; estados carregando (skeleton aria-busy no boot e na importação), vazio com próxima ação e erro por toast nomeados |
| AUD-04 Acessibilidade/performance | PASSA | axe sem violação séria/crítica nos 3 viewports; performance budget com ratchet medido |
| AUD-05 Front-end | PASSA | Sem innerHTML (guarda), UI < 800 linhas, console silencioso 0 mensagens |
| AUD-06 Back-end | PASSA | Superfície de dados auditada: validação de importação recusa trilha adulterada e documento (CPF/chave Pix/senha), teto de autorização recusado por código, idempotência por assinante+competência e auditoria encadeada por hash testados; sem servidor nesta demo, arquitetura cloud com contrato de idempotência/webhook em docs/architecture.md |
| AUD-07 Full-stack | N/A | Sem integração externa; contrato interno JSON versionado + trilha validada na importação |
| AUD-08 Arsenal/referências | PASSA | docs/DESIGN.md referência→decisão→evidência |
| AUD-09 Cético | PASSA | Teste adversário registrado; mutantes dirigidos 4/4 mortos; limites honestos no README/THREAT-MODEL |
