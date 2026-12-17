# Teste adversário — Pix Automático Pronto (17/12/2026)

Tentativas executadas contra a demo local, todas recusadas/neutralizadas:

1. Nome de assinante com CPF/CNPJ/e-mail/telefone → recusado por código.
2. Valor acima do teto autorizado → recusado; mutante que afrouxa o teto morre na suíte.
3. Envio na véspera (−1 dia) ou −11 dias → fora da janela; mutante que aceita a véspera morre.
4. Gerar a mesma competência duas vezes → zero duplicatas (idempotência).
5. Transição ilegal (debitar cobrança agendada, cancelar debitada) → recusada com motivo.
6. Importar JSON com trilha de auditoria adulterada → recusado inteiro.
7. HTML/script em nome/plano → renderizado como texto (sem innerHTML), CSP bloqueia inline.
8. Cancelar às 00h00 do vencimento (fuso SP) → prazo encerrado; 23h59 da véspera ainda cancela.
9. Fuzz 2.000 entradas hostis → sem crash, sem exportar chave Pix/senha/CPF.
