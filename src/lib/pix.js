// Pix Automático Pronto — núcleo puro (sem DOM, sem rede, sem dinheiro).
// Gestão de recorrência: autorização única, janela de envio 2–10 dias,
// cancelamento até 23h59 da véspera, débito 0h–8h, nova tentativa
// 18h–21h, tarifa do recebedor e auditoria encadeada. NÃO processa Pix:
// nenhum valor é movido aqui — a demo é local e a arquitetura cloud
// (docs/architecture.md) descreve onde o PSP entraria de verdade.

export const REGRAS = {
  fonteData: '2026-12-05',
  fonte: 'Levantamento de tarifas e regras do Pix Automático (05/12/2026) + Resolução BCB 597/2026 (monitoramento de cobrança indevida)',
  janelaMinDias: 2,
  janelaMaxDias: 10,
  cancelamentoHora: '23:59',
  debitoInicio: 0,
  debitoFim: 8,
  retryInicio: 18,
  retryFim: 21,
  tarifaMin: 0.5,
  tarifaMax: 3.5,
  fuso: 'America/Sao_Paulo',
};

export const STATUS_AUTORIZACAO = ['pendente', 'autorizado', 'cancelado', 'revogado'];
export const STATUS_COBRANCA = ['agendada', 'enviada', 'debitada', 'retry', 'falhou', 'cancelada'];

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
const RE_COMPETENCIA = /^\d{4}-(0[1-9]|1[0-2])$/;

