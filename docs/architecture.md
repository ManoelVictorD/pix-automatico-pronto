# Arquitetura — Pix Automático Pronto

## Hoje (demo publicada)

PWA estática no GitHub Pages: Vite + JS puro, núcleo puro em `src/lib/pix.js` (regras, janela, estados, tarifa, auditoria), UI em `src/main.js` só com `textContent`, estado em localStorage, service worker só shell. **Nenhum dinheiro se move e nenhuma credencial existe.**

## Cloud gratuita deployável (evolução documentada)

```text
[PWA] -> [API serverless gratuita] -> [Postgres gerenciado free tier]
              |                              |
              +-> [fila/cron: gerar competência, enviar na janela]
              +-> [PSP recebedor: autorização, cobrança, webhook débito/retry]
              +-> [WhatsApp API oficial: modelo aprovado + consentimento]
```

- API stateless com autenticação por empresa (multi-tenant), idempotência pela mesma chave `pixauto:<assinante>:<competência>` já usada na demo.
- Webhook do PSP assinado e reconciliado contra a máquina de estados; divergência vira alerta, nunca ajuste silencioso.
- Segredos só no cofre do provedor; trilha de auditoria vira tabela append-only com hash encadeado (mesmo desenho, hash criptográfico).
- Cron diário gera cobranças e dispara envios dentro da janela 2–10 dias; retry 18h–21h é do PSP, a API só acompanha.
- Custo zero no free tier até volume real; nenhum plano pago é pré-requisito do desenho.
