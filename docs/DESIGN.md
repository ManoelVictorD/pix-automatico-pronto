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
