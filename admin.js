// Painel de admin: status do script, números, alunos com VIP rápido e últimos sinais.
// As funções admin_* no servidor recusam quem não é admin; esta tela só mostra o resultado.
import { montar, rpc, h, dataHora, hora, ROTULO, SETA, RES } from './comum.js?v=20261215c';

montar('conta');
const $ = (id) => document.getElementById(id);
const DIA = 86400000;
let alunos = [];

function numero(rotulo, valor, cor) {
  return h('div', { class: 'card' }, h('div', { class: 'rot' }, rotulo), h('div', { class: 'disp ' + (cor || ''), style: 'font-size:34px;font-weight:900;margin-top:8px' }, valor));
}

async function resumo() {
  const r = await rpc('admin_resumo');
  const desde = r.ultimo_recebido ? (new Date(r.agora) - new Date(r.ultimo_recebido)) / 60000 : null;
  const ok = desde != null && desde < 5;   // o script manda algo pelo menos a cada poucos minutos quando o mercado está aberto
  $('script').className = 'msg ' + (ok ? 'ok' : 'erro');
  $('script').textContent = desde == null ? 'Script: nenhum sinal recebido ainda' :
    (ok ? 'Script online' : 'Script parado?') + ' · último envio há ' + (desde < 1 ? 'menos de 1 min' : Math.round(desde) + ' min');
  $('numeros').replaceChildren(numero('Alunos', r.alunos), numero('VIPs ativos', r.vips, 'verde'),
    numero('Novos em 7 dias', r.novos_7d), numero('Sinais hoje', r.sinais_hoje), numero('Pendentes agora', r.pendentes, r.pendentes > 3 ? 'amarelo' : ''));
  $('sinais').replaceChildren(...(r.ultimos.length ? r.ultimos.map((s) => h('div', { class: 'linha-s', style: 'padding:9px 12px' },
    h('span', { class: 'h mono' }, hora(s.entry_time)), h('span', { class: 'a' }, s.asset),
    h('span', { class: 'mono ' + (s.direction === 'CALL' ? 'verde' : 'vermelho'), style: 'font-size:12px;font-weight:700' }, SETA[s.direction] + ' ' + ROTULO[s.direction]),
    h('span', { class: 'pilula ' + s.result, style: 'width:76px' }, RES[s.result] || '⏳'))) : [h('div', { class: 'vazio' }, 'Nenhum sinal ainda.')]));
}

function desenharAlunos() {
  const q = $('busca').value.trim().toLowerCase(), agora = Date.now();
  const soVip = $('soVip').checked;
  const lista = alunos.filter((a) => (!q || (a.email || '').toLowerCase().includes(q)) && (!soVip || a.admin || new Date(a.vip_ate || 0).getTime() > agora));
  $('lista').replaceChildren(...(lista.length ? lista.map((a) => {
    const ate = a.vip_ate ? new Date(a.vip_ate).getTime() : 0, ativo = ate > agora;
    const status = a.admin ? h('span', { class: 'verde' }, 'admin') : ativo ? h('span', { class: 'verde' }, 'VIP até ' + dataHora(a.vip_ate)) :
      h('span', { class: 'sub' }, ate ? 'VIP venceu ' + dataHora(a.vip_ate) : 'sem VIP');
    const dar = (dias) => definir(a.email, new Date(Math.max(agora, ate) + dias * DIA).toISOString(), `+${dias} dias para ${a.email}.`);
    const bt = (txt, fn, sec) => h('button', { class: 'btn' + (sec ? ' sec' : ''), style: 'min-height:36px;padding:0 10px;font-size:13px', onclick: fn }, txt);
    return h('tr', {}, h('td', {}, a.email), h('td', {}, status), h('td', { class: 'sub' }, a.sem_conta ? 'ainda sem conta' : dataHora(a.criado_em)),
      h('td', {}, a.admin ? '' : h('div', { style: 'display:flex;gap:6px' }, bt('+7', () => dar(7)), bt('+30', () => dar(30)),
        ativo && bt('Tirar', () => definir(a.email, new Date().toISOString(), `VIP removido de ${a.email}.`), true))));
  }) : [h('tr', {}, h('td', { colspan: 4, class: 'vazio' }, alunos.length ? 'Nenhum e-mail com esse texto.' : 'Nenhum aluno ainda.'))]));
}

async function carregarAlunos() { alunos = await rpc('admin_alunos'); desenharAlunos(); }

async function definir(email, ate, texto) {
  try {
    await rpc('admin_definir_vip', { p_email: email, p_ate: ate });
    $('msg').replaceChildren(h('div', { class: 'msg ok' }, texto));
    await Promise.all([carregarAlunos(), resumo()]);
  } catch (e) {
    $('msg').replaceChildren(h('div', { class: 'msg erro' }, /email invalido/.test(e.message) ? 'E-mail inválido.' : 'Não deu certo: ' + e.message));
  }
}

$('form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const email = $('email').value.trim(), dias = +$('dias').value;
  const atual = alunos.find((a) => (a.email || '').toLowerCase() === email.toLowerCase());
  const base = Math.max(Date.now(), atual && atual.vip_ate ? new Date(atual.vip_ate).getTime() : 0);   // soma ao VIP que ainda está valendo
  definir(email, new Date(base + dias * DIA).toISOString(), `VIP liberado por ${dias} dias para ${email}.`);
});
$('busca').addEventListener('input', desenharAlunos);
$('soVip').addEventListener('change', desenharAlunos);

function mostrarModo(ligado) {
  const b = $('modo');
  b.textContent = ligado ? 'Modo retração: LIGADO' : 'Modo retração: DESLIGADO';
  b.className = 'btn' + (ligado ? '' : ' sec');
  b.setAttribute('aria-pressed', ligado ? 'true' : 'false');
  b.dataset.ligado = ligado ? '1' : '';
}
$('modo').addEventListener('click', async () => {
  const b = $('modo'), novo = !b.dataset.ligado;
  b.disabled = true;
  try { await rpc('admin_definir_modo_retracao', { p_ligado: novo }); mostrarModo(novo); }
  catch (e) { $('msg').replaceChildren(h('div', { class: 'msg erro' }, 'Não deu para mudar o modo: ' + e.message)); }
  b.disabled = false;
});

async function iniciar() {
  try { await Promise.all([resumo(), carregarAlunos(), rpc('modo_retracao').then(mostrarModo)]); $('painel').hidden = false; }
  catch (e) { $('negado').hidden = false; $('script').hidden = true; return; }
  setInterval(() => { if (!document.hidden) resumo().catch(() => {}); }, 30000);
}
iniciar();
