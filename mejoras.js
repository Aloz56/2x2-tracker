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

  function isAlgMarked(alg){
    if(!alg || typeof colors === 'undefined' || !colors) return false;
    const val = colors[alg.id];
    return Boolean(val && val !== 'learned');
  }

  function isAlgLearnedOrColored(alg){
    if(!alg || typeof colors === 'undefined' || !colors) return false;
    return Boolean(colors[alg.id]);
  }

  function knownAlgsInVariant(v){
    if(!v || !Array.isArray(v.algs)) return 0;
    return v.algs.filter(isAlgLearnedOrColored).length;
  }

  function variantHasAnyMark(v){
    if(typeof variantIsLearned === 'function' && variantIsLearned(v)) return true;
    return knownAlgsInVariant(v) > 0;
  }

  // Alternativos REALES que el usuario marcó (no el total del catálogo)
  function knownAltStats(variantList){
    const list = Array.isArray(variantList) ? variantList : [];
    let learnedCases = 0;
    let totalMarkedAlgs = 0;
    let knownAltAlgs = 0;

    list.forEach(v => {
      const k = knownAlgsInVariant(v);
      const marked = k > 0 || (typeof variantIsLearned === 'function' && variantIsLearned(v));
      if(marked){
        learnedCases += 1;
        const effective = Math.max(1, k);
        totalMarkedAlgs += effective;
        knownAltAlgs += Math.max(0, effective - 1);
      }
    });

    return { learnedCases, totalMarkedAlgs, knownAltAlgs };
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
    const st = knownAltStats(v);
    return {
      totalVariants: v.length,
      learnedVariants: st.learnedCases,
      totalKnownAlgs: st.totalMarkedAlgs,
      knownAltAlgs: st.knownAltAlgs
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

  function button(list){
    const b = document.createElement('button');
    const n = list.filter(v => typeof variantIsLearned === 'function' && variantIsLearned(v)).length;
    const all = list.length > 0 && n === list.length;
    b.className = 'learn' + (all ? ' on' : '');
    b.textContent = all ? L('✓ Learned', '✓ Aprendido') : L('Mark learned', 'Marcar aprendido');
    b.onclick = e => { e.stopPropagation(); toggleSet(list); };
    return b;
  }

  function upsertAltBadge(container, variantList, mode){
    if(!container) return;
    const old = container.querySelector('.mx-alt-badge');
    if(old) old.remove();

    const st = knownAltStats(variantList);
    if(st.knownAltAlgs <= 0) return;

    const badge = document.createElement('span');
    badge.className = 'mx-alt-badge';
    if(mode === 'card'){
      badge.textContent = `1 + ${st.knownAltAlgs} alt`;
    } else {
      badge.textContent = `+${st.knownAltAlgs} alt`;
    }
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
        const stAll = knownAltStats(allVars);

        const frac = sec.querySelector('.cfrac2');
        if(frac){
          frac.textContent = `${stAll.learnedCases}/${allVars.length} · ${pctText(stAll.learnedCases, allVars.length)}`;
        }

        const titleEl = sec.querySelector('.case-title');
        if(titleEl){
          titleEl.querySelectorAll('.learn').forEach(x => x.remove());
          upsertAltBadge(titleEl, allVars, 'group');
          titleEl.append(button(allVars));
        }

        if(!c.flat){
          sec.querySelectorAll('.subcase-head').forEach((h, j) => {
            const sub = c.subcases && c.subcases[j];
            if(!sub) return;
            h.querySelectorAll('.learn').forEach(x => x.remove());
            upsertAltBadge(h, sub.variants || [], 'group');
            h.append(button(sub.variants || []));
          });
        }

        sec.querySelectorAll('.variant-card').forEach((card, j) => {
          const v = allVars[j];
          if(!v) return;
          card.querySelectorAll('.learn').forEach(x => x.remove());
          upsertAltBadge(card, [v], 'card');
          card.append(button([v]));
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
        const st = knownAltStats(v);
        const frac = chip.querySelector('.cfrac');
        if(frac){
          const extra = st.knownAltAlgs > 0 ? ` +${st.knownAltAlgs} alt` : '';
          frac.textContent = `${st.learnedCases}/${v.length} · ${pctText(st.learnedCases, v.length)}${extra}`;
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
        b.setAttribute('aria-pressed', 'false');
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

  window.renderTopStats = function(){
    panels.innerHTML = ['goal', 'all'].map(scope => {
      const s = statsForCases(typeof scopedCases === 'function' ? scopedCases(scope) : []);
      const p = s.totalVariants ? (100 * s.learnedVariants) / s.totalVariants : 0;
      const n = s.totalKnownAlgs;
      const altTxt = s.knownAltAlgs > 0 ? ` · +${s.knownAltAlgs} alt` : '';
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
      noteEl.className = 'stats-note tip-banner';
      noteEl.innerHTML = L(
        '💡 <strong>Tip:</strong> use <b>“Mark learned”</b> for sets and color dots for algs. Tap a box above to switch lists.',
        '💡 <strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets y los colores para algs. Toca un recuadro para cambiar de lista.'
      );
    }
    polishButtons();
    applyTheme();
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
html[data-theme="dark"], html[data-theme="dark"] body{background:#111317!important;color:#eef1f5!important;}
html[data-theme="light"], html[data-theme="light"] body{background:#f2f4f7!important;color:#14171d!important;}

html[data-theme="dark"] .panel,
html[data-theme="dark"] .stat-card,
html[data-theme="dark"] .case-chip,
html[data-theme="dark"] .case-section,
html[data-theme="dark"] .variant-card{background:#191c22!important;border-color:#2f3542!important;box-shadow:none!important;}

html[data-theme="light"] .panel,
html[data-theme="light"] .stat-card,
html[data-theme="light"] .case-chip,
html[data-theme="light"] .case-section,
html[data-theme="light"] .variant-card{background:#ffffff!important;border-color:#cbd2dc!important;color:#14171d!important;box-shadow:none!important;}

.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;width:100%;}
.panel{border:1px solid #2f3542;border-radius:14px;padding:8px;cursor:pointer;user-select:none;-webkit-user-select:none;}
.panel.active{border:2px solid #cbd5e1!important;padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;user-select:none;-webkit-user-select:none;}
.panel small{display:block;font-size:10.5px;color:#9aa3b2;margin-top:3px;}

.tip-banner{display:inline-flex!important;align-items:center;justify-content:center;gap:6px;width:fit-content!important;max-width:min(740px,100%)!important;margin:8px auto 12px!important;padding:8px 16px!important;border-radius:999px!important;border:1px solid rgba(234,179,8,.5)!important;background:rgba(234,179,8,.12)!important;color:inherit!important;text-align:center!important;font-size:12px!important;}

.mx-btn{padding:9px 15px!important;min-height:38px!important;font-size:13px!important;border-radius:10px!important;border:1px solid #475062!important;background:#222630!important;color:#f3f5f8!important;box-shadow:none!important;}
html[data-theme="light"] .mx-btn{background:#eef1f6!important;color:#14171d!important;border-color:#bcc5d3!important;}

.mx-wca-pair{display:inline-flex!important;align-items:stretch!important;min-height:38px!important;border:1px solid #596378!important;border-radius:10px!important;overflow:hidden!important;vertical-align:middle!important;background:#222630!important;}
html[data-theme="light"] .mx-wca-pair{background:#eef1f6!important;border-color:#b4becd!important;}
.mx-wca-pair button{border:0!important;border-radius:0!important;margin:0!important;padding:8px 14px!important;font-size:13px!important;line-height:1.1!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;background:transparent!important;color:inherit!important;}
.mx-wca-pair button:last-child{width:38px!important;min-width:38px!important;padding:0!important;border-left:1px solid #596378!important;}
html[data-theme="light"] .mx-wca-pair button:last-child{border-left-color:#b4becd!important;}

.mx-ranking-btn{background:#292e3a!important;border-color:#596378!important;color:#f8fafc!important;box-shadow:none!important;}
html[data-theme="light"] .mx-ranking-btn{background:#e2e8f0!important;border-color:#94a3b8!important;color:#0f172a!important;}

.view-tab.active, .scope-btn.active{background:#e5e7eb!important;color:#111317!important;border-color:#e5e7eb!important;}
html[data-theme="light"] .view-tab.active, html[data-theme="light"] .scope-btn.active{background:#1f2937!important;color:#f8fafc!important;border-color:#1f2937!important;}

.learn{padding:4px 9px;border-radius:8px;border:1px solid #596378;background:transparent;color:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:#22c55e;border-color:#22c55e;color:#06210d;}

.mx-alt-badge{margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid #596378;color:#cbd5e1;background:rgba(148,163,184,.12);white-space:nowrap;}
html[data-theme="light"] .mx-alt-badge{color:#334155;border-color:#94a3b8;background:rgba(15,23,42,.06);}

.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;-webkit-user-select:none;}

/* Mayor contraste y encuadre en TODOS los círculos de color (leyenda y tarjetas) */
.dot, .color-dot, .legend-dot, [class*="dot"]{
  border:2px solid rgba(15,23,42,.75)!important;
  box-shadow:0 0 0 1px rgba(255,255,255,.35)!important;
  box-sizing:border-box;
}
html[data-theme="light"] .dot,
html[data-theme="light"] .color-dot,
html[data-theme="light"] .legend-dot,
html[data-theme="light"] [class*="dot"]{
  border:2px solid #0f172a!important;
  box-shadow:0 0 0 1px rgba(15,23,42,.18)!important;
}
html[data-theme="light"] .alg-row,
html[data-theme="light"] .color-row,
html[data-theme="light"] #colorsView .variant-card{
  border:1px solid #cbd5e1!important;
  border-radius:10px;
}
</style>`);

  polishButtons();
  applyTheme();
  if(typeof renderAll === 'function') renderAll();
})();
