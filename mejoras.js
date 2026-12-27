(function(){
  const L = (es, en) => (typeof lang !== 'undefined' && lang === 'en' ? en : es);
  const THEME_KEY = 'tracker_2x2_theme';
  const RANKS = [
    [0, 'Novato', 'Novice', '#9ca3af', '#4b5563'],
    [40, 'Principiante', 'Beginner', '#22c55e', '#15803d'],
    [100, 'Entusiasta', 'Enthusiast', '#38bdf8', '#0369a1'],
    [200, 'Pro', 'Pro', '#f59e0b', '#b45309'],
    [400, 'Maestro', 'Master', '#cbd5e1', '#334155'],
    [700, 'Loco de los algoritmos', 'Alg maniac', '#fbbf24', '#92400e']
  ];

  const pctText = (a, b) => {
    const p = b ? (100 * a) / b : 0;
    return (p > 0 && p < 10 ? p.toFixed(1) : Math.round(p)) + '%';
  };
  const vars = c => (c && Array.isArray(c.subcases)) ? c.subcases.flatMap(s => s.variants || []) : [];

  let lastBackup = null;
  let toastTimer = null;
  let rankPopoverOpen = false;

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

  function ensureThemeButtonInHeader(){
    const titleRow = document.querySelector('header .title-row');
    if(!titleRow) return;
    let b = document.getElementById('themeToggleBtn');
    if(!b){
      b = document.createElement('button');
      b.type = 'button';
      b.id = 'themeToggleBtn';
      b.className = 'settings-btn mx-theme-btn';
      b.onclick = () => {
        theme = theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, theme);
        applyTheme();
        if(typeof renderTopStats === 'function') renderTopStats();
      };
    }
    if(b.parentNode !== titleRow) titleRow.appendChild(b);
  }

  function dockGoalButton(){
    const themeBtn = document.getElementById('themeToggleBtn');
    const titleRowEl = document.querySelector('header .title-row');
    if(themeBtn && titleRowEl && themeBtn.parentNode !== titleRowEl){
      titleRowEl.appendChild(themeBtn);
    }

    const goalPanel = document.querySelector('.panel[data-scope="goal"]');
    const goalBtn = document.getElementById('gearBtn');
    if(!goalPanel || !goalBtn || goalBtn === themeBtn) return;

    const titleEl = goalPanel.querySelector('.panel-title');
    if(!titleEl) return;

    let head = goalPanel.querySelector('.mx-panel-head');
    if(!head){
      head = document.createElement('div');
      head.className = 'mx-panel-head';
      titleEl.parentNode.insertBefore(head, titleEl);
      head.appendChild(titleEl);
    }
    goalBtn.classList.add('mx-goal-btn');
    goalBtn.setAttribute('aria-label', L('Configurar meta', 'Configure goal'));
    if(goalBtn.parentNode !== head) head.appendChild(goalBtn);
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

  function colorAdjName(colorKey){
    const map = {
      green:  ['verde', 'green'],
      cyan:   ['celeste', 'cyan'],
      orange: ['naranja', 'orange'],
      red:    ['rojo', 'red'],
      unique: ['morado', 'purple']
    };
    const pair = map[colorKey] || [colorKey, colorKey];
    return L(pair[0], pair[1]);
  }

  function emptyColorHintHtml(colorKey){
    const cm = Array.isArray(COLOR_META) ? COLOR_META.find(x => x.key === colorKey) : null;
    const labelStr = cm && typeof t === 'function' ? t(cm.labelKey) : colorKey;
    const adj = colorAdjName(colorKey);
    return `<div class="mx-empty-color-hint">` +
      `<i style="background:var(--${colorKey})"></i>` +
      `<div>` +
        `<strong>${L('Aún no hay casos en esta categoría.', 'No cases in this category yet.')}</strong> ` +
        `<span>${L(
          `Ve a <b>Todos los casos</b> y selecciona el botón <b>${adj}</b> (<em>${labelStr}</em>) en el algoritmo que quieras guardar aquí —por ejemplo, el que uses siempre o el único que te sepas.`,
          `Go to <b>All cases</b> and press the <b>${adj}</b> button (<em>${labelStr}</em>) on the algorithm you want to save here —for example, your go-to alg or the only one you know.`
        )}</span>` +
      `</div>` +
    `</div>`;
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

      if(rows.length === 0 && colorKey !== 'other'){
        secBody.insertAdjacentHTML('beforeend', emptyColorHintHtml(colorKey));
      }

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

    let anyVisible = false;

    cv.querySelectorAll(':scope > section.mx-color-section').forEach(sec => {
      const colorKey = sec.dataset.colorKey || '';
      const colorMatch = activeColorFilter === 'all' || colorKey === activeColorFilter;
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

      const hint = sec.querySelector('.mx-empty-color-hint');
      if(hint){
        hint.classList.toggle('hidden', colorTotal > 0);
      }

      const showSec = colorMatch && (colorTotal > 0 || (activeColorFilter !== 'all' && Boolean(hint)));
      sec.classList.toggle('hidden', !showSec);
      if(showSec) anyVisible = true;
      const frac = sec.querySelector('.cfrac2');
      if(frac) frac.textContent = String(colorTotal);
    });

    let activeEmptyCard = cv.querySelector('.mx-active-color-empty');
    if(activeColorFilter !== 'all' && !anyVisible){
      if(!activeEmptyCard){
        activeEmptyCard = document.createElement('div');
        activeEmptyCard.className = 'mx-colors-empty-overview mx-active-color-empty';
        cv.appendChild(activeEmptyCard);
      }
      activeEmptyCard.innerHTML = emptyColorHintHtml(activeColorFilter);
    } else if(activeEmptyCard){
      activeEmptyCard.remove();
    }

    let emptyOverview = cv.querySelector('.mx-colors-empty-overview:not(.mx-active-color-empty)');
    if(activeColorFilter === 'all' && !anyVisible){
      if(!emptyOverview){
        emptyOverview = document.createElement('div');
        emptyOverview.className = 'mx-colors-empty-overview';
        cv.appendChild(emptyOverview);
      }
      const keys = Array.isArray(COLOR_META) ? COLOR_META.map(cm => cm.key) : ['green','cyan','orange','red','unique'];
      emptyOverview.innerHTML =
        `<div class="mx-empty-title">${L('Aún no tienes casos marcados por color.', 'No color-coded cases yet.')}</div>` +
        keys.map(k => emptyColorHintHtml(k)).join('');
    } else if(emptyOverview){
      emptyOverview.remove();
    }
  }

  function rankGuideHtml(n, activeIndex, isLight){
    const rows = RANKS.map(([min, es, en, darkCol, lightCol], idx) => {
      const col = isLight ? lightCol : darkCol;
      const isCurrent = idx === activeIndex;
      const isDone = n >= min;
      return `<div class="mx-rank-row ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}">` +
        `<i style="background:${col}"></i>` +
        `<span class="mx-rank-name">${L(es, en)}</span>` +
        `<span class="mx-rank-min">${min}+</span>` +
      `</div>`;
    }).join('');
    return `<div class="mx-rank-popover ${rankPopoverOpen ? '' : 'hidden'}" role="dialog" aria-label="${L('Guía de rangos', 'Rank guide')}">` +
      `<div class="mx-rank-pop-title">${L('Rangos por algoritmos', 'Ranks by algorithms')}</div>` +
      rows +
    `</div>`;
  }

  ensureThemeButtonInHeader();

  const panels = document.createElement('div');
  panels.className = 'panels';
  const hdr = document.querySelector('header');
  const noteAnchor = document.getElementById('statsNote');
  const oldStatsBox = document.querySelector('.stats-box');
  if(oldStatsBox){
    oldStatsBox.classList.add('hidden');
    oldStatsBox.after(panels);
  } else if(hdr && noteAnchor){
    hdr.insertBefore(panels, noteAnchor);
  } else if(hdr){
    hdr.appendChild(panels);
  }

  const bar = (pct, color) => `<div class="bar-track"><div class="bar-fill" style="width:${Math.min(pct, 100)}%;background:${color}"></div></div>`;

  window.renderTopStats = function(){
    const titleRowEl = document.querySelector('header .title-row');
    const themeBtn = document.getElementById('themeToggleBtn');
    const goalBtn = document.getElementById('gearBtn');
    if(titleRowEl){
      if(themeBtn && themeBtn.closest('.panels')) titleRowEl.appendChild(themeBtn);
      if(goalBtn && goalBtn.closest('.panels')) titleRowEl.appendChild(goalBtn);
    }
    ensureThemeButtonInHeader();

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    panels.innerHTML = ['goal', 'all'].map(scope => {
      const s = statsForCases(typeof scopedCases === 'function' ? scopedCases(scope) : []);
      const p = s.totalVariants ? (100 * s.learnedVariants) / s.totalVariants : 0;
      const n = s.totalKnownAlgs;
      const altTxt = s.altMarked > 0 ? ` · +${s.altMarked} alt` : '';
      let extra;
      if(scope === 'all'){
        let i = 0;
        while(RANKS[i + 1] && n >= RANKS[i + 1][0]) i++;
        const [min, es, en, darkCol, lightCol] = RANKS[i];
        const col = isLight ? lightCol : darkCol;
        const next = RANKS[i + 1];
        const nextMsg = next
          ? L(`Te faltan ${next[0] - n} para ${next[1]}`, `${next[0] - n} more to reach ${next[2]}`)
          : L('Rango máximo', 'Highest rank');
        extra = `<div class="value" style="color:${col}">${n} · ${L(es, en)}</div>` +
          `<div class="mx-bar-with-arrow">${bar(next ? (100 * (n - min)) / (next[0] - min) : 100, col)}` +
          `<button type="button" class="mx-rank-arrow ${rankPopoverOpen ? 'open' : ''}" aria-expanded="${rankPopoverOpen}" title="${L('Ver rangos', 'View ranks')}">▸</button></div>` +
          `<small>${nextMsg}${altTxt}</small>` +
          rankGuideHtml(n, i, isLight);
      } else {
        const q = s.totalVariants ? (100 * n) / s.totalVariants : 0;
        extra = `<div class="value">${n}</div>${bar(q, typeof barColor === 'function' ? barColor(Math.round(q)) : '#22c55e')}<small>${pctText(n, s.totalVariants)} ${L('de los casos de tu meta', 'of your goal cases')}${altTxt}</small>`;
      }
      return `<div class="panel ${currentScope === scope ? 'active' : ''}" data-scope="${scope}" role="button" tabindex="0" aria-pressed="${currentScope === scope}">
        <div class="panel-title">${scope === 'goal' ? L('Mi meta', 'My goal') : L('Todo 2x2', 'All 2x2')}</div>
        <div class="stats-grid">
          <div class="stat-card"><div class="label">${L('Casos aprendidos', 'Cases learned')}</div>
            <div class="value">${s.learnedVariants}/${s.totalVariants}</div>${bar(p, typeof barColor === 'function' ? barColor(Math.round(p)) : '#22c55e')}<small>${pctText(s.learnedVariants, s.totalVariants)}</small></div>
          <div class="stat-card mx-rank-card"><div class="label">${L('Algoritmos conocidos', 'Algorithms known')}</div>${extra}</div>
        </div></div>`;
    }).join('');

    panels.querySelectorAll('.panel').forEach(el => {
      el.onclick = e => {
        if(e.target.closest('.mx-rank-arrow') || e.target.closest('.mx-rank-popover') || e.target.closest('.mx-goal-btn')) return;
        currentScope = el.dataset.scope;
        document.querySelectorAll('.scope-btn').forEach(b => b.classList.toggle('active', b.dataset.scope === currentScope));
        if(typeof renderAll === 'function') renderAll();
      };
    });

    const arrowBtn = panels.querySelector('.mx-rank-arrow');
    if(arrowBtn){
      arrowBtn.onclick = e => {
        e.stopPropagation();
        rankPopoverOpen = !rankPopoverOpen;
        renderTopStats();
      };
    }

    const noteEl = document.getElementById('statsNote');
    if(noteEl){
      noteEl.className = 'stats-note mx-tip';
      noteEl.innerHTML = L(
        '💡 <strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets y los colores para algs. Toca un recuadro para cambiar de lista.',
        '💡 <strong>Tip:</strong> use <b>“Mark learned”</b> for sets and color dots for algs. Tap a box above to switch lists.'
      );
    }
    dockGoalButton();
    groupAccountButtons();
    applyTheme();
  };

  document.addEventListener('click', e => {
    if(!rankPopoverOpen) return;
    if(!e.target.closest('.mx-rank-card')){
      rankPopoverOpen = false;
      const pop = panels.querySelector('.mx-rank-popover');
      const btn = panels.querySelector('.mx-rank-arrow');
      if(pop) pop.classList.add('hidden');
      if(btn){
        btn.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    }
  });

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

/* Título más marcado */
.title-row h1,
.title-row h1 [data-t]{
  font-size:24px!important;
  font-weight:800!important;
  letter-spacing:-0.02em!important;
  line-height:1.15!important;
  color:var(--text)!important;
  background:none!important;
  -webkit-text-fill-color:var(--text)!important;
}

.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px;margin-bottom:6px;width:100%;min-width:0;}
div.panel{display:block;width:100%;min-width:0;text-align:left;color:var(--text);font:inherit;border:1px solid var(--border);border-radius:14px;padding:8px;cursor:pointer;background:var(--surface);user-select:none;}
div.panel.active{border:2px solid var(--accent);padding:7px;}
.mx-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}
.panel-title{font-size:13.5px;font-weight:800;margin:0;}
.mx-goal-btn{border-radius:999px!important;padding:4px 11px!important;font-size:11.5px!important;font-weight:700!important;border:1px solid color-mix(in srgb,var(--accent) 45%,var(--border))!important;background:color-mix(in srgb,var(--accent) 14%,var(--surface2))!important;color:var(--text)!important;}
.mx-goal-btn:hover{border-color:var(--accent)!important;background:color-mix(in srgb,var(--accent) 24%,var(--surface2))!important;}
.panel small{display:block;font-size:10.5px;color:var(--muted);margin-top:3px;}
.mx-tip{max-width:780px;margin:8px auto 12px!important;padding:8px 16px;border-radius:12px;border:1px solid var(--border);background:var(--surface2);text-align:center;font-size:12.5px;line-height:1.45;}

.mx-rank-card{position:relative;overflow:visible;}
.mx-bar-with-arrow{display:flex;align-items:center;gap:6px;}
.mx-bar-with-arrow .bar-track{flex:1;}
.mx-rank-arrow{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:7px;width:24px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;cursor:pointer;padding:0;flex-shrink:0;transition:transform .15s ease,background .15s ease;}
.mx-rank-arrow.open{transform:rotate(90deg);background:var(--accent);color:var(--accent-text);border-color:var(--accent);}
.mx-rank-popover{position:absolute;top:calc(100% + 6px);right:0;z-index:80;min-width:215px;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface);box-shadow:0 12px 28px rgba(0,0,0,.35);text-align:left;cursor:default;}
.mx-rank-pop-title{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.35px;color:var(--muted);margin-bottom:6px;}
.mx-rank-row{display:flex;align-items:center;gap:8px;padding:4px 6px;border-radius:8px;font-size:12px;opacity:.75;}
.mx-rank-row.done{opacity:1;}
.mx-rank-row.current{background:var(--surface2);font-weight:800;outline:1px solid var(--border);}
.mx-rank-row i{width:10px;height:10px;border-radius:50%;flex-shrink:0;}
.mx-rank-name{flex:1;}
.mx-rank-min{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:var(--muted);}

