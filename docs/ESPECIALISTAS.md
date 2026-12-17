# Especialistas por disciplina — pix-automatico-pronto (A110/F93)

Camada adicional aos 9 auditores AUD-01–09 e à auditoria mecânica/quíntupla:
nenhum substitui o outro, ambos crescem, nada diminui (Manoel, 17/12/2026 09:22).
Achado de especialista que vira critério geral entra também no auditor/detector
correspondente na mesma passada.

**Amarração:** vereditos conferidos sobre o HEAD base `10adb5a7ae1a22f6c7c14b7b625d38e10656fee9` mais as correções
do commit de fechamento da quíntupla de 17/12/2026 que introduz este arquivo.
**Evidência local desta passada:** 38 testes verdes, lint, typecheck checkJs e build limpos; screenshots 1440/768/390 olhados sem overflow e console zero
Referência (arsenal/skill da disciplina + baseline A1–A110) → decisão → evidência
em cada linha; departamento sem superfície é N/A justificado, nunca pulado.

| ID | Departamento | Veredito | Referência → decisão → evidência |
|---|---|---|---|
| ESP-01 | Produto/requisitos | PASSA | baseline/arsenal da disciplina → gestão de Pix Automático (não processa Pix): janela 2–10, cancelamento 23h59 SP, teto autorizado |
| ESP-02 | Arquitetura de software | PASSA | baseline/arsenal da disciplina → núcleo puro `src/lib/pix.js` + UI DOM textContent + PWA |
| ESP-03 | UX/UI/design system | PASSA | baseline/arsenal da disciplina → identidade própria, estados e toast com motivo de recusa (nada ajustado em silêncio) |
| ESP-04 | Front-end | PASSA | baseline/arsenal da disciplina → JS com typecheck checkJs, sem innerHTML, console zero |
| ESP-05 | Back-end/API | N/A | sem servidor/API/banco: superfície inexistente; o aplicável (validação local, contratos internos) está em ESP-02/11/14 |
| ESP-06 | Dados/BI | PASSA | baseline/arsenal da disciplina → regra/tarifa com fonte e frescor agendado; importação cruza teto/competência/assinante e recusa o backup inteiro |
| ESP-07 | Mobile | PASSA | baseline/arsenal da disciplina → PWA responsiva, SW shell network-first versionado |
| ESP-08 | Desktop | N/A | sem app desktop empacotado: superfície inexistente |
| ESP-09 | IoT/embarcado | N/A | sem firmware/hardware: superfície inexistente |
| ESP-10 | Cloud/DevOps/SRE | PASSA | baseline/arsenal da disciplina → Pages + CI completo; custo zero |
| ESP-11 | Segurança ofensiva | PASSA | baseline/arsenal da disciplina → cobrança R$ 9.999 com teto R$ 20, CSV formula, documento em campo vizinho e IDs duplicados recusados em regressão |
| ESP-12 | Segurança defensiva/AppSec | PASSA | baseline/arsenal da disciplina → CSP+frame-buster, neutralização de fórmula CSV/Markdown, canário A49 |
| ESP-13 | Privacidade/LGPD/governança IA | PASSA | baseline/arsenal da disciplina → sem CPF/chave Pix/telefone em nenhum campo (nome, plano, PSP, contato) |
| ESP-14 | QA/testes todas camadas | PASSA | baseline/arsenal da disciplina → fuzz, mutação dirigida, cobertura ratchet, transições com relógio testadas |
| ESP-15 | Performance | PASSA | baseline/arsenal da disciplina → budget e gate visual 3 viewports |
| ESP-16 | Acessibilidade | PASSA | baseline/arsenal da disciplina → axe e a11y-visual no CI |
| ESP-17 | Código limpo/higiene | PASSA | baseline/arsenal da disciplina → lint + typecheck checkJs reais; sem monolito |
| ESP-18 | Documentação/DX | PASSA | baseline/arsenal da disciplina → arquitetura, design, matriz, teste adversário, auditoria especializada |
| ESP-19 | Release/supply chain | PASSA | baseline/arsenal da disciplina → lock com integrity, SBOM, actions pinadas |
| ESP-20 | Observabilidade/incidente | PASSA | baseline/arsenal da disciplina → trilha local com teto e erro de persistência visível; sem telemetria externa |
| ESP-21 | Dados/ML/IA | N/A | sem modelo/ML/IA própria: superfície inexistente; governança de IA não se aplica a este produto |

Canário A49: presente em README.md e THREAT-MODEL.md, conferido por leitura
de arquivo; URL nunca acessada.

Evidência adicional 17/12: `scripts/qa-visual.mjs` no CI (axe 0 nos 3 viewports, console-zero, estados carregando/vazio/erro, baseline visual) e `tests/antecipatorios.test.js`.
