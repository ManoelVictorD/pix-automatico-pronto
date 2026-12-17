# Resposta a incidente — Pix Automático Pronto

## 1. Quem age

Mantenedor (Manoel Victor Duarte). Sem servidor em produção, incidente provável é supply chain, Pages ou vazamento em commit.

## 2. Conter (ordem)

1. Revogar/rotacionar qualquer credencial suspeita antes de investigar.
2. Desabilitar Pages/workflow afetado se o conteúdo publicado estiver adulterado.
3. Reverter para o último HEAD verde conhecido via API (nunca reescrever histórico sem análise de causa).
4. Se houver dado de usuário envolvido (hoje não há servidor), avaliar notificação ANPD/titulares.

## 3. Prazos

Contenção imediata ao detectar; comunicação inicial em até 24h; post-mortem em até 7 dias.

## 4. Comunicar

README/SECURITY com fato, impacto e correção — sem especulação. Canary A49 disparado é tratado como sinal de acesso indevido ao tripwire, não como prova de invasão.

## 5. Registrar (post-mortem)

Causa raiz, linha do tempo, controle novo que impede repetição (baseline/checklist atualizados na mesma passada).
