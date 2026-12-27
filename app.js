const CASES = window.CASES_DATA;
const IMAGES = window.IMG;
const STORE_KEY = 'alg2x2_colors_v2';
const GOAL_KEY = 'alg2x2_goal_v2';
const OPEN_KEY = 'alg2x2_open_v2';
const LANG_KEY = 'alg2x2_lang_v1';

const STRINGS = {
  en: {
    appTitle: '2x2 Algorithm Tracker',
    goalBtn: 'Goal',
    showing: 'Show both counters for:',
    scopeGoal: 'My goal',
    scopeAll: 'All 2x2',
    statLearned: 'Cases learned',
    statKnown: 'Algorithms known',
    statsNote: '"Cases learned" = cases where you know at least one algorithm (maxes out at 100%). "Algorithms known" counts every algorithm you marked, alternates included — it has no cap. Pick which cases count toward "My goal" with the Goal button above.',
    totalEmptyHint: 'No algorithms marked yet! Pick the ones you know below \u2014 tap a colored dot next to any algorithm.',
    tabAll: 'All cases',
    tabColors: 'My colors',
    colorGreen: 'Main',
    colorCyan: 'Favorite',
    colorOrange: 'Situational',
    colorRed: 'Rarely',
    colorNone: 'Unmarked',
    emptyColors: 'You haven\u2019t marked any algorithm yet.<br>Go to "All cases" and tap a colored dot next to an algorithm.',
    modalTitle: 'My goal (target)',
    modalDesc: 'Choose which cases count toward "My goal". "All 2x2" always includes absolutely everything, regardless of this selection.',
    modalSelectAll: 'Select all',
    modalDone: 'Done',
    footerSave: 'Your marks and your goal are saved in this browser.',
    footerCredit: 'Project idea and direction: Alonzo S\u00e1nchez Arica (WCA ID 2023ARIC01). Developed with the assistance of Claude (Anthropic).',
    footerReport: 'Found a mistake? Let me know.',
    creditsTitle: 'Algorithm and image sources',
  },
  es: {
    appTitle: '2x2 Algoritmos Tracker',
    goalBtn: 'Meta',
    showing: 'Mostrar ambos contadores para:',
    scopeGoal: 'Mi meta',
    scopeAll: 'Todo 2x2',
    statLearned: 'Casos aprendidos',
    statKnown: 'Algoritmos conocidos',
    statsNote: '"Casos aprendidos" = casos donde sabes al menos 1 algoritmo (llega hasta 100% como máximo). "Algoritmos conocidos" cuenta TODOS los que marcaste, alternativos incluidos — no tiene tope. Elige qué casos cuentan para "Mi meta" con el botón Meta de arriba.',
    totalEmptyHint: '¡No tienes algoritmos marcados todavía! Elige los que sabes abajo — toca un punto de color junto a cualquier algoritmo.',
    tabAll: 'Todos los casos',
    tabColors: 'Mis colores',
    colorGreen: 'Main',
    colorCyan: 'Favorite',
    colorOrange: 'Situacional',
    colorRed: 'Casi nunca',
    colorNone: 'Sin marcar',
    emptyColors: 'Todavía no marcaste ningún algoritmo.<br>Ve a "Todos los casos" y toca un punto de color junto a cada algoritmo.',
    modalTitle: 'Mi meta (tope)',
    modalDesc: 'Elige qué casos cuentan para "Mi meta". "Todo 2x2" siempre incluye absolutamente todo, sin importar esta selección.',
    modalSelectAll: 'Marcar todos',
    modalDone: 'Listo',
    footerSave: 'Tus marcas y tu meta se guardan en este navegador.',
    footerCredit: 'Idea y direcci\u00f3n del proyecto: Alonzo S\u00e1nchez Arica (WCA ID 2023ARIC01). Desarrollado con la asistencia de Claude (Anthropic).',
    footerReport: '\u00bfEncontraste un error? Av\u00edsame.',
    creditsTitle: 'Fuentes de algoritmos e im\u00e1genes',
  }
};

