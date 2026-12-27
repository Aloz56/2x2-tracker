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
  const pctText = (a, b) => {
    const p = b ? (100 * a) / b : 0;
    return (p > 0 && p < 10 ? p.toFixed(1) : Math.round(p)) + '%';
  };
  const vars = c => c.subcases.flatMap(s => s.variants);
  const known = v => v.algs.filter(a => colors[a.id] && colors[a.id] !== 'learned').length || (variantIsLearned(v) ? 1 : 0);

  let theme = localStorage.getItem(THEME_KEY) || 'dark';
  function applyTheme(){
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeToggleBtn');
    if(btn) btn.textContent = theme === 'dark' ? L('☀️ Claro', '☀️ Light') : L('🌑 Oscuro', '🌑 Dark');
  }

  window.statsForCases = function(list){
    const v = list.flatMap(vars);
    return {
      totalVariants: v.length,
      learnedVariants: v.filter(variantIsLearned).length,
      totalKnownAlgs: v.reduce((n, x) => n + known(x), 0)
    };
  };

  function toggleSet(list){
    if(!list || !list.length) return;
    const all = list.every(variantIsLearned);
    list.forEach(v => {
      if(!v.algs || !v.algs.length) return;
      if(all){
        v.algs.forEach(a => { if(colors[a.id] === 'learned') delete colors[a.id]; });
      } else if(!variantIsLearned(v)){
        colors[v.algs[0].id] = 'learned';
      }
    });
    saveJSON(STORE_KEY, colors);
    renderAll();
    if(window.cloudSave) window.cloudSave();
  }

  function button(list){
    const b = document.createElement('button');
    const n = list.filter(variantIsLearned).length;
    const all = list.length > 0 && n === list.length;
    b.className = 'learn' + (all ? ' on' : '');
    b.textContent = all ? L('✓ Learned', '✓ Aprendido') : L('Mark learned', 'Marcar aprendido');
    b.onclick = e => { e.stopPropagation(); toggleSet(list); };
    return b;
  }

  const baseList = renderAllView;
  window.renderAllView = function(){
    baseList();
    const cases = scopedCases(currentScope);
    document.querySelectorAll('#allView > .case-section').forEach((sec, i) => {
      const c = cases[i];
      if(!c) return;
      const allVars = vars(c);
      const frac = sec.querySelector('.cfrac2');
      if(frac) frac.textContent += ' · ' + pctText(allVars.filter(variantIsLearned).length, allVars.length);
      const titleEl = sec.querySelector('.case-title');
      if(titleEl) titleEl.append(button(allVars));
      if(!c.flat){
        sec.querySelectorAll('.subcase-head').forEach((h, j) => {
          if(c.subcases[j]) h.append(button(c.subcases[j].variants));
        });
      }
      sec.querySelectorAll('.variant-card').forEach((card, j) => {
        if(allVars[j]) card.append(button([allVars[j]]));
      });
    });
  };

  const baseChips = renderBreakdown;
  window.renderBreakdown = function(){
    baseChips();
    const cases = scopedCases(currentScope);
    document.querySelectorAll('#breakdown .case-chip').forEach((chip, i) => {
      const c = cases[i];
      if(!c) return;
      const v = vars(c);
      const frac = chip.querySelector('.cfrac');
      if(frac) frac.textContent += ' · ' + pctText(v.filter(variantIsLearned).length, v.length);
    });
  };

  const titleRow = document.querySelector('header .title-row');
  if(titleRow && !document.getElementById('themeToggleBtn')){
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'themeToggleBtn';
    b.className = 'settings-btn';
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

  window.renderTopStats = function(){
    panels.innerHTML = ['goal', 'all'].map(scope => {
      const s = statsForCases(scopedCases(scope));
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
        extra = `<div class="value">${n}</div>${bar(q, barColor(Math.round(q)))}<small>${pctText(n, s.totalVariants)} ${L('of your goal cases', 'de los casos de tu meta')}</small>`;
      }
      return `<div class="panel ${currentScope === scope ? 'active' : ''}" data-scope="${scope}">
        <div class="panel-title">${scope === 'goal' ? L('My goal', 'Mi meta') : L('All 2x2', 'Todo 2x2')}</div>
        <div class="stats-grid">
          <div class="stat-card"><div class="label">${L('Cases learned', 'Casos aprendidos')}</div>
            <div class="value">${s.learnedVariants}/${s.totalVariants}</div>${bar(p, barColor(Math.round(p)))}<small>${pctText(s.learnedVariants, s.totalVariants)}</small></div>
          <div class="stat-card"><div class="label">${L('Algorithms known', 'Algoritmos conocidos')}</div>${extra}</div>
        </div></div>`;
    }).join('');
    panels.querySelectorAll('.panel').forEach(el => {
      el.onclick = () => {
        currentScope = el.dataset.scope;
        document.querySelectorAll('.scope-btn').forEach(b => b.classList.toggle('active', b.dataset.scope === currentScope));
        renderAll();
      };
    });

    const noteEl = document.getElementById('statsNote');
    if(noteEl){
      noteEl.className = 'stats-note tip-banner';
      noteEl.innerHTML = L(
        '💡 <strong>Tip:</strong> use <b>“Mark learned”</b> for entire sets and the color dots only if you want to track specific algorithms. Tap a box above to choose which list you see.',
        '💡 <strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets enteros y los puntos de color solo si quieres anotar algoritmos exactos. Toca un recuadro de arriba para elegir qué lista ves.'
      );
    }
    applyTheme();
  };

  // Filtro rápido por set en "Mis colores" sin destruir las tarjetas originales
  function syncColorsFilter(){
    const cv = document.getElementById('colorsView');
    if(!cv || cv.classList.contains('hidden')) return;
    const cards = Array.from(cv.children).filter(el => !el.classList.contains('mx-color-bar'));
    if(!cards.length) return;
    const sets = new Set();
    cards.forEach(c => {
      const m = (c.textContent || '').match(/\b(PBL(?:\s*Angles)?|CLL|EG-[12]|LEG-1|TCLL[+-]?|LS-[1-9]|TEG2\+|TEG-1\s*[A-D][+-]?)\b/);
      c.dataset.mxSet = m ? m[0].replace(/\s+/g, ' ') : 'Other';
      sets.add(c.dataset.mxSet);
    });
    let barEl = cv.querySelector('.mx-color-bar');
    if(!barEl){
      barEl = document.createElement('div');
      barEl.className = 'mx-color-bar';
      cv.prepend(barEl);
    }
    const prev = barEl.querySelector('select')?.value || 'ALL';
    barEl.innerHTML = `<label>${L('Set:', 'Set:')} <select class="mx-select"><option value="ALL">${L('All', 'Todos')}</option>${[...sets].map(s => `<option value="${s}">${s}</option>`).join('')}</select></label>`;
    const sel = barEl.querySelector('select');
    sel.value = [...sets].includes(prev) ? prev : 'ALL';
    const apply = () => {
      cards.forEach(c => { c.style.display = (sel.value === 'ALL' || c.dataset.mxSet === sel.value) ? '' : 'none'; });
    };
    sel.onchange = apply;
    apply();
  }

  const cvEl = document.getElementById('colorsView');
  if(cvEl) new MutationObserver(() => setTimeout(syncColorsFilter, 10)).observe(cvEl, { childList: true, attributes: true, attributeFilter: ['class'] });

  document.head.insertAdjacentHTML('beforeend', `<style>
html[data-theme="dark"], html[data-theme="dark"] body{background:#09090b!important;color:#f4f4f5!important;}
html[data-theme="light"], html[data-theme="light"] body{background:#f8fafc!important;color:#0f172a!important;}
html[data-theme="dark"] .panel, html[data-theme="dark"] .stat-card, html[data-theme="dark"] .case-chip, html[data-theme="dark"] .case-section{background:#121215!important;border-color:#27272a!important;}
html[data-theme="light"] .panel, html[data-theme="light"] .stat-card, html[data-theme="light"] .case-chip, html[data-theme="light"] .case-section{background:#ffffff!important;border-color:#cbd5e1!important;color:#0f172a!important;}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;width:100%;}
.panel{border:1px solid var(--border);border-radius:14px;padding:8px;cursor:pointer;user-select:none;-webkit-user-select:none;}
.panel.active{border:2px solid #e4e4e7!important;padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;user-select:none;-webkit-user-select:none;}
.panel small{display:block;font-size:10.5px;color:var(--muted);margin-top:3px;}
.tip-banner{display:block!important;width:100%!important;max-width:none!important;box-sizing:border-box;margin:8px 0 10px!important;padding:10px 16px!important;border-radius:12px!important;border:1px solid rgba(250,204,21,.6)!important;background:rgba(250,204,21,.12)!important;color:inherit!important;text-align:center!important;font-size:12.5px!important;}
.learn{padding:4px 9px;border-radius:8px;border:1px solid #52525b;background:transparent;color:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:#22c55e;border-color:#22c55e;color:#06210d;}
.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;-webkit-user-select:none;}
.view-tab.active{background:#e4e4e7!important;color:#09090b!important;border-color:#e4e4e7!important;}
.mx-color-bar{margin-bottom:10px;display:flex;gap:8px;align-items:center;}
.mx-select{background:#141418;color:#f4f4f5;border:1px solid #3f3f46;border-radius:8px;padding:6px 10px;}
html[data-theme="light"] .mx-select{background:#fff;color:#0f172a;border-color:#cbd5e1;}
</style>`);

  applyTheme();
  renderAll();
})();
