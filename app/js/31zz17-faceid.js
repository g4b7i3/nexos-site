/* Nexos App · Entrar com Face ID (chave de acesso / passkey, padrão WebAuthn).
   É o mesmo jeito dos apps profissionais: a biometria (Face ID, Touch ID, digital ou Windows Hello) fica só no
   aparelho; o servidor de contas (Supabase Auth, passkeys) guarda apenas a chave pública e confere a assinatura.
   Nada de senha guardada no celular. Fluxo:
   - Entrar: botão "Entrar com Face ID" na tela de login e sugestão no campo de e-mail (preenchimento automático).
   - Ativar: depois de entrar com a senha (ou de terminar o cadastro) o app oferece uma vez; dá para ativar e
     remover em Perfil › Entrar com Face ID.
   O supabase.js do app é anterior às passkeys, então as quatro chamadas ao Auth são feitas aqui direto. */
'use strict';

const FID_URL = SUPABASE_URL + '/auth/v1';
const FID_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 15.5c1.4 1 3.6 1 5 0"/></svg>';

/* ---------- nome da biometria conforme o aparelho ---------- */
function fidNome() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPod/.test(ua)) return 'Face ID';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'Face ID';
  if (/Macintosh/.test(ua)) return 'Touch ID';
  if (/Android/.test(ua)) return 'biometria';
  if (/Windows/.test(ua)) return 'Windows Hello';
  return 'biometria';
}
const fidTitulo = () => (fidNome() === 'biometria' ? 'a biometria' : 'o ' + fidNome());

