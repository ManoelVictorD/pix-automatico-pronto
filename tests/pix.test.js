import { describe, expect, it } from 'vitest';
import {
  REGRAS, agendaSemana, comparadorTarifa, custoTarifa, diffDias, ehData,
  estadoDemo, exportarCSV, exportarEstado, faseDoDia, formatarBRL,
  formatarData, gerarCobrancas, hashElo, janelaEnvio, mensagemWhatsApp,
  normalizarAssinante, normalizarCobranca, partesSP, podeCancelar,
  prazoCancelamento, proximaAcao, registrarAuditoria, relatorioMarkdown,
  resumo, somarDias, transicionar, validarImportacao, vencimentoDaCompetencia,
  verificarAuditoria, envioNaJanela,
} from '../src/lib/pix.js';

const assinante = (extra = {}) => normalizarAssinante({
  nome: 'Academia Viva', plano: 'Mensalidade', valor: 119.9, valorMaximo: 150,
  diaVencimento: 20, autorizacao: 'autorizado', psp: 'PSP A', tarifa: 1.2, ...extra,
});

describe('janela de envio 2–10 dias (datas-limite)', () => {
  it('vencimento 20/12: janela de 10/12 a 18/12', () => {
    expect(janelaEnvio('2026-12-20')).toEqual({ inicio: '2026-12-10', fim: '2026-12-18', vencimento: '2026-12-20' });
  });
  it('limites inclusivos: −10 e −2 entram; −11 e −1 ficam fora', () => {
    expect(envioNaJanela('2026-12-10', '2026-12-20')).toBe(true);
    expect(envioNaJanela('2026-12-18', '2026-12-20')).toBe(true);
    expect(envioNaJanela('2026-12-09', '2026-12-20')).toBe(false);
    expect(envioNaJanela('2026-12-19', '2026-12-20')).toBe(false);
    expect(envioNaJanela('2026-12-20', '2026-12-20')).toBe(false);
  });
  it('janela atravessa virada de mês e de ano', () => {
    expect(janelaEnvio('2027-01-05').inicio).toBe('2026-12-26');
    expect(janelaEnvio('2026-03-02').inicio).toBe('2026-02-20');
  });
  it('data inválida não vira janela', () => {
    expect(janelaEnvio('2026-02-30')).toBeNull();
    expect(ehData('2026-02-29')).toBe(false);
    expect(ehData('2028-02-29')).toBe(true);
    expect(envioNaJanela('lixo', '2026-12-20')).toBe(false);
  });
});

describe('cancelamento até 23h59 da véspera, fuso America/Sao_Paulo', () => {
  it('prazo é a véspera às 23h59', () => {
    expect(prazoCancelamento('2026-12-20')).toEqual({ data: '2026-12-19', hora: '23:59', fuso: 'America/Sao_Paulo' });
  });
  it('02:30Z ainda é 23:30 da véspera em São Paulo (UTC−3)', () => {
    expect(partesSP('2026-12-20T02:30:00Z')).toEqual({ data: '2026-12-19', hora: 23, minuto: 30 });
    expect(podeCancelar('2026-12-20T02:30:00Z', '2026-12-20')).toBe(true);
  });
  it('23h59 SP cancela; 00h00 do vencimento não cancela mais', () => {
    expect(podeCancelar('2026-12-20T02:59:00Z', '2026-12-20')).toBe(true);
    expect(podeCancelar('2026-12-20T03:00:00Z', '2026-12-20')).toBe(false);
    expect(podeCancelar('2026-12-18T15:00:00Z', '2026-12-20')).toBe(true);
    expect(podeCancelar('lixo', '2026-12-20')).toBe(false);
  });
  it('fases do dia: débito 0h–8h, retry 18h a 21h', () => {
    expect(faseDoDia(0)).toBe('debito');
    expect(faseDoDia(7)).toBe('debito');
    expect(faseDoDia(8)).toBe('fora');
    expect(faseDoDia(18)).toBe('retry');
    expect(faseDoDia(20)).toBe('retry');
    expect(faseDoDia(21)).toBe('fora');
    expect(faseDoDia(24)).toBe('invalida');
  });
});

