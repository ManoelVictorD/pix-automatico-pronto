/**
 * console-check.mjs — verificação A39 (console totalmente silencioso).
 * Abre o build no Chromium headless (playwright-core, sem baixar
 * navegador), captura console/pageerror/requestfailed durante o
 * carregamento + fluxo principal (agenda, comparador, modelo WhatsApp,
 * regras) e falha se houver qualquer mensagem.
 * Uso: CHROMIUM_EXECUTABLE=/caminho node scripts/console-check.mjs <url>
 */
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2];
if (!url) { console.error('Uso: node scripts/console-check.mjs <url>'); process.exit(2); }

function findChromium() {
  const candidates = [];
  if (process.env.CHROMIUM_EXECUTABLE) candidates.push(process.env.CHROMIUM_EXECUTABLE);
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  const cache = join(homedir(), '.cache', 'ms-playwright');
  try {
    for (const entry of readdirSync(cache)) {
      if (entry.startsWith('chromium_headless_shell-')) candidates.push(join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
      if (entry.startsWith('chromium-')) candidates.push(join(cache, entry, 'chrome-linux', 'chrome'));
    }
  } catch { /* sem cache: tenta binários do sistema */ }
  candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  return candidates.find((p) => p && existsSync(p)) ?? null;
}
const executablePath = findChromium();
if (!executablePath) { console.error('FALHOU: nenhum Chromium encontrado (defina CHROMIUM_EXECUTABLE).'); process.exit(2); }

const findings = [];
let browser;
try {
  browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  page.on('console', (msg) => findings.push(`[console/${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (error) => findings.push(`[exception] ${error}`));
  page.on('requestfailed', (req) => findings.push(`[request] ${req.url()} (${req.failure()?.errorText ?? 'sem detalhe'})`));
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(2000);
  const hero = await page.getByText('A semana de cobranças, na janela certa').count();
  if (hero === 0) { console.error('FALHOU: app não montou (hero ausente).'); process.exitCode = 2; }
  else {
    const agenda = await page.getByText('Agenda da semana').count();
    const janela = await page.getByText('−10 a −2 dias').count();
    await page.getByRole('button', { name: 'Comparar tarifas' }).click();
    await page.waitForTimeout(500);
    const economia = await page.getByText(/Economia com a proposta/).count();
    await page.getByRole('button', { name: 'Modelo WhatsApp' }).first().click();
    await page.waitForTimeout(500);
    const modelo = await page.getByText('Modelo de mensagem WhatsApp').count();
    await page.getByRole('link', { name: 'Regras e fontes' }).first().click();
    await page.waitForTimeout(500);
    const regras = await page.getByText('Resolução BCB 597/2026').count();
    if (!agenda || !janela || !economia || !modelo || !regras) {
      console.error(`FALHOU: fluxo incompleto agenda=${agenda} janela=${janela} economia=${economia} modelo=${modelo} regras=${regras}`);
      process.exitCode = 2;
    }
  }
} catch (error) {
  console.error(`FALHOU: ${error.message}`);
  process.exitCode = process.exitCode ?? 1;
} finally { await browser?.close(); }
if (process.exitCode) process.exit(process.exitCode);
if (findings.length) {
  console.error(`FALHOU: ${findings.length} mensagem(ns) no console (A39 exige zero):`);
  for (const f of findings) console.error(`- ${f}`);
  process.exit(1);
}
console.log('OK: console totalmente silencioso — 0 mensagens (agenda, janela, comparador, modelo WhatsApp e regras conferidos).');
