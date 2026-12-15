// Painel ao vivo: card do sinal, placar, sala (últimos) e ranking.
import { montar, rpc, h, svg, ICONE, ROTULO, hora, mss, linhaSinal, apitar, somLigado, barraFiltros, filtro } from './comum.js';

const elSinal = document.getElementById('sinal');
let dados = null, offset = 0, chave = null, refTempo = null, refAnel = null, refResto = null, refEq = null;
const ANEL = 2 * Math.PI * 52;

montar('sinal', (on) => { if (refEq) refEq.style.display = on ? '' : 'none'; });
// trocar o modo ou os ativos não é sinal novo: não apita
document.querySelector('.conteudo').prepend(barraFiltros(() => { chave = null; dados = null; buscarAoVivo(); buscarPlacar(); }));
const precoTxt = (v) => String(+(+v).toPrecision(10));

function desenharSinal(novo) {
  const s = dados.sinal;
  refTempo = refAnel = refResto = refEq = null;
  elSinal.className = 'sinal';
  elSinal.replaceChildren();
  if (!s) {
    elSinal.append(h('div', { class: 'rot' }, 'Sinal ao vivo · M1'), h('div', { class: 'vazio', style: 'font-size:16px' }, 'Analisando o mercado…'), h('div', { class: 'sub', style: 'font-size:13px' }, 'O próximo sinal aparece aqui.'));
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
  const chips = h('div', { class: 'chips' });
  if (s.nome) chips.append(h('span', { class: 'chip mono' }, s.nome));
  if (s.defesas != null) chips.append(h('span', { class: 'chip mono' }, s.defesas + ' defesas'));
  if (s.mao) chips.append(h('span', { class: 'chip' + (/aumentar/i.test(s.mao) ? ' alta' : '') }, s.mao));
  elSinal.append(topo, h('div', { class: 'ativo disp' }, s.asset),
    h('div', { class: 'dir disp' }, svg(d === 'CALL' ? ['M12 20V4', 'M5 11l7-7 7 7'] : ['M12 4v16', 'M5 13l7 7 7-7'], 80, cor, 2.6), ROTULO[d]),
    h('div', { class: 'anel' }, anel, h('div', {}, refTempo, refResto)),
    chips, h('div', { class: 'sub mono', style: 'font-size:12px;margin-top:14px' }, 'entrada ' + hora(s.entry_time) + ' · ' + (s.expiration_minutes || 1) + ' min'));
  // só o preço da retração (o ponto principal), na cor da operação
  const pr = s.retracao_preco ?? (s.retracao && s.retracao[0] ? s.retracao[0].preco : null);
  if (pr != null) {
    const ret = filtro().p_retracao;
    elSinal.append(h('div', { class: 'ret' }, h('span', {}, ret ? 'ENTRE SÓ NA RETRAÇÃO' : 'RETRAÇÃO'), h('b', { class: 'mono' }, precoTxt(pr))));
    if (ret) elSinal.append(h('div', { class: 'aviso-ret' }, 'Não chegou na linha até os 32 s? Não entre: conta como "não pegou".'));
  }
  tique();
}

function tique() {
  const s = dados && dados.sinal;
  if (!s || !refTempo) return;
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
  document.getElementById('pTaxa').textContent = p.taxa == null ? '–' : String(p.taxa).replace('.', ',') + '%';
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
