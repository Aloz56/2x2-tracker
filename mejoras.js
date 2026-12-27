(function(){
  const L = (es, en) => (typeof lang !== 'undefined' && lang === 'en' ? en : es);
  const THEME_KEY = 'tracker_2x2_theme';
  const RANKS = [
    [0, 'Novato', 'Novice', '#9ca3af'],
    [40, 'Principiante', 'Beginner', '#22c55e'],
    [100, 'Entusiasta', 'Enthusiast', '#38bdf8'],
    [200, 'Pro', 'Pro', '#e5e7eb'],
    [400, 'Conocedor', 'Connoisseur', '#cbd5e1'],
    [700, 'Loco de los algoritmos', 'Alg maniac', '#f59e0b']
  ];

  const pctText = (a, b) => {
    const p = b ? (100 * a) / b : 0;
    return (p > 0 && p < 10 ? p.toFixed(1) : Math.round(p)) + '%';
  };
  const vars = c => (c && Array.isArray(c.subcases)) ? c.subcases.flatMap(s => s.variants || []) : [];

  let lastBackup = null;
  let toastTimer = null;

  function showToast(msg, canUndo = false){
    let el = document.getElementById('mxToast');
    if(!el){
      el = document.createElement('div');
      el.id = 'mxToast';
      el.className = 'mx-toast hidden';
      document.body.appendChild(el);
    }
    el.innerHTML = `<span>${msg}</span>` + (canUndo ? `<button type="button" id="mxUndoBtn">${L('Deshacer', 'Undo')}</button>` : '');
    el.classList.remove('hidden');
    const undo = el.querySelector('#mxUndoBtn');
    if(undo && lastBackup){
      undo.onclick = () => {
        if(typeof colors === 'undefined') return;
        Object.keys(colors).forEach(k => delete colors[k]);
        Object.assign(colors, lastBackup);
        if(typeof saveJSON === 'function' && typeof STORE_KEY !== 'undefined') saveJSON(STORE_KEY, colors);
        if(typeof renderAll === 'function') renderAll();
        if(window.cloudSave) window.cloudSave();
        el.classList.add('hidden');
      };
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 5000);
  }

  function markedCountInVariant(v){
    if(!v || !Array.isArray(v.algs) || typeof colors === 'undefined' || !colors) return 0;
    return v.algs.filter(a => Boolean(colors[a.id])).length;
  }

  function altStats(variantList){
    const list = Array.isArray(variantList) ? variantList : [];
    let learnedCases = 0, totalMarkedAlgs = 0, altMarked = 0;
    const markedIds = [];
    list.forEach(v => {
      const algs = (v && Array.isArray(v.algs)) ? v.algs : [];
      const hits = algs.filter(a => typeof colors !== 'undefined' && colors && colors[a.id]);
      if(hits.length > 0){
        learnedCases += 1;
        totalMarkedAlgs += hits.length;
        altMarked += Math.max(0, hits.length - 1);
        hits.forEach(a => markedIds.push(a.id));
      }
    });
    return { learnedCases, totalMarkedAlgs, altMarked, markedIds };
  }

  function resetSummaryText(st){
    const casesWord = L(st.learnedCases === 1 ? 'caso' : 'casos', st.learnedCases === 1 ? 'case' : 'cases');
    const altWord = L(st.altMarked === 1 ? 'alternativo' : 'alternativos', st.altMarked === 1 ? 'alternate' : 'alternates');
    return L(
      `Estás borrando ${st.learnedCases} ${casesWord} + ${st.altMarked} ${altWord}`,
      `Deleting ${st.learnedCases} ${casesWord} + ${st.altMarked} ${altWord}`
    );
  }

  let theme = localStorage.getItem(THEME_KEY) || 'dark';
  function applyTheme(){
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeToggleBtn');
    if(btn) btn.textContent = theme === 'dark' ? L('Claro', 'Light') : L('Oscuro', 'Dark');
  }

  window.statsForCases = function(list){
    const v = (list || []).flatMap(vars);
    const st = altStats(v);
    return { totalVariants: v.length, learnedVariants: st.learnedCases, totalKnownAlgs: st.totalMarkedAlgs, altMarked: st.altMarked };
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

  function resetList(label, list, requireConfirm){
    if(!list || !list.length || typeof colors === 'undefined') return;
    const st = altStats(list);
    if(!st.markedIds.length){
      showToast(L(`${label} ya está vacío.`, `${label} is already empty.`));
      return;
    }
    const summary = resetSummaryText(st);
    if(requireConfirm){
      const ok = confirm(L(
        `¿Estás seguro de querer reiniciar todo ${label}? ${summary}.`,
        `Are you sure you want to reset all ${label}? ${summary}.`
      ));
      if(!ok) return;
    }
    lastBackup = Object.assign({}, colors);
    st.markedIds.forEach(id => delete colors[id]);
    if(typeof saveJSON === 'function' && typeof STORE_KEY !== 'undefined') saveJSON(STORE_KEY, colors);
    if(typeof renderAll === 'function') renderAll();
    if(window.cloudSave) window.cloudSave();
    showToast(L(`${label} reiniciado (${summary}).`, `${label} reset (${summary}).`), true);
  }

  function learnBtn(list){
    const b = document.createElement('button');
    const n = list.filter(v => typeof variantIsLearned === 'function' && variantIsLearned(v)).length;
    const all = list.length > 0 && n === list.length;
    b.className = 'learn' + (all ? ' on' : '');
    b.textContent = all ? L('✓ Aprendido', '✓ Learned') : L('Marcar aprendido', 'Mark learned');
    b.onclick = e => { e.stopPropagation(); toggleSet(list); };
    return b;
  }

  function resetBtn(label, list, requireConfirm){
    const st = altStats(list);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mx-reset';
    b.textContent = L('Reiniciar', 'Reset');
    b.title = st.markedIds.length
      ? resetSummaryText(st)
      : L('Nada marcado para reiniciar', 'Nothing marked to reset');
    b.disabled = st.markedIds.length === 0;
    b.onclick = e => { e.stopPropagation(); resetList(label, list, requireConfirm); };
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
        if(frac) frac.textContent = `${stAll.learnedCases}/${allVars.length} · ${pctText(stAll.learnedCases, allVars.length)}`;

        const titleEl = sec.querySelector('.case-title');
        if(titleEl){
          titleEl.querySelectorAll('.learn, .mx-reset').forEach(x => x.remove());
          setBadge(titleEl, stAll.altMarked > 0 ? `+${stAll.altMarked} alt` : '');
          titleEl.append(learnBtn(allVars), resetBtn(c.case, allVars, true));
        }

        if(!c.flat){
          sec.querySelectorAll('.subcase-head').forEach((h, j) => {
            const sub = c.subcases && c.subcases[j];
            if(!sub) return;
            const stSub = altStats(sub.variants || []);
            h.querySelectorAll('.learn, .mx-reset').forEach(x => x.remove());
            setBadge(h, stSub.altMarked > 0 ? `+${stSub.altMarked} alt` : '');
            h.append(learnBtn(sub.variants || []), resetBtn(`${c.case} · ${sub.name}`, sub.variants || [], false));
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

  const Q_SVG = `<svg class="mx-q-svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">` +
    `<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/>` +
    `<path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>` +
    `<circle cx="12" cy="17.2" r="1.15" fill="currentColor"/>` +
    `</svg>`;

  let syncingAccount = false;
  function groupAccountButtons(){
    const acc = document.querySelector('.account');
    if(!acc || syncingAccount) return;
    syncingAccount = true;
    try {
      const inBtn = acc.querySelector('#in');
      const qBtn = acc.querySelector('#why');
      if(inBtn && qBtn){
        let pair = inBtn.closest('.mx-wca-pair');
        if(!pair){
          pair = document.createElement('div');
          pair.className = 'mx-wca-pair';
          acc.insertBefore(pair, inBtn);
        }
        if(inBtn.parentElement !== pair) pair.appendChild(inBtn);
        if(qBtn.parentElement !== pair) pair.appendChild(qBtn);

        inBtn.classList.add('mx-btn-primary');
        qBtn.classList.add('mx-q-circle');
        qBtn.setAttribute('aria-label', L('Información sobre WCA', 'WCA info'));
        if(!qBtn.querySelector('.mx-q-svg')){
          qBtn.innerHTML = Q_SVG;
        }
      }
      const rankBtn = acc.querySelector('#rank');
      if(rankBtn){
        rankBtn.classList.remove('active');
        rankBtn.setAttribute('aria-pressed', 'false');
        rankBtn.classList.add('mx-btn-rank');
      }
    } finally {
      syncingAccount = false;
    }
  }

  function watchAccount(){
    const acc = document.querySelector('.account');
    if(!acc || acc.dataset.mxWatched) return;
    acc.dataset.mxWatched = '1';
    const obs = new MutationObserver(() => groupAccountButtons());
    obs.observe(acc, { childList: true, subtree: true });
  }

  let activeColorFilter = 'all';
  let activeSetFilter = 'all';

  function parseRowSetAndSub(row){
    const txt = (row.textContent || '').trim();
    const parts = txt.split('·').map(s => s.trim());
    if(parts.length >= 2){
      const setName = parts[0];
      const rest = parts.slice(1).join(' · ');
      const colon = rest.indexOf(':');
      const subName = colon > 0 ? rest.slice(0, colon).trim() : L('General', 'General');
      return { setName, subName };
    }
    const colon = txt.indexOf(':');
    const setName = colon > 0 ? txt.slice(0, colon).trim() : L('Otro', 'Other');
    return { setName, subName: L('General', 'General') };
  }

  function buildColorSetIndex(){
    const byColorSets = { all: new Set() };
    if(typeof COLOR_META === 'undefined' || typeof CASES === 'undefined' || typeof colors === 'undefined') return byColorSets;
    COLOR_META.forEach(cm => { byColorSets[cm.key] = new Set(); });
    CASES.forEach(c => c.subcases.forEach(sc => sc.variants.forEach(v => v.algs.forEach(a => {
      const col = colors[a.id];
      if(col && byColorSets[col]){
        byColorSets[col].add(c.case);
        byColorSets.all.add(c.case);
      }
    }))));
    return byColorSets;
  }

  function enhanceColorsView(){
    const cv = document.getElementById('colorsView');
    if(!cv || typeof COLOR_META === 'undefined' || typeof CASES === 'undefined') return;

    const index = buildColorSetIndex();
    const sections = Array.from(cv.querySelectorAll(':scope > section.case-section'));

    sections.forEach((sec) => {
      const title = sec.querySelector('.case-title');
      const body = sec.querySelector('.case-body');
      if(!title || !body) return;
      const keyMatch = COLOR_META.find(cm => title.textContent.includes(typeof t === 'function' ? t(cm.labelKey) : cm.key));
      const colorKey = keyMatch ? keyMatch.key : 'other';

      const rows = Array.from(body.querySelectorAll('.valg-row'));
      const grouped = new Map();
      rows.forEach(r => {
        const { setName, subName } = parseRowSetAndSub(r);
        if(!grouped.has(setName)) grouped.set(setName, new Map());
        const subMap = grouped.get(setName);
        if(!subMap.has(subName)) subMap.set(subName, []);
        subMap.get(subName).push(r);
      });

      const secWrap = document.createElement('section');
      secWrap.className = 'case-section mx-color-section';
      secWrap.dataset.colorKey = colorKey;

      const head = document.createElement('div');
      head.className = 'case-title';
      const rawDot = title.querySelector('i');
      const dotHtmlStr = rawDot ? rawDot.outerHTML : '';
      const labelText = COLOR_META.find(cm => cm.key === colorKey);
      const labelStr = labelText && typeof t === 'function' ? t(labelText.labelKey) : colorKey;
      head.innerHTML = `<span class="arrow">▸</span>${dotHtmlStr}<span>${labelStr}</span><span class="cfrac2">${rows.length}</span>`;

      const secBody = document.createElement('div');
      secBody.className = 'case-body hidden';

      grouped.forEach((subMap, setName) => {
        const totalInSet = Array.from(subMap.values()).reduce((acc, arr) => acc + arr.length, 0);
        const sub = document.createElement('div');
        sub.className = 'subcase mx-set-sub';
        sub.dataset.setName = setName;

        const subHead = document.createElement('div');
        subHead.className = 'subcase-head';
        subHead.innerHTML = `<span class="arrow">▸</span><h3>${setName}</h3><span class="sc-frac">${totalInSet}</span>`;

        const subList = document.createElement('div');
        subList.className = 'mx-set-rows hidden';

        subMap.forEach((list, subName) => {
          const leaf = document.createElement('div');
          leaf.className = 'mx-subcase-leaf';

          const leafHead = document.createElement('div');
          leafHead.className = 'mx-leaf-head';
          leafHead.innerHTML = `<span class="arrow">▸</span><span>${subName}</span><span class="sc-frac">${list.length}</span>`;

          const leafBody = document.createElement('div');
          leafBody.className = 'mx-leaf-rows hidden';
          list.forEach(r => leafBody.appendChild(r));

          leafHead.onclick = () => {
            const open = leafHead.classList.toggle('open');
            leafBody.classList.toggle('hidden', !open);
          };

          leaf.append(leafHead, leafBody);
          subList.appendChild(leaf);
        });

        subHead.onclick = () => {
          const open = subHead.classList.toggle('open');
          subList.classList.toggle('hidden', !open);
        };

        sub.append(subHead, subList);
        secBody.appendChild(sub);
      });

      head.onclick = () => {
        const open = head.classList.toggle('open');
        secBody.classList.toggle('hidden', !open);
      };

      secWrap.append(head, secBody);
      sec.replaceWith(secWrap);
    });

    renderColorFilterBar(index);
    applyColorFilter();
  }

  function renderColorFilterBar(index){
    const cv = document.getElementById('colorsView');
    if(!cv || typeof COLOR_META === 'undefined') return;

    let filterBar = cv.querySelector('.mx-color-filter');
    if(!filterBar){
      filterBar = document.createElement('div');
      filterBar.className = 'mx-color-filter';
      cv.prepend(filterBar);
    }

    const validSets = Array.from(index[activeColorFilter] || index.all || []);
    if(activeSetFilter !== 'all' && !validSets.includes(activeSetFilter)){
      activeSetFilter = 'all';
    }

    filterBar.innerHTML =
      `<div class="mx-filter-row">` +
        `<button type="button" class="mx-filter-chip ${activeColorFilter === 'all' ? 'active' : ''}" data-key="all">${L('Todos', 'All')}</button>` +
        COLOR_META.map(cm =>
          `<button type="button" class="mx-filter-chip ${activeColorFilter === cm.key ? 'active' : ''}" data-key="${cm.key}"><i style="background:var(--${cm.key})"></i>${typeof t === 'function' ? t(cm.labelKey) : cm.key}</button>`
        ).join('') +
      `</div>` +
      `<div class="mx-set-row">` +
        `<button type="button" class="mx-set-chip ${activeSetFilter === 'all' ? 'active' : ''}" data-set="all">${L('Todos los sets', 'All sets')}</button>` +
        validSets.map(s =>
          `<button type="button" class="mx-set-chip ${activeSetFilter === s ? 'active' : ''}" data-set="${s}">${s}</button>`
        ).join('') +
      `</div>`;

    filterBar.querySelectorAll('.mx-filter-chip').forEach(btn => {
      btn.onclick = () => {
        activeColorFilter = btn.dataset.key;
        renderColorFilterBar(buildColorSetIndex());
        applyColorFilter();
      };
    });

    filterBar.querySelectorAll('.mx-set-chip').forEach(btn => {
      btn.onclick = () => {
        activeSetFilter = btn.dataset.set;
        applyColorFilter();
      };
    });
  }

  function applyColorFilter(){
    const cv = document.getElementById('colorsView');
    if(!cv) return;

    cv.querySelectorAll('.mx-filter-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.key === activeColorFilter);
    });
    cv.querySelectorAll('.mx-set-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.set === activeSetFilter);
    });

    cv.querySelectorAll(':scope > section.mx-color-section').forEach(sec => {
      const colorMatch = activeColorFilter === 'all' || sec.dataset.colorKey === activeColorFilter;
      let colorTotal = 0;

      sec.querySelectorAll('.mx-set-sub').forEach(sub => {
        const setName = sub.dataset.setName || '';
        const setMatch = activeSetFilter === 'all' || setName === activeSetFilter;
        const rows = Array.from(sub.querySelectorAll('.valg-row'));
        const showSub = colorMatch && setMatch && rows.length > 0;
        sub.classList.toggle('hidden', !showSub);
        if(showSub) colorTotal += rows.length;
        const cnt = sub.querySelector('.sc-frac');
        if(cnt) cnt.textContent = String(rows.length);
      });

      sec.classList.toggle('hidden', !colorMatch || colorTotal === 0);
      const frac = sec.querySelector('.cfrac2');
      if(frac) frac.textContent = String(colorTotal);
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
  if(oldStatsBox){
    oldStatsBox.classList.add('hidden');
    oldStatsBox.after(panels);
  }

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
        const [min, es, en, col] = RANKS[i];
        const next = RANKS[i + 1];
        extra = `<div class="value" style="color:${col}">${n} · ${L(es, en)}</div>${bar(next ? (100 * (n - min)) / (next[0] - min) : 100, col)}
          <small>${next ? L(`Te faltan ${next[0] - n} para ${next[1]}`, `${next[0] - n} more to reach ${next[2]}`) : L('Rango máximo', 'Highest rank')}${altTxt}</small>`;
      } else {
        const q = s.totalVariants ? (100 * n) / s.totalVariants : 0;
        extra = `<div class="value">${n}</div>${bar(q, typeof barColor === 'function' ? barColor(Math.round(q)) : '#22c55e')}<small>${pctText(n, s.totalVariants)} ${L('de los casos de tu meta', 'of your goal cases')}${altTxt}</small>`;
      }
      return `<div class="panel ${currentScope === scope ? 'active' : ''}" data-scope="${scope}">
        <div class="panel-title">${scope === 'goal' ? L('Mi meta', 'My goal') : L('Todo 2x2', 'All 2x2')}</div>
        <div class="stats-grid">
          <div class="stat-card"><div class="label">${L('Casos aprendidos', 'Cases learned')}</div>
            <div class="value">${s.learnedVariants}/${s.totalVariants}</div>${bar(p, typeof barColor === 'function' ? barColor(Math.round(p)) : '#22c55e')}<small>${pctText(s.learnedVariants, s.totalVariants)}</small></div>
          <div class="stat-card"><div class="label">${L('Algoritmos conocidos', 'Algorithms known')}</div>${extra}</div>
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
      noteEl.innerHTML = L(
        '💡 <strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets y los colores para algs. Toca un recuadro para cambiar de lista.',
        '💡 <strong>Tip:</strong> use <b>“Mark learned”</b> for sets and color dots for algs. Tap a box above to switch lists.'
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
.stats-box, .scope-toggle{display:none!important;}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;width:100%;}
.panel{border:1px solid var(--border);border-radius:14px;padding:8px;cursor:pointer;background:var(--surface);user-select:none;}
.panel.active{border:2px solid var(--accent);padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;}
.panel small{display:block;font-size:10.5px;color:var(--muted);margin-top:3px;}
.mx-tip{max-width:780px;margin:8px auto 12px!important;padding:8px 16px;border-radius:12px;border:1px solid var(--border);background:var(--surface2);text-align:center;font-size:12.5px;line-height:1.45;}

.account{gap:12px!important;align-items:center!important;justify-content:flex-start!important;}
.account button{border:1px solid var(--border)!important;background:var(--surface2)!important;color:var(--text)!important;height:38px!important;padding:0 16px!important;font-size:13px!important;font-weight:700!important;border-radius:11px!important;transition:transform .12s ease,border-color .15s ease,background .15s ease,box-shadow .15s ease!important;}
.account button:hover{transform:translateY(-1px);}
.mx-wca-pair{display:inline-flex;align-items:center;gap:0!important;}
.mx-wca-pair #in.mx-btn-primary{border-radius:11px 0 0 11px!important;border-right:none!important;background:linear-gradient(180deg,#f1f5f9,#cbd5e1)!important;color:#0f172a!important;border-color:#e2e8f0!important;padding:0 18px!important;box-shadow:0 2px 10px rgba(0,0,0,.22)!important;}
.mx-wca-pair #why.mx-q-circle{border-radius:0 999px 999px 0!important;border:1px solid #cbd5e1!important;border-left:1px solid rgba(15,23,42,.22)!important;width:38px!important;min-width:38px!important;height:38px!important;flex:0 0 38px!important;padding:0!important;margin:0!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;background:var(--surface2)!important;color:var(--text)!important;box-shadow:0 2px 10px rgba(0,0,0,.18)!important;}
.mx-wca-pair #why.mx-q-circle:hover{border-color:#38bdf8!important;color:#7dd3fc!important;}
.mx-q-svg{display:block;width:19px;height:19px;flex-shrink:0;}
.account .mx-btn-rank{border-radius:11px!important;border-color:rgba(245,158,11,.7)!important;color:#fde68a!important;background:linear-gradient(135deg,rgba(245,158,11,.28),rgba(146,64,14,.22))!important;box-shadow:0 2px 12px rgba(245,158,11,.16)!important;}
.account .mx-btn-rank:hover{border-color:#fbbf24!important;box-shadow:0 4px 16px rgba(245,158,11,.28)!important;}

.view-tabs{gap:6px!important;padding:4px!important;border-radius:12px!important;background:var(--surface)!important;border:1px solid var(--border)!important;display:inline-flex!important;}
.view-tab{border:none!important;border-radius:9px!important;padding:7px 14px!important;font-weight:700!important;}
.view-tab.active{background:var(--accent)!important;color:var(--accent-text)!important;box-shadow:0 2px 8px rgba(0,0,0,.2)!important;}

.learn, .mx-reset{padding:4px 9px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:var(--green);border-color:var(--green);color:#06210d;}
.mx-reset{margin-left:6px;opacity:.9;}
.mx-reset:hover:not(:disabled){border-color:#ef4444;color:#fca5a5;}
.mx-reset:disabled{opacity:.4;cursor:default;}
.mx-alt-badge{margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid var(--border);color:var(--muted);background:var(--surface2);white-space:nowrap;}
.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;}

.mx-color-filter{display:flex;flex-direction:column;gap:8px;margin-bottom:12px;}
.mx-filter-row,.mx-set-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}
.mx-filter-chip,.mx-set-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;cursor:pointer;}
.mx-filter-chip i{width:10px;height:10px;border-radius:50%;border:1px solid rgba(0,0,0,.35);}
.mx-filter-chip.active,.mx-set-chip.active{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}
.mx-set-rows{padding:0 10px 10px;}
.mx-subcase-leaf{margin:6px 0;border:1px solid var(--border);border-radius:10px;background:var(--surface2);overflow:hidden;}
.mx-leaf-head{display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:12.5px;font-weight:700;cursor:pointer;user-select:none;}
.mx-leaf-head .arrow{transition:transform .15s ease;font-size:11px;}
.mx-leaf-head.open .arrow{transform:rotate(90deg);}
.mx-leaf-head .sc-frac{margin-left:auto;color:var(--muted);font-size:11.5px;}
.mx-leaf-rows{padding:0 8px 8px;}

.mx-toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99;display:inline-flex;align-items:center;gap:10px;padding:10px 16px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.35);}
.mx-toast button{padding:4px 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font-weight:700;cursor:pointer;}

:root[data-theme="light"] .dot,
:root[data-theme="light"] .legend i{border:2px solid #1e293b!important;box-sizing:border-box;}
:root[data-theme="light"] .dot:not(.selected){background:#ffffff!important;}
:root[data-theme="light"] .valg-row.marked{outline:1px solid rgba(15,23,42,.2);}

/* Miniatura 2x2 y texto del algoritmo más legibles en "Mis colores" */
#colorsView .color-thumb{width:46px!important;height:46px!important;border-radius:8px!important;}
#colorsView .valg-text{font-size:13.5px!important;line-height:1.4!important;letter-spacing:0.01em;}
#colorsView .valg-row{padding:8px 11px!important;gap:10px!important;}

/* Botones rápidos de "Mi meta" / "Todo 2x2" junto a las pestañas */
.mx-scope-pills{display:inline-flex;align-items:center;gap:4px;padding:3px;margin-left:8px;border-radius:12px;background:var(--surface);border:1px solid var(--border);vertical-align:middle;}
.mx-scope-pill{border:none;background:transparent;color:var(--muted);font-size:12px;font-weight:700;padding:5px 11px;border-radius:9px;cursor:pointer;white-space:nowrap;}
.mx-scope-pill.active{background:var(--accent);color:var(--accent-text);}
</style>`);

  (function addScopePills(){
    const tabs = document.querySelector('header .view-tabs');
    if(!tabs || document.getElementById('mxScopePills')) return;

    const wrap = document.createElement('div');
    wrap.id = 'mxScopePills';
    wrap.className = 'mx-scope-pills';

    const makePill = (scope, es, en) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mx-scope-pill';
      b.dataset.scope = scope;
      b.textContent = L(es, en);
      b.onclick = () => {
        if(typeof currentScope !== 'undefined') currentScope = scope;
        syncScopePills();
        if(typeof renderAll === 'function') renderAll();
      };
      return b;
    };

    const pillGoal = makePill('goal', 'Mi meta', 'My goal');
    const pillAll  = makePill('all',  'Todo 2x2', 'All 2x2');
    wrap.append(pillGoal, pillAll);
    tabs.after(wrap);

    function syncScopePills(){
      const cur = (typeof currentScope !== 'undefined') ? currentScope : 'goal';
      pillGoal.textContent = L('Mi meta', 'My goal');
      pillAll.textContent  = L('Todo 2x2', 'All 2x2');
      pillGoal.classList.toggle('active', cur === 'goal');
      pillAll.classList.toggle('active',  cur === 'all');
    }

    if(typeof renderTopStats === 'function'){
      const prevRenderTop = renderTopStats;
      window.renderTopStats = function(){
        prevRenderTop();
        syncScopePills();
      };
    }
    syncScopePills();
  })();

  groupAccountButtons();
  watchAccount();
  applyTheme();
  if(typeof renderAll === 'function') renderAll();
  if(typeof drawLogo === 'function') drawLogo();
  enhanceColorsView();
})();
