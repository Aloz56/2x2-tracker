// ===== COMPLETAR ESTOS DOS DATOS =====
const API_URL = '';        // URL de la función en Supabase
const WCA_CLIENT_ID = '';  // Application ID de la WCA (es público)
const GITHUB_URL = 'https://github.com/Aloz56';
// =====================================
(function(){
  const ready = API_URL && WCA_CLIENT_ID;
  const L = (en, es) => (lang === 'es' ? es : en);
  let session = loadJSON('session', null), timer;
  const api = async body => {
    const r = await fetch(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    if(!r.ok) throw r.status;
    return r.json();
  };
  const time = c => (c ? (c / 100).toFixed(2) : '—');
  const bar = document.createElement('div');
  bar.className = 'account';
  document.querySelector('.view-tabs').before(bar);
  const box = document.createElement('div');
  box.className = 'modal-backdrop hidden';
  document.body.append(box);
  box.onclick = e => {
    if(e.target === box || e.target.dataset.close !== undefined) box.classList.add('hidden');
  };
  const show = html => {
    box.innerHTML = `<div class="modal">${html}<div class="modal-actions"><button class="btn btn-secondary" data-close>${L('Close', 'Cerrar')}</button></div></div>`;
    box.classList.remove('hidden');
  };
  const face = u => (u && u.avatar ? `<img class="face" src="${esc(u.avatar)}" alt="">` : '');
  const soon = () => show(`<h2>${L('Coming soon', 'Muy pronto')}</h2><p>${L('Accounts, profiles and ranking are not switched on yet.', 'Las cuentas, los perfiles y el ranking todavía no están activados.')}</p>`);
  const login = () => {
    if(!ready) return soon();
    const state = crypto.randomUUID();
    sessionStorage.setItem('state', state);
    location.href = 'https://www.worldcubeassociation.org/oauth/authorize?' + new URLSearchParams({
      client_id: WCA_CLIENT_ID,
      redirect_uri: location.origin + location.pathname,
      response_type: 'code',
      scope: 'public',
      state
    });
  };
  const logout = () => { session = null; localStorage.removeItem('session'); draw(); };

  function draw(){
    const u = session?.user;
    bar.innerHTML = (u
      ? `${face(u)}<b>${esc(u.name)}</b><button id="out">${L('Sign out', 'Salir')}</button><button id="del">${L('Delete account', 'Borrar cuenta')}</button>`
      : `<button id="in">${L('Sign in with WCA', 'Entrar con WCA')}</button><button id="why" class="q" aria-label="why">?</button>`)
      + `<button id="rank">🏆 Ranking</button>`;
    const on = (id, f) => { const el = bar.querySelector('#' + id); if(el) el.onclick = f; };
    on('in', login);
    on('out', logout);
    on('rank', ranking);
    on('why', () => show(`<h2>${L('Why should I sign up?', '¿Por qué registrarme?')}</h2><p>${L('To get a public profile, share the algorithms you use with friends and appear in the ranking. You sign in on the official WCA site, so we never see your password. Signing up makes your name, WCA photo, 2x2 results and marked algorithms public. You can keep using the page without an account.', 'Para tener un perfil público, compartir con tus amigos los algoritmos que usas y aparecer en el ranking. Inicias sesión en la web oficial de la WCA, así que nunca vemos tu contraseña. Al registrarte, tu nombre, foto WCA, resultados de 2x2 y algoritmos marcados serán públicos. Si no quieres, puedes usar la página sin cuenta.')}</p>`));
    on('del', async () => {
      const b = bar.querySelector('#del');
      if(!b.dataset.sure){ b.dataset.sure = 1; b.textContent = L('Tap again to delete', 'Toca otra vez para borrar'); return; }
      await api({ action: 'delete', token: session.token });
      logout();
    });
  }

  async function ranking(){
    if(!ready) return soon();
    try{
      const list = await api({ action: 'ranking' });
      show(`<h2>${L('2x2 ranking (official average)', 'Ranking 2x2 (promedio oficial)')}</h2>` +
        list.map((u, i) => `<div class="modal-row person" data-id="${Number(u.wca_user_id)}"><span>${i + 1}</span>${face(u)}<label>${esc(u.name)}</label><span>${time(u.average)}</span></div>`).join(''));
      box.querySelectorAll('.person').forEach(r => { r.onclick = () => profile(r.dataset.id); });
    } catch(e){
      show(`<p>${L('Could not load. Try again.', 'No se pudo cargar. Intenta otra vez.')}</p>`);
    }
  }

  async function profile(id){
    try{
      const u = await api({ action: 'profile', id });
      if(!u){
        show(`<p>${L('Profile not found.', 'Perfil no encontrado.')}</p>`);
        return;
      }
      const marks = u.marks || {};
      const algs = CASES.flatMap(c => c.subcases.flatMap(s => s.variants.flatMap(v => v.algs.map(a => ({ ...a, tag: [c.case, s.name].filter(Boolean).join(' · '), img: v.image })))));
      const learnedCount = CASES.flatMap(c => c.subcases.flatMap(x => x.variants)).filter(v => v.algs.some(x => marks[x.id])).length;
      show(`<h2>${face(u)} ${esc(u.name)}</h2><p>${esc(u.wca_id || '')} · 2x2 single ${time(u.single)} · average ${time(u.average)}<br>${L('Cases learned', 'Casos aprendidos')}: ${learnedCount}</p>` +
        ['cyan', 'green', 'orange', 'red', 'unique'].map(col => {
          const l = algs.filter(a => marks[a.id] === col);
          const name = t('color' + col[0].toUpperCase() + col.slice(1));
          return l.length ? `<details><summary><i class="swatch" style="background:var(--${col})"></i>${name} (${l.length})</summary>` +
            l.map(a => `<div class="modal-row">${a.img && IMAGES[a.img] ? `<img class="face" src="${IMAGES[a.img]}" alt="">` : ''}<label><small>${esc(a.tag)}</small><br>${esc(a.text)}</label></div>`).join('') + '</details>' : '';
        }).join(''));
    } catch(e){
      show(`<p>${L('Could not load profile. Try again.', 'No se pudo cargar el perfil. Intenta otra vez.')}</p>`);
    }
  }

  // Guardar en la nube cada vez que se marca un algoritmo
  window.cloudSave = () => {
    if(!session) return;
    api({ action: 'save', token: session.token, marks: colors }).catch(s => { if(s === 401) logout(); });
  };
  const local = setColor;
  setColor = (id, color) => {
    local(id, color);
    if(!session) return;
    clearTimeout(timer);
    timer = setTimeout(() => api({ action: 'save', token: session.token, marks: colors }).catch(s => { if(s === 401) logout(); }), 800);
  };
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', draw));

  const q = new URLSearchParams(location.search);
  if(q.get('code') && q.get('state') === sessionStorage.getItem('state')){
    history.replaceState(null, '', location.pathname);
    api({ action: 'login', code: q.get('code') }).then(s => {
      session = s;
      saveJSON('session', s);
      const userMarks = s?.user?.marks || {};
      if(Object.keys(userMarks).length){
        saveJSON('backup_marks', colors);
        colors = userMarks;
        saveJSON(STORE_KEY, colors);
        renderAll();
      } else {
        api({ action: 'save', token: s.token, marks: colors });
      }
      draw();
    }).catch(() => show(`<p>${L('Sign in failed. Try again.', 'No se pudo iniciar sesión. Intenta otra vez.')}</p>`));
  } else if(session?.user?.wca_user_id){
    api({ action: 'profile', id: session.user.wca_user_id }).then(u => {
      if(u && u.marks){
        colors = u.marks;
        saveJSON(STORE_KEY, colors);
        renderAll();
      }
    }).catch(() => {});
  }
  draw();
  if(GITHUB_URL){
    const linksEl = document.querySelector('.about .links');
    if(linksEl) linksEl.insertAdjacentHTML('beforeend', `<a href="${GITHUB_URL}" target="_blank" rel="noopener">GitHub</a>`);
  }
})();
