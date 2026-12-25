// Pix Automático Pronto — UI (só textContent/createElement: nenhum dado
// do usuário entra como HTML). Estado em localStorage; demo rotulada na
// primeira visita. Nenhum Pix é processado: gestão de recorrência apenas.
import { REGRAS, agendaSemana, comparadorTarifa, estadoDemo, exportarCSV, exportarEstado, formatarBRL, formatarData, formatarDiaSemana, gerarCobrancas, janelaEnvio, mensagemWhatsApp, normalizarAssinante, partesSP, prazoCancelamento, proximaAcao, registrarAuditoria, relatorioMarkdown, resumo, transicionar, validarImportacao, verificarAuditoria, } from './lib/pix.js';
import { ehCifrado, lerCifrado, removerCifrado, salvarCifrado } from './lib/cofre.js';

const CHAVE = 'pix-automatico-pronto-v1';
const app = document.getElementById('app');
const toastEl = document.getElementById('toast');
const hojeSP = () => partesSP(new Date().toISOString())?.data ?? new Date().toISOString().slice(0, 10);

// ESP-13: estado persistido só cifrado (AES-GCM, src/lib/cofre.js).
// Legado em claro carrega e migra na primeira gravação; envelope
// cifrado decifra de forma assíncrona sem ser sobrescrito antes.
const COFRE_DB = 'cofre-pix-automatico-pronto';
let persistenciaPronta = true;
function brutoSalvo() {
  try { return localStorage.getItem(CHAVE); } catch { return null; }
}
function estadoDeTexto(texto) {
  const carregado = validarImportacao(texto);
  return carregado && carregado.assinantes.length ? { ...carregado, demo: false } : null;
}
function carregarClaro() {
  const bruto = brutoSalvo();
  if (bruto && ehCifrado(bruto)) { persistenciaPronta = false; return null; }
  return bruto ? estadoDeTexto(bruto) : null;
}
let estado = carregarClaro() ?? estadoDemo(hojeSP());
let mensagemAtual = '';

let filaSalvar = Promise.resolve();
function salvar() {
  if (!persistenciaPronta) return false;
  const texto = exportarEstado(estado.assinantes, estado.cobrancas, estado.auditoria);
  filaSalvar = filaSalvar.then(async () => {
    if (!await salvarCifrado(localStorage, CHAVE, texto, COFRE_DB)) {
      // Falha de persistência nunca silenciosa (quíntupla 17/12).
      toast('Não consegui guardar cifrado neste aparelho (armazenamento cheio ou bloqueado). Exporte o backup agora para não perder o trabalho.');
    }
  });
  return true;
}
function apagarDados() {
  if (!confirm('Apagar os dados deste aparelho? O texto cifrado e a chave serão removidos.')) return;
  persistenciaPronta = false;
  filaSalvar = filaSalvar.then(async () => {
    await removerCifrado(localStorage, CHAVE, COFRE_DB);
    estado = estadoDemo(hojeSP());
    persistenciaPronta = true;
    render();
    toast('Dados deste aparelho apagados.');
  });
}
function auditar(evento, detalhe) {
  estado.auditoria = registrarAuditoria(estado.auditoria, evento, detalhe, new Date().toISOString());
}
function toast(texto) {
  toastEl.textContent = texto;
  toastEl.classList.add('mostrar');
  setTimeout(() => toastEl.classList.remove('mostrar'), 3600);
}
function el(tag, classe, texto) {
  const node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texto !== undefined) node.textContent = texto;
  return node;
}
const txt = (tag, texto) => el(tag, null, texto);
function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = el('a');
  a.href = url; a.download = nome;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function campo(rotulo, ajuda, input) {
  const label = txt('label', rotulo);
  if (ajuda) label.append(txt('small', ajuda));
  label.append(input);
  return label;
}
function entrada(id, tipo, valor, extras = {}) {
  const input = el('input');
  input.id = id; input.type = tipo; input.value = valor ?? '';
  for (const [k, v] of Object.entries(extras)) input.setAttribute(k, v);
  return input;
}
function selecao(id, opcoes, valor) {
  const s = el('select');
  s.id = id;
  for (const [v, rotulo] of opcoes) {
    const o = txt('option', rotulo);
    o.value = v;
    if (v === valor) o.selected = true;
    s.append(o);
  }
  return s;
}
const nomeAssinante = (id) => estado.assinantes.find((a) => a.id === id)?.nome ?? id;
const ROTULO_STATUS = { agendada: 'Agendada', enviada: 'Enviada', debitada: 'Debitada', retry: 'Nova tentativa', falhou: 'Falhou', cancelada: 'Cancelada' };
const ROTULO_AUT = { pendente: 'Autorização pendente', autorizado: 'Autorizado', cancelado: 'Cancelado', revogado: 'Revogado' };

