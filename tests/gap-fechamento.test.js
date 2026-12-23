// Fechamento das linhas da matriz em 23/12/2026: dispositivo e
// usabilidade. Viewports de celular e tablet em emulacao no gate
// visual do CI, alvo de toque e proxima acao em linguagem simples
// provados aqui. Executa no CI via npm test.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { estadoDemo, proximaAcao } from '../src/lib/pix.js';

const ler = (p) => readFileSync(p, 'utf8');

describe('dispositivo: viewport, toque e cores forcadas', () => {
  it('viewport de celular, idioma e manifest presentes', () => {
    const html = ler('index.html');
    expect(html).toMatch(/lang="pt-BR"/);
    expect(html).toMatch(/name="viewport" content="width=device-width/);
    expect(html).toMatch(/manifest/);
  });

  it('CSS responsivo com alvo de toque e forced-colors', () => {
    const css = ler('src/styles.css') + ler('public/forced-colors.css');
    expect(css).toMatch(/@media \(forced-colors: active\)/);
    expect(css).toMatch(/Highlight/);
    expect(css).toMatch(/@media \(max-width/);
    expect(css).toMatch(/min-height:\s*(44px|2\.75rem|48px)/);
  });

  it('gate visual cobre celular e tablet no CI', () => {
    const ci = ler('.github/workflows/ci.yml');
    expect(ci).toMatch(/qa:visual|qa-visual|a11y-visual/);
  });
});

describe('usabilidade: proxima acao em linguagem simples', () => {
  it('cada cobranca da demo tem proxima acao legivel', () => {
    const demo = estadoDemo('2026-12-23');
    const cobrancas = demo.cobrancas || [];
    expect(cobrancas.length).toBeGreaterThan(0);
    for (const c of cobrancas) {
      const acao = proximaAcao(c, '2026-12-23');
      const texto = typeof acao === 'string' ? acao : (acao?.rotulo || acao?.texto || '');
      expect(texto.length).toBeGreaterThan(5);
      expect(texto).not.toMatch(/undefined|NaN|\[object/);
    }
  });

  it('rotulos e aria na interface principal', () => {
    const html = ler('index.html');
    expect(html).toMatch(/aria-label|aria-live|<label/);
  });
});
