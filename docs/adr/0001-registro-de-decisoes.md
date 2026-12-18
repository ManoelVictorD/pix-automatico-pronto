# ADR 0001 — Registro de decisões de arquitetura

Status: aceito (2026-12-18, elevação ESP-02).

## Contexto
Pix Automático Pronto: gestão de recorrência sem mover dinheiro — autorização única com valor máximo, agenda de envio na janela de 2 a 10 dias, cancelamento até 23h59 da véspera, débito 0h–8h, nova tentativa 18h–21h, comparador de tarifa do recebedor, modelos de WhatsApp e auditoria encadeada. evolui com auditorias recorrentes de especialistas
(ESP-01–21). Decisão relevante sem registro vira retrabalho e regressão.

## Decisão
Toda decisão estrutural (fronteira de módulo, dependência, formato de
dado, controle de segurança, superfície pública) ganha um ADR numerado
nesta pasta, com contexto, decisão, alternativas e consequência.
Núcleo de regra de negócio fica puro e testável; borda (UI, rede, disco)
depende do núcleo, nunca o contrário (fitness conferida nos testes).

## Consequência
Histórico auditável; revisão de arquitetura compara código × ADR.