function faixaJanela() {
  const faixa = el('div', 'faixa-janela');
  faixa.setAttribute('aria-label', 'Linha do tempo da cobrança Pix Automático');
  const etapas = [
    ['−10 a −2 dias', 'enviar cobrança', 'janela'],
    ['véspera 23h59', 'último cancelamento', 'prazo'],
    ['0h a 8h', 'débito na madrugada', 'debito'],
    ['18h a 21h', 'nova tentativa se falhar', 'retry'],
  ];
  for (const [quando, oque, classe] of etapas) {
    const item = el('div', `etapa ${classe}`);
    item.append(txt('strong', quando), txt('span', oque));
    faixa.append(item);
  }
  return faixa;
}

function cartaoDia(dia, hoje) {
  const cartao = el('article', `dia${dia.data === hoje ? ' hoje' : ''}`);
  const topo = el('header', 'dia-topo');
  topo.append(el('span', 'dia-semana', formatarDiaSemana(dia.data)), el('strong', 'dia-numero', dia.data.slice(8)), el('span', 'dia-mes', formatarData(dia.data).slice(3)));
  cartao.append(topo);
  const itens = [
    ...dia.envios.map((c) => ['envio', `Enviar ${nomeAssinante(c.assinanteId)} · ${formatarBRL(c.valor)}`]),
    ...dia.debitos.map((c) => ['debito', `Débito 0h a 8h ${nomeAssinante(c.assinanteId)} · ${formatarBRL(c.valor)}`]),
    ...dia.prazosCancelamento.map((c) => ['prazo', `Cancelável até 23h59: ${nomeAssinante(c.assinanteId)}`]),
  ];
  if (!itens.length) cartao.append(el('p', 'dia-vazio', dia.naJanela.length ? `${dia.naJanela.length} na janela de envio` : 'Sem movimento'));
  for (const [classe, texto] of itens) cartao.append(el('p', `dia-item ${classe}`, texto));
  if (dia.naJanela.length && itens.length) cartao.append(el('p', 'dia-janela', `▦ ${dia.naJanela.length} cobrança(s) dentro da janela 2 a 10 dias`));
  return cartao;
}

