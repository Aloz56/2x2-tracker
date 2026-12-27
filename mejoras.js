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

  function groupAuthButtons(){
    const buttons = Array.from(document.querySelectorAll('header button, .auth-row button, .wca-row button'));
    const wcaBtn = buttons.find(b => /wca/i.test(b.textContent || ''));
    const qBtn = buttons.find(b => (b.textContent || '').trim() === '?');
    if(wcaBtn && qBtn && wcaBtn.parentElement === qBtn.parentElement && !wcaBtn.closest('.mx-wca-pair')){
      const pair = document.createElement('div');
      pair.className = 'mx-wca-pair';
      wcaBtn.parentElement.insertBefore(pair, wcaBtn);
      pair.append(wcaBtn, qBtn);
    }
    buttons.forEach(b => b.classList.add('mx-action-btn'));
  }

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
        '💡 <strong>Tip:</strong> use <b>“Mark learned”</b> for entire sets and color dots for specific algs. Tap a box above to switch lists.',
        '💡 <strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets enteros y los colores para casos puntuales. Toca un recuadro para cambiar de lista.'
      );
    }
    groupAuthButtons();
    applyTheme();
  };

  // Acordeones estilo "Todos los casos": Color -> Set -> Grid de tarjetas (todo cerrado por defecto)
  const openColors = new Set();
  const openSets = new Set();
  let syncingColors = false;

  function detectDotColor(section, card){
    const dot = card.querySelector('.dot.active, .color-dot.active, [aria-pressed="true"], .selected')
      || section.querySelector('.dot, .color-dot, [class*="dot"]');
    const bg = dot?.style?.backgroundColor || (dot ? getComputedStyle(dot).backgroundColor : '');
    if(bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') return bg;
    const txt = (section.textContent || '').toLowerCase();
    if(txt.includes('muchísimo') || txt.includes('much')) return '#22c55e';
    if(txt.includes('favorit')) return '#38bdf8';
    if(txt.includes('situacion')) return '#f59e0b';
    if(txt.includes('nunca')) return '#ef4444';
    if(txt.includes('único') || txt.includes('unico')) return '#a855f7';
    return '#9ca3af';
  }

  function buildNestedColors(){
    if(syncingColors) return;
    const cv = document.getElementById('colorsView');
    if(!cv || cv.classList.contains('hidden')) return;
    cv.querySelectorAll('.mx-color-bar').forEach(el => el.remove());

    const sourceSections = Array.from(cv.children).filter(el => !el.classList.contains('mx-nested-colors'));
    if(!sourceSections.length) return;

    syncingColors = true;
    try {
      let host = cv.querySelector('.mx-nested-colors');
      if(!host){
        host = document.createElement('div');
        host.className = 'mx-nested-colors';
        cv.appendChild(host);
      }
      host.innerHTML = '';

      sourceSections.forEach((sec, cIdx) => {
        const titleEl = sec.querySelector('h2, h3, .group-title, .color-title') || sec.firstElementChild;
        const title = (titleEl?.textContent || `Color ${cIdx + 1}`).trim();
        const rows = Array.from(sec.querySelectorAll('.variant-card, .color-item, .alg-row, li')).filter(r => r.querySelector('img') || r.textContent.trim());
        const cards = rows.length ? rows : Array.from(sec.children).filter(el => el !== titleEl);
        if(!cards.length){ sec.remove(); return; }

        const dotColor = detectDotColor(sec, cards[0]);
        const bySet = new Map();
        cards.forEach(card => {
          const m = (card.textContent || '').match(SET_RE);
          const setName = m ? m[0].replace(/\s+/g, ' ') : L('Other', 'Otros');
          if(!bySet.has(setName)) bySet.set(setName, []);
          bySet.get(setName).push(card);
        });

        const colorSec = document.createElement('section');
        colorSec.className = 'case-section mx-color-section';

        const isColorOpen = openColors.has(title);
        const colorHead = document.createElement('button');
        colorHead.type = 'button';
        colorHead.className = 'mx-case-head';
        colorHead.innerHTML = `
          <span class="mx-left">
            <span class="mx-arrow">${isColorOpen ? '▾' : '▸'}</span>
            <span class="mx-dot" style="background:${dotColor}"></span>
            <span class="mx-title">${title}</span>
          </span>
          <span class="mx-meta">${cards.length} ${L('algs', 'casos')}</span>
        `;
        colorHead.onclick = () => {
          if(openColors.has(title)) openColors.delete(title);
          else openColors.add(title);
          buildNestedColors();
        };

        const colorBody = document.createElement('div');
        colorBody.className = 'mx-case-body' + (isColorOpen ? ' open' : '');

        bySet.forEach((setCards, setName) => {
          const setKey = `${title}::${setName}`;
          const isSetOpen = openSets.has(setKey);

          const setBox = document.createElement('div');
          setBox.className = 'mx-sub-box';

          const setHead = document.createElement('button');
          setHead.type = 'button';
          setHead.className = 'mx-sub-head';
          setHead.innerHTML = `
            <span class="mx-left">
              <span class="mx-arrow">${isSetOpen ? '▾' : '▸'}</span>
              <span>${setName}</span>
            </span>
            <span class="mx-meta">${setCards.length}</span>
          `;
          setHead.onclick = () => {
            if(openSets.has(setKey)) openSets.delete(setKey);
            else openSets.add(setKey);
            buildNestedColors();
          };

          const grid = document.createElement('div');
          grid.className = 'mx-cards-grid' + (isSetOpen ? ' open' : '');
          setCards.forEach(card => {
            card.classList.add('mx-grid-card');
            grid.appendChild(card);
          });

          setBox.append(setHead, grid);
          colorBody.appendChild(setBox);
        });

        colorSec.append(colorHead, colorBody);
        host.appendChild(colorSec);
        sec.remove();
      });
    } finally {
      syncingColors = false;
    }
  }

  const cvEl = document.getElementById('colorsView');
  if(cvEl) new MutationObserver(() => setTimeout(buildNestedColors, 25)).observe(cvEl, { childList: true, attributes: true, attributeFilter: ['class'] });

  document.head.insertAdjacentHTML('beforeend', `<style>
html[data-theme="dark"], html[data-theme="dark"] body{background:#121316!important;color:#eceef2!important;}
html[data-theme="light"], html[data-theme="light"] body{background:#f4f5f7!important;color:#14161a!important;}
html[data-theme="dark"] .panel, html[data-theme="dark"] .stat-card, html[data-theme="dark"] .case-chip, html[data-theme="dark"] .case-section{background:#1a1c21!important;border-color:#2d3139!important;}
html[data-theme="light"] .panel, html[data-theme="light"] .stat-card, html[data-theme="light"] .case-chip, html[data-theme="light"] .case-section{background:#ffffff!important;border-color:#d4d8df!important;color:#14161a!important;}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;width:100%;}
.panel{border:1px solid #2d3139;border-radius:14px;padding:8px;cursor:pointer;user-select:none;-webkit-user-select:none;}
.panel.active{border:2px solid #cbd5e1!important;padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;user-select:none;-webkit-user-select:none;}
.panel small{display:block;font-size:10.5px;color:#9ca3af;margin-top:3px;}
.tip-banner{display:block!important;width:fit-content!important;max-width:min(760px,100%)!important;margin:8px auto 12px!important;padding:8px 16px!important;border-radius:999px!important;border:1px solid rgba(234,179,8,.45)!important;background:rgba(234,179,8,.10)!important;color:inherit!important;text-align:center!important;font-size:12px!important;}
.mx-wca-pair{display:inline-flex;align-items:stretch;border:1px solid #4b5563;border-radius:10px;overflow:hidden;vertical-align:middle;}
.mx-wca-pair button{border:0!important;border-radius:0!important;margin:0!important;padding:8px 14px!important;font-size:13px!important;line-height:1.2!important;}
.mx-wca-pair button + button{border-left:1px solid #4b5563!important;}
.mx-action-btn{padding:8px 14px!important;font-size:13px!important;border-radius:10px!important;}
.learn{padding:4px 9px;border-radius:8px;border:1px solid #52525b;background:transparent;color:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:#22c55e;border-color:#22c55e;color:#06210d;}
.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;-webkit-user-select:none;}
.view-tab.active{background:#e5e7eb!important;color:#121316!important;border-color:#e5e7eb!important;}

.mx-nested-colors{display:flex;flex-direction:column;gap:10px;}
.mx-color-section{border-radius:14px;padding:0!important;overflow:hidden;}
.mx-case-head,.mx-sub-head{width:100%;display:flex;align-items:center;justify-content:space-between;border:0;background:transparent;color:inherit;cursor:pointer;text-align:left;user-select:none;}
.mx-case-head{padding:14px 18px;font-size:15px;font-weight:700;}
.mx-left{display:flex;align-items:center;gap:10px;}
.mx-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0;}
.mx-meta{font-size:12.5px;color:#9ca3af;font-weight:600;}
.mx-case-body{display:none;padding:0 14px 14px;flex-direction:column;gap:8px;}
.mx-case-body.open{display:flex;}
.mx-sub-box{border:1px solid #2d3139;border-radius:12px;overflow:hidden;background:#15171b;}
html[data-theme="light"] .mx-sub-box{background:#f8fafc;border-color:#d4d8df;}
.mx-sub-head{padding:11px 16px;font-size:13.5px;font-weight:700;}
.mx-cards-grid{display:none;padding:12px;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));}
.mx-cards-grid.open{display:grid;}
.mx-grid-card{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:14px;border:1px solid #2d3139;border-radius:12px;background:#1a1c21;}
html[data-theme="light"] .mx-grid-card{background:#ffffff;border-color:#d4d8df;}
.mx-grid-card img{width:56px;height:56px;object-fit:contain;background:#fff;border-radius:8px;padding:4px;}
</style>`);

  groupAuthButtons();
  applyTheme();
  renderAll();
  setTimeout(buildNestedColors, 40);
})();
