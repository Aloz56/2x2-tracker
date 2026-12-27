(function(){
  const L = (en, es) => (typeof lang !== 'undefined' && lang === 'es' ? es : en);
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
  const vars = c => (c && Array.isArray(c.subcases)) ? c.subcases.flatMap(s => s.variants || []) : [];

  function markedCountInVariant(v){
    if(!v || !Array.isArray(v.algs) || typeof colors === 'undefined' || !colors) return 0;
    return v.algs.filter(a => Boolean(colors[a.id])).length;
  }

  // Caso base = 1 si hay al menos 1 marca; alternativos = marcas extra por encima del caso base
  function altStats(variantList){
    const list = Array.isArray(variantList) ? variantList : [];
    let learnedCases = 0;
    let totalMarkedAlgs = 0;
    let altMarked = 0;
    let totalCatalogAlgs = 0;

    list.forEach(v => {
      const algs = (v && Array.isArray(v.algs)) ? v.algs : [];
      totalCatalogAlgs += algs.length;
      const k = algs.filter(a => typeof colors !== 'undefined' && colors && colors[a.id]).length;
      if(k > 0){
        learnedCases += 1;
        totalMarkedAlgs += k;
        altMarked += Math.max(0, k - 1);
      }
    });

    return { learnedCases, totalMarkedAlgs, altMarked, totalCatalogAlgs };
  }

  let theme = localStorage.getItem(THEME_KEY) || 'dark';
  function applyTheme(){
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeToggleBtn');
    if(btn){
      btn.textContent = theme === 'dark' ? L('Claro', 'Light') : L('Oscuro', 'Dark');
    }
  }

  window.statsForCases = function(list){
    const v = (list || []).flatMap(vars);
    const st = altStats(v);
    return {
      totalVariants: v.length,
      learnedVariants: st.learnedCases,
      totalKnownAlgs: st.totalMarkedAlgs,
      altMarked: st.altMarked
    };
  };

  function toggleSet(list){
    if(!list || !list.length || typeof colors === 'undefined') return;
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

  function learnBtn(list){
    const b = document.createElement('button');
    const n = list.filter(v => typeof variantIsLearned === 'function' && variantIsLearned(v)).length;
    const all = list.length > 0 && n === list.length;
    b.className = 'learn' + (all ? ' on' : '');
    b.textContent = all ? L('✓ Learned', '✓ Aprendido') : L('Mark learned', 'Marcar aprendido');
    b.onclick = e => { e.stopPropagation(); toggleSet(list); };
    return b;
  }

  function setBadge(container, text){
    if(!container) return;
    container.querySelectorAll('.mx-alt-badge').forEach(el => el.remove());
    if(!text) return;
    const span = document.createElement('span');
    span.className = 'mx-alt-badge';
    span.textContent = text;
    container.appendChild(span);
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
        const stAll = altStats(allVars);

        const frac = sec.querySelector('.cfrac2');
        if(frac){
          frac.textContent = `${stAll.learnedCases}/${allVars.length} · ${pctText(stAll.learnedCases, allVars.length)}`;
        }

        const titleEl = sec.querySelector('.case-title');
        if(titleEl){
          titleEl.querySelectorAll('.learn').forEach(x => x.remove());
          setBadge(titleEl, stAll.altMarked > 0 ? `+${stAll.altMarked} alt` : '');
          titleEl.append(learnBtn(allVars));
        }

        if(!c.flat){
          sec.querySelectorAll('.subcase-head').forEach((h, j) => {
            const sub = c.subcases && c.subcases[j];
            if(!sub) return;
            const stSub = altStats(sub.variants || []);
            h.querySelectorAll('.learn').forEach(x => x.remove());
            setBadge(h, stSub.altMarked > 0 ? `+${stSub.altMarked} alt` : '');
            h.append(learnBtn(sub.variants || []));
          });
        }

        sec.querySelectorAll('.variant-card').forEach((card, j) => {
          const v = allVars[j];
          if(!v) return;
          const k = markedCountInVariant(v);
          card.querySelectorAll('.learn').forEach(x => x.remove());
          setBadge(card, k > 1 ? `1 + ${k - 1} alt` : '');
          card.append(learnBtn([v]));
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
        const st = altStats(v);
        const frac = chip.querySelector('.cfrac');
        if(frac){
          const extra = st.altMarked > 0 ? ` +${st.altMarked} alt` : '';
          frac.textContent = `${st.learnedCases}/${v.length} · ${pctText(st.learnedCases, v.length)}${extra}`;
        }
      });
    };
  }

  function groupAccountButtons(){
    const acc = document.querySelector('.account');
    if(!acc) return;
    const inBtn = acc.querySelector('#in');
    const qBtn = acc.querySelector('#why');
    if(inBtn && qBtn && !inBtn.closest('.mx-wca-pair')){
      const pair = document.createElement('div');
      pair.className = 'mx-wca-pair';
      acc.insertBefore(pair, inBtn);
      pair.append(inBtn, qBtn);
    }
    const rankBtn = acc.querySelector('#rank');
    if(rankBtn){
      rankBtn.classList.remove('active');
      rankBtn.setAttribute('aria-pressed', 'false');
    }
  }

  // Acordeones nativos en Mis colores sin clonar ni romper onclick="setColor(...)"
  let activeColorFilter = 'all';
  function enhanceColorsView(){
    const cv = document.getElementById('colorsView');
    if(!cv) return;

    let filterBar = cv.querySelector('.mx-color-filter');
    if(!filterBar && typeof COLOR_META !== 'undefined'){
      filterBar = document.createElement('div');
      filterBar.className = 'mx-color-filter';
      const allChip = document.createElement('button');
      allChip.type = 'button';
      allChip.className = 'mx-filter-chip active';
      allChip.dataset.key = 'all';
      allChip.textContent = L('All', 'Todos');
      filterBar.appendChild(allChip);

      COLOR_META.forEach(cm => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mx-filter-chip';
        b.dataset.key = cm.key;
        b.innerHTML = `<i style="background:var(--${cm.key})"></i>${typeof t === 'function' ? t(cm.labelKey) : cm.key}`;
        filterBar.appendChild(b);
      });

      filterBar.addEventListener('click', e => {
        const btn = e.target.closest('.mx-filter-chip');
        if(!btn) return;
        activeColorFilter = btn.dataset.key;
        applyColorFilter();
      });
      cv.prepend(filterBar);
    }

    const sections = Array.from(cv.querySelectorAll(':scope > section.case-section'));
    sections.forEach((sec, idx) => {
      if(sec.dataset.mxWrapped === '1') return;
      const title = sec.querySelector('.case-title');
      const body = sec.querySelector('.case-body');
      if(!title || !body) return;

      const keyMatch = COLOR_META.find(cm => title.textContent.includes(typeof t === 'function' ? t(cm.labelKey) : cm.key));
      sec.dataset.colorKey = keyMatch ? keyMatch.key : 'other';

      const details = document.createElement('details');
      details.className = 'mx-color-acc';
      details.dataset.colorKey = sec.dataset.colorKey;
      details.open = idx === 0;

      const summary = document.createElement('summary');
      summary.className = 'mx-color-summary';
      summary.innerHTML = title.innerHTML;

      const inner = document.createElement('div');
      inner.className = 'mx-color-body';
      inner.appendChild(body);

      details.append(summary, inner);
      sec.replaceWith(details);
    });

    applyColorFilter();
  }

  function applyColorFilter(){
    const cv = document.getElementById('colorsView');
    if(!cv) return;
    cv.querySelectorAll('.mx-filter-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.key === activeColorFilter);
    });
    cv.querySelectorAll(':scope > details.mx-color-acc').forEach(d => {
      d.classList.toggle('hidden', activeColorFilter !== 'all' && d.dataset.colorKey !== activeColorFilter);
    });
  }

  const titleRow = document.querySelector('header .title-row');
  if(titleRow && !document.getElementById('themeToggleBtn')){
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'themeToggleBtn';
    b.className = 'settings-btn mx-theme-btn';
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
      const s = statsForCases(typeof scopedCases === 'function' ? scopedCases(scope) : []);
      const p = s.totalVariants ? (100 * s.learnedVariants) / s.totalVariants : 0;
      const n = s.totalKnownAlgs;
      const altTxt = s.altMarked > 0 ? ` · +${s.altMarked} alt` : '';
      let extra;
      if(scope === 'all'){
        let i = 0;
        while(RANKS[i + 1] && n >= RANKS[i + 1][0]) i++;
        const [min, en, es, col] = RANKS[i];
        const next = RANKS[i + 1];
        extra = `<div class="value" style="color:${col}">${n} · ${L(en, es)}</div>${bar(next ? (100 * (n - min)) / (next[0] - min) : 100, col)}
          <small>${next ? L(`${next[0] - n} more to reach ${next[1]}`, `Te faltan ${next[0] - n} para ${next[2]}`) : L('Highest rank', 'Rango máximo')}${altTxt}</small>`;
      } else {
        const q = s.totalVariants ? (100 * n) / s.totalVariants : 0;
        extra = `<div class="value">${n}</div>${bar(q, typeof barColor === 'function' ? barColor(Math.round(q)) : '#22c55e')}<small>${pctText(n, s.totalVariants)} ${L('of your goal cases', 'de los casos de tu meta')}${altTxt}</small>`;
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
      noteEl.className = 'stats-note mx-tip';
      noteEl.textContent = L(
        'Tip: use “Mark learned” for sets and color dots for algs. Tap a box above to switch lists.',
        'Tip: usa “Marcar aprendido” para sets y los colores para algs. Toca un recuadro para cambiar de lista.'
      );
    }
    groupAccountButtons();
    applyTheme();
  };

  if(typeof renderColorsView === 'function'){
    const baseColors = renderColorsView;
    window.renderColorsView = function(){
      baseColors();
      enhanceColorsView();
    };
  }

  document.head.insertAdjacentHTML('beforeend', `<style>
:root[data-theme="dark"], :root[data-theme="dark"] :root{
  --bg:#111317!important; --surface:#181b21!important; --surface2:#20242c!important;
  --text:#eef1f5!important; --muted:#9aa3b2!important; --border:#2e3440!important;
  --accent:#d4d8e0!important; --accent-text:#111317!important;
}
:root[data-theme="light"]{
  --bg:#f2f4f7!important; --surface:#ffffff!important; --surface2:#e9edf2!important;
  --text:#14171d!important; --muted:#4b5563!important; --border:#cbd2dc!important;
  --accent:#1f2937!important; --accent-text:#f8fafc!important;
}
body::before{background:var(--surface)!important;}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;width:100%;}
.panel{border:1px solid var(--border);border-radius:14px;padding:8px;cursor:pointer;background:var(--surface);user-select:none;}
.panel.active{border:2px solid var(--accent);padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;}
.panel small{display:block;font-size:10.5px;color:var(--muted);margin-top:3px;}
.mx-tip{max-width:740px;margin:6px auto 10px!important;padding:6px 14px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);text-align:center;font-size:11.5px;}

.account button{border-color:var(--border)!important;background:var(--surface2)!important;color:var(--text)!important;padding:8px 14px!important;font-size:13px!important;border-radius:10px!important;}
.mx-wca-pair{display:inline-flex;align-items:stretch;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--surface2);}
.mx-wca-pair button{border:0!important;border-radius:0!important;margin:0!important;background:transparent!important;display:inline-flex;align-items:center;justify-content:center;}
.mx-wca-pair #why{width:38px;padding:0!important;border-left:1px solid var(--border)!important;}

.learn{padding:4px 9px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:var(--green);border-color:var(--green);color:#06210d;}
.mx-alt-badge{margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid var(--border);color:var(--muted);background:var(--surface2);white-space:nowrap;}
.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;}

/* Mis colores: acordeón limpio + filtro por color */
.mx-color-filter{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;}
.mx-filter-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;cursor:pointer;}
.mx-filter-chip i{width:10px;height:10px;border-radius:50%;border:1px solid rgba(0,0,0,.35);}
.mx-filter-chip.active{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}
.mx-color-acc{border:1px solid var(--border);border-radius:14px;background:var(--surface);margin-bottom:10px;overflow:hidden;}
.mx-color-summary{display:flex;align-items:center;gap:8px;padding:13px 14px;font-weight:800;font-size:15px;cursor:pointer;list-style:none;user-select:none;}
.mx-color-summary .cfrac2{margin-left:auto;font-size:12px;color:var(--muted);}
.mx-color-body{padding:0 10px 10px;}

/* Contraste de círculos y leyenda en modo claro */
:root[data-theme="light"] .dot,
:root[data-theme="light"] .legend i{border:2px solid #1e293b!important;box-sizing:border-box;}
:root[data-theme="light"] .dot:not(.selected){background:#ffffff!important;}
:root[data-theme="light"] .valg-row.marked{outline:1px solid rgba(15,23,42,.2);}
</style>`);

  groupAccountButtons();
  applyTheme();
  if(typeof renderAll === 'function') renderAll();
  enhanceColorsView();
})();
