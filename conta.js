// Entrar, criar conta, trocar senha e ver o status do VIP.
import { montar, sb, h } from './comum.js?v=20261217b';

montar('conta');
const area = document.getElementById('area');
const TRAD = {
  'Invalid login credentials': 'E-mail ou senha errados.',
  'Email not confirmed': 'Confirme seu e-mail: abra o link que enviamos e depois entre.',
  'User already registered': 'Esse e-mail já tem conta. Use "Entrar".',
};
const traduz = (e) => TRAD[e.message] || (/rate limit/i.test(e.message) ? 'Muitas tentativas. Espere alguns minutos e tente de novo.' : /at least 6/i.test(e.message) ? 'A senha precisa de pelo menos 6 caracteres.' : 'Não deu certo: ' + e.message);

function formulario(modo) {
  const email = h('input', { type: 'email', autocomplete: 'email', required: true, placeholder: 'voce@email.com' });
  const senha = h('input', { type: 'password', autocomplete: modo === 'entrar' ? 'current-password' : 'new-password', required: true, minlength: 6, placeholder: '••••••••' });
  const msg = h('div');
  const botao = h('button', { class: 'btn', type: 'submit' }, modo === 'entrar' ? 'Entrar' : 'Criar conta');
  const form = h('form', { class: 'form', onsubmit: async (ev) => {
    ev.preventDefault(); botao.disabled = true; msg.replaceChildren();
    const cred = { email: email.value.trim(), password: senha.value };
    const { data, error } = modo === 'entrar' ? await sb.auth.signInWithPassword(cred)
      : await sb.auth.signUp({ ...cred, options: { emailRedirectTo: new URL('conta.html', location.href).href } });
    botao.disabled = false;
    if (error) { msg.replaceChildren(h('div', { class: 'msg erro' }, traduz(error))); return; }
    if (modo === 'criar' && !data.session) { msg.replaceChildren(h('div', { class: 'msg ok' }, 'Conta criada. Abra o e-mail de confirmação que enviamos e depois entre.')); return; }
    mostrar();
  } },
    h('label', {}, 'E-mail', email), h('label', {}, 'Senha', senha), botao, msg);
  const esqueci = h('a', { href: '#', style: 'font-size:14px', onclick: async (ev) => {
    ev.preventDefault();
    if (!email.value.trim()) { msg.replaceChildren(h('div', { class: 'msg' }, 'Digite seu e-mail acima e clique de novo em "Esqueci a senha".')); return; }
    const { error } = await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: new URL('conta.html', location.href).href });
    msg.replaceChildren(h('div', { class: 'msg ' + (error ? 'erro' : 'ok') }, error ? traduz(error) : 'Enviamos um link para trocar a senha no seu e-mail.'));
  } }, 'Esqueci a senha');
  const outro = h('button', { class: 'btn sec', type: 'button', onclick: () => area.replaceChildren(...formulario(modo === 'entrar' ? 'criar' : 'entrar')) },
    modo === 'entrar' ? 'Não tenho conta: criar' : 'Já tenho conta: entrar');
  return [h('h1', {}, modo === 'entrar' ? 'Entrar' : 'Criar conta'),
    h('p', { class: 'sub', style: 'margin:0 0 20px' }, 'A mesma conta vale no site e na extensão.'),
    form, h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:18px' }, modo === 'entrar' ? esqueci : h('span'), outro)];
}

function novaSenha() {
  const senha = h('input', { type: 'password', autocomplete: 'new-password', minlength: 6, required: true });
  const msg = h('div');
  area.replaceChildren(h('h1', {}, 'Nova senha'), h('form', { class: 'form', onsubmit: async (ev) => {
    ev.preventDefault();
    const { error } = await sb.auth.updateUser({ password: senha.value });
    if (error) msg.replaceChildren(h('div', { class: 'msg erro' }, traduz(error)));
    else mostrar();
  } }, h('label', {}, 'Nova senha', senha), h('button', { class: 'btn', type: 'submit' }, 'Salvar'), msg));
}

async function mostrar() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { area.replaceChildren(...formulario('entrar')); return; }
  const { data: p } = await sb.from('perfis').select('email, vip_ate, admin').eq('id', session.user.id).maybeSingle();
  const vipAte = p && p.vip_ate ? new Date(p.vip_ate) : null;
  const ativo = (p && p.admin) || (vipAte && vipAte > new Date());
  area.replaceChildren(
    h('div', { class: 'rot' }, 'Sua conta'),
    h('div', { class: 'disp', style: 'font-size:20px;font-weight:800;margin:10px 0 18px;word-break:break-all' }, session.user.email),
    h('div', { class: 'msg ' + (ativo ? 'ok' : '') }, p && p.admin ? 'Administrador: vê todos os sinais.' :
      ativo ? 'VIP ativo até ' + vipAte.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + '.' : 'Sem VIP.'),
    h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-top:18px' },
      h('a', { class: 'btn', href: 'index.html' }, 'Ver sinais'),
      !ativo && h('a', { class: 'btn sec', href: 'planos.html' }, 'Planos VIP'),
      p && p.admin && h('a', { class: 'btn sec', href: 'admin.html' }, 'Admin'),
      h('button', { class: 'btn sec', onclick: async () => { await sb.auth.signOut(); mostrar(); } }, 'Sair')));
}

sb.auth.onAuthStateChange((evento) => { if (evento === 'PASSWORD_RECOVERY') novaSenha(); });
mostrar();