.account{width:100%!important;gap:12px!important;align-items:center!important;justify-content:center!important;flex-wrap:wrap!important;}
.account button{border:1px solid var(--border)!important;background:var(--surface2)!important;color:var(--text)!important;height:38px!important;padding:0 16px!important;font-size:13px!important;font-weight:700!important;border-radius:11px!important;transition:transform .12s ease,border-color .15s ease,background .15s ease,box-shadow .15s ease!important;}
.account button:hover{transform:translateY(-1px);}
.mx-wca-pair{display:inline-flex;align-items:center;gap:0!important;}
.mx-wca-pair #in.mx-btn-primary{border-radius:11px 0 0 11px!important;border-right:none!important;background:linear-gradient(180deg,#f1f5f9,#cbd5e1)!important;color:#0f172a!important;border-color:#e2e8f0!important;padding:0 18px!important;box-shadow:0 2px 10px rgba(0,0,0,.22)!important;}
.mx-wca-pair #why.mx-q-circle{border-radius:0 999px 999px 0!important;border:1px solid #cbd5e1!important;border-left:1px solid rgba(15,23,42,.22)!important;width:38px!important;min-width:38px!important;height:38px!important;flex:0 0 38px!important;padding:0!important;margin:0!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;background:var(--surface2)!important;color:var(--text)!important;box-shadow:0 2px 10px rgba(0,0,0,.18)!important;}
.mx-wca-pair #why.mx-q-circle:hover{border-color:#38bdf8!important;color:#7dd3fc!important;}
.mx-q-svg{display:block;width:19px;height:19px;flex-shrink:0;}
.account .mx-btn-rank{border-radius:11px!important;border-color:rgba(245,158,11,.7)!important;color:#fde68a!important;background:linear-gradient(135deg,rgba(245,158,11,.28),rgba(146,64,14,.22))!important;box-shadow:0 2px 12px rgba(245,158,11,.16)!important;}
.account .mx-btn-rank:hover{border-color:#fbbf24!important;box-shadow:0 4px 16px rgba(245,158,11,.28)!important;}

header .view-tabs{gap:6px!important;padding:4px!important;border-radius:12px!important;background:var(--surface)!important;border:1px solid var(--border)!important;display:flex!important;width:fit-content!important;margin:6px auto 0!important;}
.view-tab{border:none!important;border-radius:9px!important;padding:7px 14px!important;font-weight:700!important;}
.view-tab.active{background:var(--accent)!important;color:var(--accent-text)!important;box-shadow:0 2px 8px rgba(0,0,0,.2)!important;}

.learn, .mx-reset{padding:4px 9px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0;}
.learn.on{background:var(--green);border-color:var(--green);color:#06210d;}
.mx-reset{margin-left:6px;opacity:.9;}
.mx-reset:hover:not(:disabled){border-color:#ef4444;color:#fca5a5;}
.mx-reset:disabled{opacity:.4;cursor:default;}
.mx-alt-badge{margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid var(--border);color:var(--muted);background:var(--surface2);white-space:nowrap;flex-shrink:0;}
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

.mx-empty-color-hint{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;margin:6px 0;border-radius:10px;border:1px dashed var(--border);background:var(--surface2);color:var(--muted);font-size:12.5px;line-height:1.45;}
.mx-empty-color-hint i{width:12px;height:12px;border-radius:50%;flex-shrink:0;margin-top:3px;border:1px solid rgba(0,0,0,.25);}
.mx-empty-color-hint strong{color:var(--text);}
.mx-colors-empty-overview{display:flex;flex-direction:column;gap:8px;padding:14px;border:1px solid var(--border);border-radius:14px;background:var(--surface);}
.mx-empty-title{font-size:13.5px;font-weight:700;color:var(--text);margin-bottom:2px;}

.mx-toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99;display:inline-flex;align-items:center;gap:10px;padding:10px 16px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.35);}
.mx-toast button{padding:4px 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font-weight:700;cursor:pointer;}

:root[data-theme="light"] .legend i{border:2px solid #1e293b!important;box-sizing:border-box;}
:root[data-theme="light"] .valg-row.marked{outline:1px solid rgba(15,23,42,.2);}
:root[data-theme="light"] .case-chip{border-color:#94a3b8!important;box-shadow:0 1px 4px rgba(15,23,42,.12)!important;}

#colorsView .color-thumb{width:46px!important;height:46px!important;border-radius:8px!important;}
#colorsView .valg-text{font-size:13.5px!important;line-height:1.4!important;letter-spacing:0.01em;}
#colorsView .valg-row{padding:8px 11px!important;gap:10px!important;}

@media (max-width:640px){
  .title-row h1,
  .title-row h1 [data-t]{font-size:19px!important;}
  .panels{grid-template-columns:1fr!important;}
  .case-title, .subcase-head{flex-wrap:wrap!important;}
  .case-title .learn, .case-title .mx-reset,
  .subcase-head .learn, .subcase-head .mx-reset{margin-left:0!important;}
  .mx-rank-popover{right:auto;left:0;min-width:190px;}
}
</style>`);

  groupAccountButtons();
  watchAccount();
  applyTheme();
  if(typeof renderAll === 'function') renderAll();
  dockGoalButton();
  if(typeof drawLogo === 'function') drawLogo();
  enhanceColorsView();
})();
