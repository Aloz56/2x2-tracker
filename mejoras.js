// Sets completos, porcentajes, rangos, dos recuadros, Tip centrado, vista de colores agrupada y tema Oscuro/Claro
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

  let theme = localStorage.getItem(THEME_KEY) || 'dark';
  function applyTheme(){
    document.documentElement.dataset.theme = theme;
    const btn = document.getElementById('themeToggleBtn');
    if(btn){
      btn.textContent = theme === 'dark' ? L('☀️ Light', '☀️ Claro') : L('🌑 Dark', '🌑 Oscuro');
    }
  }

  const pctText = (a, b) => {
    const p = b ? (100 * a) / b : 0;
    return (p > 0 && p < 10 ? p.toFixed(1) : Math.round(p)) + '%';
  };
  const vars = c => c.subcases.flatMap(s => s.variants);
  const known = v => v.algs.filter(a => colors[a.id] && colors[a.id] !== 'learned').length || (variantIsLearned(v) ? 1 : 0);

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

  // Botón Claro / Oscuro junto a los controles del header
  const titleRow = document.querySelector('header .title-row');
  if(titleRow && !document.getElementById('themeToggleBtn')){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'themeToggleBtn';
    btn.className = 'settings-btn theme-btn';
    btn.onclick = () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, theme);
      applyTheme();
    };
    titleRow.appendChild(btn);
  }

  // Agrupar "Mis colores" por Set -> Subcaso
  let colorSetFilter = 'ALL';
  let colorStateFilter = 'ALL';
  const collapsedSets = new Set();

  function parseColorCard(card){
    const img = card.querySelector('img');
    const dotsWrap = card.querySelector('.dots, .color-dots, [class*="dot"]')?.parentElement || card.lastElementChild;
    const textSource = Array.from(card.querySelectorAll('div, span, p'))
      .map(el => (el.textContent || '').trim())
      .find(t => t.includes('·') || t.includes(':'));
    let setName = L('Other', 'Otros');
    let subName = L('General', 'General');
    let algText = textSource || '';
    if(textSource){
      const parts = textSource.split('·').map(s => s.trim());
      if(parts.length >= 2){
        setName = parts[0];
        const rest = parts.slice(1).join(' · ');
        const colon = rest.indexOf(':');
        if(colon !== -1){
          subName = rest.slice(0, colon).trim() || subName;
          algText = rest.slice(colon + 1).trim();
        } else {
          subName = rest;
          algText = '';
        }
      }
    }
    const activeDot = card.querySelector('.dot.active, .color-dot.active, [aria-pressed="true"], .selected');
    const colorKey = activeDot?.dataset?.color || activeDot?.style?.backgroundColor || 'marked';
    return { img, setName, subName, algText, dotsWrap, colorKey };
  }

  const baseColorsView = typeof renderColorsView === 'function' ? renderColorsView : null;
  function enhanceColorsView(){
    const view = document.getElementById('colorsView');
    if(!view || view.classList.contains('hidden')) return;
    if(view.dataset.grouped === '1') return;

    const rawCards = Array.from(view.querySelectorAll('.variant-card, .color-card, .alg-card')).filter(el => !el.closest('.grouped-colors'));
    if(!rawCards.length) return;

    const items = rawCards.map(parseColorCard);
    const sets = Array.from(new Set(items.map(x => x.setName)));

    const wrap = document.createElement('div');
    wrap.className = 'grouped-colors';

    const toolbar = document.createElement('div');
    toolbar.className = 'color-toolbar';
    toolbar.innerHTML = `
      <select class="color-select" id="colorSetSelect">
        <option value="ALL">${L('All sets', 'Todos los sets')} (${items.length})</option>
        ${sets.map(s => `<option value="${s.replace(/"/g, '&quot;')}">${s}</option>`).join('')}
      </select>
      <select class="color-select" id="colorStateSelect">
        <option value="ALL">${L('All marked', 'Todos los marcados')}</option>
        <option value="COLORED">${L('With color dot', 'Con punto de color')}</option>
      </select>
      <button type="button" class="color-btn" id="toggleAllColorSets">${L('Expand / Collapse', 'Abrir / Cerrar todo')}</button>
    `;
    wrap.appendChild(toolbar);

    const bySet = new Map();
    items.forEach(it => {
      if(!bySet.has(it.setName)) bySet.set(it.setName, new Map());
      const bySub = bySet.get(it.setName);
      if(!bySub.has(it.subName)) bySub.set(it.subName, []);
      bySub.get(it.subName).push(it);
    });

    const listContainer = document.createElement('div');
    listContainer.className = 'color-sets-list';

    function renderGroupedList(){
      listContainer.innerHTML = '';
      bySet.forEach((bySub, setName) => {
        if(colorSetFilter !== 'ALL' && setName !== colorSetFilter) return;
        const allInSet = Array.from(bySub.values()).flat();
        const filteredInSet = colorStateFilter === 'COLORED'
          ? allInSet.filter(x => x.colorKey && x.colorKey !== 'learned')
          : allInSet;
        if(!filteredInSet.length) return;

        const sec = document.createElement('section');
        sec.className = 'color-set-card' + (collapsedSets.has(setName) ? ' is-collapsed' : '');

        const head = document.createElement('button');
        head.type = 'button';
        head.className = 'color-set-head';
        head.innerHTML = `
          <span class="caret">▾</span>
          <span class="color-set-title">${setName}</span>
          <span class="color-set-count">${filteredInSet.length} ${L('cases', 'casos')}</span>
        `;
        head.onclick = () => {
          if(collapsedSets.has(setName)) collapsedSets.delete(setName);
          else collapsedSets.add(setName);
          renderGroupedList();
        };

        const body = document.createElement('div');
        body.className = 'color-set-body';

        bySub.forEach((subItems, subName) => {
          const visibleSub = colorStateFilter === 'COLORED'
            ? subItems.filter(x => x.colorKey && x.colorKey !== 'learned')
            : subItems;
          if(!visibleSub.length) return;

          const subBlock = document.createElement('div');
          subBlock.className = 'color-sub-block';
          subBlock.innerHTML = `<div class="color-sub-title">${subName} <span>(${visibleSub.length})</span></div>`;

          const grid = document.createElement('div');
          grid.className = 'color-sub-grid';

          visibleSub.forEach(it => {
            const card = document.createElement('div');
            card.className = 'color-mini-card';
            if(it.img) card.appendChild(it.img.cloneNode(true));
            const meta = document.createElement('div');
            meta.className = 'color-mini-meta';
            meta.innerHTML = `<div class="color-mini-name">${subName}</div>${it.algText ? `<div class="color-mini-alg">${it.algText}</div>` : ''}`;
            card.appendChild(meta);
            if(it.dotsWrap) card.appendChild(it.dotsWrap);
            grid.appendChild(card);
          });

          subBlock.appendChild(grid);
          body.appendChild(subBlock);
        });

        sec.appendChild(head);
        sec.appendChild(body);
        listContainer.appendChild(sec);
      });
    }

    renderGroupedList();
    wrap.appendChild(listContainer);

    rawCards.forEach(c => c.remove());
    view.appendChild(wrap);
    view.dataset.grouped = '1';

    const setSel = wrap.querySelector('#colorSetSelect');
    const stateSel = wrap.querySelector('#colorStateSelect');
    const toggleBtn = wrap.querySelector('#toggleAllColorSets');
    setSel.value = colorSetFilter;
    stateSel.value = colorStateFilter;

    setSel.onchange = () => {
      colorSetFilter = setSel.value;
      delete view.dataset.grouped;
      renderAll();
    };
    stateSel.onchange = () => {
      colorStateFilter = stateSel.value;
      delete view.dataset.grouped;
      renderAll();
    };
    toggleBtn.onclick = () => {
      const allCollapsed = sets.every(s => collapsedSets.has(s));
      collapsedSets.clear();
      if(!allCollapsed) sets.forEach(s => collapsedSets.add(s));
      delete view.dataset.grouped;
      renderAll();
    };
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
        '<span class="tip-bulb" aria-hidden="true">💡</span><span><strong>Tip:</strong> use <b>“Mark learned”</b> for entire sets and the color dots only if you want to track specific algorithms. Tap a box above to choose which list you see.</span>',
        '<span class="tip-bulb" aria-hidden="true">💡</span><span><strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets enteros y los puntos de color solo si quieres anotar algoritmos exactos. Toca un recuadro de arriba para elegir qué lista ves.</span>'
      );
    }

    applyTheme();
    const cv = document.getElementById('colorsView');
    if(cv) delete cv.dataset.grouped;
    setTimeout(enhanceColorsView, 0);
  };

  document.querySelectorAll('.view-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const cv = document.getElementById('colorsView');
      if(cv) delete cv.dataset.grouped;
      setTimeout(enhanceColorsView, 30);
    });
  });

  if(baseColorsView){
    window.renderColorsView = function(){
      baseColorsView();
      const cv = document.getElementById('colorsView');
      if(cv) delete cv.dataset.grouped;
      setTimeout(enhanceColorsView, 0);
    };
  }

  document.head.insertAdjacentHTML('beforeend', `<style>
