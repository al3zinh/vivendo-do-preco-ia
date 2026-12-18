// Painel ao vivo: card do sinal, placar, sala (últimos) e ranking.
import { montar, rpc, h, svg, ICONE, ROTULO, hora, mss, linhaSinal, apitar, somLigado, barraFiltros, filtro } from './comum.js?v=20261217b';

const elSinal = document.getElementById('sinal');
let dados = null, offset = 0, chave = null, refTempo = null, refAnel = null, refResto = null, refEq = null, refPassou = null, refSub = null;
const FRASES = ['Lendo as defesas', 'Procurando travamento', 'Medindo a retração', 'Contando confluências', 'Varrendo os ativos'];
const fimSinal = (s) => new Date(s.entry_time).getTime() + (s.expiration_minutes || 1) * 60000;
const ANEL = 2 * Math.PI * 52;

montar('sinal', (on) => { if (refEq) refEq.style.display = on ? '' : 'none'; });
// trocar o modo ou os ativos não é sinal novo: não apita
document.querySelector('.palco').before(barraFiltros(() => { chave = null; dados = null; buscarAoVivo(); buscarPlacar(); }));
// quantos ativos a IA lê
rpc('ativos_lista').then((l) => { if (l && l.length) document.getElementById('leitura').textContent = l.length + ' ativos lidos a cada vela de 1 minuto: defesas, travamentos e retrações.'; }).catch(() => {});
const ARCO = 2 * Math.PI * 50;

