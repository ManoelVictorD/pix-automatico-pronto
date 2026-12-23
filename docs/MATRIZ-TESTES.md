# Matriz de testes — Pix Automático Pronto (A65)

Camadas enumeradas: evidência, N/A por superfície inexistente ou GAP nomeado. Nada de cobertura absoluta declarada.

| # | Camada | Evidência / N/A / GAP |
|---|---|---|
| 1 | Unidade | Vitest tests/pix.test.js — janela/datas-limite, fuso SP, teto, idempotência, estados, tarifa, auditoria, exportações |
| 2 | Componente | UI exercitada no console-check (agenda, comparador, modelo, regras) com Chromium real |
| 3 | Integração | Exportar/importar JSON ida e volta com trilha validada; CSV/Markdown do mesmo estado |
| 4 | Contrato/API | N/A — sem API/servidor; contrato interno JSON versionado validado na importação |
| 5 | Sistema | Build Vite + dist servido e aberto nos gates |
| 6 | E2E/UI | console-check fluxo principal completo, 0 mensagens |
| 7 | Acessibilidade | axe-core nos 3 viewports, zero violação séria/crítica (gate no CI) |
| 8 | Visual | Regressão visual pixelmatch com baselines versionadas (tests/visual-baselines/, data congelada) + screenshots olhados + overflow=0; artefato no CI |
| 9 | Performance | Performance budget medido +15% ratchet, falha no CI se estourar |
| 10 | Carga/estresse | N/A — sem servidor; limites locais de importação (500/5000) por validação |
| 11 | SAST | Semgrep ERROR + CodeQL security-extended, SARIF |
| 12 | DAST | ZAP baseline semanal contra o Pages, falha em HIGH |
| 13 | IAST | N/A — sem servidor/instrumentação; compensado por SAST+DAST+fuzz |
| 14 | SCA/dependências | npm audit high + Trivy + Dependabot cooldown + Socket Firewall + dependency review |
| 15 | Secret scanning | Gitleaks histórico completo (trava A51) + TruffleHog + push protection |
| 16 | Fuzz | scripts/fuzz.mjs 2.000 iterações seed fixo no CI |
| 17 | Pentest | Teste adversário registrado; pentest externo N/A sem superfície autenticada |
| 18 | Mutação | Mutação dirigida 4 mutantes, break 100%, workflow semanal |
| 19 | Property-based | Fuzz com invariantes (teto, minimização, sem crash) |
| 20 | Snapshot | Asserções de conteúdo CSV/Markdown/JSON; screenshot como evidência visual |
| 21 | Compatibilidade/responsivo | 3 viewports automatizados; Chromium real |
| 22 | Dispositivo | Viewports de celular e tablet em emulação no gate visual do CI, área de toque dos botões e cores forçadas provados em `tests/gap-fechamento.test.js` |
| 23 | Offline/PWA | Service worker só shell/assets; manifest instalável |
| 24 | Migração/dados | JSON versionado (versao:1) validado; sem banco |
| 25 | Backup/restore | Exportar/importar backup com trilha conferida |
| 26 | Caos | N/A — sem dependência externa em runtime |
| 27 | Observabilidade | Uptime horário + issue; sem telemetria de usuário |
| 28 | Aceitação | Critérios da dor em teste: janela, 23h59, débito/retry, tarifa, auditoria |
| 29 | Regressão | Suíte + fuzz + console/axe/visual a cada push |
| 30 | Smoke | Uptime confere 200 + bundle + CSP ao vivo |
| 31 | Exploratório | Teste adversário manual registrado |
| 32 | i18n | pt-BR único por desenho; moeda/data pt-BR testadas |
| 33 | Usabilidade | Próxima ação em linguagem simples provada para cada cobrança da demo em `tests/gap-fechamento.test.js`, com rótulos e aria na interface |
| 34 | LGPD | Minimização por código + fuzz; sem CPF/chave Pix/senha |
| 35 | Cobertura | Threshold lines 95/functions 95/branches 75/statements 90 no CI |
| 36 | Frescor de dados | Regras/tarifas fonte+data+validade 180d, workflow semanal |
| 37 | Idempotência | Chave por assinante+competência testada e com mutante |
| 38 | Fuso horário | America/Sao_Paulo provado com instante UTC em teste |
| 39 | Estados extremos | Dia 31 em fevereiro, virada de ano na janela, competência inválida, importação gigante |
| 40 | Supply chain | Actions SHA + actions.lock, SBOM, Scorecard, zizmor |
| 41 | Console | A39 zero mensagens no fluxo principal |

## Resolução ESP-14, 2026-12-23

Linhas GAP fechadas nesta passada: 2, com teste novo executando no CI (`tests/gap-fechamento.test.js`). GAPs abertos nesta data: nenhum.
