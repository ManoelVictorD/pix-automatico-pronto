/**
 * a11y-visual-check.mjs — gate de nascimento: axe (acessibilidade) +
 * regressão visual estrutural em 3 viewports (desktop, tablet, celular):
 * sem rolagem horizontal, hero/agenda visíveis, screenshot salvo para
 * conferência humana. Violação axe séria/crítica ou overflow = exit 1.
 * Uso: node scripts/a11y-visual-check.mjs <url> [pasta-screenshots]
 */
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const url = process.argv[2];
const pasta = process.argv[3] ?? '/tmp/pix-visual';
if (!url) { console.error('Uso: node scripts/a11y-visual-check.mjs <url> [pasta]'); process.exit(2); }
mkdirSync(pasta, { recursive: true });

function findChromium() {
  const candidates = [];
  if (process.env.CHROMIUM_EXECUTABLE) candidates.push(process.env.CHROMIUM_EXECUTABLE);
  const cache = join(homedir(), '.cache', 'ms-playwright');
  try {
    for (const entry of readdirSync(cache)) {
      if (entry.startsWith('chromium_headless_shell-')) candidates.push(join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
      if (entry.startsWith('chromium-')) candidates.push(join(cache, entry, 'chrome-linux', 'chrome'));
    }
  } catch { /* tenta sistema */ }
  candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium');
  return candidates.find((p) => p && existsSync(p)) ?? null;
}
const executablePath = findChromium();
if (!executablePath) { console.error('FALHOU: nenhum Chromium encontrado.'); process.exit(2); }
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const axeFonte = readFileSync(join(raiz, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');

const VIEWPORTS = [
  ['desktop', 1440, 1000],
  ['tablet', 820, 1180],
  ['celular', 390, 844],
];
let falhas = 0;
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
try {
  for (const [nome, largura, altura] of VIEWPORTS) {
    // bypassCSP só neste contexto de teste: a CSP de produção (script-src 'self')
    // bloqueia a injeção do axe — e deve continuar bloqueando para o usuário.
    const contexto = await browser.newContext({ viewport: { width: largura, height: altura }, bypassCSP: true });
    const page = await contexto.newPage();
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(1200);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const hero = await page.getByText('A semana de cobranças, na janela certa').count();
    const dias = await page.locator('.dia').count();
    await page.screenshot({ path: join(pasta, `${nome}.png`), fullPage: false });
    await page.addScriptTag({ content: axeFonte });
    const violacoes = await page.evaluate(async () => {
      const r = await window.axe.run(document, { resultTypes: ['violations'] });
      return r.violations
        .filter((v) => ['serious', 'critical'].includes(v.impact))
        .map((v) => `${v.id} (${v.impact}) x${v.nodes.length}`);
    });
    console.log(`${nome} ${largura}x${altura}: overflow=${overflow}px hero=${hero} dias-agenda=${dias} axe-serious/critical=${violacoes.length}${violacoes.length ? ` [${violacoes.join('; ')}]` : ''}`);
    if (overflow > 1 || hero === 0 || dias !== 7 || violacoes.length) falhas += 1;
    await contexto.close();
  }
} finally { await browser.close(); }
if (falhas) { console.error(`FALHOU: gate visual/axe reprovou em ${falhas} viewport(s). Screenshots em ${pasta}`); process.exit(1); }
console.log(`OK: axe sem violação séria/crítica e visual estrutural aprovado nos 3 viewports. Screenshots em ${pasta}`);