describe('assinante e autorização com teto', () => {
  it('valor acima do máximo autorizado é recusado', () => {
    expect(assinante({ valor: 151 })).toBeNull();
    expect(assinante({ valor: 150 })).not.toBeNull();
  });
  it('nome com CPF, CNPJ ou e-mail é recusado (minimização LGPD)', () => {
    expect(assinante({ nome: '123.456.789-09' })).toBeNull();
    expect(assinante({ nome: '12.345.678/0001-90' })).toBeNull();
    expect(assinante({ nome: 'alguem@exemplo.com' })).toBeNull();
    expect(assinante({ nome: '11987654321' })).toBeNull();
  });
  it('campos desconhecidos (chave Pix, senha) são descartados', () => {
    const a = assinante({ chavePix: 'segredo', senha: 'x', cpf: '123' });
    expect(Object.keys(a)).not.toContain('chavePix');
    expect(JSON.stringify(a)).not.toContain('segredo');
  });
  it('dia 31 em fevereiro cai no último dia do mês', () => {
    expect(vencimentoDaCompetencia('2026-02', 31)).toBe('2026-02-28');
    expect(vencimentoDaCompetencia('2028-02', 31)).toBe('2028-02-29');
    expect(vencimentoDaCompetencia('2026-13', 10)).toBeNull();
  });
});

describe('geração idempotente e máquina de estados', () => {
  it('gera só para autorizados, envio no início da janela', () => {
    const lista = [assinante(), assinante({ nome: 'Pendente SA', autorizacao: 'pendente' })];
    const novas = gerarCobrancas(lista, '2026-12', []);
    expect(novas).toHaveLength(1);
    expect(novas[0].vencimento).toBe('2026-12-20');
    expect(novas[0].dataEnvio).toBe('2026-12-10');
    expect(novas[0].chave).toBe('pixauto:academia-viva:2026-12');
  });
  it('gerar de novo não duplica (idempotência)', () => {
    const lista = [assinante()];
    const primeira = gerarCobrancas(lista, '2026-12', []);
    expect(gerarCobrancas(lista, '2026-12', primeira)).toHaveLength(0);
    expect(gerarCobrancas(lista, '2027-01', primeira)).toHaveLength(1);
  });
  it('transições válidas e inválidas (com instante dentro das janelas)', () => {
    const [c] = gerarCobrancas([assinante()], '2026-12', []);
    expect(transicionar(c, 'debitar', '2026-12-20T05:00:00-03:00').ok).toBe(false);
    const enviada = transicionar(c, 'enviar', '2026-12-15T10:00:00-03:00').cobranca;
    const retry = transicionar(enviada, 'falhar', '2026-12-20T09:00:00-03:00').cobranca;
    expect(retry.status).toBe('retry');
    expect(retry.tentativas).toBe(1);
    expect(transicionar(retry, 'debitar', '2026-12-20T19:00:00-03:00').cobranca.status).toBe('debitada');
    expect(transicionar(retry, 'falhar', '2026-12-20T21:30:00-03:00').cobranca.status).toBe('falhou');
    expect(transicionar({ ...c, status: 'debitada' }, 'cancelar', '2026-12-15T10:00:00-03:00').ok).toBe(false);
  });
  it('cobrança com envio fora da janela é corrigida para o início da janela', () => {
    const c = normalizarCobranca({ assinanteId: 'x', competencia: '2026-12', valor: 10, vencimento: '2026-12-20', dataEnvio: '2026-12-19' });
    expect(c.dataEnvio).toBe('2026-12-10');
  });
});

