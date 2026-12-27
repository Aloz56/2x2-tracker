// Sets completos, porcentajes, rangos y dos recuadros de progreso
(function(){
  const L = (en, es) => (lang === 'es' ? es : en);
  const RANKS = [
    [0, 'Novice', 'Novato', '#9ca3af'],
    [40, 'Beginner', 'Principiante', '#22c55e'],
    [100, 'Enthusiast', 'Entusiasta', '#06b6d4'],
    [200, 'Pro', 'Pro', '#3b82f6'],
    [400, 'Connoisseur', 'Conocedor', '#a855f7'],
    [700, 'Alg maniac', 'Loco de los algoritmos', '#f59e0b']
  ];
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

  // Marcar o desmarcar un grupo (no borra los algoritmos que elegiste con color)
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
        '<strong>Tip:</strong> use <b>“Mark learned”</b> for entire sets and the color dots only if you want to track specific algorithms. Tap a box above to choose which list you see.',
        '<strong>Tip:</strong> usa <b>“Marcar aprendido”</b> para sets enteros y los puntos de color solo si quieres anotar algoritmos exactos. Toca un recuadro de arriba para elegir qué lista ves.'
      );
    }
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px;margin-bottom:6px;}
.panel{border:1px solid var(--border);border-radius:14px;padding:8px;cursor:pointer;user-select:none;-webkit-user-select:none;}
.panel.active{border:2px solid var(--accent);padding:7px;}
.panel-title{font-size:13px;font-weight:800;margin-bottom:6px;user-select:none;-webkit-user-select:none;}
.panel small{display:block;font-size:10.5px;color:var(--muted);margin-top:3px;}
.tip-banner{margin:6px 0 8px;padding:8px 11px;border-radius:10px;border:1px solid var(--accent);background:rgba(59,130,246,0.10);color:var(--text);font-size:12px;line-height:1.4;}
.learn{padding:4px 9px;border-radius:8px;border:1px solid var(--accent);background:transparent;color:var(--text);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
.learn.on{background:var(--green);border-color:var(--green);color:#06210d;}
.case-title .cfrac2{white-space:nowrap;}
.scope-btn,.view-tab,.learn,.case-chip{user-select:none;-webkit-user-select:none;}
</style>`);

  renderAll();
})();
