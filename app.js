import { initRenderer } from './renderer.js';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

const STUDIES = [
  {
    id: 'surface',
    name: 'Molecular Surface',
    eyebrow: 'PDB 1L2Y · Solvent-excluded surface',
    headline: 'Research peptides<br>you can <em>verify.</em>',
    intro: 'A true 20-amino-acid peptide fold with pearlescent surface ridges and deep petrol-teal pocket depth, unfolding in 3D on scroll.',
    act2Eyebrow: 'Folded conformation',
    act2Title: 'Find your<br><em>batch report.</em>',
    act2Body: 'Match sample strength directly to its independent lab report while preserving single-vial and pack buying.',
    summaryTitle: 'Option 1 · Molecular Surface (Solvent-Excluded Nacre)',
    summary: 'Uses experimental 20-residue PDB 1L2Y coordinates blended into a continuous solvent-excluded molecular surface. Smoothly unfolds via rigid-bond dihedral hinges while retaining pearlescent ivory highlights and luminous petrol-teal cavity depth.'
  },
  {
    id: 'crystal',
    name: 'Frosted Glass Atoms',
    eyebrow: 'PDB 1L2Y · Van der Waals crystal clusters',
    headline: 'Research peptides<br>you can <em>verify.</em>',
    intro: 'Evolves the translucent glass aesthetic without steel rods—space-filling amino-acid clusters with spectral prism edges.',
    act2Eyebrow: 'Independent testing',
    act2Title: 'Every batch<br><em>independently verified.</em>',
    act2Body: 'Polar, aromatic, and hydrophobic residue clusters separate cleanly in 3D before landing directly on the catalog.',
    summaryTitle: 'Option 2 · Frosted Glass Atoms (No Steel Rods)',
    summary: 'Replaces rigid metal connectors with organically bonded van der Waals amino-acid clusters. Translucent frosted glass, aqua-teal polar residue depth, and subtle prismatic dispersion echo the Chameleon Sciences brand palette.'
  },
  {
    id: 'ribbon',
    name: 'Backbone & Sidechains',
    eyebrow: 'PDB 1L2Y · Polypeptide backbone & H-bonds',
    headline: 'Research peptides<br>you can <em>verify.</em>',
    intro: 'A porcelain polypeptide backbone with translucent amino-acid sidechains and native hydrogen bonds that release as it unfolds.',
    act2Eyebrow: 'Lot traceability',
    act2Title: 'Purity you can<br><em>trace to the lot.</em>',
    act2Body: 'Native helical and cage hydrogen bonds illuminate and release as the 20-residue backbone opens toward the catalog.',
    summaryTitle: 'Option 3 · Backbone & Sidechains (Polypeptide & H-Bonds)',
    summary: 'Highlights the continuous N-to-C polypeptide backbone, branching translucent amino-acid sidechains, and real native hydrogen-bond bridges that release naturally as the chain opens on scroll.'
  }
];

const CATALOG = [
  { code: 'DEMO-CP3R', name: 'Demo Peptide CP-3R', tag: 'CP3', strengths: ['5 mg', '10 mg'], prices: [37, 64], batches: ['DEMO-A10', 'DEMO-A11'], purity: ['99.4%', '99.2%'] },
  { code: 'DEMO-BP15', name: 'Demo Peptide BP-15', tag: 'BPC', strengths: ['5 mg', '10 mg'], prices: [34, 58], batches: ['DEMO-B21', 'DEMO-B22'], purity: ['99.6%', '99.5%'] },
  { code: 'DEMO-TB50', name: 'Demo Peptide TB-50', tag: 'TB5', strengths: ['5 mg', '10 mg'], prices: [41, 72], batches: ['DEMO-T08', 'DEMO-T09'], purity: ['99.1%', '99.3%'] }
];

const hero = $('#hero');
const story = $('#story');
const canvas = $('#scene');
const copy = $('#copy');
const chapter = $('#chapter');
const dock = $('#dock');
const cue = $('#cue');
const phaseBadge = $('#phaseBadge');
const scrubber = $('#scrubber');
const scrubVal = $('#scrubVal');
const btnPlay = $('#btnPlay');
const btnOrbit = $('#btnOrbit');
const btnMotion = $('#btnMotion');

let modeIndex = 0;
let cart = [];
let selectedStrengthIdx = [0, 0, 0];
let selectedPack = [1, 1, 1];
let autoPlaying = false;
let orbitEnabled = false;
let manualProgress = null;
let reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let orbitX = 0, orbitY = 0;
let dragActive = false, dragStartX = 0, dragStartY = 0, dragBaseX = 0, dragBaseY = 0;
let startTime = performance.now();
let renderer = null;

try {
  renderer = initRenderer(canvas);
} catch (err) {
  console.error('Renderer init error:', err);
}