describe('próxima ação e agenda semanal', () => {
  const [base] = gerarCobrancas([assinante()], '2026-12', []);
  it('antes da janela aguarda; dentro envia hoje; depois janela perdida', () => {
    expect(proximaAcao(base, '2026-12-09').codigo).toBe('aguardar-janela');
    expect(proximaAcao(base, '2026-12-10').codigo).toBe('enviar-hoje');
    expect(proximaAcao(base, '2026-12-18').codigo).toBe('enviar-hoje');
    expect(proximaAcao(base, '2026-12-19').codigo).toBe('janela-perdida');
  });
  it('enviada: aguarda débito, débito hoje, vencida', () => {
    const enviada = { ...base, status: 'enviada' };
    expect(proximaAcao(enviada, '2026-12-19').codigo).toBe('aguardar-debito');
    expect(proximaAcao(enviada, '2026-12-20').codigo).toBe('debito-hoje');
    expect(proximaAcao(enviada, '2026-12-21').codigo).toBe('vencida');
    expect(proximaAcao({ ...base, status: 'retry' }, '2026-12-20').rotulo).toContain('18h a 21h');
  });
  it('agenda tem 7 dias com envios, débitos e prazos no dia certo', () => {
    const enviada = { ...base, status: 'enviada' };
    const semana = agendaSemana([base, enviada], '2026-12-14');
    expect(semana).toHaveLength(7);
    expect(semana[0].naJanela).toHaveLength(1);
    expect(semana.find((d) => d.data === '2026-12-19').prazosCancelamento).toHaveLength(1);
    expect(semana.find((d) => d.data === '2026-12-20').debitos).toHaveLength(1);
    expect(agendaSemana([], 'lixo')).toEqual([]);
  });
});

describe('tarifa do recebedor e comparador', () => {
  it('custo mensal/anual exato', () => {
    expect(custoTarifa(2.9, 300)).toEqual({ mensal: 870, anual: 10440 });
    expect(custoTarifa(0.5, 0)).toEqual({ mensal: 0, anual: 0 });
  });
  it('economia da proposta e faixa levantada', () => {
    const r = comparadorTarifa(2.9, 0.8, 300);
    expect(r.maisBarata).toBe('B');
    expect(r.economiaMensal).toBe(630);
    expect(r.economiaAnual).toBe(7560);
    expect(r.foraDaFaixa).toBe(false);
    expect(comparadorTarifa(0.1, 0.8, 10).foraDaFaixa).toBe(true);
    expect(comparadorTarifa(1, 1, 10).maisBarata).toBe('empate');
    expect(REGRAS.tarifaMin).toBe(0.5);
    expect(REGRAS.tarifaMax).toBe(3.5);
  });
});

describe('modelos WhatsApp e auditoria encadeada', () => {
  const [c] = gerarCobrancas([assinante()], '2026-12', []);
  it('antes avisa teto e prazo de cancelamento; depois confirma; falha anuncia retry', () => {
    expect(mensagemWhatsApp('antes', assinante(), c)).toContain('23h59');
    expect(mensagemWhatsApp('antes', assinante(), c)).toContain('valor máximo autorizado');
    expect(mensagemWhatsApp('depois', assinante(), c)).toContain('confirmado');
    expect(mensagemWhatsApp('falha', assinante(), c)).toContain('18h e 21h');
    expect(mensagemWhatsApp('outro', assinante(), c)).toBe('');
  });
  it('trilha íntegra verifica; adulteração quebra', () => {
    let trilha = registrarAuditoria([], 'a', 'um', '2026-12-17T09:00:00-03:00');
    trilha = registrarAuditoria(trilha, 'b', 'dois', '2026-12-17T09:01:00-03:00');
    expect(verificarAuditoria(trilha)).toBe(true);
    const adulterada = trilha.map((e, i) => (i === 0 ? { ...e, detalhe: 'mudou' } : e));
    expect(verificarAuditoria(adulterada)).toBe(false);
    expect(hashElo('x')).toHaveLength(8);
  });
  it('trilha tem teto com checkpoint verificavel, sem crescer sem limite', () => {
    let trilha = [];
    for (let i = 0; i < 2005; i += 1) {
      trilha = registrarAuditoria(trilha, 'evento', `n${i}`, '2026-12-17T09:00:00-03:00');
    }
    expect(trilha).toHaveLength(2000);
    expect(trilha[0].evento).toBe('checkpoint-truncamento');
    expect(verificarAuditoria(trilha)).toBe(true);
    const adulterada = trilha.map((e, i) => (i === 0 ? { ...e, detalhe: 'mudou' } : e));
    expect(verificarAuditoria(adulterada)).toBe(false);
  });
});

