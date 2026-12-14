// Tela do administrador: lista alunos e define o VIP. As funções no servidor recusam quem não é admin.
import { montar, rpc, h, dataHora } from './comum.js';

montar('conta');
const $ = (id) => document.getElementById(id);

async function listar() {
  try {
    const alunos = await rpc('admin_alunos');
    const agora = new Date();
    $('lista').replaceChildren(...(alunos.length ? alunos.map((a) => {
      const ate = a.vip_ate ? new Date(a.vip_ate) : null, ativo = a.admin || (ate && ate > agora);
      return h('tr', {}, h('td', {}, a.email),
        h('td', { class: ativo ? 'verde' : 'sub' }, a.admin ? 'admin' : ate ? dataHora(a.vip_ate) + (ativo ? '' : ' (venceu)') : '—'),
        h('td', { class: 'sub' }, dataHora(a.criado_em)),
        h('td', {}, h('button', { class: 'btn sec', style: 'min-height:36px;padding:0 12px', onclick: () => { $('email').value = a.email; $('email').focus(); } }, 'Editar')));
    }) : [h('tr', {}, h('td', { colspan: 4, class: 'vazio' }, 'Nenhum aluno ainda.'))]));
  } catch (e) {
    $('lista').replaceChildren(h('tr', {}, h('td', { colspan: 4, class: 'vazio' }, 'Só o administrador vê esta página. Entre com a conta de admin.')));
  }
}

$('form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const dias = +$('dias').value;
  const ate = new Date(Date.now() + dias * 86400000).toISOString();
  try {
    await rpc('admin_definir_vip', { p_email: $('email').value, p_ate: dias > 0 ? ate : new Date().toISOString() });
    $('msg').replaceChildren(h('div', { class: 'msg ok' }, dias > 0 ? `VIP liberado por ${dias} dias.` : 'VIP removido.'));
    listar();
  } catch (e) {
    $('msg').replaceChildren(h('div', { class: 'msg erro' }, /nao encontrado/.test(e.message) ? 'Nenhum aluno com esse e-mail. Ele precisa criar a conta primeiro.' : 'Não deu certo: ' + e.message));
  }
});
listar();
