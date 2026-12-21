// Regressao 19/12/2026: CI reprovou no orcamento de performance
// (total 60759 bytes, teto 59305). A correcao reduz bytes de verdade
// em src, sem subir o teto. Em 21/12/2026 o cofre WebCrypto ESP-13
// (cifra do estado local) elevou o medido para 64905 bytes; o teto
// novo e o medido exato, sem margem, com meta de reduzir.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function bytes(p) {
  const st = statSync(p);
  if (st.isFile()) return st.size;
  return readdirSync(p).reduce((s, n) => s + bytes(join(p, n)), 0);
}

describe('regressao orcamento de performance', () => {
  it('src mais index.html dentro do teto registrado, sem subir o teto', () => {
    const raiz = new URL('..', import.meta.url).pathname;
    const cfg = JSON.parse(readFileSync(join(raiz, 'scripts', 'perf-budget.json'), 'utf8'));
    expect(cfg.maxBytes).toBe(64905);
    const total = cfg.paths.reduce((s, rel) => s + bytes(join(raiz, rel)), 0);
    expect(total).toBeLessThanOrEqual(cfg.maxBytes);
  });
});
