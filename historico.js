// Histórico paginado com filtros, taxas por período e ranking de hoje.
import { montar, rpc, h, ROTULO, SETA, RES, dataHora, barraFiltros, filtro } from './comum.js';

montar('historico');
document.querySelector('.conteudo h1').after(barraFiltros(() => { pagina = 0; ajustarResultado(); ajustarResultado(); periodos().catch(() => {}); carregar(); }));
// no modo retração dá para filtrar os "não pegou"
function ajustarResultado() {
  const sel = $('fRes'), ret = filtro().p_retracao, op = sel.querySelector('option[value="NAO_PEGOU"]');
  if (ret && !op) sel.append(h('option', { value: 'NAO_PEGOU' }, 'NÃO PEGOU'));
  if (!ret && op) { if (sel.value === 'NAO_PEGOU') sel.value = ''; op.remove(); }
}
const POR = 50;
let pagina = 0, total = 0;
const $ = (id) => document.getElementById(id);
const num = (v) => v == null ? '–' : String(+(+v).toPrecision(8));

async function periodos() {
  const e = await rpc('estatisticas', filtro());
  const nomes = { hoje: 'Hoje', sete: 'Últimos 7 dias', trinta: 'Últimos 30 dias' };
  $('periodos').replaceChildren(...['hoje', 'sete', 'trinta'].map((k) => {
    const p = e.periodos[k];
    return h('div', { class: 'card' }, h('div', { class: 'rot' }, nomes[k]),
      h('div', { class: 'disp', style: 'font-size:38px;font-weight:900;margin:8px 0' }, p.taxa == null ? '–' : String(p.taxa).replace('.', ',') + '%'),
      h('div', { class: 'mono sub', style: 'font-size:12px' }, h('span', { class: 'verde' }, p.win + ' WIN'), ' · ', h('span', { class: 'vermelho' }, p.loss + ' LOSS'),
        filtro().p_retracao ? ' · ' + (p.nao_pegou || 0) + ' NÃO PEGOU' : ''));
  }));
  $('rank').replaceChildren(...(e.ranking.length ? e.ranking.map((r, i) => h('div', {},
    h('div', { class: 't' }, h('span', {}, h('span', { class: 'mono sub' }, (i + 1) + 'º '), r.ativo),
      h('span', { class: 'mono', style: 'font-weight:700' }, String(r.taxa).replace('.', ',') + '% ', h('span', { class: 'sub', style: 'font-weight:500' }, r.win + '/' + r.total))),
    h('div', { class: 'barra' }, h('i', { style: 'width:' + Math.max(2, r.taxa) + '%' })))) : [h('div', { class: 'vazio' }, 'Sem sinais fechados hoje.')]));
}

async function carregar() {
  $('linhas').replaceChildren(h('tr', {}, h('td', { colspan: 9, class: 'vazio' }, 'Carregando…')));
  try {
    const ret = filtro().p_retracao;
    const r = await rpc('historico', { p_dias: +$('fDias').value, p_ativo: $('fAtivo').value || null, p_resultado: $('fRes').value || null, p_limite: POR, p_offset: pagina * POR, ...filtro() });
    total = r.total;
    const sel = $('fAtivo'), atual = sel.value;
    if (sel.options.length === 1) for (const a of r.ativos.sort()) sel.append(h('option', { value: a }, a));
    sel.value = atual;
    $('linhas').replaceChildren(...(r.itens.length ? r.itens.map((s) => h('tr', {},
      h('td', { class: 'mono sub' }, dataHora(s.entry_time)), h('td', { style: 'font-weight:600' }, s.asset),
      h('td', { class: 'mono ' + (s.direction === 'CALL' ? 'verde' : 'vermelho'), style: 'font-weight:700' }, SETA[s.direction] + ' ' + ROTULO[s.direction]),
      h('td', { class: 'mono' }, s.nome || '–'), h('td', { class: 'mono' }, s.defesas ?? '–'), h('td', { class: 'sub' }, s.mao || '–'),
      h('td', { class: 'mono' }, num(ret ? (s.result === 'NAO_PEGOU' ? null : s.retracao_preco) : s.entry_price)), h('td', { class: 'mono' }, num(s.close_price)),
      h('td', {}, h('span', { class: 'pilula ' + s.result }, RES[s.result] || s.result)))) : [h('tr', {}, h('td', { colspan: 9, class: 'vazio' }, 'Nenhum sinal nesse filtro.'))]));
    const ini = total ? pagina * POR + 1 : 0, fim = Math.min(total, (pagina + 1) * POR);
    $('info').textContent = `Mostrando ${ini}–${fim} de ${total}`;
    $('ant').disabled = pagina === 0; $('prox').disabled = fim >= total;
  } catch (e) {
    $('linhas').replaceChildren(h('tr', {}, h('td', { colspan: 9, class: 'vazio' }, 'Sem conexão. Recarregue a página.')));
  }
}

for (const id of ['fDias', 'fAtivo', 'fRes']) $(id).addEventListener('change', () => { pagina = 0; carregar(); });
$('ant').addEventListener('click', () => { pagina--; carregar(); });
$('prox').addEventListener('click', () => { pagina++; carregar(); });
ajustarResultado(); periodos().catch(() => {}); carregar();
if (location.hash === '#ranking') setTimeout(() => $('ranking').scrollIntoView(), 600);