/* ---------- base64url <-> bytes ---------- */
const fidB64 = (buf) => {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fidBytes = (s) => {
  const p = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(p + '==='.slice((p.length + 3) % 4));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
};
function fidOpcoesCriar(o) {
  if (PublicKeyCredential.parseCreationOptionsFromJSON) return PublicKeyCredential.parseCreationOptionsFromJSON(o);
  return {
    ...o,
    challenge: fidBytes(o.challenge),
    user: { ...o.user, id: fidBytes(o.user.id) },
    excludeCredentials: (o.excludeCredentials || []).map((c) => ({ ...c, id: fidBytes(c.id) })),
  };
}
function fidOpcoesEntrar(o) {
  if (PublicKeyCredential.parseRequestOptionsFromJSON) return PublicKeyCredential.parseRequestOptionsFromJSON(o);
  return {
    ...o,
    challenge: fidBytes(o.challenge),
    allowCredentials: (o.allowCredentials || []).map((c) => ({ ...c, id: fidBytes(c.id) })),
  };
}
function fidJSON(c) {
  if (typeof c.toJSON === 'function') {
    try {
      return c.toJSON();
    } catch {}
  }
  const r = c.response,
    out = {
      id: c.id,
      rawId: c.id,
      type: 'public-key',
      clientExtensionResults: c.getClientExtensionResults ? c.getClientExtensionResults() : {},
      authenticatorAttachment: c.authenticatorAttachment || undefined,
      response: { clientDataJSON: fidB64(r.clientDataJSON) },
    };
  if (r.attestationObject) {
    out.response.attestationObject = fidB64(r.attestationObject);
    if (r.getTransports) out.response.transports = r.getTransports();
  } else {
    out.response.authenticatorData = fidB64(r.authenticatorData);
    out.response.signature = fidB64(r.signature);
    if (r.userHandle) out.response.userHandle = fidB64(r.userHandle);
  }
  return out;
}

/* ---------- chamadas ao servidor de contas ---------- */
async function fidPedir(metodo, caminho, corpo, comSessao) {
  let jwt = SUPABASE_KEY;
  if (comSessao) {
    const { data } = await sb.auth.getSession();
    if (!data || !data.session) throw Object.assign(new Error('Entre na sua conta primeiro.'), { code: 'sem_sessao' });
    jwt = data.session.access_token;
  }
  const r = await fetch(FID_URL + caminho, {
    method: metodo,
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const t = await r.text();
  let j = null;
  try {
    j = t ? JSON.parse(t) : null;
  } catch {}
  if (!r.ok) {
    const code = (j && (j.error_code || j.code)) || 'http_' + r.status;
    throw Object.assign(new Error((j && (j.msg || j.message || j.error_description)) || 'Falha ' + r.status), { code });
  }
  return j;
}

/* ---------- o aparelho e o servidor aceitam? ---------- */
let fidPronto = null;
function fidDisponivel() {
  if (fidPronto) return fidPronto;
  fidPronto = (async () => {
    try {
      if (!window.PublicKeyCredential || !navigator.credentials || !window.isSecureContext) return false;
      const plat = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
      if (!plat) return false;
      // o servidor está com as passkeys ligadas? (guarda a resposta por um dia)
      const c = store.get('nx-fid-srv', null);
      if (c && Date.now() - c.em < 864e5 && c.ok) return true;
      try {
        await fidPedir('POST', '/passkeys/authentication/options', {});
        store.set('nx-fid-srv', { ok: true, em: Date.now() });
        return true;
      } catch (e) {
        store.set('nx-fid-srv', { ok: false, em: Date.now() - 864e5 + 6 * 3600e3 }); // tenta de novo em 6 h
        return false;
      }
    } catch {
      return false;
    }
  })();
  return fidPronto;
}
// marca, neste aparelho, quem ativou (só para a tela de entrar destacar o botão e cumprimentar pelo nome)
const fidLocal = () => store.get('nx-fid', null);

/* ---------- entrar ---------- */
let fidAbort = null;
async function fidEntrar({ condicional = false } = {}) {
  if (fidAbort) fidAbort.abort();
  const ctrl = new AbortController();
  fidAbort = ctrl;
  const o = await fidPedir('POST', '/passkeys/authentication/options', {});
  const pk = fidOpcoesEntrar(o.options);
  const cred = await navigator.credentials.get({
    publicKey: pk,
    signal: ctrl.signal,
    ...(condicional ? { mediation: 'conditional' } : {}),
  });
  if (!cred) throw Object.assign(new Error('cancelado'), { name: 'NotAllowedError' });
  const s = await fidPedir('POST', '/passkeys/authentication/verify', {
    challenge_id: o.challenge_id,
    credential: fidJSON(cred),
  });
  const sess = (s && s.session) || s;
  if (!sess || !sess.access_token) throw new Error('Não foi possível abrir a sua sessão.');
  const { data, error } = await sb.auth.setSession({
    access_token: sess.access_token,
    refresh_token: sess.refresh_token,
  });
  if (error) throw error;
  return data.user;
}
function fidErroTexto(e) {
  const c = (e && e.code) || '';
  if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return '';
  if (c === 'webauthn_credential_not_found')
    return `Este ${fidNome()} não está mais ligado a uma conta da Nexos. Entre com a senha e ative de novo.`;
  if (c === 'webauthn_challenge_expired') return 'Demorou um pouco. Toque de novo para entrar.';
  if (c === 'user_banned') return 'Este acesso está bloqueado. Fale com o seu treinador.';
  if (c === 'passkey_disabled') return 'A entrada com biometria está desligada no momento. Entre com a senha.';
  return `Não foi possível entrar com ${fidTitulo()}. Tente de novo ou entre com a senha.`;
}
// tela de entrar: botão e sugestão no campo de e-mail
async function fidNaTelaDeEntrar(f, aoEntrar) {
  const lugar = document.getElementById('fid-entrar');
  if (!lugar || !(await fidDisponivel()) || !document.body.contains(lugar)) return;
  const loc = fidLocal();
  lugar.innerHTML = `<button type="button" class="btn ${loc ? '' : 'ghost '}block fid-btn" id="fid-btn">${FID_IC} Entrar com ${esc(fidNome())}</button>
    ${loc && loc.nome ? `<p class="tiny dim center" style="margin-top:6px">${esc(firstName(loc.nome))}, entre sem digitar a senha</p>` : ''}
    <div class="fid-ou"><span>ou entre com e-mail e senha</span></div>`;
  lugar.hidden = false;
  // quem já ativou neste aparelho: Face ID vira o caminho principal, a senha fica como alternativa
  if (loc) f.querySelector('button[type=submit]').classList.add('ghost');
  const msg = document.getElementById('login-msg');
  const vai = async (condicional) => {
    const b = document.getElementById('fid-btn');
    try {
      if (!condicional && b) b.disabled = true;
      const u = await fidEntrar({ condicional });
      if (msg) msg.textContent = 'Entrando…';
      await aoEntrar(u);
    } catch (e) {
      if (e && e.code === 'webauthn_credential_not_found') store.del('nx-fid');
      const t = fidErroTexto(e);
      if (t && msg && !condicional) msg.textContent = t;
      // a sugestão no campo de e-mail volta a ficar disponível
      if (!condicional && !(e && e.name === 'AbortError')) fidAutofill();
    } finally {
      if (b && document.body.contains(b)) b.disabled = false;
    }
  };
  const fidAutofill = async () => {
    try {
      if (
        PublicKeyCredential.isConditionalMediationAvailable &&
        (await PublicKeyCredential.isConditionalMediationAvailable())
      )
        vai(true);
    } catch {}
  };
  document.getElementById('fid-btn').onclick = () => vai(false);
  if (f && f.email) f.email.setAttribute('autocomplete', 'username webauthn');
  fidAutofill();
}

/* ---------- ativar neste aparelho ---------- */
async function fidAtivar() {
  const o = await fidPedir('POST', '/passkeys/registration/options', {}, true);
  const pk = fidOpcoesCriar(o.options);
  if (pk.authenticatorSelection) pk.authenticatorSelection.authenticatorAttachment ||= 'platform';
  const cred = await navigator.credentials.create({ publicKey: pk });
  if (!cred) throw Object.assign(new Error('cancelado'), { name: 'NotAllowedError' });
  const r = await fidPedir(
    'POST',
    '/passkeys/registration/verify',
    { challenge_id: o.challenge_id, credential: fidJSON(cred) },
    true,
  );
  store.set('nx-fid', { uid: S.user && S.user.id, nome: S.me && S.me.nome, em: Date.now() });
  return r;
}
function fidAtivarErro(e) {
  const c = (e && e.code) || '';
  if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return '';
  if (e && e.name === 'InvalidStateError') return `Este aparelho já está com ${fidTitulo()} ativo para a sua conta.`;
  if (c === 'webauthn_credential_exists') return `Este aparelho já está com ${fidTitulo()} ativo para a sua conta.`;
  if (c === 'too_many_passkeys')
    return 'Você chegou ao limite de aparelhos. Remova um antigo em Perfil › Entrar com Face ID.';
  return `Não foi possível ativar ${fidTitulo()} agora. Tente de novo em instantes.`;
}
// oferece uma vez depois de entrar com a senha ou de terminar o cadastro (sem insistir: "Agora não" espera 30 dias)
async function fidOferecer() {
  try {
    if (!S.user || !(await fidDisponivel())) return;
    const loc = fidLocal();
    if (loc && loc.uid === S.user.id) return;
    const nao = store.get('nx-fid-nao', null);
    if (nao && nao.uid === S.user.id && Date.now() - nao.em < 30 * 864e5) return;
    const nome = fidNome() === 'biometria' ? 'a digital ou o rosto' : fidNome();
    openSheet(
      `<div class="fid-oferta"><span class="fid-oferta-ic">${FID_IC}</span><div class="h2">Entrar com ${esc(nome)}</div>
      <p class="muted" style="margin:10px 0 6px">Da próxima vez, entre no app da Nexos só com ${esc(nome)}, sem digitar a senha.</p>
      <p class="tiny dim">A sua biometria fica só no seu celular. A Nexos não recebe a sua foto nem a sua digital.</p>
      <button type="button" class="btn block" id="fid-sim" style="margin-top:16px">Ativar ${esc(fidNome() === 'biometria' ? 'agora' : fidNome())}</button>
      <button type="button" class="btn ghost block" id="fid-nao" style="margin-top:8px">Agora não</button>
      <p class="small center" id="fid-msg" style="margin-top:10px;min-height:1.2em"></p></div>`,
      (r) => {
        r.querySelector('#fid-nao').onclick = () => {
          store.set('nx-fid-nao', { uid: S.user.id, em: Date.now() });
          closeSheet();
        };
        r.querySelector('#fid-sim').onclick = async (e) => {
          const b = e.currentTarget,
            m = r.querySelector('#fid-msg');
          b.disabled = true;
          try {
            await fidAtivar();
            closeSheet();
            toast(`Pronto! Na próxima vez, entre com ${nome}.`);
          } catch (er) {
            m.textContent = fidAtivarErro(er);
          } finally {
            b.disabled = false;
          }
        };
      },
    );
  } catch {}
}

/* ---------- Perfil › Entrar com Face ID ---------- */
async function fidPerfilItem() {
  const el = document.getElementById('fid-perfil');
  if (!el) return;
  if (!(await fidDisponivel())) return;
  const loc = fidLocal();
  const ativo = loc && S.user && loc.uid === S.user.id;
  el.innerHTML = `<span class="ativ-ic">${FID_IC}</span><div class="grow"><b>Entrar com ${esc(fidNome() === 'biometria' ? 'a biometria' : fidNome())}</b><div class="small muted">${ativo ? 'Ativo neste aparelho' : 'Entre sem digitar a senha'}</div></div>${I.chev}`;
  el.hidden = false;
  el.onclick = fidGerenciar;
}
async function fidGerenciar() {
  const nome = fidNome() === 'biometria' ? 'a biometria' : fidNome();
  openSheet(
    `<div class="h2">Entrar com ${esc(nome)}</div><p class="muted" style="margin:8px 0 14px">Aparelhos que entram na sua conta sem senha. A biometria fica só em cada aparelho.</p><div id="fid-lista"><div class="skel" style="height:64px"></div></div>
    <button type="button" class="btn block" id="fid-novo" style="margin-top:14px">${FID_IC} Ativar neste aparelho</button><p class="small center" id="fid-msg" style="margin-top:10px;min-height:1.2em"></p>`,
    async (r) => {
      const m = r.querySelector('#fid-msg');
      const pinta = async () => {
        let lista = [];
        try {
          lista = (await fidPedir('GET', '/passkeys', undefined, true)) || [];
        } catch {
          r.querySelector('#fid-lista').innerHTML = '<p class="small muted">Não foi possível carregar agora.</p>';
          return;
        }
        if (!lista.length && fidLocal() && fidLocal().uid === S.user.id) store.del('nx-fid');
        r.querySelector('#fid-lista').innerHTML = lista.length
          ? lista
              .map(
                (p) =>
                  `<div class="list-item"><span class="ativ-ic">${FID_IC}</span><div class="grow"><b>${esc(p.friendly_name || 'Aparelho')}</b><div class="small muted">Ativado em ${fidData(p.created_at)}${p.last_used_at ? ' · usado em ' + fidData(p.last_used_at) : ''}</div></div><button type="button" class="btn ghost sm" data-del="${esc(p.id)}">Remover</button></div>`,
              )
              .join('')
          : '<p class="small muted">Nenhum aparelho ativo ainda.</p>';
      };
      await pinta();
      r.querySelector('#fid-novo').onclick = async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        m.textContent = '';
        try {
          await fidAtivar();
          m.textContent = 'Pronto, ativado neste aparelho.';
          await pinta();
          fidPerfilItem();
        } catch (er) {
          m.textContent = fidAtivarErro(er);
        } finally {
          b.disabled = false;
        }
      };
      r.querySelector('#fid-lista').onclick = async (e) => {
        const d = e.target.closest('[data-del]');
        if (!d) return;
        if (!confirm('Remover este aparelho? Ele volta a entrar só com a senha.')) return;
        try {
          await fidPedir('DELETE', '/passkeys/' + encodeURIComponent(d.dataset.del), undefined, true);
          store.del('nx-fid');
          await pinta();
          fidPerfilItem();
          toast('Aparelho removido.');
        } catch {
          toast('Não foi possível remover agora.', true);
        }
      };
    },
  );
}
const fidData = (iso) => {
  try {
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return '';
  }
};