function linhaCobranca(c, hoje) {
  const tr = el('tr');
  const acao = proximaAcao(c, hoje);
  const celulas = [
    nomeAssinante(c.assinanteId), c.competencia, formatarBRL(c.valor),
    formatarData(c.dataEnvio), formatarData(c.vencimento),
    ROTULO_STATUS[c.status], acao.rotulo,
  ];
  celulas.forEach((texto, i) => {
    const td = el('td', i === 5 ? `status ${c.status}` : null, texto);
    tr.append(td);
  });
  const tdAcoes = el('td', 'acoes');
  const eventos = { agendada: [['enviar', 'Marcar enviada'], ['cancelar', 'Cancelar']], enviada: [['debitar', 'Debitou'], ['falhar', 'Falhou'], ['cancelar', 'Cancelar']], retry: [['debitar', 'Debitou no retry'], ['falhar', 'Falhou de novo']] }[c.status] ?? [];
  for (const [evento, rotulo] of eventos) {
    const b = el('button', 'botao mini', rotulo);
    b.type = 'button';
    b.addEventListener('click', () => {
      const r = transicionar(c, evento, new Date().toISOString());
      if (!r.ok) { toast(r.motivo); return; }
      estado.cobrancas = estado.cobrancas.map((x) => (x.id === c.id ? r.cobranca : x));
      auditar(`cobranca-${evento}`, `${nomeAssinante(c.assinanteId)} ${c.competencia}: ${c.status} → ${r.cobranca.status}`);
      salvar(); render();
      toast(`Cobrança ${ROTULO_STATUS[r.cobranca.status].toLowerCase()} registrada na auditoria.`);
    });
    tdAcoes.append(b);
  }
  const msg = el('button', 'botao mini uva', 'Modelo WhatsApp');
  msg.type = 'button';
  msg.addEventListener('click', () => {
    const assinante = estado.assinantes.find((a) => a.id === c.assinanteId);
    const tipo = c.status === 'debitada' ? 'depois' : c.status === 'falhou' || c.status === 'retry' ? 'falha' : 'antes';
    mensagemAtual = mensagemWhatsApp(tipo, assinante, c);
    render();
    document.getElementById('modelo-whatsapp')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  tdAcoes.append(msg);
  tr.append(tdAcoes);
  return tr;
}

function secaoComparador() {
  const secao = el('section', 'painel comparador');
  secao.append(txt('h2', 'Comparador de tarifa do recebedor'), el('p', 'ajuda', `Faixa levantada em 05/12/2026: ${formatarBRL(REGRAS.tarifaMin)} a ${formatarBRL(REGRAS.tarifaMax)} por débito. Compare o seu PSP atual com uma proposta.`));
  const form = el('form', 'grade-form');
  const tarifaA = entrada('tarifa-a', 'number', '2.90', { min: '0', step: '0.01', required: '' });
  const tarifaB = entrada('tarifa-b', 'number', '0.80', { min: '0', step: '0.01', required: '' });
  const debitos = entrada('tarifa-debitos', 'number', '300', { min: '0', step: '1', required: '' });
  form.append(campo('Tarifa atual (R$/débito)', null, tarifaA), campo('Tarifa proposta (R$/débito)', null, tarifaB), campo('Débitos por mês', null, debitos));
  const botao = el('button', 'botao primario', 'Comparar tarifas');
  botao.type = 'submit';
  form.append(botao);
  const saida = el('div', 'resultado-tarifa');
  saida.id = 'resultado-tarifa';
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const r = comparadorTarifa(Number(tarifaA.value), Number(tarifaB.value), Number(debitos.value));
    saida.replaceChildren(
      txt('p', `Atual: ${formatarBRL(r.a.mensal)}/mês (${formatarBRL(r.a.anual)}/ano) · Proposta: ${formatarBRL(r.b.mensal)}/mês (${formatarBRL(r.b.anual)}/ano)`),
      el('p', 'destaque-uva', r.maisBarata === 'empate' ? 'Empate: mesma tarifa.' : `Economia com a ${r.maisBarata === 'A' ? 'atual' : 'proposta'}: ${formatarBRL(r.economiaMensal)}/mês · ${formatarBRL(r.economiaAnual)}/ano.`),
    );
    if (r.foraDaFaixa) saida.append(el('p', 'alerta', 'Atenção: alguma tarifa está fora da faixa levantada (R$ 0,50 a 3,50), confira a proposta.'));
  });
  secao.append(form, saida);
  return secao;
}

function secaoNovoAssinante() {
  const secao = el('section', 'painel');
  secao.id = 'novo-assinante';
  secao.append(txt('h2', 'Novo assinante'), el('p', 'ajuda', 'Sem CPF, chave Pix ou telefone completo: só nome/apelido, plano, valores e dia. A autorização acontece no banco do pagador.'));
  const form = el('form', 'grade-form');
  const nome = entrada('novo-nome', 'text', '', { required: '', maxlength: '60', placeholder: 'Ex.: Academia Viva' });
  const plano = entrada('novo-plano', 'text', 'Mensalidade', { maxlength: '40' });
  const valor = entrada('novo-valor', 'number', '99.90', { min: '0.01', step: '0.01', required: '' });
  const maximo = entrada('novo-maximo', 'number', '130', { min: '0.01', step: '0.01', required: '' });
  const dia = entrada('novo-dia', 'number', '10', { min: '1', max: '31', required: '' });
  const tarifa = entrada('novo-tarifa', 'number', '1.20', { min: '0', step: '0.01', required: '' });
  const autorizacao = selecao('novo-autorizacao', [['pendente', 'Autorização pendente'], ['autorizado', 'Autorizado']], 'pendente');
  form.append(
    campo('Nome ou apelido', null, nome), campo('Plano', null, plano),
    campo('Valor mensal (R$)', null, valor), campo('Valor máximo autorizado (R$)', 'teto da autorização única', maximo),
    campo('Dia do vencimento', null, dia), campo('Tarifa do PSP (R$/débito)', null, tarifa),
    campo('Autorização', null, autorizacao),
  );
  const botao = el('button', 'botao primario', 'Adicionar assinante');
  botao.type = 'submit';
  form.append(botao);
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const novo = normalizarAssinante({
      nome: nome.value, plano: plano.value, valor: valor.value, valorMaximo: maximo.value,
      diaVencimento: dia.value, tarifa: tarifa.value, autorizacao: autorizacao.value,
    });
    if (!novo) { toast('Dados recusados, nada foi ajustado em silêncio: valor fora da faixa ou acima do máximo autorizado, ou documento/e-mail em nome, plano ou contato.'); return; }
    if (estado.assinantes.some((a) => a.id === novo.id)) novo.id = `${novo.id}-${estado.assinantes.length + 1}`;
    estado.assinantes = [...estado.assinantes, novo];
    estado.demo = false;
    auditar('assinante-criado', `${novo.nome} · ${formatarBRL(novo.valor)} · teto ${formatarBRL(novo.valorMaximo)}`);
    salvar(); render();
    toast(`Assinante ${novo.nome} adicionado.`);
  });
  secao.append(form);
  return secao;
}

