# Segurança — Pix Automático Pronto

## Como reportar uma vulnerabilidade

Use o Private Vulnerability Reporting do GitHub (aba Security) ou o contato em `.well-known/security.txt`. Não abra issue pública com detalhe explorável.

## O que o projeto faz com dados

Nada sai do aparelho: sem servidor, sem telemetria, sem chave Pix/CPF/senha. Minimização imposta por código (nome com documento recusado, campos desconhecidos descartados) e provada por fuzz.

## Controles

CSP restritiva, frame-buster, console silencioso, axe/visual em 3 viewports, Semgrep + CodeQL, Trivy, Gitleaks `[extend]`, TruffleHog, SBOM CycloneDX, actions por SHA + actions.lock, Dependabot com cooldown, branch protection com checks obrigatórios, secret scanning + push protection. Ver THREAT-MODEL.md e docs/INCIDENT-RESPONSE.md.