:root, :root[data-theme="dark"]{
  --bg:#09090b;
  --surface:#111114;
  --card:#141418;
  --border:#27272a;
  --text:#f4f4f5;
  --muted:#a1a1aa;
  --accent:#e4e4e7;
}
:root[data-theme="light"]{
  --bg:#f8fafc;
  --surface:#ffffff;
  --card:#ffffff;
  --border:#cbd5e1;
  --text:#0f172a;
  --muted:#475569;
  --accent:#0f172a;
}
html, body{background:var(--bg) !important;color:var(--text) !important;}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;width:100%;}
.panel{border:1px solid var(--border);border-radius:14px;padding:8px;cursor:pointer;user-select:none;-webkit-user-select:none;background:var(--surface);}
.panel.active{border:2px solid var(--accent);padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;user-select:none;-webkit-user-select:none;}
.panel small{display:block;font-size:10.5px;color:var(--muted);margin-top:3px;}
.tip-banner{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;max-width:none;box-sizing:border-box;margin:8px 0 10px;padding:10px 16px;border-radius:12px;border:1px solid rgba(250,204,21,0.55);background:linear-gradient(90deg,rgba(250,204,21,0.12),rgba(255,255,255,0.03));box-shadow:0 0 16px rgba(250,204,21,0.12);color:var(--text);font-size:12.5px;line-height:1.45;text-align:center;}
.tip-bulb{font-size:16px;filter:drop-shadow(0 0 7px rgba(250,204,21,0.9));flex-shrink:0;}
.learn{padding:4px 9px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:var(--green);border-color:var(--green);color:#06210d;}
.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;-webkit-user-select:none;}
.view-tab.active{background:var(--accent) !important;color:var(--bg) !important;border-color:var(--accent) !important;}
.theme-btn{white-space:nowrap;}
.color-toolbar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;align-items:center;}
.color-select,.color-btn{background:var(--card);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:7px 11px;font-size:12px;cursor:pointer;}
.color-sets-list{display:flex;flex-direction:column;gap:10px;}
.color-set-card{border:1px solid var(--border);border-radius:14px;overflow:hidden;background:var(--surface);}
.color-set-head{width:100%;display:flex;align-items:center;gap:8px;padding:11px 14px;background:var(--card);border:0;color:var(--text);font-size:14px;font-weight:700;cursor:pointer;text-align:left;}
.color-set-head .caret{transition:transform .15s ease;}
.color-set-card.is-collapsed .caret{transform:rotate(-90deg);}
.color-set-card.is-collapsed .color-set-body{display:none;}
.color-set-count{margin-left:auto;font-size:12px;color:var(--muted);font-weight:600;}
.color-set-body{padding:12px;display:flex;flex-direction:column;gap:12px;}
.color-sub-title{font-size:12.5px;font-weight:700;color:var(--text);margin-bottom:6px;}
.color-sub-title span{color:var(--muted);font-weight:500;}
.color-sub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:8px;}
.color-mini-card{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;background:var(--bg);}
.color-mini-card img{width:46px;height:46px;object-fit:contain;border-radius:6px;background:#fff;flex-shrink:0;}
.color-mini-meta{min-width:0;flex:1;}
.color-mini-name{font-size:12px;font-weight:700;}
.color-mini-alg{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
</style>`);

  applyTheme();
  renderAll();
})();