function desenharSinal(novo) {
  const s = dados.sinal;
  refTempo = refAnel = refResto = refEq = refPassou = refSub = null;
  elSinal.className = 'sinal';
  elSinal.replaceChildren();
  if (!s || Date.now() + offset >= fimSinal(s)) {   // sem sinal, ou o tempo acabou: o robô volta a analisar
    refSub = h('div', { class: 'sub', style: 'font-size:13px;min-height:18px' }, FRASES[0] + '…');
    elSinal.append(h('div', { class: 'rot' }, 'Sinal ao vivo · M1'), robo(),
      h('div', { style: 'font-size:17px;font-weight:700;margin-top:14px' }, 'IA ', h('span', { class: 'verde' }, 'analisando'), ' o mercado', h('span', { class: 'pontos' })),
      refSub, h('div', { class: 'sub', style: 'font-size:12px;margin-top:4px' }, 'O próximo sinal aparece aqui.'));
    return;
  }
  refEq = h('span', { class: 'eq', style: somLigado() ? null : 'display:none' }, h('i'), h('i'), h('i'));
  const topo = h('div', { class: 'rot', style: 'display:flex;align-items:center' }, 'Sinal ao vivo · ' + (s.timeframe || 'M1'), refEq);
  if (s.bloqueado) {
    elSinal.append(topo, h('div', { class: 'ativo disp' }, s.asset),
      h('div', { class: 'tranca' }, svg(ICONE.cadeado, 34, '#8E97AD'), 'Direção liberada só para VIP',
        h('a', { class: 'btn', href: dados.logado ? 'planos.html' : 'conta.html' }, dados.logado ? 'Liberar com VIP' : 'Entrar para ver')),
      h('div', { class: 'sub mono', style: 'font-size:12px;margin-top:14px' }, 'entrada ' + hora(s.entry_time)));
    return;
  }
  const d = s.direction === 'PUT' ? 'PUT' : 'CALL', cor = d === 'CALL' ? '#00F084' : '#FF3D5E';
  elSinal.classList.add(d);
  if (novo) { elSinal.classList.add('novo'); setTimeout(() => elSinal.classList.remove('novo'), 2200); }
  const ns = 'http://www.w3.org/2000/svg', anel = document.createElementNS(ns, 'svg');
  anel.setAttribute('viewBox', '0 0 116 116'); anel.setAttribute('width', '116'); anel.setAttribute('height', '116');
  const fundo = document.createElementNS(ns, 'circle');
  for (const [k, v] of Object.entries({ cx: 58, cy: 58, r: 52, fill: 'none', stroke: '#1D2436', 'stroke-width': 8 })) fundo.setAttribute(k, v);
  refAnel = document.createElementNS(ns, 'circle');
  for (const [k, v] of Object.entries({ cx: 58, cy: 58, r: 52, fill: 'none', stroke: cor, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-dasharray': ANEL, transform: 'rotate(-90 58 58)' })) refAnel.setAttribute(k, v);
  anel.append(fundo, refAnel);
  refTempo = h('b', { class: 'mono' }); refResto = h('span', {}, 'expira');
  refPassou = h('div', { class: 'passou', hidden: true }, '⏱ Passou dos 30 s: não pegue mais esta operação');
  // append nativo escreve 'false' na tela: tira os itens vazios (selo forte, força)
  elSinal.append(...[topo, h('div', { class: 'ativo disp' }, s.asset),
    h('div', { class: 'dir disp' }, svg(d === 'CALL' ? ['M12 20V4', 'M5 11l7-7 7 7'] : ['M12 4v16', 'M5 13l7 7 7-7'], 80, cor, 2.6), ROTULO[d]),
    h('div', { class: 'anel' }, anel, h('div', {}, refTempo, refResto)),
    s.forte && h('div', { class: 'selo', title: 'Sinal forte: 6+ defesas (forex 9+), travou, sem mão reduzida' }, '★ SINAL FORTE'),
    s.forca != null && h('div', { class: 'forca', title: 'Nota de força do sinal (80 a 98), pelas defesas, a mão e o travamento. Não é a % de acerto.' },
      'FORÇA', h('span', { class: 'barra-f2' }, h('i', { style: 'width:' + Math.round((s.forca - 78) / 20 * 100) + '%' })), h('b', { class: 'mono' }, s.forca)),
    h('div', { class: 'sub mono', style: 'font-size:12px;margin-top:14px' }, 'entrada ' + hora(s.entry_time) + ' · ' + (s.expiration_minutes || 1) + ' min')].filter(Boolean));
  // só o preço da retração (o ponto principal), na cor da operação
  const pr = s.retracao_preco ?? (s.retracao && s.retracao[0] ? s.retracao[0].preco : null);
  if (pr != null) {
    const ret = filtro().p_retracao;
    if (ret) elSinal.append(h('div', { class: 'aviso-ret' }, 'Entre só na linha da retração do gráfico. Não chegou até os 32 s? Não entre.'));
  }
  elSinal.append(refPassou);
  tique();
}

// robô "IA" analisando o mercado
function robo() {
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, a, ...f) => { const e = document.createElementNS(ns, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...f); return e; };
  return el('svg', { class: 'robo', width: 220, height: 120, viewBox: '0 0 170 92', 'aria-hidden': 'true' },
    el('polyline', { class: 'graf', points: '4,80 22,70 36,76 52,58 66,64 82,46 98,52 114,34 130,40 146,22 166,28', fill: 'none', stroke: '#00F084', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '.55' }),
    el('rect', { class: 'scan', x: 4, y: 14, width: 2, height: 72, fill: '#00F084', opacity: '.35' }),
    el('g', { class: 'cab' },
      el('line', { x1: 85, y1: 6, x2: 85, y2: 16, stroke: '#3A4560', 'stroke-width': 2 }),
      el('circle', { class: 'ant', cx: 85, cy: 5, r: 3.5, fill: '#00F084' }),
      el('rect', { x: 60, y: 16, width: 50, height: 38, rx: 12, fill: '#141B2B', stroke: '#2A3550', 'stroke-width': 1.5 }),
      el('rect', { x: 66, y: 24, width: 38, height: 18, rx: 9, fill: '#030507' }),
      el('g', { class: 'olho' }, el('circle', { cx: 77, cy: 33, r: 3.6, fill: '#00F084' }), el('circle', { cx: 93, cy: 33, r: 3.6, fill: '#00F084' })),
      el('rect', { x: 77, y: 46, width: 16, height: 3, rx: 1.5, fill: '#2A3550' }),
      el('rect', { x: 55, y: 30, width: 5, height: 10, rx: 2, fill: '#2A3550' }), el('rect', { x: 110, y: 30, width: 5, height: 10, rx: 2, fill: '#2A3550' })));
}

function tique() {
  if (refSub) refSub.textContent = FRASES[Math.floor(Date.now() / 2200) % FRASES.length] + '…';
  const s = dados && dados.sinal;
  if (!s || !refTempo) return;
  if (Date.now() + offset >= fimSinal(s)) return desenharSinal(false);   // acabou o tempo: tira o sinal da tela
  const passou = Date.now() + offset - new Date(s.entry_time).getTime() > 30000;
  elSinal.classList.toggle('tarde', passou);
  if (refPassou) refPassou.hidden = !passou;
  const total = (s.expiration_minutes || 1) * 60000;
  const resta = new Date(s.entry_time).getTime() + total - (Date.now() + offset);
  refTempo.textContent = mss(resta);
  refResto.textContent = resta > 0 ? 'expira' : 'resultado…';
  refAnel.setAttribute('stroke-dashoffset', ANEL * (1 - Math.max(0, Math.min(1, resta / total))));
}

function desenharSala() {
  const sala = document.getElementById('sala');
  const ult = dados.ultimos || [];
  sala.replaceChildren(...(ult.length ? ult.slice(0, 8).map(linhaSinal) : [h('div', { class: 'vazio' }, 'Nenhum sinal fechado ainda.')]));
}

// fita no topo: variação de 24 h de cada ativo (duas voltas seguidas para rolar sem emenda)
async function desenharFita() {
  let lista = [];
  try { lista = await rpc('variacao_ativos'); } catch (e) { return; }
  if (!lista.length) return;
  const itens = lista.map((a) => h('span', { class: 'fita-i' }, h('b', {}, a.ativo), ' ',
    h('span', { class: a.pct >= 0 ? 'verde' : 'vermelho' }, (a.pct >= 0 ? '▲ +' : '▼ ') + Number(a.pct).toFixed(2).replace('.', ',') + '%')));
  document.getElementById('fita').replaceChildren(...itens, ...itens.map((n) => n.cloneNode(true)));
}
desenharFita(); setInterval(() => { if (!document.hidden) desenharFita(); }, 60000);

async function buscarAoVivo() {
  if (document.hidden) return;
  try {
    const d = await rpc('sinal_ao_vivo', filtro());
    offset = new Date(d.agora).getTime() - Date.now();
    const s = d.sinal, k = s ? s.signal_id + '|' + (s.bloqueado ? 0 : 1) : '';
    const novo = chave !== null && !!s && s.signal_id !== (chave.split('|')[0]);
    const mudou = k !== chave || JSON.stringify(d.ultimos) !== JSON.stringify(dados && dados.ultimos);
    mostrarPlacar(d.placar);
    dados = d;
    if (k !== chave) { desenharSinal(novo); if (novo) apitar(); }
    chave = k;
    if (mudou) desenharSala();
  } catch (e) {
    if (!dados) elSinal.replaceChildren(h('div', { class: 'vazio' }, 'Sem conexão. Tentando de novo…'));
  }
}

// placar de hoje, no modo e com os ativos escolhidos (o "não pegou" só aparece no modo retração)
function mostrarPlacar(p) {
  if (!p) return;
  const ret = filtro().p_retracao;
  document.getElementById('pWin').textContent = p.win;
  document.getElementById('pLoss').textContent = p.loss;
  document.getElementById('pNao').textContent = p.nao_pegou ?? 0;
  document.getElementById('pNaoBox').hidden = !ret;
  document.getElementById('placar').classList.toggle('q5', ret);
  document.getElementById('pTaxa').textContent = p.taxa == null ? '–' : Math.round(p.taxa) + '%';
  const arco = document.getElementById('arcoTaxa');
  arco.style.strokeDasharray = ARCO; arco.style.strokeDashoffset = ARCO * (1 - (p.taxa || 0) / 100);
}

async function buscarPlacar() {
  if (document.hidden) return;
  try {
    const e = await rpc('estatisticas', filtro());
    mostrarPlacar(e.periodos.hoje);
    document.getElementById('pSeq').textContent = e.seq_max_hoje;
    const rank = document.getElementById('rank');
    rank.replaceChildren(...(e.ranking.length ? e.ranking.map((r, i) => h('div', {},
      h('div', { class: 't' }, h('span', {}, h('span', { class: 'mono sub' }, (i + 1) + 'º '), r.ativo),
        h('span', { class: 'mono', style: 'font-weight:700' }, String(r.taxa).replace('.', ',') + '% ', h('span', { class: 'sub', style: 'font-weight:500' }, r.win + '/' + r.total))),
      h('div', { class: 'barra' }, h('i', { style: 'width:' + Math.max(2, r.taxa) + '%' })))) : [h('div', { class: 'vazio' }, 'Sem sinais fechados hoje.')]));
  } catch (e) { /* tenta de novo no próximo ciclo */ }
}

buscarAoVivo(); buscarPlacar();
setInterval(buscarAoVivo, 5000);
setInterval(buscarPlacar, 30000);
setInterval(tique, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { buscarAoVivo(); buscarPlacar(); } });
