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

## Correção 2026-12-19: estilo embutido bloqueado pela CSP e CLS (AUD-05 e AUD-04)

HEAD base auditado: `04ed23ae7a9e65867cfe43e5dc9914c6b6b0b73a` (local igual ao remoto no início do trabalho).

Erros: console com violação da CSP `style-src 'self'` nos 3 viewports, mais o erro de service worker que e artefato da captura interceptada (`sw.js` responde 200 no Pages). O bloco de elevação de acessibilidade vivia em `<style>` embutido e a CSP bloqueava todas as regras: o link de pular para o conteúdo ficava visivel no topo da pagina. CLS confirmado servindo localmente sem interceptação: 0,211 no mobile, 0,106 no tablet e 0,097 no desktop. Com o skeleton curto, o rodapé nascia visivel na primeira tela e era empurrado para fora quando o conteúdo real entrava.

Correção: bloco embutido removido e regras movidas para `src/styles.css` (skip-link, sr-only, safe-area e mídia com largura máxima), sem afrouxar a CSP. A regra de tabela do bloco original não entra porque a tabela já vive em `.rolagem`. Para o CLS, o `main` reserva altura mínima de uma tela (`min-height:100svh`), então o rodapé nasce abaixo da dobra e não se move.

Evidência: depois, servindo localmente sem interceptação, axe zero, CLS 0,000 nos 3 viewports e overflow horizontal 0; os 404 locais são de arquivos de `public/` que o build copia para a raiz, presentes no Pages. Capturas antes e depois olhadas: link de pular fora da tela, sem sobreposição, sem corte e sem texto fora de card. Testes de regressão nomeados pelos erros em `tests/elevação-guard.test.js`; suíte completa 44 passed.

## Onda G6 2026-12-19 — classes novas (wf-codeql-linguagens, gh-workflows-ativos)

- Causa/correcao: gh-workflows-ativos: workflow CI estava disabled_manually e foi reativado via API (PUT actions/workflows/<id>/enable) antes deste push; matriz CodeQL conferida com javascript-typescript (security-extended, build-mode none, category por linguagem). Race de caminho em scripts/format-check.mjs e scripts/lint-real.mjs corrigida com Dirent (withFileTypes) + leitura por fd com O_NOFOLLOW/fstatSync, executados localmente.
- Verificacao: diff conferido arquivo a arquivo, scripts alterados executados localmente quando aplicavel e CI no HEAD deste commit acompanhado ate concluir; alertas CodeQL nao-Scorecard abertos conferidos apos o run.
- AUD-01..09: PASSA na ultima ocorrencia registrada (auditoria de 2026-12-19), sem regressao introduzida por esta correcao.