function renderAgenda() {
  const hoje = hojeSP();
  const r = resumo(estado.assinantes, estado.cobrancas, hoje);
  const frag = document.createDocumentFragment();

  const hero = el('section', 'hero');
  hero.append(
    el('p', 'kicker', 'Recorrência sem boleto, sem cartão, e sem surpresa'),
    txt('h1', 'A semana de cobranças, na janela certa'),
    el('p', 'lede', 'Autorização única com valor máximo, cobrança enviada de 2 a 10 dias antes, cancelamento até 23h59 da véspera, débito na madrugada e nova tentativa à noite. Você organiza tudo aqui; o dinheiro se move no banco, nunca nesta tela.'),
  );
  hero.append(faixaJanela());
  if (estado.demo) hero.append(el('p', 'demo-selo', 'Dados de demonstração rotulados, cadastre um assinante para começar com os seus.'));
  frag.append(hero);

  const kpis = el('section', 'kpis');
  kpis.setAttribute('aria-label', 'Resumo da recorrência');
  const cartoes = [
    [`${r.autorizados}/${r.assinantes}`, 'assinantes autorizados'],
    [String(r.enviarHoje), 'cobranças para enviar hoje'],
    [String(r.debitosProximos7), 'débitos nos próximos 7 dias'],
    [formatarBRL(r.valorAgendado), 'valor agendado'],
    [formatarBRL(r.valorDebitado), 'já debitado (registrado)'],
    [formatarBRL(r.tarifaMedia), 'tarifa média por débito'],
  ];
  for (const [valor, rotulo] of cartoes) {
    const c = el('article', 'kpi');
    c.append(txt('strong', valor), txt('span', rotulo));
    kpis.append(c);
  }
  frag.append(kpis);

  const agenda = el('section', 'painel');
  agenda.append(txt('h2', 'Agenda da semana'), el('p', 'ajuda', 'Cartões de calendário: envio na janela, débito 0h a 8h e prazo de cancelamento 23h59.'));
  const grade = el('div', 'agenda-semana');
  for (const dia of agendaSemana(estado.cobrancas, hoje)) grade.append(cartaoDia(dia, hoje));
  agenda.append(grade);
  frag.append(agenda);

  const assinantes = el('section', 'painel');
  assinantes.append(txt('h2', 'Assinantes e autorização'));
  const gradeAss = el('div', 'grade-assinantes');
  for (const a of estado.assinantes) {
    const c = el('article', 'assinante');
    c.append(
      el('span', `carimbo ${a.autorizacao}`, ROTULO_AUT[a.autorizacao]),
      txt('h3', a.nome),
      txt('p', `${a.plano} · ${formatarBRL(a.valor)}/mês · teto ${formatarBRL(a.valorMaximo)}`),
      el('p', 'ajuda', `Vence dia ${a.diaVencimento} · ${a.psp} · tarifa ${formatarBRL(a.tarifa)}/débito · ${a.contato}`),
    );
    gradeAss.append(c);
  }
  assinantes.append(gradeAss);
  const gerar = el('form', 'linha-gerar');
  const competencia = entrada('competencia', 'month', hoje.slice(0, 7), { required: '' });
  const botaoGerar = el('button', 'botao primario', 'Gerar cobranças da competência');
  botaoGerar.type = 'submit';
  gerar.append(campo('Competência', 'só autorizados; gerar de novo não duplica', competencia), botaoGerar);
  gerar.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const novas = gerarCobrancas(estado.assinantes, competencia.value, estado.cobrancas);
    if (!novas.length) { toast('Nenhuma cobrança nova: já geradas ou nenhum autorizado nesta competência.'); return; }
    estado.cobrancas = [...estado.cobrancas, ...novas];
    auditar('cobrancas-geradas', `${novas.length} cobranças ${competencia.value} (chave de idempotência por assinante)`);
    salvar(); render();
    toast(`${novas.length} cobrança(s) gerada(s) na janela de envio.`);
  });
  assinantes.append(gerar);
  frag.append(assinantes);

  const cobrancas = el('section', 'painel');
  cobrancas.append(txt('h2', 'Cobranças e próxima ação'));
  if (!estado.cobrancas.length) {
    const vazio = el('p', 'ajuda', 'Nenhuma cobrança ainda, gere a competência acima para ver a próxima ação de cada assinante.');
    vazio.dataset.estado = 'vazio';
    cobrancas.append(vazio);
  } else {
    const tabela = el('table', 'tabela');
    const thead = el('thead');
    const trh = el('tr');
    for (const t of ['Assinante', 'Competência', 'Valor', 'Envio', 'Vencimento', 'Status', 'Próxima ação', 'Registrar']) trh.append(txt('th', t));
    thead.append(trh);
    const tbody = el('tbody');
    for (const c of [...estado.cobrancas].sort((x, y) => x.vencimento.localeCompare(y.vencimento))) tbody.append(linhaCobranca(c, hoje));
    tabela.append(thead, tbody);
    const rolagem = el('div', 'rolagem');
    rolagem.append(tabela);
    cobrancas.append(rolagem);
  }
  frag.append(cobrancas);

  if (mensagemAtual) {
    const secao = el('section', 'painel modelo');
    secao.id = 'modelo-whatsapp';
    secao.append(txt('h2', 'Modelo de mensagem WhatsApp'), el('p', 'ajuda', 'Modelo pronto para copiar, sem credencial da API oficial, nada é enviado automaticamente.'));
    const area = el('textarea');
    area.id = 'texto-modelo';
    area.rows = 4;
    area.value = mensagemAtual;
    area.setAttribute('aria-label', 'Texto do modelo de mensagem');
    const copiar = el('button', 'botao primario', 'Copiar modelo');
    copiar.type = 'button';
    copiar.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(area.value); toast('Modelo copiado.'); }
      catch { area.select(); toast('Selecione e copie o texto do modelo.'); }
    });
    secao.append(area, copiar);
    frag.append(secao);
  }

  frag.append(secaoComparador());
  frag.append(secaoNovoAssinante());

  const auditoria = el('section', 'painel');
  auditoria.append(
    txt('h2', 'Auditoria encadeada'),
    el('p', 'ajuda', verificarAuditoria(estado.auditoria)
      ? `Trilha íntegra: ${estado.auditoria.length} registro(s), cada um ligado ao hash do anterior. Cobrança indevida se investiga com trilha, espírito da Resolução BCB 597/2026.`
      : 'Trilha adulterada: a verificação de hash falhou.'),
  );
  const lista = el('ol', 'trilha');
  for (const elo of [...estado.auditoria].slice(-8).reverse()) {
    lista.append(txt('li', `${elo.quando.slice(0, 16).replace('T', ' ')} · ${elo.evento} · ${elo.detalhe} · #${elo.hash}`));
  }
  auditoria.append(lista);
  const acoes = el('div', 'linha-acoes');
  const botoes = [
    ['Exportar CSV', () => baixar('pix-automatico-cobrancas.csv', exportarCSV(estado.assinantes, estado.cobrancas), 'text/csv')],
    ['Exportar relatório Markdown', () => baixar('pix-automatico-agenda.md', relatorioMarkdown(estado.assinantes, estado.cobrancas, hoje), 'text/markdown')],
    ['Exportar JSON (backup)', () => baixar('pix-automatico-backup.json', exportarEstado(estado.assinantes, estado.cobrancas, estado.auditoria), 'application/json')],
    ['Apagar dados deste aparelho', apagarDados],
  ];
  for (const [rotulo, fn] of botoes) {
    const b = el('button', 'botao', rotulo);
    b.type = 'button';
    b.addEventListener('click', fn);
    acoes.append(b);
  }
  const importar = entrada('importar-json', 'file', '', { accept: 'application/json' });
  importar.addEventListener('change', async () => {
    const arquivo = importar.files?.[0];
    if (!arquivo) return;
    if (arquivo.size > 512000) { toast('Arquivo maior que o limite de importação, nada foi importado.'); return; }
    mostrarCarregando('Carregando o backup e conferindo a trilha de auditoria…');
    const importado = validarImportacao(await arquivo.text());
    if (!importado) { render(); toast('Backup recusado por inteiro: trilha adulterada, ID duplicado, cobrança acima do teto autorizado ou fora da competência, nada foi importado.'); return; }
    estado = { ...importado, demo: false };
    auditar('importacao', `${importado.assinantes.length} assinantes, ${importado.cobrancas.length} cobranças`);
    salvar(); render();
    toast('Backup importado e conferido.');
  });
  acoes.append(campo('Importar backup JSON', null, importar));
  auditoria.append(acoes);
  frag.append(auditoria);
  return frag;
}

