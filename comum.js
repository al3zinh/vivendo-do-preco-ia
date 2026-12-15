// Partes comuns: conexão com o Supabase, topo, menu de baixo (celular), relógio, sino e ajudantes.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPA_URL = 'https://lnneobipnlzrlizaigez.supabase.co';
export const SUPA_KEY = 'sb_publishable_uOa0hrWxD0_P9ndq6imzqA_It7g0j7A';   // chave pública (pode ficar no site)
export const sb = createClient(SUPA_URL, SUPA_KEY);

export const ROTULO = { CALL: 'COMPRA', PUT: 'VENDA' };   // o servidor guarda CALL/PUT; o aluno vê compra/venda
export const SETA = { CALL: '↑', PUT: '↓' };
export const RES = { WIN: '✓ WIN', LOSS: '✕ LOSS', NAO_PEGOU: 'NÃO PEGOU' };
const TZ = 'America/Sao_Paulo';
export const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
export const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export const mss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// Cria elemento com texto seguro: h('div', {class:'x'}, 'texto', filho)
export function h(tag, attrs, ...filhos) {
  const el = document.createElement(tag);
  for (const k in attrs || {}) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), attrs[k]);
    else if (attrs[k] != null && attrs[k] !== false) el.setAttribute(k, attrs[k]);
  }
  for (const f of filhos) if (f != null && f !== false) el.append(f.nodeType ? f : String(f));
  return el;
}
export function svg(paths, tam = 22, cor = 'currentColor', larg = 2) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({ width: tam, height: tam, viewBox: '0 0 24 24', fill: 'none', stroke: cor, 'stroke-width': larg, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  for (const d of paths) { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
}
export const ICONE = {
  sino: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10 21a2 2 0 0 0 4 0'],
  sinal: ['M3 17l5-5 4 4 8-9'], ranking: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  historico: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  conta: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
  cadeado: ['M7 11V7a5 5 0 0 1 10 0v4', 'M5 11h14v10H5z'],
};

// ----- Som do alerta (liga/desliga fica salvo neste navegador) -----
let audio = null;
export function somLigado() { try { return localStorage.getItem('vdp-som') !== '0'; } catch (e) { return true; } }
function acordarAudio() { try { audio = audio || new AudioContext(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; } }
export function apitar() {
  if (!somLigado()) return;
  acordarAudio();
  if (!audio || audio.state !== 'running') return;
  [0, 0.18].forEach((t, i) => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = i ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, audio.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t + 0.15);
    o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.16);
  });
}
addEventListener('pointerdown', acordarAudio, { once: true });

// ----- Topo, menu de baixo e aviso de risco -----
const PAGINAS = [['sinal', 'Sinal', 'index.html'], ['historico', 'Histórico', 'historico.html'], ['extensao', 'Extensão', 'extensao.html'], ['planos', 'Planos VIP', 'planos.html'], ['conta', 'Conta', 'conta.html']];
export function montar(atual, aoMudarSom) {
  const sino = h('button', { class: 'sino' + (somLigado() ? ' on' : ''), 'aria-label': 'Ligar ou desligar o alerta sonoro', title: 'Alerta sonoro',
    onclick: () => {
      const on = !somLigado();
      try { localStorage.setItem('vdp-som', on ? '1' : '0'); } catch (e) {}
      sino.classList.toggle('on', on);
      if (on) { acordarAudio(); apitar(); }
      if (aoMudarSom) aoMudarSom(on);
    } }, svg(ICONE.sino, 20));
  const relogio = h('span', { class: 'mono' });
  const tique = () => { relogio.textContent = new Date().toLocaleTimeString('pt-BR', { timeZone: TZ }); };
  tique(); setInterval(tique, 1000);
  document.body.prepend(h('header', { class: 'topo' }, h('div', { class: 'in' },
    h('a', { class: 'logo', href: 'index.html' }, h('img', { src: 'icone.png', alt: '', width: 26, height: 26, style: 'vertical-align:middle;margin-right:8px;border-radius:6px' }), 'VIVENDO DO PREÇO', h('b', {}, '.IA')),
    h('nav', { class: 'menu' }, ...PAGINAS.map(([id, nome, url]) => h('a', { href: url, class: id === atual ? 'ativo' : null }, nome))),
    h('span', { class: 'relogio' }, h('i', { class: 'pisca' }), relogio, h('span', { class: 'txt sub' }, 'Brasília')),
    sino)));
  const baixo = [['sinal', 'Sinal', 'index.html', ICONE.sinal], ['ranking', 'Ranking', 'historico.html#ranking', ICONE.ranking],
    ['historico', 'Histórico', 'historico.html', ICONE.historico], ['conta', 'Conta', 'conta.html', ICONE.conta]];
  document.body.append(
    h('p', { class: 'aviso' }, 'Opções binárias são de alto risco. Resultados passados não garantem resultados futuros. Este site não é recomendação de investimento.'),
    h('nav', { class: 'baixo' }, ...baixo.map(([id, nome, url, ic]) => h('a', { href: url, class: id === atual ? 'ativo' : null }, svg(ic), nome))));
}