const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => { const c = clamp(x); return c * c * (3 - 2 * c); };
const mix = (a, b, t) => a + (b - a) * t;

let toastTimer = 0;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.textContent = ''; }, 2600);
}

function getScrollProgress() {
  if (reducedMotion) return 0;
  if (manualProgress !== null) return manualProgress;
  const maxScroll = Math.max(1, story.offsetHeight - hero.offsetHeight);
  const top = story.getBoundingClientRect().top - parseFloat(getComputedStyle(document.body).getPropertyValue('--bar'));
  return clamp(-top / maxScroll);
}

function setScrollProgress(p) {
  const maxScroll = Math.max(1, story.offsetHeight - hero.offsetHeight);
  const bar = parseFloat(getComputedStyle(document.body).getPropertyValue('--bar')) || 56;
  const storyTop = story.offsetTop - bar;
  window.scrollTo({ top: storyTop + clamp(p) * maxScroll, behavior: 'instant' });
}

function updateStudyUI() {
  const s = STUDIES[modeIndex];
  document.title = `${s.name} · Chameleon Sciences Hero Studies`;
  $$('.choices a').forEach((a, i) => {
    if (i === modeIndex) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  $('#label').textContent = s.eyebrow;
  $('#headline').innerHTML = s.headline;
  $('#intro').textContent = s.intro;
  $('#secondlabel').textContent = s.act2Eyebrow;
  $('#secondtitle').innerHTML = s.act2Title;
  $('#secondbody').textContent = s.act2Body;
  $('#conceptname').textContent = s.summaryTitle;
  $('#concept').textContent = s.summary;
}

function selectByHash() {
  const h = location.hash.slice(1).toLowerCase();
  const idx = STUDIES.findIndex(s => s.id === h);
  modeIndex = idx >= 0 ? idx : 0;
  updateStudyUI();
}

function renderCatalog(filter = '') {
  const q = filter.trim().toLowerCase();
  const root = $('#items');
  root.innerHTML = '';
  CATALOG.forEach((item, idx) => {
    const sIdx = selectedStrengthIdx[idx];
    const pack = selectedPack[idx];
    const batch = item.batches[sIdx];
    const hay = `${item.name} ${item.code} ${batch} ${item.strengths.join(' ')}`.toLowerCase();
    if (q && !hay.includes(q)) return;

    const unitPrice = item.prices[sIdx];
    const mult = pack === 1 ? 1 : pack === 5 ? 4.5 : 8.4;
    const total = Math.round(unitPrice * mult);

    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="cardhead">
        <div class="sample">${item.tag}</div>
        <div>
          <h3>${item.name}</h3>
          <small style="color:#526a7d">Batch ${batch} · ${item.purity[sIdx]}</small>
        </div>
        <b>$${total}</b>
      </div>
      <div class="selection">
        <span>Strength</span>
        <select aria-label="${item.name} strength">
          ${item.strengths.map((st, si) => `<option value="${si}" ${si === sIdx ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
      </div>
      <div class="pack" role="group" aria-label="${item.name} pack size">
        ${[1, 5, 10].map(p => `<button type="button" data-pack="${p}" aria-pressed="${pack === p}">${p === 1 ? 'Single vial' : p + '-pack'}</button>`).join('')}
      </div>
      <button type="button" class="major add-btn">Add ${item.strengths[sIdx]} (${pack === 1 ? '1 vial' : pack + '-pack'})</button>
      <button type="button" class="report">View batch report · ${batch} (${item.strengths[sIdx]}) ↗</button>
    `;

    card.querySelector('select').onchange = e => {
      selectedStrengthIdx[idx] = Number(e.target.value);
      renderCatalog($('#search').value);
    };
    card.querySelectorAll('[data-pack]').forEach(btn => {
      btn.onclick = () => {
        selectedPack[idx] = Number(btn.dataset.pack);
        renderCatalog($('#search').value);
      };
    });
    card.querySelector('.add-btn').onclick = () => {
      cart.push({ name: item.name, strength: item.strengths[sIdx], pack, batch, price: total });
      $('#count').textContent = String(cart.length);
      toast(`Added ${item.name} ${item.strengths[sIdx]} (${batch}) to demo cart`);
    };
    card.querySelector('.report').onclick = () => openReportDialog(idx);
    root.appendChild(card);
  });
}

function openDialog(title, html) {
  $('#dt').textContent = title;
  $('#contents').innerHTML = html;
  $('#dialog').showModal();
}

function openReportDialog(idx = 0) {
  const item = CATALOG[idx];
  const sIdx = selectedStrengthIdx[idx];
  const batch = item.batches[sIdx];
  const str = item.strengths[sIdx];
  openDialog(`Demo Batch Report · ${batch}`, `
    <p><strong>Sample:</strong> ${item.name} (${str})</p>
    <p><strong>HPLC Purity:</strong> ${item.purity[sIdx]} · <strong>Mass Spec:</strong> Confirmed (illustrative demo)</p>
    <p><strong>Molecular Preview Note:</strong> Hero 3D animations visualize experimental PDB 1L2Y (20-residue Trp-cage peptide) coordinates as an illustrative brand graphic.</p>
    <button type="button" class="major" id="dlgClose">Done</button>
  `);
  $('#dlgClose').onclick = () => $('#dialog').close();
}

function openCartDialog() {
  if (!cart.length) {
    openDialog('Demo Cart', '<p>Your demo cart is empty. Select any sample strength and add it directly from the catalog below.</p>');
    return;
  }
  const rows = cart.map((c, i) => `
    <div class="cartrow">
      <div><strong>${c.name}</strong><br><small>${c.strength} · ${c.pack === 1 ? 'Single vial' : c.pack + '-pack'} · Batch ${c.batch}</small></div>
      <div><strong>$${c.price}</strong> <button type="button" data-rm="${i}">Remove</button></div>
    </div>
  `).join('');
  openDialog('Demo Cart (No live checkout)', `${rows}<p style="margin-top:8px">Illustrative storefront preview only.</p>`);
  $$('[data-rm]').forEach(b => {
    b.onclick = () => {
      cart.splice(Number(b.dataset.rm), 1);
      $('#count').textContent = String(cart.length);
      openCartDialog();
    };
  });
}

// Frame loop
let lastAuto = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - lastAuto) / 1000);
  lastAuto = now;

  if (autoPlaying && !reducedMotion) {
    const cur = getScrollProgress();
    const next = cur + dt * 0.14;
    if (next >= 1) {
      setScrollProgress(1);
      autoPlaying = false;
      btnPlay.setAttribute('aria-pressed', 'false');
      btnPlay.textContent = 'Auto-Play';
    } else {
      setScrollProgress(next);
    }
  }

  const p = getScrollProgress();
  const pct = Math.round(p * 100);
  if (document.activeElement !== scrubber) scrubber.value = String(pct);
  scrubVal.textContent = `${pct}%`;

  const w = hero.clientWidth || 1280;
  const h = hero.clientHeight || 720;
  const mobile = w <= 768;

  // Act choreography weights
  const away = ease((p - 0.04) / 0.22);
  const zoomIn = ease((p - 0.08) / 0.42);
  const glideSide = ease((p - 0.56) / 0.34);
  const unfold = ease((p - 0.10) / 0.78);

  copy.style.opacity = String(1 - away);
  copy.style.transform = `translate3d(0, ${-48 * away}px, 0)`;
  copy.inert = p > 0.20;

  const mid = p >= 0.18 && p < 0.78;
  dock.style.opacity = mid ? '1' : '0';
  dock.inert = !mid;

  const reveal = ease((p - 0.68) / 0.18);
  chapter.style.opacity = String(reveal);
  chapter.inert = p < 0.72;
  if (!mobile) {
    chapter.style.transform = `translate3d(0, calc(-50% + ${32 * (1 - reveal)}px), 0)`;
  } else {
    chapter.style.transform = `translate3d(0, ${24 * (1 - reveal)}px, 0)`;
  }
  cue.style.opacity = String(1 - ease(p / 0.12));

  if (p < 0.18) phaseBadge.textContent = 'PDB 1L2Y · Native Folded Peptide (20 AA)';
  else if (p < 0.78) phaseBadge.textContent = `Unfolding · ${Math.round(unfold * 100)}% Open Chain`;
  else phaseBadge.textContent = 'Extended Polypeptide · Batch Verification';

  if (renderer) {
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    const rw = Math.max(240, Math.round(w * dpr));
    const rh = Math.max(240, Math.round(h * dpr));

    // Position peptide: right on desktop Act 1 -> center zoom Act 2 -> left Act 3
    let offsetX = 0, offsetY = 0, scale = 1.0;
    if (mobile) {
      offsetX = 0;
      offsetY = mix(mix(-0.18, 0.04, zoomIn), 0.22, glideSide);
      scale = mix(mix(0.76, 1.02, zoomIn), 0.78, glideSide);
    } else {
      offsetX = mix(mix(0.24, 0.0, zoomIn), -0.25, glideSide);
      offsetY = mix(mix(0.02, 0.02, zoomIn), 0.0, glideSide);
      scale = mix(mix(0.95, 1.24, zoomIn), 0.92, glideSide);
    }

    const idleDrift = reducedMotion ? 0 : (now - startTime) * 0.001;
    renderer.draw({
      mode: modeIndex,
      progress: p,
      unfold,
      time: idleDrift,
      width: rw,
      height: rh,
      offsetX,
      offsetY,
      scale,
      orbitX: orbitX + (reducedMotion ? 0 : Math.sin(idleDrift * 0.45) * 0.06),
      orbitY: orbitY + (reducedMotion ? 0 : Math.cos(idleDrift * 0.35) * 0.04)
    });
  }

  requestAnimationFrame(tick);
}

// Navigation & interactive bindings
$$('.choices a, .brand').forEach(a => {
  a.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const targetHash = a.getAttribute('href');
    if (location.hash !== targetHash) history.pushState(null, '', targetHash);
    selectByHash();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
});
addEventListener('popstate', selectByHash);

$('#share').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${STUDIES[modeIndex].id}`;
  try {
    await navigator.clipboard.writeText(url);
    toast('Copied shareable study link');
  } catch {
    toast(url);
  }
};

const goCatalog = () => $('#catalog').scrollIntoView({ behavior: 'smooth' });
$$('[data-go="catalog"]').forEach(b => { b.onclick = goCatalog; });
$$('[data-go="lab"]').forEach(b => { b.onclick = () => openReportDialog(0); });
$$('[data-go="search"]').forEach(b => { b.onclick = () => { goCatalog(); setTimeout(() => $('#search').focus(), 350); }; });
$$('[data-go="cart"]').forEach(b => { b.onclick = openCartDialog; });
$$('[data-go="about"]').forEach(b => {
  b.onclick = () => openDialog('About These Hero Studies', `
    <p>Three interactive 3D hero concepts built exclusively around real polypeptide coordinates (PDB 1L2Y, 20 amino acids) with zero invented shapes and zero steel rods.</p>
    <p><strong>Interactive controls:</strong> Scroll naturally (or use the bottom-right Preview Controls to auto-play, scrub 0–100%, or toggle Drag-to-Orbit 3D inspection).</p>
    <p>All storefront items, prices, and batch identifiers are illustrative demo data.</p>
  `);
});

$('#primary').onclick = goCatalog;
$('#secondary').onclick = () => openReportDialog(0);
$('#continue').onclick = () => openReportDialog(0);
$('#endmatch').onchange = e => {
  const i = Number(e.target.value);
  selectedStrengthIdx[0] = i;
  $('#act2Batch').textContent = CATALOG[0].batches[i];
  renderCatalog($('#search').value);
};
$('#search').oninput = e => renderCatalog(e.target.value);
$('#close').onclick = () => $('#dialog').close();

// Preview Director Controls
$('#dirToggle').onclick = () => {
  const panel = $('#dirPanel');
  const open = panel.hidden;
  panel.hidden = !open;
  $('#dirToggle').setAttribute('aria-expanded', String(open));
};

btnPlay.onclick = () => {
  if (reducedMotion) {
    reducedMotion = false;
    document.body.classList.remove('reduced');
    btnMotion.setAttribute('aria-pressed', 'false');
  }
  if (getScrollProgress() > 0.94) setScrollProgress(0);
  autoPlaying = !autoPlaying;
  btnPlay.setAttribute('aria-pressed', String(autoPlaying));
  btnPlay.textContent = autoPlaying ? 'Pause' : 'Auto-Play';
};

scrubber.oninput = e => {
  autoPlaying = false;
  btnPlay.setAttribute('aria-pressed', 'false');
  btnPlay.textContent = 'Auto-Play';
  const v = Number(e.target.value) / 100;
  setScrollProgress(v);
};

btnOrbit.onclick = () => {
  orbitEnabled = !orbitEnabled;
  btnOrbit.setAttribute('aria-pressed', String(orbitEnabled));
  hero.classList.toggle('orbit-on', orbitEnabled);
  if (!orbitEnabled) { orbitX = 0; orbitY = 0; }
};

btnMotion.onclick = () => {
  reducedMotion = !reducedMotion;
  document.body.classList.toggle('reduced', reducedMotion);
  btnMotion.setAttribute('aria-pressed', String(reducedMotion));
  if (reducedMotion) {
    autoPlaying = false;
    btnPlay.setAttribute('aria-pressed', 'false');
    btnPlay.textContent = 'Auto-Play';
  }
};

// Pointer drag-to-orbit on hero canvas
canvas.addEventListener('pointerdown', e => {
  if (!orbitEnabled) return;
  dragActive = true;
  dragStartX = e.clientX; dragStartY = e.clientY;
  dragBaseX = orbitX; dragBaseY = orbitY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!dragActive) return;
  orbitX = dragBaseX + (e.clientX - dragStartX) * 0.008;
  orbitY = Math.max(-1.1, Math.min(1.1, dragBaseY + (e.clientY - dragStartY) * 0.008));
});
canvas.addEventListener('pointerup', () => { dragActive = false; });
canvas.addEventListener('pointercancel', () => { dragActive = false; });

if (reducedMotion) {
  document.body.classList.add('reduced');
  btnMotion.setAttribute('aria-pressed', 'true');
}

selectByHash();
renderCatalog();
requestAnimationFrame(tick);
