# Design — pix-automatico-pronto

## Direção de arte

Verde-menta bancário claro (`#E9F7EF` fundo, `#0B6B4F` forte) + roxo-uva de destaque (`#6D28A8`), cartões de calendário como assinatura: a semana é uma fileira de folhinhas com topo colorido (uva = hoje), faixa da janela 2–10 dias em quatro etapas no hero. Tokens em `:root` de `src/styles.css`; tipografia do sistema (sem fonte externa, performance e privacidade).

## Semelhança (AUD-01)

Não é dashboard genérico nem paleta da casa: a metáfora é agenda/folhinha de calendário bancária, com faixa temporal própria do Pix Automático. Guarda em teste proíbe a paleta Armadaine e resíduo do modelo.

## UX (AUD-03)

Tarefa principal em uma tela: ver a semana, gerar competência, registrar status, copiar modelo. Estados carregando (skeleton da agenda com aria-busy, sem salto de layout), vazio com próxima ação e erro nomeados, demo rotulada, próxima ação em linguagem simples por cobrança. Responsivo 1440/820/390 sem rolagem horizontal (gate automatizado), foco visível uva, `prefers-reduced-motion` respeitado.

## Arsenal aplicado (AUD-08) — referência → decisão → evidência

- Calendário/agenda de cobranças → cartões de dia com envios/débitos/prazos → `agendaSemana` + screenshot 3 viewports.
- Linha do tempo regulatória → faixa −10/−2 dias → 23h59 → 0h–8h → 18h–21h → hero e página de regras.
- Carimbo de status → selos de autorização/status com cor semântica → grade de assinantes e tabela.

## Matriz de cobertura e cadeia de estudo (A107–A109, 17/12/2026)

| Superfície | Contemplado | Inserido agora |
|---|---|---|
| Código limpo | lint/format/type no CI, sem TODO órfão, sem monolito >800 | conferência A107 na mesma passada |
| Design/QA | identidade própria (verde-menta bancário + roxo-uva, cartões de calendário/folhinha), estados vazio/erro | carregando real, screenshot 1440/768/390 olhado, axe critical/serious = 0, console-zero, regressão visual com baseline no CI |
| Testes antecipatórios | suíte funcional/adversarial existente | metamórfico (datas, idempotência), golden (janela 2–10 dias) e combinatorial (mdCelula) em `tests/antecipatorios.test.js` |

Cadeia referência → decisão → evidência:
- Referência: arsenal §3/§6 (a11yproject — contraste AA/foco visível;
  shadcn/ui + Radix/Base UI — componentes próprios acessíveis;
  awesome-design-systems; @chase.h.ai — fugir do visual genérico de IA)
  e conhecimento-engenharia (métodos por superfície).
- Decisão: preservar funcionalidade e identidade do domínio, refinar
  só o reprovado pela prova visual/axe, sem camada cosmética parametrizada.
- Evidência: `scripts/qa-visual.mjs` no CI (job qa-visual), baseline
  `tests/visual/baseline-desktop.png`, screenshots dos 3 viewports
  olhados e suíte antecipatória verde.


## Arsenal 17/12 — referência → decisão → evidência

Varredura 345→374 (`aplicacao-arsenal-2026-12-17.md`): só referência
pertinente ao tipo entra; watchlist sem licença não é referência.

| Referência | Decisão neste projeto | Evidência |
|---|---|---|
| mocasus/unprompted (arquétipo nomeado + anti-slop) | arquétipo do domínio nomeado antes do acabamento; screenshot 3 viewports olhado reprova genérico | prova: QA visual/axe/console no CI + screenshots olhados (grupo7.md) |
| style-dictionary + terrazzo (token fonte única/DTCG) | tokens CSS custom properties como fonte única da identidade; nenhum hex solto de outra paleta | prova: QA visual/axe/console no CI + screenshots olhados (grupo7.md) |
| beautiful-web-type + brand-identity-skill | tipografia display própria do domínio com prova visual desktop/mobile | prova: QA visual/axe/console no CI + screenshots olhados (grupo7.md) |
| pyeventsourcing/eventsourcing | auditoria encadeada por hash = estado como evento auditável | prova: QA visual/axe/console no CI + screenshots olhados (grupo7.md) |
| tradingview/lightweight-charts | agenda/folhinha vence gráfico genérico; série densa N/A | prova: QA visual/axe/console no CI + screenshots olhados (grupo7.md) |