export function ehData(v) {
  if (typeof v !== 'string' || !RE_DATA.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
export function somarDias(data, dias) {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
export function diffDias(a, b) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
}
export function ultimoDiaMes(ano, mes) {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}
export function vencimentoDaCompetencia(competencia, dia) {
  if (!RE_COMPETENCIA.test(competencia ?? '')) return null;
  const [ano, mes] = competencia.split('-').map(Number);
  const d = Math.min(Math.max(1, Math.trunc(dia) || 1), ultimoDiaMes(ano, mes));
  return `${competencia}-${String(d).padStart(2, '0')}`;
}

// Janela legal de envio: a cobrança sai de 10 até 2 dias antes do débito.
export function janelaEnvio(vencimento) {
  if (!ehData(vencimento)) return null;
  return {
    inicio: somarDias(vencimento, -REGRAS.janelaMaxDias),
    fim: somarDias(vencimento, -REGRAS.janelaMinDias),
    vencimento,
  };
}
export function envioNaJanela(dataEnvio, vencimento) {
  const j = janelaEnvio(vencimento);
  if (!j || !ehData(dataEnvio)) return false;
  return dataEnvio >= j.inicio && dataEnvio <= j.fim;
}
export function prazoCancelamento(vencimento) {
  if (!ehData(vencimento)) return null;
  return { data: somarDias(vencimento, -1), hora: REGRAS.cancelamentoHora, fuso: REGRAS.fuso };
}

// Partes de um instante no fuso de Brasília (provado em teste: 02:30Z
// ainda é 23:30 da véspera em America/Sao_Paulo, UTC−3 sem horário de verão).
export function partesSP(instanteISO) {
  const d = new Date(instanteISO);
  if (Number.isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: REGRAS.fuso, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, hora: Number(p.hour), minuto: Number(p.minute) };
}
export function podeCancelar(instanteISO, vencimento) {
  const prazo = prazoCancelamento(vencimento);
  const agora = partesSP(instanteISO);
  if (!prazo || !agora) return false;
  if (agora.data < prazo.data) return true;
  if (agora.data > prazo.data) return false;
  return agora.hora < 23 || (agora.hora === 23 && agora.minuto <= 59);
}
export function faseDoDia(hora) {
  const h = Number(hora);
  if (!Number.isFinite(h) || h < 0 || h > 23) return 'invalida';
  if (h >= REGRAS.debitoInicio && h < REGRAS.debitoFim) return 'debito';
  if (h >= REGRAS.retryInicio && h < REGRAS.retryFim) return 'retry';
  return 'fora';
}

function textoLimpo(v, max = 80) {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex -- sanitização intencional de caracteres de controle
  return v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}
function contemDocumento(texto) {
  const digitos = texto.replace(/\D/g, '');
  return digitos.length >= 11 || /@/.test(texto) || /\d{3}\.\d{3}\.\d{3}-\d{2}/.test(texto)
    || /\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/.test(texto);
}
// Sem clamp silencioso (auditoria 17/12): valor fora da faixa é
// RECUSADO (null), nunca corrigido calado — quem cadastra um teto
// precisa saber que o sistema guardou outro número, ou nenhum.
function numero(v, min, max) {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : Number(v);
  if (!Number.isFinite(n)) return null;
  const arredondado = Math.round(n * 100) / 100;
  if (arredondado < min || arredondado > max) return null;
  return arredondado;
}
function idLimpo(v) {
  const s = textoLimpo(v, 48).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '');
  return s || null;
}

export function normalizarAssinante(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const nome = textoLimpo(bruto.nome, 60);
  const plano = textoLimpo(bruto.plano, 40) || 'Plano mensal';
  const psp = textoLimpo(bruto.psp, 40) || 'PSP recebedor';
  const contato = textoLimpo(bruto.contato, 40) || 'WhatsApp do assinante';
  // Minimização LGPD vale para TODOS os campos de texto, não só o nome:
  // CPF/e-mail/telefone em plano, PSP ou contato também é recusado.
  if (!nome || [nome, plano, psp, contato].some(contemDocumento)) return null;
  const valor = numero(bruto.valor, 0.01, 1000000);
  const valorMaximo = numero(bruto.valorMaximo, 0.01, 1000000);
  if (valor === null || valorMaximo === null || valor > valorMaximo) return null;
  const dia = Math.trunc(Number(bruto.diaVencimento));
  if (!Number.isFinite(dia) || dia < 1 || dia > 31) return null;
  const tarifa = numero(bruto.tarifa, 0, 100);
  if (tarifa === null) return null;
  return {
    id: idLimpo(bruto.id) ?? idLimpo(nome) ?? 'assinante',
    nome,
    plano,
    valor,
    valorMaximo,
    diaVencimento: dia,
    autorizacao: STATUS_AUTORIZACAO.includes(bruto.autorizacao) ? bruto.autorizacao : 'pendente',
    psp,
    tarifa,
    contato,
  };
}

export function chaveIdempotencia(assinanteId, competencia) {
  return `pixauto:${assinanteId}:${competencia}`;
}

export function normalizarCobranca(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const assinanteId = idLimpo(bruto.assinanteId);
  if (!assinanteId || !RE_COMPETENCIA.test(bruto.competencia ?? '')) return null;
  if (!ehData(bruto.vencimento)) return null;
  const valor = numero(bruto.valor, 0.01, 1000000);
  if (valor === null) return null;
  const envio = ehData(bruto.dataEnvio) && envioNaJanela(bruto.dataEnvio, bruto.vencimento)
    ? bruto.dataEnvio : janelaEnvio(bruto.vencimento).inicio;
  const tentativasBrutas = bruto.tentativas === undefined ? 0 : Number(bruto.tentativas);
  if (!Number.isInteger(tentativasBrutas) || tentativasBrutas < 0 || tentativasBrutas > 9) return null;
  const tentativas = tentativasBrutas;
  return {
    id: idLimpo(bruto.id) ?? `${assinanteId}-${bruto.competencia}`,
    assinanteId,
    competencia: bruto.competencia,
    valor,
    vencimento: bruto.vencimento,
    dataEnvio: envio,
    status: STATUS_COBRANCA.includes(bruto.status) ? bruto.status : 'agendada',
    tentativas,
    chave: chaveIdempotencia(assinanteId, bruto.competencia),
  };
}

// Gera as cobranças da competência só para autorizados, sem duplicar:
// rodar duas vezes (retry de job, clique duplo) produz o mesmo conjunto.
export function gerarCobrancas(assinantes, competencia, existentes = []) {
  if (!RE_COMPETENCIA.test(competencia ?? '')) return [];
  const chaves = new Set(existentes.map((c) => c.chave));
  const novas = [];
  for (const bruto of assinantes ?? []) {
    const a = normalizarAssinante(bruto);
    if (!a || a.autorizacao !== 'autorizado') continue;
    const chave = chaveIdempotencia(a.id, competencia);
    if (chaves.has(chave)) continue;
    const vencimento = vencimentoDaCompetencia(competencia, a.diaVencimento);
    novas.push(normalizarCobranca({
      assinanteId: a.id, competencia, valor: a.valor, vencimento,
      dataEnvio: janelaEnvio(vencimento).inicio, status: 'agendada',
    }));
    chaves.add(chave);
  }
  return novas;
}

const TRANSICOES = {
  agendada: { enviar: 'enviada', cancelar: 'cancelada' },
  enviada: { debitar: 'debitada', falhar: 'retry', cancelar: 'cancelada' },
  retry: { debitar: 'debitada', falhar: 'falhou', cancelar: 'cancelada' },
  debitada: {},
  falhou: {},
  cancelada: {},
};
// A máquina de estados conhece o relógio (auditoria 17/12): enviar só
// dentro da janela 2–10 dias, cancelar só até 23h59 da véspera
// (America/Sao_Paulo), debitar/falhar nunca antes do vencimento —
// falha da madrugada só após 8h e a do retry só após 21h. Sem o
// instante atual válido, nenhuma transição acontece.
export function transicionar(cobranca, evento, agoraISO) {
  const c = normalizarCobranca(cobranca);
  if (!c) return { ok: false, motivo: 'cobrança inválida' };
  const destino = TRANSICOES[c.status]?.[evento];
  if (!destino) return { ok: false, motivo: `transição ${c.status} --${evento}--> não permitida` };
  const agora = partesSP(agoraISO);
  if (!agora) return { ok: false, motivo: 'data/hora atual necessária para registrar a transição' };
  if (evento === 'enviar' && !envioNaJanela(agora.data, c.vencimento)) {
    const j = janelaEnvio(c.vencimento);
    return { ok: false, motivo: `fora da janela de envio: enviar entre ${formatarData(j.inicio)} e ${formatarData(j.fim)} (2–10 dias antes do vencimento)` };
  }
  if (evento === 'cancelar' && !podeCancelar(agoraISO, c.vencimento)) {
    return { ok: false, motivo: 'prazo de cancelamento encerrado: era até 23h59 da véspera do vencimento' };
  }
  if (evento === 'debitar' && agora.data < c.vencimento) {
    return { ok: false, motivo: `débito ainda não aconteceu: vencimento em ${formatarData(c.vencimento)} (madrugada 0h–8h)` };
  }
  if (evento === 'debitar' && c.status === 'retry' && agora.data === c.vencimento && agora.hora < REGRAS.retryInicio) {
    return { ok: false, motivo: 'nova tentativa só entre 18h e 21h do vencimento' };
  }
  if (evento === 'falhar' && c.status === 'enviada' && (agora.data < c.vencimento || (agora.data === c.vencimento && agora.hora < REGRAS.debitoFim))) {
    return { ok: false, motivo: 'a madrugada de débito (0h–8h do vencimento) ainda não terminou' };
  }
  if (evento === 'falhar' && c.status === 'retry' && (agora.data < c.vencimento || (agora.data === c.vencimento && agora.hora < REGRAS.retryFim))) {
    return { ok: false, motivo: 'a nova tentativa (18h–21h do vencimento) ainda não terminou' };
  }
  const nova = { ...c, status: destino };
  if (evento === 'falhar') nova.tentativas = c.tentativas + 1;
  return { ok: true, cobranca: nova };
}

// O que fazer hoje com esta cobrança (agenda operacional).
export function proximaAcao(cobranca, hoje) {
  const c = normalizarCobranca(cobranca);
  if (!c || !ehData(hoje)) return { codigo: 'invalida', rotulo: 'Dados inválidos' };
  if (c.status === 'debitada') return { codigo: 'concluida', rotulo: 'Debitada — enviar confirmação' };
  if (c.status === 'cancelada') return { codigo: 'cancelada', rotulo: 'Cancelada pelo pagador' };
  if (c.status === 'falhou') return { codigo: 'falhou', rotulo: 'Falhou após nova tentativa — contato humano' };
  if (c.status === 'retry') return { codigo: 'retry', rotulo: 'Nova tentativa hoje, 18h–21h' };
  if (c.status === 'agendada') {
    if (hoje < c.dataEnvio) return { codigo: 'aguardar-janela', rotulo: `Enviar em ${formatarData(c.dataEnvio)} (janela 2–10 dias)` };
    if (envioNaJanela(hoje, c.vencimento)) return { codigo: 'enviar-hoje', rotulo: 'Enviar cobrança hoje (dentro da janela)' };
    return { codigo: 'janela-perdida', rotulo: 'Janela de envio perdida — reagendar competência' };
  }
  // enviada
  if (hoje < c.vencimento) return { codigo: 'aguardar-debito', rotulo: `Débito na madrugada de ${formatarData(c.vencimento)} (0h–8h); cancelável até 23h59 da véspera` };
  if (hoje === c.vencimento) return { codigo: 'debito-hoje', rotulo: 'Débito hoje 0h–8h; se falhar, nova tentativa 18h–21h' };
  return { codigo: 'vencida', rotulo: 'Vencida sem débito registrado — conferir no PSP' };
}

// Agenda semanal: 7 cartões de calendário a partir de `inicio`, cada um
// com envios, débitos e prazos de cancelamento do dia.
export function agendaSemana(cobrancas, inicio) {
  if (!ehData(inicio)) return [];
  const lista = (cobrancas ?? []).map(normalizarCobranca).filter(Boolean);
  return Array.from({ length: 7 }, (_, i) => {
    const data = somarDias(inicio, i);
    return {
      data,
      envios: lista.filter((c) => c.dataEnvio === data && c.status === 'agendada'),
      debitos: lista.filter((c) => c.vencimento === data && ['enviada', 'retry'].includes(c.status)),
      prazosCancelamento: lista.filter((c) => somarDias(c.vencimento, -1) === data && c.status === 'enviada'),
      naJanela: lista.filter((c) => envioNaJanela(data, c.vencimento) && c.status === 'agendada'),
    };
  });
}

export function custoTarifa(tarifaPorDebito, debitosMes) {
  const bruta = Number(tarifaPorDebito);
  const t = Number.isFinite(bruta) && bruta >= 0 ? Math.round(bruta * 100) / 100 : 0;
  const q = Math.max(0, Math.trunc(Number(debitosMes)) || 0);
  return { mensal: Math.round(t * q * 100) / 100, anual: Math.round(t * q * 12 * 100) / 100 };
}
export function comparadorTarifa(tarifaA, tarifaB, debitosMes) {
  const a = custoTarifa(tarifaA, debitosMes);
  const b = custoTarifa(tarifaB, debitosMes);
  const economiaMensal = Math.round(Math.abs(a.mensal - b.mensal) * 100) / 100;
  return {
    a, b, economiaMensal, economiaAnual: Math.round(economiaMensal * 12 * 100) / 100,
    maisBarata: a.mensal === b.mensal ? 'empate' : a.mensal < b.mensal ? 'A' : 'B',
    foraDaFaixa: [tarifaA, tarifaB].some((t) => Number(t) < REGRAS.tarifaMin || Number(t) > REGRAS.tarifaMax),
  };
}

// Modelo de mensagem WhatsApp (antes/depois/falha). É MODELO: sem
// credencial da API oficial nada é enviado — a UI copia o texto.
export function mensagemWhatsApp(tipo, assinante, cobranca) {
  const a = normalizarAssinante(assinante);
  const c = normalizarCobranca(cobranca);
  if (!a || !c) return '';
  const valor = formatarBRL(c.valor);
  const venc = formatarData(c.vencimento);
  if (tipo === 'antes') {
    return `Olá, ${a.nome}! Sua mensalidade de ${valor} (${a.plano}) será debitada via Pix Automático na madrugada de ${venc}, dentro do valor máximo autorizado de ${formatarBRL(a.valorMaximo)}. Para cancelar este débito, é só avisar até as 23h59 do dia anterior.`;
  }
  if (tipo === 'depois') {
    return `Olá, ${a.nome}! Débito de ${valor} (${a.plano}) confirmado via Pix Automático em ${venc}. Obrigado pela confiança — qualquer dúvida, responda por aqui.`;
  }
  if (tipo === 'falha') {
    return `Olá, ${a.nome}! Não conseguimos debitar ${valor} (${a.plano}) na madrugada de ${venc}. Faremos nova tentativa hoje entre 18h e 21h. Se puder, confira o saldo — e se preferir cancelar, responda por aqui.`;
  }
  return '';
}

// Auditoria encadeada (hash do elo anterior): adulterar um registro
// quebra a verificação dos seguintes. FNV-1a, suficiente p/ evidência local.
export function hashElo(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
export const LIMITE_TRILHA = 2000;
export function registrarAuditoria(trilha, evento, detalhe, quandoISO) {
  const lista = Array.isArray(trilha) ? trilha : [];
  const anterior = lista.length ? lista[lista.length - 1].hash : '00000000';
  const base = { quando: textoLimpo(quandoISO, 40), evento: textoLimpo(evento, 60), detalhe: textoLimpo(detalhe, 160), anterior };
  const completa = [...lista, { ...base, hash: hashElo(JSON.stringify(base)) }];
  if (completa.length <= LIMITE_TRILHA) return completa;
  // Teto com checkpoint verificavel: sem crescimento ilimitado nem
  // cadeia "quebrada" por rotacao (quintupla 17/12).
  const retidos = completa.slice(-(LIMITE_TRILHA - 1));
  const ultimoDescartado = completa[completa.length - retidos.length - 1];
  const detalheCheckpoint = textoLimpo(
    `Trilha truncada por limite de ${LIMITE_TRILHA} registros; hash ancora ${ultimoDescartado.hash}.`, 160);
  const baseCheckpoint = { quando: ultimoDescartado.quando, evento: 'checkpoint-truncamento', detalhe: detalheCheckpoint, anterior: ultimoDescartado.hash };
  const checkpoint = { ...baseCheckpoint, hash: hashElo(JSON.stringify(baseCheckpoint)) };
  return [checkpoint, ...retidos];
}
export function verificarAuditoria(trilha) {
  if (!Array.isArray(trilha)) return false;
  let anterior = '00000000';
  let inicio = 0;
  const checkpoint = trilha[0];
  if (checkpoint && checkpoint.evento === 'checkpoint-truncamento') {
    const base = { quando: checkpoint.quando, evento: checkpoint.evento, detalhe: checkpoint.detalhe, anterior: checkpoint.anterior };
    if (hashElo(JSON.stringify(base)) !== checkpoint.hash) return false;
    if (!String(checkpoint.detalhe).includes(checkpoint.anterior)) return false;
    anterior = checkpoint.anterior;
    inicio = 1;
  }
  for (const elo of trilha.slice(inicio)) {
    if (!elo || elo.anterior !== anterior) return false;
    const base = { quando: elo.quando, evento: elo.evento, detalhe: elo.detalhe, anterior: elo.anterior };
    if (hashElo(JSON.stringify(base)) !== elo.hash) return false;
    anterior = elo.hash;
  }
  return true;
}

export function resumo(assinantes, cobrancas, hoje) {
  const as = (assinantes ?? []).map(normalizarAssinante).filter(Boolean);
  const cs = (cobrancas ?? []).map(normalizarCobranca).filter(Boolean);
  const soma = (lista) => Math.round(lista.reduce((s, c) => s + c.valor, 0) * 100) / 100;
  return {
    assinantes: as.length,
    autorizados: as.filter((a) => a.autorizacao === 'autorizado').length,
    pendentesAutorizacao: as.filter((a) => a.autorizacao === 'pendente').length,
    enviarHoje: cs.filter((c) => proximaAcao(c, hoje).codigo === 'enviar-hoje').length,
    debitosProximos7: cs.filter((c) => diffDias(hoje, c.vencimento) >= 0 && diffDias(hoje, c.vencimento) <= 7 && ['agendada', 'enviada'].includes(c.status)).length,
    valorAgendado: soma(cs.filter((c) => ['agendada', 'enviada', 'retry'].includes(c.status))),
    valorDebitado: soma(cs.filter((c) => c.status === 'debitada')),
    falhas: cs.filter((c) => c.status === 'falhou').length,
    tarifaMedia: as.length ? Math.round((as.reduce((s, a) => s + a.tarifa, 0) / as.length) * 100) / 100 : 0,
  };
}

export function formatarBRL(v) {
  return (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
export function formatarData(data) {
  if (!ehData(data)) return '—';
  const [a, m, d] = data.split('-');
  return `${d}/${m}/${a}`;
}
export function formatarDiaSemana(data) {
  if (!ehData(data)) return '—';
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
    .format(new Date(`${data}T12:00:00Z`)).replace('.', '');
}

function csvCelula(v) {
  let s = String(v ?? '');
  // CSV injection (auditoria 17/12): célula que começa com =, +, -, @,
  // tab ou CR vira fórmula no Excel/Sheets — neutraliza com apóstrofo.
  if (/^[\t\r ]*[=+\-@]/.test(s) || /^[\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function mdCelula(v) {
  // Escapa a barra invertida ANTES do pipe (CodeQL js/incomplete-sanitization,
  // alerta #8): sem isso, um nome como 'A\\|B' escaparia o pipe com a barra
  // do próprio usuário e quebraria a tabela Markdown.
  return String(v ?? '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');
}
export function exportarCSV(assinantes, cobrancas) {
  const nomes = new Map((assinantes ?? []).map((a) => [a.id, a.nome]));
  const linhas = [['assinante', 'competencia', 'valor', 'vencimento', 'envio', 'status', 'tentativas', 'chave_idempotencia']];
  for (const c of (cobrancas ?? []).map(normalizarCobranca).filter(Boolean)) {
    linhas.push([nomes.get(c.assinanteId) ?? c.assinanteId, c.competencia, c.valor.toFixed(2), c.vencimento, c.dataEnvio, c.status, c.tentativas, c.chave]);
  }
  return linhas.map((l) => l.map(csvCelula).join(';')).join('\n');
}
export function relatorioMarkdown(assinantes, cobrancas, hoje) {
  const r = resumo(assinantes, cobrancas, hoje);
  const nomes = new Map((assinantes ?? []).map((a) => [a.id, a.nome]));
  const linhas = (cobrancas ?? []).map(normalizarCobranca).filter(Boolean)
    .map((c) => `| ${mdCelula(nomes.get(c.assinanteId) ?? c.assinanteId)} | ${c.competencia} | ${formatarBRL(c.valor)} | ${formatarData(c.dataEnvio)} | ${formatarData(c.vencimento)} | ${c.status} | ${mdCelula(proximaAcao(c, hoje).rotulo)} |`);
  return [
    '# Pix Automático Pronto — agenda de cobranças', '',
    `Gerado em ${formatarData(hoje)} · ${r.autorizados}/${r.assinantes} autorizados · agendado ${formatarBRL(r.valorAgendado)} · debitado ${formatarBRL(r.valorDebitado)}`,
    '', '| Assinante | Competência | Valor | Envio | Vencimento | Status | Próxima ação |',
    '|---|---|---|---|---|---|---|', ...linhas, '',
    'Gestão de recorrência sem mover dinheiro: nenhum Pix é processado por esta ferramenta.',
  ].join('\n');
}
export function exportarEstado(assinantes, cobrancas, auditoria) {
  return JSON.stringify({
    versao: 1,
    assinantes: (assinantes ?? []).map(normalizarAssinante).filter(Boolean),
    cobrancas: (cobrancas ?? []).map(normalizarCobranca).filter(Boolean),
    auditoria: Array.isArray(auditoria) ? auditoria : [],
  }, null, 2);
}
export function validarImportacao(bruto) {
  let obj = bruto;
  if (typeof bruto === 'string') {
    if (bruto.length > 512000) return null;
    try { obj = JSON.parse(bruto); } catch { return null; }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const assinantesBrutos = Array.isArray(obj.assinantes) ? obj.assinantes : [];
  const cobrancasBrutas = Array.isArray(obj.cobrancas) ? obj.cobrancas : [];
  if (assinantesBrutos.length > 500 || cobrancasBrutas.length > 5000) return null;
  const assinantes = assinantesBrutos.map(normalizarAssinante);
  const cobrancas = cobrancasBrutas.map(normalizarCobranca);
  // Importação não é porta dos fundos (auditoria 17/12): qualquer item
  // inválido, ID duplicado, cobrança sem assinante, acima do teto
  // autorizado, fora da competência ou ativa sem autorização recusa o
  // backup INTEIRO — nada entra pela metade nem corrigido em silêncio.
  if (assinantes.some((a) => !a) || cobrancas.some((c) => !c)) return null;
  const porId = new Map();
  for (const a of assinantes) {
    if (porId.has(a.id)) return null;
    porId.set(a.id, a);
  }
  const idsCobranca = new Set();
  const chavesCobranca = new Set();
  for (const c of cobrancas) {
    if (idsCobranca.has(c.id) || chavesCobranca.has(c.chave)) return null;
    idsCobranca.add(c.id);
    chavesCobranca.add(c.chave);
    const dono = porId.get(c.assinanteId);
    if (!dono) return null;
    if (c.valor > dono.valorMaximo) return null;
    if (c.vencimento.slice(0, 7) !== c.competencia) return null;
    if (['agendada', 'enviada', 'retry'].includes(c.status) && dono.autorizacao !== 'autorizado') return null;
  }
  const auditoria = Array.isArray(obj.auditoria) ? obj.auditoria : [];
  if (auditoria.length > LIMITE_TRILHA) return null;
  if (!verificarAuditoria(auditoria)) return null;
  return { assinantes, cobrancas, auditoria };
}

// Demo rotulada, gerada em relação a hoje para a agenda nascer viva.
export function estadoDemo(hoje) {
  const base = ehData(hoje) ? hoje : '2026-12-17';
  const assinantes = [
    { id: 'academia-viva', nome: 'Academia Viva', plano: 'Mensalidade academia', valor: 119.9, valorMaximo: 150, diaVencimento: Number(somarDias(base, 5).slice(8)), autorizacao: 'autorizado', psp: 'PSP A', tarifa: 1.2, contato: 'WhatsApp da recepção' },
    { id: 'escola-sol', nome: 'Escola Sol Nascente', plano: 'Mensalidade escolar', valor: 640, valorMaximo: 700, diaVencimento: Number(somarDias(base, 3).slice(8)), autorizacao: 'autorizado', psp: 'PSP B', tarifa: 2.9, contato: 'WhatsApp da secretaria' },
    { id: 'clinica-vida', nome: 'Clínica Vida Plena', plano: 'Plano de saúde pet', valor: 89.9, valorMaximo: 120, diaVencimento: Number(somarDias(base, 9).slice(8)), autorizacao: 'autorizado', psp: 'PSP A', tarifa: 0.8, contato: 'WhatsApp do tutor' },
    { id: 'condominio-alto', nome: 'Condomínio Alto da Serra', plano: 'Taxa condominial', valor: 480, valorMaximo: 550, diaVencimento: Number(somarDias(base, 1).slice(8)), autorizacao: 'pendente', psp: 'PSP C', tarifa: 3.5, contato: 'WhatsApp do síndico' },
  ].map(normalizarAssinante);
  const competencia = somarDias(base, 5).slice(0, 7);
  const cobrancas = gerarCobrancas(assinantes, competencia, []).map((c, i) => {
    if (i === 0) return { ...c, status: 'enviada' };
    if (i === 2) {
      const vencimento = somarDias(base, -2);
      const competenciaAnterior = vencimento.slice(0, 7);
      return { ...c, status: 'debitada', vencimento, dataEnvio: somarDias(base, -9), competencia: competenciaAnterior, id: `${c.assinanteId}-${competenciaAnterior}`, chave: chaveIdempotencia(c.assinanteId, competenciaAnterior) };
    }
    return c;
  });
  let auditoria = registrarAuditoria([], 'demo-criada', 'Dados de demonstração rotulados, gerados localmente', `${base}T09:00:00-03:00`);
  auditoria = registrarAuditoria(auditoria, 'cobrancas-geradas', `${cobrancas.length} cobranças da competência ${competencia} (idempotente)`, `${base}T09:01:00-03:00`);
  return { assinantes, cobrancas, auditoria, demo: true };
}
