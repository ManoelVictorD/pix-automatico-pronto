# Pix Automático Pronto

**Agenda de cobranças recorrentes Pix Automático para PMEs — gestão sem mover dinheiro.**
Demo: https://manoelvictord.github.io/pix-automatico-pronto/

## Captura de tela

![Captura de tela da interface do projeto](tests/visual-baselines/desktop.png)

## A dor

O Pix Automático substitui boleto e cartão na recorrência (academia, escola, clínica, condomínio, assinatura), mas a operação tem regras que punem descuido: autorização única com **valor máximo**, cobrança enviada de **2 a 10 dias antes** do vencimento, cancelamento de um débito até **23h59 da véspera**, débito na madrugada (**0h–8h**), nova tentativa **18h–21h** e tarifa do recebedor que varia de **R$ 0,50 a R$ 3,50** por débito (levantamento de 05/12/2026). Quem controla isso em planilha perde janela, cobra acima do teto ou paga tarifa cara sem perceber. A Resolução BCB 597/2026 ainda exige monitoramento de cobrança indevida — trilha de auditoria deixa de ser luxo.

## O que faz

- **Assinantes e autorização**: plano, valor, teto autorizado (valor acima do teto é recusado por código), dia de vencimento, PSP e tarifa.
- **Agenda da semana**: cartões de calendário com envios, débitos 0h–8h, prazos de cancelamento 23h59 e a faixa da janela 2–10 dias.
- **Geração idempotente** das cobranças da competência (só autorizados; gerar de novo não duplica — chave `pixauto:<assinante>:<competência>`).
- **Máquina de estados** agendada → enviada → debitada / retry → falhou / cancelada, com próxima ação calculada para hoje.
- **Comparador de tarifa** do recebedor (mensal/anual, alerta fora da faixa R$ 0,50–3,50).
- **Modelos de WhatsApp** antes/depois/falha prontos para copiar — sem credencial da API oficial, nada é enviado automaticamente.
- **Auditoria encadeada por hash**: cada ação liga no hash da anterior; adulteração quebra a verificação (e a importação recusa trilha adulterada).
- Exportação CSV, relatório Markdown e backup JSON validado. PWA offline, dados só no aparelho.

## Honestidade — o que NÃO faz

Não processa Pix de verdade: não guarda chave Pix, CPF, senha nem telefone completo, não debita, não liquida e não envia WhatsApp. Autorização, débito e liquidação acontecem no banco/PSP. A arquitetura cloud gratuita e o ponto exato onde o PSP entraria estão em [docs/architecture.md](docs/architecture.md).

## LGPD — minimização por desenho

Nome com CPF/CNPJ/e-mail/telefone é recusado por código; campos desconhecidos (chave Pix, senha) são descartados na normalização e nunca exportados. Fuzz de 2.000 iterações prova a invariante no CI.

## Como rodar

```bash
npm ci
npm run dev        # desenvolvimento (127.0.0.1)
npm run test:coverage
npm run build && npm run preview
```

## Fontes e limites

Regras e faixa de tarifa: levantamento de 05/12/2026 registrado em `src/lib/pix.js` (`REGRAS.fonteData`), com frescor vigiado por workflow semanal (validade 180 dias). Resolução BCB 597/2026 (monitoramento de cobrança indevida) orienta a trilha de auditoria. Fuso de referência: America/Sao_Paulo, provado em teste (02:30Z = 23:30 da véspera em São Paulo).

## Segurança

CSP restritiva, frame-buster, console silencioso (A39), axe + visual em 3 viewports, SAST (Semgrep/CodeQL), Trivy, Gitleaks com `[extend]`, TruffleHog, SBOM, actions pinadas por SHA com `actions.lock`, Dependabot com cooldown, branch protection. Detalhes em [THREAT-MODEL.md](THREAT-MODEL.md), [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md) e [SECURITY.md](SECURITY.md).

- **Canary token (A49) plantado em 17/12/2026:** https://viz2yvten9ctytgud4pu3amg8.canarytokens.com/ — tripwire de detecção (web bug, memo conforme o repositório); se alguém acessar, o alerta chega ao e-mail do mantenedor. Nunca acessada por nós; a trava `canary-trava` confere a presença aqui e no THREAT-MODEL sem acessar a URL.

## Roadmap

Contas multi-empresa, integração com PSP recebedor (webhook de débito/retry), envio WhatsApp pela API oficial com consentimento, conciliação automática. Nada disso entra sem credencial e contrato do mantenedor — a demo nunca finge processar dinheiro.

## Licença

MIT — ver [LICENSE](LICENSE).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