describe('resumo, exportação, importação e demo', () => {
  it('resumo conta autorizados, envios de hoje e valores', () => {
    const demo = estadoDemo('2026-12-17');
    const r = resumo(demo.assinantes, demo.cobrancas, '2026-12-17');
    expect(r.assinantes).toBe(4);
    expect(r.autorizados).toBe(3);
    expect(r.pendentesAutorizacao).toBe(1);
    expect(r.valorDebitado).toBeGreaterThan(0);
    expect(verificarAuditoria(demo.auditoria)).toBe(true);
  });
  it('CSV/Markdown/JSON sem campo proibido; importação valida trilha', () => {
    const demo = estadoDemo('2026-12-17');
    expect(exportarCSV(demo.assinantes, demo.cobrancas)).toContain('chave_idempotencia');
    expect(relatorioMarkdown(demo.assinantes, demo.cobrancas, '2026-12-17')).toContain('sem mover dinheiro');
    const json = exportarEstado(demo.assinantes, demo.cobrancas, demo.auditoria);
    expect(validarImportacao(json).assinantes).toHaveLength(4);
    const adulterado = JSON.parse(json);
    adulterado.auditoria[0].detalhe = 'fraude';
    expect(validarImportacao(JSON.stringify(adulterado))).toBeNull();
    expect(validarImportacao('{quebrado')).toBeNull();
    expect(validarImportacao('x'.repeat(600000))).toBeNull();
  });
  it('formatos pt-BR e aritmética de datas', () => {
    expect(formatarBRL(119.9)).toContain('119,90');
    expect(formatarData('2026-12-20')).toBe('20/12/2026');
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDias('2026-12-17', '2026-12-20')).toBe(3);
  });
});

