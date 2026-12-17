// Testes antecipatórios (A109, 17/12/2026): metamórfico, golden e
// combinatorial sobre a agenda do Pix Automático.
import { describe, expect, it } from 'vitest';
import {
  diffDias, envioNaJanela, estadoDemo, gerarCobrancas, janelaEnvio,
  mdCelula, somarDias,
} from '../src/lib/pix.js';

describe('antecipatórios — metamórfico', () => {
  it('somar e subtrair dias é identidade', () => {
    for (const dias of [1, 7, 30, 365]) {
      expect(diffDias('2026-12-17', somarDias('2026-12-17', dias))).toBe(dias);
    }
  });
  it('gerar cobranças duas vezes não duplica (idempotência)', () => {
    const demo = estadoDemo('2026-12-17');
    const primeiras = gerarCobrancas(demo.assinantes, '2026-12', []);
    const segundas = gerarCobrancas(demo.assinantes, '2026-12', primeiras);
    expect(segundas.length).toBe(0);
  });
});

describe('antecipatórios — golden + combinatorial', () => {
  it('golden: janela de envio é 2 a 10 dias antes do vencimento', () => {
    const janela = janelaEnvio('2026-12-20');
    expect(envioNaJanela(janela.inicio, '2026-12-20')).toBe(true);
    expect(envioNaJanela('2026-12-20', '2026-12-20')).toBe(false);
  });
  it('combinatorial: mdCelula neutraliza pipe, barra e quebra', () => {
    for (const valor of ['A|B', 'A\\|B', 'C:\\pasta', 'linha1\nlinha2']) {
      const celula = mdCelula(valor);
      expect(celula).not.toContain('\n');
      expect(celula.replace(/\\\\/g, '').replace(/\\\|/g, '')).not.toContain('|');
    }
  });
});