// ----- Ajudantes dos sinais -----
export function linhaSinal(s) {
  const d = s.direction;
  return h('div', { class: 'linha-s' },
    h('span', { class: 'h mono' }, hora(s.entry_time)), h('span', { class: 'a' }, s.asset),
    h('span', { class: 'd mono ' + (d === 'CALL' ? 'verde' : 'vermelho') }, d ? SETA[d] + ' ' + ROTULO[d] : '—'),
    h('span', { class: 'pilula ' + s.result }, RES[s.result] || s.result));
}
export async function rpc(nome, args) {
  const { data, error } = await sb.rpc(nome, args || {});
  if (error) throw error;
  return data;
}

// ----- Preferências do aluno: modo retração e ativos que ele opera (ficam salvas neste navegador) -----
const CATS = [['todos', 'Todos'], ['cripto', 'Cripto'], ['forex', 'Forex'], ['commodities', 'Commodities']];
export function pref() {
  try { return Object.assign({ retracao: false, forcaMin: 80, cat: 'todos', ativos: [] }, JSON.parse(localStorage.getItem('vdp-pref') || '{}')); }
  catch (e) { return { retracao: false, forcaMin: 80, cat: 'todos', ativos: [] }; }
}
// argumentos das funções do servidor (sinal_ao_vivo, estatisticas, historico)
export function filtro() {
  const p = pref();
  return { p_retracao: false,   // o modo retração saiu: a retração fica só como linha no gráfico da extensão
    p_categoria: p.ativos.length ? null : p.cat, p_ativos: p.ativos.length ? p.ativos : null, p_forca_min: (p.forcaMin || 80) > 80 ? p.forcaMin : null,
    p_forte: !!p.forte, ...(p.tf === 5 ? { p_tf: 'M5' } : {}) };
}
// Botões "Modo retração" e "Ativos". aoMudar() é chamado depois de cada troca.
export function barraFiltros(aoMudar) {
  let p = pref(), lista = null;
  const salvar = () => { try { localStorage.setItem('vdp-pref', JSON.stringify(p)); } catch (e) {} mostrar(); aoMudar(); };
  const btRet = h('button', { class: 'chave', type: 'button', title: 'Ligado: só conta o WIN pego na retração; se o preço não chegou, fica "não pegou"',
    onclick: () => { p.retracao = !p.retracao; salvar(); } }, h('i', { class: 'bola' }), 'Modo retração');
  // régua: força mínima dos sinais (80 = todos)
  const valForca = h('b', { class: 'mono' }, '80');
  const regua = h('input', { type: 'range', min: 80, max: 98, step: 1, value: 80, 'aria-label': 'Força mínima dos sinais',
    oninput: (e) => { valForca.textContent = e.target.value; }, onchange: (e) => { p.forcaMin = +e.target.value; salvar(); } });
  const btForte = h('label', { class: 'chave regua-f', title: 'Arraste para escolher a força mínima dos sinais (80 = todos)' }, '★ Força mínima', regua, valForca);
  // 1 min / 5 min: qual tempo de vela o aluno opera
  const btTf = h('button', { class: 'chave', type: 'button', title: 'Tempo das velas dos sinais', onclick: () => { p.tf = p.tf === 5 ? 1 : 5; salvar(); } }, '⏱ 1 min');
  const btFortes = h('button', { class: 'chave', type: 'button', title: 'Só os sinais fortes (★)', onclick: () => { p.forte = !p.forte; salvar(); } }, h('i', { class: 'bola' }), '★ Sinais fortes');
  const btAt = h('button', { class: 'chave', type: 'button', 'aria-expanded': 'false', onclick: () => alternar() }, 'Ativos: Todos ▾');
  const caixa = h('div', { class: 'escolha card', hidden: true });
  function texto() {
    if (p.ativos.length) return p.ativos.length === 1 ? p.ativos[0] : p.ativos.length + ' ativos';
    return (CATS.find((c) => c[0] === p.cat) || CATS[0])[1];
  }
  function mostrar() {
    btRet.classList.toggle('on', p.retracao); btRet.setAttribute('aria-pressed', p.retracao ? 'true' : 'false');
    regua.value = p.forcaMin || 80; valForca.textContent = regua.value; btForte.classList.toggle('on', (p.forcaMin || 80) > 80);
    btFortes.classList.toggle('on', !!p.forte); btFortes.setAttribute('aria-pressed', p.forte ? 'true' : 'false');
    btTf.textContent = p.tf === 5 ? '⏱ 5 min' : '⏱ 1 min'; btTf.classList.toggle('on', p.tf === 5); btTf.setAttribute('aria-pressed', p.tf === 5 ? 'true' : 'false');
    btAt.lastChild.textContent = 'Ativos: ' + texto() + ' ▾';
    btAt.classList.toggle('on', p.cat !== 'todos' || p.ativos.length > 0);
    if (!caixa.hidden) desenhar();
  }
  async function alternar() {
    caixa.hidden = !caixa.hidden; btAt.setAttribute('aria-expanded', caixa.hidden ? 'false' : 'true');
    if (caixa.hidden) return;
    desenhar();
    if (!lista) { try { lista = await rpc('ativos_lista'); } catch (e) { lista = []; } desenhar(); }
  }
  function desenhar() {
    const grupos = h('div', { class: 'lista' });
    if (!lista) grupos.append(h('div', { class: 'sub' }, 'Carregando os ativos…'));
    else {
      let g = null;
      for (const a of lista) {
        if (a.categoria !== g) { g = a.categoria; grupos.append(h('div', { class: 'rot g' }, g)); }
        grupos.append(h('label', { class: 'marca' }, h('input', { type: 'checkbox', checked: p.ativos.includes(a.ativo) || null, onchange: (e) => {
          p.ativos = e.target.checked ? [...new Set([...p.ativos, a.ativo])] : p.ativos.filter((x) => x !== a.ativo);
          p.cat = 'todos'; salvar();
        } }), a.ativo));
      }
    }
    caixa.replaceChildren(h('div', { class: 'rot' }, 'Quais ativos você opera'),
      h('div', { class: 'cats' }, ...CATS.map(([id, nome]) => h('button', { type: 'button', class: 'cat' + (p.cat === id && !p.ativos.length ? ' on' : ''),
        onclick: () => { p.cat = id; p.ativos = []; salvar(); } }, nome))),
      h('div', { class: 'rot', style: 'margin-top:14px' }, 'Ou escolha cada um'), grupos);
  }
  mostrar();
  return h('div', { class: 'barra-f' }, h('div', { class: 'botoes' }, btTf, btFortes, btForte, btAt), caixa);
}
