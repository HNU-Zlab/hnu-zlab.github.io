'use strict';
/* STAR project page v2. Scientific figures and tables are the paper's own vector artwork (assets/paper/*.svg);
   this script only drives the real-robot player, the full film, the figure dialog and the summary copy button. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  /* Retire the service worker used by the previous version of this page (it only intercepted ./video.mp4). */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => {
      const url = (r.active || r.waiting || r.installing || {}).scriptURL || '';
      if (/\/sw\.js(\?|$)/.test(url)) r.unregister();
    })).catch(() => {});
  }

  /* ---------------- Figure dialog ---------------- */
  const dlg = $('#zoom-dialog'), zImg = $('#zoom-img'), zScroll = $('.dialog-scroll', dlg);
  let lastFocus;
  function openZoom(src, cap, title) {
    lastFocus = document.activeElement;
    if (zImg.getAttribute('src') !== src) { zImg.removeAttribute('src'); zImg.src = src; }
    zImg.alt = cap || title || 'Figure from the paper';
    $('#zoom-cap').textContent = cap || '';
    $('#zoom-title').textContent = title || 'Figure from the paper';
    if (typeof dlg.showModal === 'function') { dlg.showModal(); zScroll.scrollTop = 0; zScroll.scrollLeft = 0; }
    else window.open(src, '_blank', 'noopener');
  }
  $$('[data-zoom]').forEach(b => b.addEventListener('click', () => openZoom(b.dataset.zoom, b.dataset.caption, b.dataset.title)));
  $('#zoom-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { if (lastFocus) lastFocus.focus({ preventScroll: true }); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  /* ---------------- Real-robot condition player (timing: paper Table S2) ---------------- */
  // t: [policy calls, median ms, p95 ms, rate Hz]; fig: supplementary figure with this condition's key frames.
  const COND = [
    { id: 'layout', g: 'plus', fig: 'S1', label: 'Object layout', desc: 'A basket and a carton are added as distractors around the workspace.', t: [145, 14.6, 16.8, 20.0] },
    { id: 'viewpoint', g: 'plus', fig: 'S1', label: 'Camera viewpoint', desc: 'The external camera is physically moved and rotated. The wrist camera keeps its setup.', t: [421, 15.0, 16.8, 20.0] },
    { id: 'robot', g: 'plus', fig: 'S1', label: 'Robot initial state', desc: 'The first joint’s preparation target is offset by +5° from the reference start.', t: [242, 14.8, 16.9, 20.0] },
    { id: 'lighting', g: 'plus', fig: 'S2', label: 'Lighting', desc: 'Room lighting is physically reduced. The cameras keep their nominal automatic exposure.', t: [564, 14.8, 17.0, 20.0] },
    { id: 'texture', g: 'plus', fig: 'S2', label: 'Background texture', desc: 'The work mat is replaced, changing the appearance and texture of the workspace.', t: [359, 14.8, 17.3, 20.0] },
    { id: 'noise', g: 'plus', fig: 'S2', label: 'Sensor noise', desc: 'Independent Gaussian noise (σ = 10/255) is added online to both 256² camera images before every policy call. The clip shows the noisy policy inputs.', t: [564, 14.5, 17.4, 15.0] },
    { id: 'baseline', g: 'ref', fig: 'S1', label: 'Reference', desc: 'The nominal bowl-placement setup with no added perturbation. Each other condition changes one factor from here.', t: [261, 14.3, 16.2, 20.0] },
    { id: 'left', g: 'extra', fig: 'S3', label: 'Target shift, 2 cm left', desc: 'The bowl starts about 2 cm to the left of its reference position.', t: [269, 14.6, 16.8, 20.0] },
    { id: 'occlusion', g: 'extra', fig: 'S3', label: 'Physical occlusion', desc: 'A fixed cardboard-and-paper occluder partly blocks the scene while the bowl is picked up and placed.', t: [564, 14.9, 16.9, 20.0] },
    { id: 'exposure78', g: 'extra', fig: 'S4', label: 'Low camera exposure', desc: 'Both cameras use a manual 7.8 ms exposure. Scene lighting stays at the reference level.', t: [216, 15.4, 17.4, 20.0] },
    { id: 'blur2', g: 'extra', fig: 'S4', label: 'Low native resolution', desc: 'Both cameras capture at low native resolution (160 × 90 external, 424 × 240 wrist), followed by the same preprocessing.', t: [564, 15.3, 16.8, 20.0] }
  ];
  const GROUPS = { plus: 'LIBERO-Plus categories, recreated', ref: 'Reference', extra: 'Additional tests' };
  // Verbatim captions of the final paper's supplementary Figures S1–S4.
  const SFIG = {
    S1: 'Figure S1. Bowl placement under layout, viewpoint, and start-state shifts. The nominal sequence is followed by rollouts with a basket and carton added to the workspace, a rotated external camera, and a +5° offset in the first joint’s preparation target. The external and wrist views show the same four stages in each sequence.',
    S2: 'Figure S2. Bowl placement under three appearance shifts. Reduced room lighting preserves the cameras’ nominal automatic exposure settings. A separate rollout changes the work-mat texture. For sensor noise, independent Gaussian noise (σ = 10/255 in normalized RGB) is applied to each 256² camera image before each policy call.',
    S3: 'Figure S3. Placement after target displacement and under physical occlusion. In the first sequence the bowl starts about 2 cm left of its nominal position. In the second, a fixed cardboard-and-paper occluder partially obstructs the scene while the bowl is picked up and placed.',
    S4: 'Figure S4. Placement under low exposure and low native resolution. The first sequence shows the bowl through its release onto the plate with manual 7.8 ms exposure in both views. The second uses native capture at 160×90 (external) and 424×240 (wrist) at 30 FPS, followed by the same policy preprocessing.'
  };
  const tabsHost = $('#cond-tabs'), cv = $('#cond-video'), playBtn = $('#cond-play'), framesBtn = $('#cond-frames');
  // Arrange the existing groups for display; keep condition data and the initial selection unchanged.
  const groupOrder = { ref: 0, plus: 1, extra: 2 };
  const tabOrder = COND.map((_, i) => i).sort((a, b) => groupOrder[COND[a].g] - groupOrder[COND[b].g]);
  let condIdx = 0, postersOn = false;

  function selectCond(i, play) {
    condIdx = i; const c = COND[i];
    $$('[role=tab]', tabsHost).forEach(b => { const active = b.id === 'ctab-' + c.id; b.setAttribute('aria-selected', String(active)); b.tabIndex = active ? 0 : -1; });
    $('#cond-panel').setAttribute('aria-labelledby', 'ctab-' + c.id);
    $('#cond-group').textContent = GROUPS[c.g];
    $('#cond-title').textContent = c.label;
    $('#cond-desc').textContent = c.desc;
    $('#t-calls').textContent = c.t[0];
    $('#t-med').textContent = c.t[1].toFixed(1) + ' ms';
    $('#t-p95').textContent = c.t[2].toFixed(1) + ' ms';
    $('#t-rate').textContent = c.t[3].toFixed(1) + ' Hz';
    framesBtn.textContent = `Key frames · paper Fig. ${c.fig}`;
    cv.pause(); cv.removeAttribute('src'); cv.load();
    if (postersOn) cv.poster = `./assets/v2/p-${c.id}.webp`;
    cv.setAttribute('aria-label', `${c.label}: recorded rollout, external and wrist views, 2× playback`);
    cv.dataset.src = `./video/c-${c.id}.mp4`;
    playBtn.textContent = 'Play rollout';
    if (play) playCond();
  }
  function playCond() {
    if (!cv.getAttribute('src')) cv.src = cv.dataset.src;
    cv.play().catch(() => {});
  }

  if (tabsHost && cv) {
    let lastG = '';
    tabOrder.forEach(i => {
      const c = COND[i];
      if (c.g !== lastG) { const gl = h('p', 'tab-group', GROUPS[c.g]); gl.setAttribute('aria-hidden', 'true'); tabsHost.append(gl); lastG = c.g; }
      const b = h('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'ctab-' + c.id; b.setAttribute('aria-controls', 'cond-panel');
      b.setAttribute('aria-selected', String(i === 0)); b.tabIndex = i === 0 ? 0 : -1;
      const im = new Image(64, 36); im.src = `./assets/v2/t-${c.id}.webp`; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      b.append(im, h('span', null, c.label));
      b.addEventListener('click', () => selectCond(i, true));
      tabsHost.append(b);
    });
    tabsHost.addEventListener('keydown', e => {
      const map = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      let position = tabOrder.indexOf(condIdx);
      if (e.key in map) position = (position + map[e.key] + tabOrder.length) % tabOrder.length;
      else if (e.key === 'Home') position = 0; else if (e.key === 'End') position = tabOrder.length - 1; else return;
      const i = tabOrder[position];
      e.preventDefault(); selectCond(i, false); $('#ctab-' + COND[i].id).focus();
    });
    playBtn.addEventListener('click', () => playCond());
    framesBtn.addEventListener('click', () => {
      const c = COND[condIdx];
      openZoom(`./assets/paper/fig${c.fig}.svg`, SFIG[c.fig], `Paper Figure ${c.fig} · key frames (${c.label})`);
    });
    cv.addEventListener('play', () => { if (!cv.getAttribute('src')) { cv.src = cv.dataset.src; cv.play().catch(() => {}); } playBtn.textContent = 'Playing…'; });
    cv.addEventListener('pause', () => { playBtn.textContent = 'Play rollout'; });
    cv.addEventListener('ended', () => { playBtn.textContent = 'Replay'; });
    selectCond(0, false);
    // Posters load only when the player approaches the viewport.
    const postersNow = () => { postersOn = true; cv.poster = `./assets/v2/p-${COND[condIdx].id}.webp`; };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { postersNow(); io.disconnect(); } }, { rootMargin: '800px 0px' });
      io.observe(cv);
    } else postersNow();
  }

  /* ---------------- Full film: native MP4, loaded only on request ---------------- */
  const CH = [['Reference', 0], ['Object layout', 6.54], ['Camera viewpoint', 10.21], ['Robot initial state', 20.75], ['Lighting', 26.83], ['Background texture', 52.25], ['Sensor noise', 61.25], ['Target shift', 91.96], ['Physical occlusion', 98.71], ['Low exposure', 112.83], ['Low native resolution', 128.0]];
  const filmBtn = $('#film-open'), filmBox = $('#film-box'), fv = $('#film-video');
  if (filmBtn) filmBtn.addEventListener('click', () => {
    const open = filmBox.hidden;
    filmBox.hidden = !open; filmBtn.setAttribute('aria-expanded', String(open));
    if (open && !fv.getAttribute('src')) {
      fv.poster = './poster.jpg'; fv.preload = 'metadata'; fv.src = './video/full.mp4'; fv.load();
      const host = $('#film-chapters');
      CH.forEach(([n, s]) => {
        const b = h('button', null, n); b.type = 'button';
        b.append(h('span', null, `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`));
        b.addEventListener('click', () => { fv.currentTime = s + 0.05; fv.play().catch(() => {}); });
        host.append(b);
      });
    }
    if (open) fv.focus({ preventScroll: true }); else fv.pause();
  });

  /* ---------------- Copy summary ---------------- */
  $('#copy-summary')?.addEventListener('click', async () => {
    const text = $('#summary-text').textContent.trim(), st = $('#copy-status');
    try { await navigator.clipboard.writeText(text); st.textContent = 'Copied.'; }
    catch { const r = document.createRange(); r.selectNodeContents($('#summary-text')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); st.textContent = 'Selected, press Ctrl/⌘ + C.'; }
    setTimeout(() => { st.textContent = ''; }, 3000);
  });

  // Pause media when the user leaves the page (nothing autoplays).
  document.addEventListener('visibilitychange', () => { if (document.hidden) $$('video').forEach(v => v.pause()); });
})();
