// Guarda de nascimento (piso A88/A89): anti-innerHTML dinâmico,
// anti-monolito de UI (>800 linhas) e identidade sem resíduo do modelo.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { envioNaJanela } from '../src/lib/pix.js';

function arquivos(dir) {
  const out = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) out.push(...arquivos(caminho));
    else if (/\.(js|mjs|html|css)$/.test(nome)) out.push(caminho);
  }
  return out;
}
describe('guarda — innerHTML seguro, monolito e identidade', () => {
  it('nenhum innerHTML/outerHTML/document.write em src', () => {
    for (const arquivo of arquivos(join(process.cwd(), 'src'))) {
      const codigo = readFileSync(arquivo, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      expect(codigo, arquivo).not.toMatch(/\.(innerHTML|outerHTML)\s*\+?=/);
      expect(codigo, arquivo).not.toMatch(/document\.write\s*\(/);
    }
  });
  it('nenhum arquivo de UI acima de 800 linhas', () => {
    for (const arquivo of arquivos(join(process.cwd(), 'src'))) {
      expect(readFileSync(arquivo, 'utf8').split('\n').length, arquivo).toBeLessThanOrEqual(800);
    }
  });
  it('identidade própria: sem paleta Armadaine e sem resíduo do modelo', () => {
    const tudo = [...arquivos(join(process.cwd(), 'src')), join(process.cwd(), 'index.html')]
      .map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const proibido of ['#0A1628', '#00D4B8', '#FFB020', 'agente-paga-' + 'conta', 'Agente Paga ' + 'Conta']) {
      expect(tudo.toLowerCase()).not.toContain(proibido.toLowerCase());
    }
  });
  it('mutante morto: véspera (−1 dia) nunca é janela de envio', () => {
    expect(envioNaJanela('2026-12-19', '2026-12-20')).toBe(false);
  });
});

describe('regressao CSP style-src e CLS (2026-12-19)', () => {
  // AUD-05: o bloco de elevacao de acessibilidade vivia em <style>
  // embutido e a CSP style-src 'self' bloqueava tudo, com erro no
  // console e o link de pular visivel no topo. As regras vivem em
  // src/styles.css. CLS local 0,211 no mobile: o rodape nascia visivel
  // com o skeleton curto e era empurrado; main reserva uma tela.
  it('nenhum bloco <style> embutido no HTML', () => {
    const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
    expect(html).not.toMatch(/<style[\s>]/);
  });
  it('skip-link e sr-only vivem na folha externa', () => {
    const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
    expect(css).toContain('.skip-link{position:absolute;left:-9999px');
    expect(css).toContain('.sr-only{position:absolute');
    expect(css).toMatch(/main\{[^}]*min-height:100svh/);
  });
});
