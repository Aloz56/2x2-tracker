(function(){
  const L = (en, es) => (lang === 'es' ? es : en);
  const THEME_KEY = 'tracker_2x2_theme';
  const RANKS = [
    [0, 'Novice', 'Novato', '#9ca3af'],
    [40, 'Beginner', 'Principiante', '#22c55e'],
    [100, 'Enthusiast', 'Entusiasta', '#38bdf8'],
    [200, 'Pro', 'Pro', '#e5e7eb'],
    [400, 'Connoisseur', 'Conocedor', '#cbd5e1'],
    [700, 'Alg maniac', 'Loco de los algoritmos', '#f59e0b']
  ];
  const SET_RE = /\b(PBL(?:\s*Angles)?|CLL|EG-[12]|LEG-1|TCLL[+-]?|LS-[1-9]|TEG2\+|TEG-1\s*[A-D][+-]?)\b/;

  const pctText = (a, b) => {
    const p = b ? (100 * a) / b : 0;
    return (p > 0 && p < 10 ? p.toFixed(1) : Math.round(p)) + '%';
  };
  const vars = c => (c && Array.isArray(c.subcases)) ? c.subcases.flatMap(s => s.variants || []) : [];
  const algCount = v => Array.isArray(v && v.algs) ? v.algs.length : 0;
  const known = v => {
    if(!v || !Array.isArray(v.algs)) return 0;
    const colored = v.algs.filter(a => typeof colors !== 'undefined' && colors[a.id] && colors[a.id] !== 'learned').length;
    return colored || (typeof variantIsLearned === 'function' && variantIsLearned(v) ? 1 : 0);
  };

  function altSummary(variantList){
    const list = Array.isArray(variantList) ? variantList : [];
    const totalAlgs = list.reduce((n, v) => n + algCount(v), 0);
    const baseCases = list.length;
    const altAlgs = Math.max(0, totalAlgs - baseCases);
    return { baseCases, altAlgs, totalAlgs };
  }

  let theme = localStorage.getItem(THEME_KEY) || 'dark';
  function applyTheme(){
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeToggleBtn');
    if(btn){
      btn.textContent = theme === 'dark' ? L('☀️ Claro', '☀️ Light') : L('🌑 Oscuro', '🌑 Dark');
    }
  }

  window.statsForCases = function(list){
    const v = (list || []).flatMap(vars);
    return {
      totalVariants: v.length,
      learnedVariants: typeof variantIsLearned === 'function' ? v.filter(variantIsLearned).length : 0,
      totalKnownAlgs: v.reduce((n, x) => n + known(x), 0)
    };
  };

  function toggleSet(list){
    if(!list || !list.length) return;
    const all = list.every(v => typeof variantIsLearned === 'function' && variantIsLearned(v));
    list.forEach(v => {
      if(!v || !Array.isArray(v.algs) || !v.algs.length) return;
      if(all){
        v.algs.forEach(a => { if(colors[a.id] === 'learned') delete colors[a.id]; });
      } else if(!(typeof variantIsLearned === 'function' && variantIsLearned(v))){
        colors[v.algs[0].id] = 'learned';
      }
    });
    if(typeof saveJSON === 'function' && typeof STORE_KEY !== 'undefined') saveJSON(STORE_KEY, colors);
    if(typeof renderAll === 'function') renderAll();
    if(window.cloudSave) window.cloudSave();
  }

  function button(list){
    const b = document.createElement('button');
    const n = list.filter(v => typeof variantIsLearned === 'function' && variantIsLearned(v)).length;
    const all = list.length > 0 && n === list.length;
    b.className = 'learn' + (all ? ' on' : '');
    b.textContent = all ? L('✓ Learned', '✓ Aprendido') : L('Mark learned', 'Marcar aprendido');
    b.onclick = e => { e.stopPropagation(); toggleSet(list); };
    return b;
  }

  function appendAltBadge(container, variantList){
    if(!container || container.querySelector('.mx-alt-badge')) return;
    const { altAlgs, totalAlgs } = altSummary(variantList);
    if(altAlgs <= 0) return;
    const badge = document.createElement('span');
    badge.className = 'mx-alt-badge';
    badge.textContent = L(`+${altAlgs} alt (${totalAlgs} total)`, `+${altAlgs} alt (${totalAlgs} total)`);
    container.appendChild(badge);
  }

  if(typeof renderAllView === 'function'){
    const baseList = renderAllView;
    window.renderAllView = function(){
      baseList();
      const cases = typeof scopedCases === 'function' ? scopedCases(currentScope) : [];
      document.querySelectorAll('#allView > .case-section').forEach((sec, i) => {
        const c = cases[i];
        if(!c) return;
        const allVars = vars(c);
        const learnedN = typeof variantIsLearned === 'function' ? allVars.filter(variantIsLearned).length : 0;
        const frac = sec.querySelector('.cfrac2');
        if(frac && !frac.dataset.mxPct){
          frac.textContent += ' · ' + pctText(learnedN, allVars.length);
          frac.dataset.mxPct = '1';
        }
        const titleEl = sec.querySelector('.case-title');
        if(titleEl){
          appendAltBadge(titleEl, allVars);
          if(!titleEl.querySelector('.learn')) titleEl.append(button(allVars));
        }
        if(!c.flat){
          sec.querySelectorAll('.subcase-head').forEach((h, j) => {
            const sub = c.subcases && c.subcases[j];
            if(!sub) return;
            appendAltBadge(h, sub.variants || []);
            if(!h.querySelector('.learn')) h.append(button(sub.variants || []));
          });
        }
        sec.querySelectorAll('.variant-card').forEach((card, j) => {
          const v = allVars[j];
          if(!v) return;
          const cnt = algCount(v);
          if(cnt > 1 && !card.querySelector('.mx-alt-badge')){
            const b = document.createElement('span');
            b.className = 'mx-alt-badge';
            b.textContent = `1 + ${cnt - 1} alt (${cnt} total)`;
            card.append(b);
          }
          if(!card.querySelector('.learn')) card.append(button([v]));
        });
      });
    };
  }

  if(typeof renderBreakdown === 'function'){
    const baseChips = renderBreakdown;
    window.renderBreakdown = function(){
      baseChips();
      const cases = typeof scopedCases === 'function' ? scopedCases(currentScope) : [];
      document.querySelectorAll('#breakdown .case-chip').forEach((chip, i) => {
        const c = cases[i];
        if(!c) return;
        const v = vars(c);
        const learnedN = typeof variantIsLearned === 'function' ? v.filter(variantIsLearned).length : 0;
        const frac = chip.querySelector('.cfrac');
        if(frac && !frac.dataset.mxPct){
          frac.textContent += ' · ' + pctText(learnedN, v.length);
          frac.dataset.mxPct = '1';
        }
      });
    };
  }

  function polishButtons(){
    const allBtns = Array.from(document.querySelectorAll('header button, .controls button, .toolbar button, button'));
    const wcaBtn = allBtns.find(b => /wca/i.test(b.textContent || ''));
    const qBtn = allBtns.find(b => (b.textContent || '').trim() === '?');
    if(wcaBtn && qBtn && wcaBtn.parentElement === qBtn.parentElement && !wcaBtn.closest('.mx-wca-pair')){
      const pair = document.createElement('div');
      pair.className = 'mx-wca-pair';
      wcaBtn.parentElement.insertBefore(pair, wcaBtn);
      pair.append(wcaBtn, qBtn);
    }
    allBtns.forEach(b => {
      if(/ranking/i.test(b.textContent || '')){
        b.classList.remove('active');
        b.classList.add('mx-ranking-btn');
      }
      if(b.closest('header') || b.closest('.mx-wca-pair') || b.classList.contains('view-tab') || b.classList.contains('scope-btn')){
        b.classList.add('mx-btn');
      }
    });
  }

  const titleRow = document.querySelector('header .title-row');
  if(titleRow && !document.getElementById('themeToggleBtn')){
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'themeToggleBtn';
    b.className = 'settings-btn mx-btn';
    b.onclick = () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, theme);
      applyTheme();
    };
    titleRow.appendChild(b);
  }

  const panels = document.createElement('div');
  panels.className = 'panels';
  const oldStatsBox = document.querySelector('.stats-box');
  if(oldStatsBox) oldStatsBox.replaceWith(panels);

  const bar = (pct, color) => `<div class="bar-track"><div class="bar-fill" style="width:${Math.min(pct, 100)}%;background:${color}"></div></div>`;

  if(typeof renderTopStats === 'function' || true){
    window.renderTopStats = function(){
      panels.innerHTML = ['goal', 'all'].map(scope => {
        const s = statsForCases(typeof scopedCases === 'function' ? scopedCases(scope) : []);
        const p = s.totalVariants ? (100 * s.learnedVariants) / s.totalVariants : 0;
        const n = s.totalKnownAlgs;
        let extra;
        if(scope === 'all'){
          let i = 0;
          while(RANKS[i + 1] && n >= RANKS[i + 1][0]) i++;
          const [min, en, es, col] = RANKS[i];
          const next = RANKS[i + 1];
          extra = `<div class="value" style="color:${col}">${n} · ${L(en, es)}</div>${bar(next ? (100 * (n - min)) / (next[0] - min) : 100, col)}
            <small>${next ? L(`${next[0] - n} more to reach ${next[1]}`, `Te faltan ${next[0] - n} para ${next[2]}`) : L('Highest rank', 'Rango máximo')}</small>`;
        } else {
          const q = s.totalVariants ? (100 * n) / s.totalVariants : 0;
          extra = `<div class="value">${n}</div>${bar(q, typeof barColor === 'function' ? barColor(Math.round(q)) : '#22c55e')}<small>${pctText(n, s.totalVariants)} ${L('of your goal cases', 'de los casos de tu meta')}</small>`;
        }
        return `<div class="panel ${currentScope === scope ? 'active' : ''}" data-scope="${scope}">
          <div class="panel-title">${scope === 'goal' ? L('My goal', 'Mi meta') : L('All 2x2', 'Todo 2x2')}</div>
          <div class="stats-grid">
            <div class="stat-card"><div class="label">${L('Cases learned', 'Casos aprendidos')}</div>
              <div class="value">${s.learnedVariants}/${s.totalVariants}</div>${bar(p, typeof barColor === 'function' ? barColor(Math.round(p)) : '#22c55e')}<small>${pctText(s.learnedVariants, s.totalVariants)}</small></div>
            <div class="stat-card"><div class="label">${L('Algorithms known', 'Algoritmos conocidos')}</div>${extra}</div>
          </div></div>`;
      }).join('');
      panels.querySelectorAll('.panel').forEach(el => {
        el.onclick = () => {
          currentScope = el.dataset.scope;
          document.querySelectorAll('.scope-btn').forEach(b => b.classList.toggle('active', b.dataset.scope === currentScope));
          if(typeof renderAll === 'function') renderAll();
        };
      });

      const noteEl = document.getElementById('statsNote');
      if(noteEl){
        noteEl.className = 'stats-note tip-banner';
        noteEl.innerHTML = L(
          '💡 <strong>Tip:</strong> use <b>“Mark learned”</b> for entire sets and color dots for specific algs. Tap a box above to switch lists.',
          '💡 <strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets enteros y los colores para casos puntuales. Toca un recuadro para cambiar de lista.'
        );
      }
      polishButtons();
      applyTheme();
    };
  }

  // Mis colores: solo estiliza y asegura interactividad sin destruir listeners del DOM original
  const cvEl = document.getElementById('colorsView');
  let colorLock = false;
  function normalizeColorsView(){
    if(colorLock || !cvEl || cvEl.classList.contains('hidden')) return;
    colorLock = true;
    try {
      cvEl.querySelectorAll('.mx-color-bar').forEach(el => el.remove());
      cvEl.querySelectorAll('section, .color-group, .mx-color-section').forEach(sec => {
        sec.style.pointerEvents = 'auto';
        const head = sec.querySelector('.mx-case-head, button, h2, h3');
        if(head){
          const txt = sec.textContent || '';
          const m = txt.match(SET_RE);
          if(m && !head.querySelector('.mx-set-tag')){
            const tag = document.createElement('span');
            tag.className = 'mx-set-tag';
            tag.textContent = m[0].replace(/\s+/g, ' ');
            head.appendChild(tag);
          }
        }
      });
    } finally {
      setTimeout(() => { colorLock = false; }, 60);
    }
  }
  if(cvEl){
    new MutationObserver(() => normalizeColorsView()).observe(cvEl, { childList: true, attributes: true, attributeFilter: ['class'] });
  }

  document.head.insertAdjacentHTML('beforeend', `<style>
html[data-theme="dark"], html[data-theme="dark"] body{background:#14161a!important;color:#eef0f4!important;}
html[data-theme="light"], html[data-theme="light"] body{background:#f3f5f8!important;color:#15181e!important;}

html[data-theme="dark"] .panel,
html[data-theme="dark"] .stat-card,
html[data-theme="dark"] .case-chip,
html[data-theme="dark"] .case-section,
html[data-theme="dark"] .variant-card{background:#1e222a!important;border-color:#343a46!important;box-shadow:none!important;}

html[data-theme="light"] .panel,
html[data-theme="light"] .stat-card,
html[data-theme="light"] .case-chip,
html[data-theme="light"] .case-section,
html[data-theme="light"] .variant-card{background:#ffffff!important;border-color:#cfd6e0!important;color:#15181e!important;box-shadow:none!important;}

.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;width:100%;}
.panel{border:1px solid #343a46;border-radius:14px;padding:8px;cursor:pointer;user-select:none;-webkit-user-select:none;}
.panel.active{border:2px solid #d4d8e0!important;padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;user-select:none;-webkit-user-select:none;}
.panel small{display:block;font-size:10.5px;color:#9aa3b2;margin-top:3px;}

.tip-banner{display:block!important;width:fit-content!important;max-width:min(760px,100%)!important;margin:8px auto 12px!important;padding:8px 16px!important;border-radius:999px!important;border:1px solid rgba(234,179,8,.5)!important;background:rgba(234,179,8,.12)!important;color:inherit!important;text-align:center!important;font-size:12px!important;}

.mx-btn{padding:9px 15px!important;font-size:13px!important;border-radius:10px!important;border:1px solid #495162!important;background:#232731!important;color:#f3f5f8!important;box-shadow:none!important;}
html[data-theme="light"] .mx-btn{background:#eef1f6!important;color:#15181e!important;border-color:#c4ccd8!important;}

.mx-wca-pair{display:inline-flex!important;align-items:stretch!important;border:1px solid #596275!important;border-radius:10px!important;overflow:hidden!important;vertical-align:middle!important;background:#232731!important;}
html[data-theme="light"] .mx-wca-pair{background:#eef1f6!important;border-color:#b8c2d1!important;}
.mx-wca-pair button{border:0!important;border-radius:0!important;margin:0!important;padding:9px 14px!important;font-size:13px!important;line-height:1.2!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;background:transparent!important;color:inherit!important;}
.mx-wca-pair button:last-child{min-width:38px!important;padding:9px 12px!important;border-left:1px solid #596275!important;}
html[data-theme="light"] .mx-wca-pair button:last-child{border-left-color:#b8c2d1!important;}

.mx-ranking-btn{background:#2a2f3a!important;border-color:#647087!important;color:#f8fafc!important;box-shadow:none!important;}
html[data-theme="light"] .mx-ranking-btn{background:#e2e8f0!important;border-color:#94a3b8!important;color:#0f172a!important;}

.view-tab.active, .scope-btn.active{background:#e2e6ed!important;color:#14161a!important;border-color:#e2e6ed!important;}
html[data-theme="light"] .view-tab.active, html[data-theme="light"] .scope-btn.active{background:#1f2937!important;color:#f8fafc!important;border-color:#1f2937!important;}

.learn{padding:4px 9px;border-radius:8px;border:1px solid #596275;background:transparent;color:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:#22c55e;border-color:#22c55e;color:#06210d;}
.mx-alt-badge{margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid #596275;color:#cbd5e1;background:rgba(148,163,184,.12);white-space:nowrap;}
html[data-theme="light"] .mx-alt-badge{color:#334155;border-color:#94a3b8;background:rgba(15,23,42,.06);}
.mx-set-tag{margin-left:8px;padding:2px 7px;border-radius:6px;font-size:11px;border:1px solid #495162;opacity:.85;}
.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;-webkit-user-select:none;}

html[data-theme="light"] [class*="dot"],
html[data-theme="light"] .alg-row,
html[data-theme="light"] .color-row{border-color:#94a3b8!important;}
html[data-theme="light"] [style*="background"][class*="alg"],
html[data-theme="light"] [style*="background"][class*="row"]{outline:1px solid rgba(15,23,42,.22)!important;}
</style>`);

  polishButtons();
  applyTheme();
  if(typeof renderAll === 'function') renderAll();
  normalizeColorsView();
})();