function renderMetodo() {
  const frag = document.createDocumentFragment();
  const secao = el('section', 'painel metodo');
  secao.append(
    txt('h1', 'Regras e fontes'),
    txt('p', 'O Pix Automático troca boleto e cartão na recorrência: o pagador autoriza uma única vez no banco dele, com valor máximo, e cada mês a cobrança é enviada com antecedência para o débito acontecer na madrugada do vencimento.'),
  );
  secao.append(faixaJanela());
  const lista = el('ul', 'regras');
  const itens = [
    'Autorização única do pagador, com valor máximo: cobrança acima do teto não é aceita aqui nem deve ser enviada ao PSP.',
    `Cobrança enviada de ${REGRAS.janelaMaxDias} até ${REGRAS.janelaMinDias} dias antes do vencimento, fora da janela, esta ferramenta recusa a data de envio.`,
    'Cancelamento de um débito específico até as 23h59 da véspera (fuso America/Sao_Paulo), sem cancelar a autorização inteira.',
    'Débito na madrugada, entre 0h e 8h; se faltar saldo, nova tentativa entre 18h e 21h do mesmo dia.',
    `Tarifa do recebedor levantada em 05/12/2026: ${formatarBRL(REGRAS.tarifaMin)} a ${formatarBRL(REGRAS.tarifaMax)} por débito, compare antes de fechar com o PSP.`,
    'Resolução BCB 597/2026: monitoramento de cobrança indevida, por isso cada ação aqui entra numa trilha de auditoria encadeada por hash.',
    'Honestidade: esta demo é local e NÃO processa Pix, não guarda chave Pix, CPF ou senha, e não envia WhatsApp sem a API oficial. A arquitetura cloud gratuita e onde o PSP entraria estão em docs/architecture.md do repositório.',
  ];
  for (const item of itens) lista.append(txt('li', item));
  secao.append(lista);
  const exemplo = janelaEnvio('2026-12-20');
  const prazo = prazoCancelamento('2026-12-20');
  secao.append(el('p', 'ajuda', `Exemplo: vencimento 20/12/2026 → enviar entre ${formatarData(exemplo.inicio)} e ${formatarData(exemplo.fim)}; cancelar até ${formatarData(prazo.data)} às ${prazo.hora} (${prazo.fuso}). Fonte das regras/tarifas: ${REGRAS.fonte} (data-base ${formatarData(REGRAS.fonteData)}).`));
  frag.append(secao);
  return frag;
}

