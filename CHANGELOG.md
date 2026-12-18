# Changelog

## [Não lançado]

### Adicionado
- Elevações ESP-01–21 aplicadas (2026-12-18): molde universal de especialistas, catálogo de boas práticas por disciplina, release fechada com SBOM/atestação, acessibilidade de teclado e transversal de repositório.

## Fechamento da quíntupla — 2026-12-17

- Trilha de auditoria com teto de 2.000 registros e checkpoint verificável (não cresce sem limite no armazenamento local).
- Falha ao guardar neste aparelho é visível (toast), nunca silenciosa.
- Typecheck real (tsc checkJs) no CI, axe-core atualizado e `docs/ESPECIALISTAS.md` ESP-01–21 (A110/F93).

## 1.0.2 — 2026-12-17

- Correções da auditoria quíntupla (passadas 3/4): importação recusa por inteiro cobrança acima do teto autorizado, fora da competência, sem assinante, ativa sem autorização ou com ID duplicado; CSV exportado neutraliza fórmula e Markdown escapa pipe; número fora da faixa é recusado, nunca truncado em silêncio; CPF/e-mail em contato/plano/PSP também é recusado; transição de status exige instante e respeita janela de envio, cancelamento 23h59 e horários de débito/retry; service worker com shell exato e network-first (cache v2).

## 1.0.1 — 2026-12-17

- Regressão visual pixelmatch com baselines versionadas (data congelada); estado carregando com skeleton aria-busy; AUD-06 registrado com evidência da superfície de dados.

## 1.0.0 — 2026-12-17

- Nascimento (lote GitHub 17/12/2026, row 3808): agenda semanal de cobranças Pix Automático sem mover dinheiro — assinantes com teto de autorização, janela de envio 2–10 dias, cancelamento 23h59 da véspera (America/Sao_Paulo), débito 0h–8h, retry 18h–21h, geração idempotente, comparador de tarifa (R$ 0,50–3,50, 05/12/2026), modelos WhatsApp, auditoria encadeada, exportações e PWA.
- Piso de nascimento completo: cobertura com threshold, mutação dirigida break 100% agendada, axe + visual 3 viewports, performance budget, frescor de regras/tarifas, guarda anti-innerHTML/monolito, console silencioso.