let lang = localStorage.getItem(LANG_KEY) || 'en';
function t(key){ return STRINGS[lang][key] || STRINGS.en[key] || key; }

let colors = {};
let goalCases = {};
let openState = {};

function loadJSON(key, fallback){
  try{ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }catch(e){ return fallback; }
}
function saveJSON(key, obj){ try{ localStorage.setItem(key, JSON.stringify(obj)); }catch(e){} }

colors = loadJSON(STORE_KEY, {});
// Migración automática: reasignar marcas antiguas 'unique' a 'cyan' (Favorite)
let migratedUnique = false;
Object.keys(colors).forEach(k => {
  if(colors[k] === 'unique'){
    colors[k] = 'cyan';
    migratedUnique = true;
  }
});
if(migratedUnique) saveJSON(STORE_KEY, colors);

goalCases = loadJSON(GOAL_KEY, null);
openState = loadJSON(OPEN_KEY, {});
if(!goalCases){
  goalCases = {};
  CASES.forEach(c => goalCases[c.case] = true);
  saveJSON(GOAL_KEY, goalCases);
}

let currentScope = 'goal';
let currentView = 'all';

const COLOR_META = [
  {key:'green', labelKey:'colorGreen'},
  {key:'cyan', labelKey:'colorCyan'},
  {key:'orange', labelKey:'colorOrange'},
  {key:'red', labelKey:'colorRed'},
];

function renderLegend(){
  document.getElementById('legendBar').innerHTML = COLOR_META.map(c =>
    `<span><i style="background:var(--${c.key})"></i>${t(c.labelKey)}</span>`
  ).join('') + `<span>⚪ ${t('colorNone')}</span>`;
}

function setColor(id, color){
  if(colors[id] === color){ delete colors[id]; } else { colors[id] = color; }
  saveJSON(STORE_KEY, colors);
  renderAll();
}

function dotHtml(algId){
  const cur = colors[algId] || null;
  return '<div class="dots">' + COLOR_META.map(c =>
    `<button class="dot c-${c.key} ${cur===c.key ? 'selected':''}" onclick="setColor(${algId},'${c.key}')" aria-label="${t(c.labelKey)}"></button>`
  ).join('') + '</div>';
}

function scopedCases(scope){
  return scope === 'all' ? CASES : CASES.filter(c => goalCases[c.case]);
}
function variantAlgIds(v){ return v.algs.map(a=>a.id); }
function countKnownAlgs(algIds){ return algIds.filter(id => colors[id]).length; }
function variantIsLearned(v){ return v.algs.some(a => colors[a.id]); }

function statsForCases(caseArr){
  let totalVariants=0, learnedVariants=0, totalKnownAlgs=0;
  caseArr.forEach(c => c.subcases.forEach(sc => sc.variants.forEach(v => {
    totalVariants++;
    if(variantIsLearned(v)) learnedVariants++;
    totalKnownAlgs += countKnownAlgs(variantAlgIds(v));
  })));
  return {totalVariants, learnedVariants, totalKnownAlgs};
}

function barColor(pct){
  if(pct <= 0) return 'var(--none)';
  if(pct > 100) return 'linear-gradient(90deg, var(--green), #ffd60a)';
  const hue = Math.min(pct,100) * 1.2;
  return `hsl(${hue}, 70%, 45%)`;
}

function esc(s){ const d=document.createElement('div'); d.textContent=s; return d.innerHTML; }
function slug(s){ return s.replace(/[^a-zA-Z0-9]+/g,'-'); }