function mostrarCarregando(mensagem) {
  app.setAttribute('aria-busy', 'true');
  const caixa = el('div', 'estado-carregando');
  caixa.dataset.estado = 'carregando';
  caixa.setAttribute('role', 'status');
  const barra = el('div', 'skeleton skeleton-agenda');
  barra.setAttribute('aria-hidden', 'true');
  caixa.append(barra, txt('p', mensagem));
  app.prepend(caixa);
  return caixa;
}
function render() {
  const rota = location.hash.replace('#', '') || '/';
  app.replaceChildren(rota.startsWith('/metodo') ? renderMetodo() : renderAgenda());
  app.setAttribute('aria-busy', 'false');
  // Atalho do app instalado (ESP-07/A125): #/novo abre a agenda já
  // rolada até o cadastro de assinante.
  if (rota.startsWith('/novo')) {
    document.getElementById('novo-assinante')?.scrollIntoView({ block: 'start' });
  }
}
window.addEventListener('hashchange', render);
if (brutoSalvo() && !ehCifrado(brutoSalvo())) salvar();
if (!persistenciaPronta) {
  lerCifrado(localStorage, CHAVE, COFRE_DB).then((texto) => {
    const carregado = texto ? estadoDeTexto(texto) : null;
    if (carregado) estado = carregado;
    persistenciaPronta = true;
    render();
  });
}
render();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline é bônus, nunca quebra a tela */ });
}
