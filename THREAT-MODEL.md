# Threat model — Pix Automático Pronto

## 1. O que é / superfície

SaaS demonstrável 100% local (Vite + JS puro + localStorage) de gestão de recorrência Pix Automático **sem mover dinheiro**: sem servidor, sem PSP, sem credencial, sem envio de WhatsApp. Superfícies: página estática no GitHub Pages, importação de JSON, exportações, supply chain (npm/Actions). Arquitetura cloud futura em docs/architecture.md — quando existir servidor, este documento é refeito antes do deploy.

## 2. Ativos e minimização (LGPD)

Ativo é a organização da recorrência (assinantes por apelido, valores, datas, status), nunca dado bancário: CPF/CNPJ/e-mail/telefone no nome são recusados, chave Pix/senha são descartadas na normalização, nada sai do aparelho. Trilha de auditoria encadeada por hash protege a integridade do histórico (cobrança indevida, espírito da Resolução BCB 597/2026).

## 3. Ameaças e controles

| Ameaça | Controle |
|---|---|
| XSS via nome/importação | Só `textContent`/`createElement` (guarda anti-innerHTML em teste), CSP `script-src 'self'`, fuzz |
| Cobrança acima do teto autorizado | Recusa por código na normalização + teste + mutante dirigido |
| Envio fora da janela 2–10 dias | Janela calculada e imposta; data fora é corrigida/recusada; datas-limite testadas |
| Duplicidade de cobrança (clique duplo/retry) | Chave de idempotência por assinante+competência; geração repetida não duplica |
| Adulteração do histórico | Auditoria encadeada por hash; importação recusa trilha quebrada |
| Fuso errado no prazo 23h59 | America/Sao_Paulo via Intl, provado em teste com instante UTC |
| Segredo vazado no repo | Gitleaks `[extend]` histórico completo + TruffleHog + push protection + pre-commit |
| Dependência/Actions comprometida | SHA pinning + actions.lock, Dependabot cooldown 7d, npm audit, Trivy, Socket Firewall, dependency review, SBOM |
| Clickjacking | Frame-buster (Pages não permite header; sem `frame-ancestors` em meta) |
| Site fora do ar sem ninguém saber | Uptime horário com issue de alerta; ZAP semanal (falha em HIGH) |

## 4. Cobertura por catálogo (A57–A64)

- A57/A58 (catálogos de ameaça e IA): superfícies enumeradas acima; sem IA em runtime — N/A justificado por superfície inexistente.
- A59 (abuso de regra de negócio): teto, janela, idempotência e máquina de estados testados com datas-limite e mutantes.
- A60 (privacidade): minimização imposta por código e fuzz; sem telemetria.
- A61 (supply chain): controles da tabela; scorecard semanal.
- A62 (resiliência): PWA offline só shell; estado local exportável/importável validado.
- A63 (observabilidade): uptime + issue; console silencioso A39 no CI.
- A64 (resposta): docs/INCIDENT-RESPONSE.md com contenção, prazos e post-mortem.

## 5. Limites honestos

Hash da trilha é FNV-1a (evidência local, não assinatura criptográfica). Sem servidor, não há autenticação nem multi-tenant — quem tem o aparelho tem os dados locais. Tarifa/regras têm data-base 05/12/2026 e validade vigiada; confira o contrato do PSP antes de decidir.

- **Canary token (A49) plantado em 17/12/2026:** https://viz2yvten9ctytgud4pu3amg8.canarytokens.com/ — tripwire de detecção (web bug, memo conforme o repositório); se alguém acessar, o alerta chega ao e-mail do mantenedor. Nunca acessada por nós; a trava `canary-trava` confere a presença aqui e no README sem acessar a URL.