function renderTopStats(){
  const learnedEl = document.getElementById('learnedValue');
  const noteEl = document.getElementById('statsNote');
  if(noteEl) noteEl.textContent = t('statsNote');
  if(!learnedEl) return;

  const caseArr = scopedCases(currentScope);
  const {totalVariants, learnedVariants, totalKnownAlgs} = statsForCases(caseArr);
  const learnedPct = totalVariants ? Math.round(100*learnedVariants/totalVariants) : 0;

  learnedEl.textContent = `${learnedVariants}/${totalVariants}`;
  document.getElementById('learnedBar').style.width = Math.min(learnedPct,100)+'%';
  document.getElementById('learnedBar').style.background = barColor(learnedPct);

  const totalValueEl = document.getElementById('totalValue');
  const totalBarTrack = document.getElementById('totalBarTrack');
  const totalBar = document.getElementById('totalBar');
  const hintEl = document.getElementById('totalEmptyHint');

  if(totalKnownAlgs === 0){
    totalValueEl.classList.add('hidden');
    totalBarTrack.classList.add('hidden');
    hintEl.classList.remove('hidden');
    hintEl.textContent = t('totalEmptyHint');
  } else {
    totalValueEl.classList.remove('hidden');
    totalBarTrack.classList.remove('hidden');
    hintEl.classList.add('hidden');
    totalValueEl.textContent = totalKnownAlgs;
    const totalPct = totalVariants ? Math.round(100*totalKnownAlgs/totalVariants) : 0;
    totalBar.style.width = Math.min(totalPct,100)+'%';
    totalBar.style.background = barColor(totalPct);
  }
}

function renderBreakdown(){
  const el = document.getElementById('breakdown');
  const caseArr = scopedCases(currentScope);
  el.innerHTML = caseArr.map(c => {
    let variants = [];
    c.subcases.forEach(sc => variants = variants.concat(sc.variants));
    const learned = variants.filter(variantIsLearned).length;
    const pct = variants.length ? Math.round(100*learned/variants.length) : 0;
    return `<button class="case-chip" onclick="scrollToCase('${c.case.replace(/'/g,"\\'")}')">
      <div class="cname">${esc(c.case)}</div>
      <div class="cfrac">${learned}/${variants.length}</div>
      <div class="mini-bar"><div class="bar-fill" style="width:${pct}%; height:100%; background:${barColor(pct)}"></div></div>
    </button>`;
  }).join('');
}

function scrollToCase(name){
  switchView('all');
  openState['case:'+name] = true;
  saveJSON(OPEN_KEY, openState);
  renderAllView();
  requestAnimationFrame(() => {
    const target = document.getElementById('case-' + slug(name));
    if(target) target.scrollIntoView({behavior:'smooth', block:'start'});
  });
}

function toggleCaseOpen(name){
  const key='case:'+name;
  openState[key] = !openState[key];
  saveJSON(OPEN_KEY, openState);
  renderAllView();
}
function toggleSubOpen(key){
  openState[key] = !openState[key];
  saveJSON(OPEN_KEY, openState);
  renderAllView();
}

function variantCardHtml(v){
  const src = v.image && IMAGES[v.image] ? IMAGES[v.image] : '';
  const img = src ? `<img src="${src}" alt="variant" onerror="this.style.display='none'">` : `<small class="vlabel">${lang==='es'?'Sin imagen disponible':'No image available'}</small>`;
  const label = v.label ? `<div class="vlabel">${esc(lang==='es' ? v.labelEs : v.label)}</div>` : '';
  return `<div class="variant-card">
    ${label}${img}
    <div class="variant-algs">
      ${v.algs.map(a => `
        <div class="valg-row ${colors[a.id] ? 'marked m-'+colors[a.id] : ''}">
          <span class="valg-text">${esc(a.text)}</span>
          ${dotHtml(a.id)}
        </div>
      `).join('')}
    </div>
  </div>`;
}

