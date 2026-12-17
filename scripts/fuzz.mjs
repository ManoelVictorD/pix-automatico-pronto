// Fuzzing (A46): entrada hostil nunca quebra nem fura a minimização LGPD.
import {
  agendaSemana, comparadorTarifa, exportarCSV, exportarEstado,
  gerarCobrancas, mensagemWhatsApp, normalizarAssinante, normalizarCobranca,
  proximaAcao, relatorioMarkdown, resumo, transicionar, validarImportacao,
} from '../src/lib/pix.js';
let seed = 20261217;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ALF = 'abc019 .-/()@<>"\'\u0000áéç=+-';
const lixo = (m = 80) => Array.from({ length: Math.floor(rand() * m) }, () => ALF[Math.floor(rand() * ALF.length)]).join('');
const valor = () => {
  const r = rand();
  return r < 0.5 ? lixo() : r < 0.65 ? Math.floor(rand() * 1e9) - 5e8 : r < 0.75 ? null : r < 0.85 ? { nome: lixo(8) } : [lixo(8)];
};
let falhas = 0;
for (let i = 0; i < 2000; i += 1) {
  try {
    const a = normalizarAssinante({
      id: lixo(20), nome: rand() < 0.3 ? '123.456.789-09' : lixo(30), plano: lixo(20),
      valor: valor(), valorMaximo: valor(), diaVencimento: valor(),
      autorizacao: lixo(12), psp: lixo(15), tarifa: valor(), contato: lixo(20),
      chavePix: lixo(30), senha: lixo(12), cpf: lixo(11),
    });
    if (a && /\d{11}/.test(a.nome.replace(/\D/g, ''))) throw new Error('nome com documento aceito');
    if (a && a.valor > a.valorMaximo) throw new Error('valor acima do teto aceito');
    const c = normalizarCobranca({
      assinanteId: lixo(15), competencia: rand() < 0.7 ? '2026-12' : lixo(8),
      valor: valor(), vencimento: rand() < 0.7 ? '2026-12-20' : lixo(10),
      dataEnvio: lixo(10), status: lixo(10), tentativas: valor(),
    });
    const assinantes = a ? [a] : [];
    const cobrancas = gerarCobrancas(assinantes, '2026-12', c ? [c] : []);
    const exp = exportarEstado(assinantes, cobrancas, []);
    if (exp.includes('chavePix') || exp.includes('"senha"') || exp.includes('"cpf"')) throw new Error('exportou campo proibido');
    agendaSemana(cobrancas, '2026-12-17');
    proximaAcao(c, lixo(10));
    transicionar(c, lixo(8));
    comparadorTarifa(valor(), valor(), valor());
    mensagemWhatsApp(lixo(6), a, c);
    resumo(assinantes, cobrancas, '2026-12-17');
    exportarCSV(assinantes, cobrancas);
    relatorioMarkdown(assinantes, cobrancas, '2026-12-17');
    validarImportacao(valor());
    validarImportacao(lixo(300));
  } catch (e) { falhas += 1; console.error('FUZZ FALHOU:', e.message); }
}
if (falhas) { console.error(`FUZZ: ${falhas} falha(s)`); process.exit(1); }
console.log('FUZZ OK: 2000 iterações sem crash nem furo na minimização LGPD.');