describe('regressão — auditoria quíntupla 17/12/2026 (passadas 3/4)', () => {
  const backup = (assinantes, cobrancas) => JSON.stringify({ versao: 1, assinantes, cobrancas, auditoria: [] });
  const dono = { id: 'a', nome: 'Assinante A', plano: 'Mensal', valor: 20, valorMaximo: 20, diaVencimento: 10, autorizacao: 'autorizado', psp: 'PSP A', tarifa: 1, contato: 'WhatsApp' };

  it('importação recusa cobrança de R$ 9.999 com teto autorizado de R$ 20', () => {
    const cobranca = { assinanteId: 'a', competencia: '2026-12', valor: 9999, vencimento: '2026-12-10', status: 'enviada' };
    expect(validarImportacao(backup([dono], [cobranca]))).toBeNull();
    expect(validarImportacao(backup([dono], [{ ...cobranca, valor: 20 }]))).not.toBeNull();
  });

  it('importação recusa vencimento fora da competência e assinante inexistente', () => {
    const fora = { assinanteId: 'a', competencia: '2026-12', valor: 20, vencimento: '2027-05-10', status: 'enviada' };
    expect(validarImportacao(backup([dono], [fora]))).toBeNull();
    expect(validarImportacao(backup([dono], [{ ...fora, assinanteId: 'fantasma', vencimento: '2026-12-10' }]))).toBeNull();
    expect(validarImportacao(backup([{ ...dono, autorizacao: 'pendente' }], [{ ...fora, vencimento: '2026-12-10' }]))).toBeNull();
  });

  it('importação recusa IDs duplicados de assinante e de cobrança', () => {
    expect(validarImportacao(backup([dono, { ...dono, nome: 'Outra Pessoa' }], []))).toBeNull();
    const c = { assinanteId: 'a', competencia: '2026-12', valor: 20, vencimento: '2026-12-10', status: 'agendada' };
    expect(validarImportacao(backup([dono], [c, { ...c }]))).toBeNull();
  });

  it('CSV neutraliza fórmula (=, +, -, @) e Markdown escapa pipe', () => {
    const [c] = gerarCobrancas([assinante()], '2026-12', []);
    for (const nome of ['=2+5+cmd', '+2+5', '-2+5', '@SUM(1+1)', ' =2+5']) {
      const csv = exportarCSV([{ id: c.assinanteId, nome }], [c]);
      expect(csv.split('\n')[1].startsWith("'"), nome).toBe(true);
      expect(csv).not.toMatch(/(^|\n)[=+\-@]/);
    }
    const md = relatorioMarkdown([{ id: c.assinanteId, nome: 'A|B' }], [c], '2026-12-17');
    expect(md).toContain('A\\|B');
    // Barra invertida do usuário é escapada antes do pipe: 'A\|B' não pode
    // virar pipe "já escapado" e quebrar a coluna da tabela.
    const mdBarra = relatorioMarkdown([{ id: c.assinanteId, nome: 'A\\|B' }], [c], '2026-12-17');
    expect(mdBarra).toContain('A\\\\\\|B');
    const mdSoBarra = relatorioMarkdown([{ id: c.assinanteId, nome: 'C:\\pasta' }], [c], '2026-12-17');
    expect(mdSoBarra).toContain('C:\\\\pasta');
  });

  it('número fora da faixa é recusado, nunca truncado em silêncio', () => {
    expect(assinante({ valor: -5 })).toBeNull();
    expect(assinante({ valorMaximo: 2000000 })).toBeNull();
    expect(assinante({ tarifa: 999 })).toBeNull();
    expect(normalizarCobranca({ assinanteId: 'a', competencia: '2026-12', valor: 2000000, vencimento: '2026-12-10' })).toBeNull();
    expect(normalizarCobranca({ assinanteId: 'a', competencia: '2026-12', valor: 10, vencimento: '2026-12-10', tentativas: 99 })).toBeNull();
  });

  it('CPF/e-mail em contato, plano ou PSP é recusado (não só no nome)', () => {
    expect(assinante({ contato: '123.456.789-09' })).toBeNull();
    expect(assinante({ plano: 'a@b.com' })).toBeNull();
    expect(assinante({ psp: '11987654321' })).toBeNull();
    expect(assinante({ contato: 'WhatsApp da recepção' })).not.toBeNull();
  });

  it('transição respeita data/hora: sem debitar futuro, enviar fora da janela ou cancelar após 23h59', () => {
    const [c] = gerarCobrancas([assinante()], '2026-12', []); // vencimento 20/12, janela 10–18/12
    expect(transicionar(c, 'enviar').ok).toBe(false); // sem instante
    expect(transicionar(c, 'enviar', '2026-12-09T10:00:00-03:00').ok).toBe(false); // cedo demais
    expect(transicionar(c, 'enviar', '2026-12-19T10:00:00-03:00').ok).toBe(false); // véspera
    const enviada = transicionar(c, 'enviar', '2026-12-15T10:00:00-03:00').cobranca;
    expect(transicionar(enviada, 'debitar', '2026-12-19T10:00:00-03:00').ok).toBe(false); // futuro
    expect(transicionar(enviada, 'falhar', '2026-12-20T05:00:00-03:00').ok).toBe(false); // madrugada não acabou
    expect(transicionar(enviada, 'cancelar', '2026-12-19T23:59:00-03:00').ok).toBe(true);
    expect(transicionar(enviada, 'cancelar', '2026-12-20T00:00:00-03:00').ok).toBe(false);
    const retry = transicionar(enviada, 'falhar', '2026-12-20T09:00:00-03:00').cobranca;
    expect(transicionar(retry, 'debitar', '2026-12-20T10:00:00-03:00').ok).toBe(false); // retry só 18h a 21h
    expect(transicionar(retry, 'falhar', '2026-12-20T20:00:00-03:00').ok).toBe(false); // retry não acabou
  });
});