function renderAllView(){
  const el = document.getElementById('allView');
  const caseArr = scopedCases(currentScope);
  el.innerHTML = caseArr.map(c => {
    let variants = [];
    c.subcases.forEach(sc => variants = variants.concat(sc.variants));
    const learned = variants.filter(variantIsLearned).length;
    const pct = variants.length ? Math.round(100*learned/variants.length) : 0;
    const isOpen = !!openState['case:'+c.case];
    return `<section class="case-section" id="case-${slug(c.case)}">
      <div class="case-title ${isOpen?'open':''}" onclick="toggleCaseOpen('${c.case.replace(/'/g,"\\'")}')">
        <span class="arrow">▸</span> ${esc(c.case)}
        <span class="mini-bar"><div class="bar-fill" style="width:${pct}%; height:100%; background:${barColor(pct)}"></div></span>
        <span class="cfrac2">${learned}/${variants.length}</span>
      </div>
      <div class="case-body ${isOpen?'':'hidden'}">
        ${c.subcases.map(sc => {
          if(c.flat){
            const head = sc.name ? `<h3 class="group-title">${esc(lang==='es' ? sc.nameEs : sc.name)}</h3>` : '';
            return head + `<div class="variant-grid">${sc.variants.map(variantCardHtml).join('')}</div>`;
          }
          const subKey = 'sub:'+c.case+':'+sc.name;
          const subOpen = !!openState[subKey];
          const scVariants = sc.variants;
          const scLearned = scVariants.filter(variantIsLearned).length;
          const scPct = scVariants.length ? Math.round(100*scLearned/scVariants.length) : 0;
          return `<div class="subcase">
            <div class="subcase-head ${subOpen?'open':''}" onclick="toggleSubOpen('${subKey.replace(/'/g,"\\'")}')">
              <span class="arrow">▸</span>
              <h3>${esc(sc.name)}</h3>
              <span class="mini-bar"><div class="bar-fill" style="width:${scPct}%; height:100%; background:${barColor(scPct)}"></div></span>
              <span class="sc-frac">${scLearned}/${scVariants.length}</span>
            </div>
            <div class="variant-grid ${subOpen?'':'hidden'}">
              ${scVariants.map(variantCardHtml).join('')}
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>`;
  }).join('');
}

function renderColorsView(){
  const el = document.getElementById('colorsView');
  const byColor = {}; COLOR_META.forEach(c => byColor[c.key] = []);
  CASES.forEach(c => c.subcases.forEach(sc => sc.variants.forEach(v => v.algs.forEach(a => {
    const col = colors[a.id];
    if(byColor[col]) byColor[col].push({...a, case:c.case, sub:sc.name, image:v.image});
  }))));
  const anyColored = Object.values(byColor).some(arr => arr.length);
  if(!anyColored){
    el.innerHTML = `<div class="empty-msg">${t('emptyColors')}</div>`;
    return;
  }
  el.innerHTML = COLOR_META.map(cm => {
    const list = byColor[cm.key];
    if(!list.length) return '';
    return `<section class="case-section">
      <div class="case-title" style="cursor:default;">
        <i style="width:12px;height:12px;border-radius:50%;background:var(--${cm.key});display:inline-block;"></i>
        ${t(cm.labelKey)} <span class="cfrac2">${list.length}</span>
      </div>
      <div class="case-body">
        <div class="subcase" style="padding:4px 2px;">
        ${list.map(a => {
          const tag = [a.case, a.sub].filter(Boolean).join(' · ');
          const imgSrc = a.image && IMAGES[a.image] ? IMAGES[a.image] : '';
          const thumb = imgSrc ? `<img class="color-thumb" src="${imgSrc}" alt="${esc(tag)}" onerror="this.style.display='none'">` : '';
          return `<div class="valg-row" style="padding:6px 9px;gap:8px;align-items:center;">
            ${thumb}
            <span class="valg-text" style="font-size:11.5px;"><b>${esc(tag)}:</b> ${esc(a.text)}</span>
            ${dotHtml(a.id)}
          </div>`;
        }).join('')}
        </div>
      </div>
    </section>`;
  }).join('');
}

function applyStaticStrings(){
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(el => {
    el.textContent = t(el.dataset.t);
  });
  document.getElementById('footerSaveNote').textContent = t('footerSave');
  document.getElementById('footerCredit').textContent = t('footerCredit');
  document.getElementById('footerReport').textContent = t('footerReport');
  document.getElementById('creditsTitle').textContent = t('creditsTitle');
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.dataset.lang===lang));
}

function renderAll(){
  applyStaticStrings();
  renderLegend();
  renderTopStats();
  renderBreakdown();
  renderAllView();
  renderColorsView();
}

function switchView(view){
  currentView = view;
  document.querySelectorAll('.view-tab').forEach(t => t.classList.toggle('active', t.dataset.view===view));
  document.getElementById('allView').classList.toggle('hidden', view!=='all');
  document.getElementById('breakdown').classList.toggle('hidden', view!=='all');
  document.getElementById('legendBar').classList.toggle('hidden', view!=='all');
  document.getElementById('colorsView').classList.toggle('hidden', view!=='colors');
}
document.querySelectorAll('.view-tab').forEach(t => t.addEventListener('click', () => switchView(t.dataset.view)));
document.querySelectorAll('.scope-btn').forEach(t => t.addEventListener('click', () => {
  currentScope = t.dataset.scope;
  document.querySelectorAll('.scope-btn').forEach(b => b.classList.toggle('active', b===t));
  renderAll();
}));
document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  localStorage.setItem(LANG_KEY, lang);
  renderAll();
}));

function renderCaseCheckList(){
  const el = document.getElementById('caseCheckList');
  el.innerHTML = CASES.map(c => `
    <div class="modal-row">
      <label for="chk-${slug(c.case)}">${esc(c.case)}</label>
      <input type="checkbox" id="chk-${slug(c.case)}" ${goalCases[c.case] ? 'checked':''} onchange="toggleGoalCase('${c.case.replace(/'/g,"\\'")}', this.checked)">
    </div>
  `).join('');
}
function toggleGoalCase(name, val){
  goalCases[name] = val;
  saveJSON(GOAL_KEY, goalCases);
  renderAll();
}
document.getElementById('gearBtn').addEventListener('click', () => {
  renderCaseCheckList();
  document.getElementById('settingsModal').classList.remove('hidden');
});
document.getElementById('closeSettingsBtn').addEventListener('click', () => {
  document.getElementById('settingsModal').classList.add('hidden');
});
document.getElementById('selectAllBtn').addEventListener('click', () => {
  CASES.forEach(c => goalCases[c.case] = true);
  saveJSON(GOAL_KEY, goalCases);
  renderCaseCheckList();
  renderAll();
});
document.getElementById('settingsModal').addEventListener('click', (e) => {
  if(e.target.id === 'settingsModal') document.getElementById('settingsModal').classList.add('hidden');
});

renderAll();

document.head.insertAdjacentHTML('beforeend', `<style>
.color-thumb{width:34px;height:34px;object-fit:contain;border-radius:6px;background:rgba(255,255,255,0.04);flex-shrink:0;}
.scramble-wrap{position:relative;display:inline-flex;align-items:center;gap:10px;}
.scramble-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;border:1.8px solid currentColor;background:rgba(255,255,255,0.08);color:inherit;font-size:16px;font-weight:800;line-height:1;cursor:pointer;padding:0;transition:background .15s ease,transform .15s ease;}
.scramble-btn:hover{background:rgba(255,255,255,0.18);transform:scale(1.06);}
.scramble-popover{display:none;position:absolute;top:calc(100% + 10px);left:0;z-index:80;min-width:250px;background:var(--surface,#181b21);color:var(--text,#eef1f5);border:1px solid var(--border,#3a4150);border-radius:12px;padding:12px 14px;box-shadow:0 12px 32px rgba(0,0,0,.5);text-align:left;}
.scramble-popover.open{display:block;}
.scramble-header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px;}
.scramble-label{font-size:12px;opacity:.78;letter-spacing:.02em;}
.scramble-status{font-size:11.5px;font-weight:700;color:#22c55e;}
.scramble-moves{display:block;font-size:16px;font-weight:800;letter-spacing:.05em;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}
</style>`);

function drawLogo(){
  const col=[['#ff8b1f','#e53935'],['#ffd60a','#ffffff'],['#1e6fe0','#22b14c']];
  const faceNames=['R','U','F'];
  let st=[];
  for(let a=0;a<3;a++) for(const s of [-1,1]) for(const i of [-.5,.5]) for(const j of [-.5,.5]){
    const p=[0,0,0], n=[0,0,0]; p[a]=s; n[a]=s; p[(a+1)%3]=i; p[(a+2)%3]=j;
    st.push({p,n,c:col[a][s>0?1:0]});
  }
  const turn=(v,a)=>{const b=(a+1)%3,c=(a+2)%3,r=v.slice(); r[b]=v[c]; r[c]=-v[b]; return r;};
  const scrambleMoves=[];
  const len = 9 + Math.floor(Math.random()*3);
  let lastAxis=-1;
  for(let m=0;m<len;m++){
    let a;
    do{ a=Math.floor(Math.random()*3); } while(a===lastAxis);
    lastAxis=a;
    const times=1+Math.floor(Math.random()*3);
    const suffix = times===1 ? '' : (times===2 ? '2' : "'");
    scrambleMoves.push(faceNames[a]+suffix);
    for(let k=0;k<times;k++) st.forEach(x=>{ if(x.p[a]>0){ x.p=turn(x.p,a); x.n=turn(x.n,a); } });
  }
  const pt=v=>((v[0]-v[2])*.866).toFixed(3)+','+((v[0]+v[2])*.5-v[1]).toFixed(3);
  const polys=st.filter(x=>x.n.some(v=>v===1)).map(x=>{
    const a=x.n.findIndex(v=>v===1), b=(a+1)%3, c=(a+2)%3;
    const q=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([i,j])=>{const v=x.p.slice(); v[b]+=i; v[c]+=j; return pt(v);});
    return `<polygon points="${q.join(' ')}" fill="${x.c}" stroke="#111" stroke-width=".13" stroke-linejoin="round"/>`;
  }).join('');
  const scrambleText = scrambleMoves.join(' ');
  const logoEl = document.getElementById('logo');
  logoEl.innerHTML =
    `<span class="scramble-wrap">
      <svg viewBox="-1.85 -2.1 3.7 4.2" width="64" height="72" aria-hidden="true">${polys}</svg>
      <button type="button" class="scramble-btn" id="scrambleBtn" aria-label="Ver y copiar mezcla">!</button>
      <div class="scramble-popover" id="scrambleBox" role="tooltip">
        <div class="scramble-header">
          <span class="scramble-label">${lang === 'es' ? 'Mezcla (clic para copiar)' : 'Scramble (click to copy)'}</span>
          <span class="scramble-status" id="scrambleStatus"></span>
        </div>
        <span class="scramble-moves">${scrambleText}</span>
      </div>
    </span>`;
  const btn = document.getElementById('scrambleBtn');
  const box = document.getElementById('scrambleBox');
  const statusEl = document.getElementById('scrambleStatus');
  let hoverTimer = null;

  const openBox = () => { clearTimeout(hoverTimer); box.classList.add('open'); };
  const closeBox = () => { hoverTimer = setTimeout(() => box.classList.remove('open'), 160); };

  const copyScramble = async () => {
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        await navigator.clipboard.writeText(scrambleText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = scrambleText;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      statusEl.textContent = lang === 'es' ? 'Copiado' : 'Copied';
      openBox();
      setTimeout(() => { statusEl.textContent = ''; }, 1800);
    }catch(e){
      statusEl.textContent = lang === 'es' ? 'Error' : 'Error';
    }
  };

  btn.addEventListener('mouseenter', openBox);
  btn.addEventListener('mouseleave', closeBox);
  box.addEventListener('mouseenter', openBox);
  box.addEventListener('mouseleave', closeBox);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    copyScramble();
  });
  box.addEventListener('click', (e) => {
    e.stopPropagation();
    copyScramble();
  });
  document.addEventListener('click', () => box.classList.remove('open'));
}
drawLogo();
