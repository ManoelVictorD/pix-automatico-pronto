# Runbook de operação: pix-automatico-pronto

Procedimento derivado do README, dos workflows em `.github/workflows/`
e de `docs/SLO.md` e `docs/ROLLBACK.md` deste repositório. Nada aqui
foi inventado: sem endpoint, contato ou etapa que o repositório não
tenha. A URL do canário de segurança nunca é acessada nem citada
neste roteiro.

## Escopo

Agenda de cobranças recorrentes Pix Automático para PMEs, gestão sem mover dinheiro: não guarda chave Pix, CPF, senha nem telefone completo, não debita e não envia WhatsApp. A demonstração fica em https://manoelvictord.github.io/pix-automatico-pronto/ e os dados ficam só no aparelho, com PWA offline.

## Subida local

```bash
npm ci
npm run dev
npm run test:coverage
npm run build && npm run preview
```

## Publicação

Push na branch principal dispara `ci.yml`, `canary-trava.yml`, `mutacao.yml`, `scorecard.yml`, `secret-scan.yml` e `zap.yml`. O workflow `pages.yml` publica a demonstração, `frescor-dados.yml` vigia a validade das regras e `release.yml` cuida das releases.
Não publique com CI vermelho.

## Saúde e verificação

Confira `uptime.yml`, a demonstração abrindo com console limpo, a janela de envio de 2 a 10 dias e o prazo de cancelamento até 23h59 da véspera no fuso America/Sao_Paulo, e a trilha de auditoria verificando sem quebra de hash.
O `docs/SLO.md` pede demonstração e serviço disponíveis e íntegros,
com orçamento de erro mensal de 1% das verificações de uptime.
Falha de uptime só fecha com recuperação verificada, nunca por
silêncio.

## Incidente

- Cobrança duplicada ou fora da janela: reproduza com a mesma competência e confira a chave de idempotência por assinante e competência antes de mexer na geração.
- Regra ou tarifa vencida: atualize fonte, data e validade em `src/lib/pix.js` e registre no `CHANGELOG.md`; o frescor é vigiado por workflow semanal.
- Roteiro geral em `docs/INCIDENT-RESPONSE.md`.
- Registre o observado, o commit em produção e o horário antes de
  corrigir. Correção entra pelo fluxo normal, com CI verde, nunca por
  edição direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md`.

## Rollback

- Identifique a última release ou tag boa em GitHub Releases.
- Restaure o artefato dela: no Pages, redeploy do commit da tag; no
  serviço, a imagem ou o binário da release, sem tocar dado do
  usuário, conforme `docs/ROLLBACK.md`.
- Verifique depois: demonstração abrindo, console limpo e suíte
  verde no commit restaurado.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.
- Exercite este roteiro a cada release maior, como pede
  `docs/ROLLBACK.md`.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona do repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não há plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo fora de `SUPPORT.md` e `docs/SLO.md`.
