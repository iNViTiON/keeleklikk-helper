// ==UserScript==
// @name         Keeleklikk Helper (A1/A2)
// @namespace    keeleklikk-helper
// @license      MIT
// @version      0.1.4
// @description  Hotkeys + a docked key/control pane for the Keeleklikk A-course (all chapters).
// @match        https://www.keeleklikk.ee/*/A/lesson/*
// @run-at       document-idle
// @inject-into  page
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window.self) return;
  if (!/\/A\/lesson\/\d+\/\d+\/\d+/.test(location.pathname)) return; // A-course lesson steps, any chapter
  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  /* ---------- tiny helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const shown = (el) => !!el && el.offsetParent !== null;
  const click = (el) => { if (el) el.click(); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const store = {
    get(k, d) {
      try { return GM_getValue(k, d); } catch (e) {
        try { const v = localStorage.getItem('kk_' + k); return v == null ? d : JSON.parse(v); } catch (e2) { return d; }
      }
    },
    set(k, v) {
      try { GM_setValue(k, v); } catch (e) { try { localStorage.setItem('kk_' + k, JSON.stringify(v)); } catch (e2) { /* ignore */ } }
    },
  };

  /* ---------- exercise type detection (by the site's own component class) ---------- */
  const TYPES = [
    ['videoChoiceRaam', 'videoChoice'], ['videoRaam', 'video'], ['listenAudioRaam', 'listen'],
    ['choices1Raam', 'choice'], ['choices2Raam', 'choice'], ['blankChoiceRaam', 'blankChoice'],
    ['blankSelectRaam', 'chips'], ['phrasesLearnImgRaam', 'picsLearn'], ['phrasesImgRaam', 'picsListen'],
    ['imageBlankRaam', 'typing'], ['groupsRaam', 'groups'], ['audioVerticalalignRaam', 'arrange'],
    ['computerBox', 'speak'], ['imgTeacherWriteRaam', 'teacher'], ['testContent', 'test'],
  ];
  const hit = TYPES.find(([c]) => $('.' + c));
  const FRAME_CLS = hit ? hit[0] : null;
  const type = hit ? hit[1] : 'other';
  const frame = () => (FRAME_CLS ? ($$('.' + FRAME_CLS).find(shown) || $('.' + FRAME_CLS)) : null);

  /* ---------- cursors ---------- */
  let gCur = 0, aCur = 0, lCur = null;

  /* ---------- toast ---------- */
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'kk-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.style.opacity = '1';
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.opacity = '0'; }, 1100);
  }

  /* ---------- per-type targets ---------- */
  function targets(f) {
    if (!f) return [];
    switch (type) {
      case 'choice': return $$('.answerCheck', f);
      case 'videoChoice': return $$('.choice-a', f);
      case 'blankChoice': return $$('.choice-a', f).filter(shown);
      case 'chips': return $$('.variantDiv', f);
      case 'picsLearn': return $$('.phrasesLearnImgImgDiv', f);
      case 'picsListen': return $$('.phrasesImgImg', f);
      default: return [];
    }
  }
  function pick(n) {
    const el = targets(frame())[n - 1];
    if (!el) return;
    if (type === 'chips' && !el.classList.contains('clickable')) return;
    click(el);
  }

  /* ---------- media ---------- */
  const player = () => { const P = W.player; return P && typeof P.getCurrentTime === 'function' ? P : null; };
  const audioEl = () => $('audio', frame());
  function seek(d) {
    if (type === 'listen') { const a = audioEl(); if (a) a.currentTime = Math.max(0, a.currentTime + d); return; }
    const P = player(); if (P) P.seekTo(Math.max(0, P.getCurrentTime() + d), true);
  }
  function playPause() {
    if (type === 'listen') { click($('.play-stop', frame())); return; }
    const P = player(); if (!P) return;
    if (P.getPlayerState() === 1) P.pauseVideo(); else P.playVideo();
  }
  const RATES = [0.5, 0.75, 1, 1.25, 1.5];
  function rate(dir) {
    const P = type === 'listen' ? null : player();
    const a = type === 'listen' ? audioEl() : null;
    const cur = P ? P.getPlaybackRate() : a ? a.playbackRate : 1;
    let i = RATES.findIndex((r) => Math.abs(r - cur) < 0.01); if (i < 0) i = 2;
    const nr = RATES[clamp(i + dir, 0, RATES.length - 1)];
    if (P) P.setPlaybackRate(nr); else if (a) a.playbackRate = nr;
    toast('Speed ×' + nr);
  }
  function fullscreen() {
    const ifr = $('iframe.youtube-player');
    if (!ifr) return;
    if (document.fullscreenElement || ifr.classList.contains('kk-fs')) {
      if (document.fullscreenElement) document.exitFullscreen();
      ifr.classList.remove('kk-fs'); return;
    }
    const fake = () => ifr.classList.add('kk-fs');
    try { const p = ifr.requestFullscreen(); if (p && p.catch) p.catch(fake); } catch (e) { fake(); }
  }
  // Play one of the page's own <audio> elements through the site's PlayAudio; fall back to plain play().
  function playPageAudio(a) {
    if (!a) return false;
    try { if (typeof W.PlayAudio === 'function') { W.PlayAudio(a); return true; } } catch (e) { /* fall through */ }
    try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); return true; } catch (e) { return false; }
  }
  function replay() {
    const f = frame();
    toast('▶ Replay');
    if (type === 'video' || type === 'videoChoice') { const P = player(); if (P) { P.seekTo(0, true); P.playVideo(); } return; }
    if (type === 'listen') { const a = audioEl(); if (a) { a.currentTime = 0; if (a.paused) click($('.play-stop', f)); } return; }
    if (type === 'speak') { const b = $$('.audio-button-computer').filter(shown); click(b[b.length - 1]); return; }
    if (type === 'picsListen') {
      // the question's audio is taskAudio[keyList[current]]; fall back to the frame's own play button
      let a = null;
      try { a = W.taskAudio[W.keyList[W.div_inx]]; } catch (e) { /* ignore */ }
      if (!playPageAudio(a)) click($('.play-stop', f));
      return;
    }
    const b = $('.audio-button', f) || $('.play-stop', f);
    if (b) { click(b); return; }
    try { playPageAudio(W.taskAudio[W.div_inx]); } catch (e) { /* ignore */ }
  }

  /* ---------- listen: per-line translation ---------- */
  const lRows = () => $$('.listenTextrow', frame());
  const playingIdx = () => lRows().findIndex((r) => r.querySelector('.listen-text-span-hi'));
  const lineHidden = (r) => { const t = $('.listenAudioTrans', r); return !t || t.classList.contains('displayHide'); };
  function lineMove(d) {
    const rows = lRows(); if (!rows.length) return;
    const base = lCur != null ? lCur : Math.max(0, playingIdx());
    lCur = clamp(base + d, 0, rows.length - 1);
    rows[lCur].scrollIntoView({ block: 'nearest' }); refresh();
  }
  function lineToggle(i) { const r = lRows()[i]; if (r) click($('.flag-btn', r)); }
  function lineToggleCur() { lineToggle(lCur != null ? lCur : Math.max(0, playingIdx())); }
  function lineToggleAll() {
    const rows = lRows(); const anyHidden = rows.some(lineHidden);
    rows.forEach((r) => { if (lineHidden(r) === anyHidden) click($('.flag-btn', r)); });
  }

  /* ---------- speak translation (computer + user lines) ---------- */
  const spRows = () => $$('.computer-row-comp, .computer-row-man').filter(shown); // both sides (computer + you)
  const spHidden = (r) => { const fl = $('.flag-btn', r); const t = fl && document.getElementById('computer-trans-' + fl.dataset.inx); return !t || t.classList.contains('displayHide'); };
  function speakToggle() { const r = spRows(); const l = r[r.length - 1]; if (l) click($('.flag-btn', l)); }
  function speakToggleAll() { const r = spRows(); const any = r.some(spHidden); r.forEach((x) => { if (spHidden(x) === any) click($('.flag-btn', x)); }); }

  /* ---------- groups ---------- */
  const gItems = () => {
    const f = frame(); if (!f) return [];
    const all = $$('.box-item', f).filter((i) => !i.classList.contains('box-item-ok'));
    return all.filter((i) => i.closest('.groupsList')).concat(all.filter((i) => !i.closest('.groupsList')));
  };
  const gCurrent = () => { const l = gItems(); return l[clamp(gCur, 0, l.length - 1)]; };
  function gMove(d) { const n = gItems().length; if (n) { gCur = (clamp(gCur, 0, n - 1) + d + n) % n; refresh(); } }
  function gSend(n) {
    const f = frame(); const cont = $$('.container', f)[n - 1]; const it = gCurrent();
    if (!cont || !it) return;
    W.dragId = it.id; W.checkDrop(cont.id.substring(4, 8));
    setTimeout(refresh, 60);
  }

  /* ---------- arrange (sortable list) ---------- */
  const aItems = () => $$('.sortable-itm', frame());
  function aMove(d) { const n = aItems().length; if (n) { aCur = clamp(aCur + d, 0, n - 1); refresh(); } }
  function aShift(d) {
    const it = aItems(); const a = it[aCur], b = it[aCur + d];
    if (!a || !b) return;
    if (d < 0) b.before(a); else b.after(a);
    aCur += d; refresh();
  }

  /* ---------- action table ---------- */
  const A = (keys, label, run, disp) => ({ keys, label, run, disp });
  /* ---------- end-of-task dialog ("Ülesanne valmis!") ---------- */
  const endDlg = () => { const d = document.getElementById('enddialog'); return shown(d) ? d : null; };
  const dlgBtn = (id) => { const b = document.getElementById(id); return shown(b) ? b : null; };
  const dlgActions = () => [
    // Enter/Space = the dialog's highlighted button (Edasi when all correct, Proovige uuesti when there were errors)
    A(['Enter', 'Space'], 'Main button', () => { const n = dlgBtn('nextBtn'), r = dlgBtn('relaodBtn'); click(r && r.classList.contains('button-active') ? r : n || r); }, '↵'),
    A(['BracketRight', 'KeyN'], 'Edasi (next)', () => click(dlgBtn('nextBtn')), ']'),
    A(['KeyR'], 'Proovige uuesti (retry)', () => click(dlgBtn('relaodBtn')), 'R'),
    A(['Escape', 'KeyX'], 'Close', () => click($('.ui-dialog-titlebar-close')), 'Esc'),
  ];
  function actions() {
    if (endDlg()) return dlgActions();
    const f = frame();
    const out = [
      A(['BracketLeft', 'Alt+BracketLeft'], 'Prev step', () => click($('#prev-button')), '['),
      A(['BracketRight', 'Alt+BracketRight'], 'Next step', () => click($('#next-button')), ']'),
    ];
    const seekSet = [
      A(['ArrowLeft'], '−5s', () => seek(-5), '←'), A(['ArrowRight'], '+5s', () => seek(5), '→'),
      A(['KeyJ'], '−10s', () => seek(-10), 'J'), A(['KeyL'], '+10s', () => seek(10), 'L'),
      A(['Comma'], 'Slower', () => rate(-1), ','), A(['Period'], 'Faster', () => rate(1), '.'),
    ];
    const replayA = A(['KeyR', 'Alt+KeyR'], 'Replay', replay, 'R');
    const pickInfo = A([], 'Pick (⇧ = 11–20)', null, '1–0');
    switch (type) {
      case 'video':
        out.push(A([], 'Play/pause', playPause, 'Space'), ...seekSet, A(['KeyF'], 'Fullscreen', fullscreen, 'F'), replayA); break;
      case 'videoChoice':
        out.push(A([], 'Play/pause', playPause, 'Space'), ...seekSet, A(['KeyF'], 'Fullscreen', fullscreen, 'F'), replayA,
          pickInfo, A(['Enter'], 'OK / check', () => click($('.buttonOK', f)), '↵')); break;
      case 'listen':
        out.push(A(['Space'], 'Play/pause', playPause, 'Space'), ...seekSet, replayA,
          A(['ArrowUp'], 'Line ↑', () => lineMove(-1), '↑'), A(['ArrowDown'], 'Line ↓', () => lineMove(1), '↓'),
          A(['KeyT'], 'Translate line', lineToggleCur, 'T'), A(['Shift+KeyT'], 'Translate all', lineToggleAll, '⇧T'),
          A([], 'Translate line n', null, '1–9')); break;
      case 'picsLearn': out.push(pickInfo); break; // no per-item audio to replay
      case 'choice': case 'blankChoice': case 'chips': case 'picsListen':
        out.push(pickInfo, replayA); break;
      case 'typing':
        out.push(replayA, A(['Alt+Enter'], 'OK / check', () => click($$('.klaver-klahv-ok').find(shown)), 'Enter')); break;
      case 'groups': {
        // text nodes only, so our own number badge isn't part of the label
        const titles = $$('.groupTitle', f).map((t) => Array.from(t.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim());
        titles.forEach((t, i) => out.push(A(['Digit' + (i + 1), 'Numpad' + (i + 1)], t, () => gSend(i + 1), String(i + 1))));
        out.push(A(['ArrowDown', 'KeyS'], 'Skip →', () => gMove(1), '↓/S'), A(['ArrowUp'], '← Back', () => gMove(-1), '↑')); break;
      }
      case 'arrange':
        out.push(A(['Space', 'KeyR'], 'Play audio', () => click($('.play-stop', f)), 'R'),
          A(['ArrowUp'], 'Select ↑', () => aMove(-1), '↑'), A(['ArrowDown'], 'Select ↓', () => aMove(1), '↓'),
          A(['Shift+ArrowUp'], 'Move up', () => aShift(-1), '⇧↑'), A(['Shift+ArrowDown'], 'Move down', () => aShift(1), '⇧↓'),
          A(['Enter'], 'Check', () => click($('.buttonOK', f)), '↵')); break;
      case 'speak':
        out.push(A(['Space'], 'OK / next', () => click($$('#okBtn').find(shown)), 'Space'), replayA,
          A(['KeyT'], 'Translate line', speakToggle, 'T'), A(['Shift+KeyT'], 'Translate all', speakToggleAll, '⇧T')); break;
      default: break;
    }
    return out;
  }

  /* ---------- number badges + cursor highlight ---------- */
  function mark(el, n, inline) {
    if (el && el.tagName === 'IMG') el = el.parentElement; // <img> can't hold a child badge
    if (!el || n > 20) return;
    // 1-9, 0 = first ten; Shift+1 ... Shift+0 = 11-20
    const txt = n <= 9 ? String(n) : n === 10 ? '0' : '⇧' + (n === 20 ? '0' : n - 10);
    if (el.__kkb) { el.__kkb.textContent = txt; return; }
    const b = document.createElement('span');
    b.className = 'kk-b' + (inline ? ' kk-b-in' : ''); b.textContent = txt; el.__kkb = b;
    if (el.classList.contains('answerCheck')) { b.classList.add('kk-b-in'); el.before(b); return; }
    if (!inline && getComputedStyle(el).position === 'static') el.classList.add('kk-rel');
    if (inline === 'pre') el.prepend(b); else el.append(b);
  }
  // text answers get an inline badge in front of the text; picture tiles keep the corner badge
  const INLINE_TYPES = ['blankChoice', 'chips', 'videoChoice'];
  function refresh() {
    const f = frame();
    let want = null;
    if (f) {
      targets(f).forEach((el, i) => mark(el, i + 1, INLINE_TYPES.includes(type) ? 'pre' : false));
      if (type === 'groups') {
        $$('.groupTitle', f).forEach((el, i) => mark(el, i + 1, true));
        want = gCurrent();
      }
      if (type === 'listen') {
        lRows().forEach((r, i) => mark($('.varv', r) || r, i + 1, true));
        want = lRows()[lCur != null ? lCur : -1];
      }
      if (type === 'arrange') want = aItems()[aCur];
    }
    // only touch classes when something changed, otherwise the MutationObserver would loop
    $$('.kk-cur').forEach((e) => { if (e !== want) e.classList.remove('kk-cur'); });
    if (want && !want.classList.contains('kk-cur')) want.classList.add('kk-cur');
    renderPane();
  }

  /* ---------- pane ---------- */
  const pane = document.createElement('div');
  pane.id = 'kk-pane';
  const handleBtn = document.createElement('button');
  handleBtn.type = 'button'; handleBtn.className = 'kk-handle'; handleBtn.tabIndex = -1;
  const bodyDiv = document.createElement('div'); bodyDiv.className = 'kk-body';
  pane.append(handleBtn, bodyDiv);
  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  let collapsed = !!store.get('collapsed', coarse);
  let sig = '';
  function applyCollapsed() {
    pane.classList.toggle('kk-collapsed', collapsed);
    $('.kk-handle', pane).textContent = '⌨ Keys ' + (collapsed ? '▴' : '▾') + (coarse ? '' : '  (? or H)');
    document.documentElement.style.setProperty('--kk-h', pane.offsetHeight + 'px');
  }
  function togglePane() { collapsed = !collapsed; store.set('collapsed', collapsed); applyCollapsed(); }
  function renderPane() {
    const acts = actions();
    const s = type + '|' + acts.map((a) => a.disp + a.label).join(',');
    if (s === sig) return; sig = s;
    const body = $('.kk-body', pane); body.textContent = '';
    acts.forEach((a) => {
      const chip = document.createElement(a.run ? 'button' : 'span');
      chip.className = 'kk-chip' + (a.run ? '' : ' kk-info'); if (a.run) { chip.type = 'button'; chip.tabIndex = -1; }
      const k = document.createElement('kbd'); k.textContent = a.disp;
      chip.append(k, document.createTextNode(' ' + a.label));
      if (a.run) {
        chip.addEventListener('mousedown', (e) => e.preventDefault());
        chip.addEventListener('click', () => { a.run(); chip.blur(); });
      }
      body.append(chip);
    });
    const help = document.createElement('button'); help.type = 'button'; help.tabIndex = -1; help.className = 'kk-chip';
    const hk = document.createElement('kbd'); hk.textContent = '? / H';
    help.append(hk, document.createTextNode(' Hide keys'));
    help.addEventListener('mousedown', (e) => e.preventDefault());
    help.addEventListener('click', togglePane);
    body.append(help);
    applyCollapsed();
  }
  $('.kk-handle', pane).addEventListener('click', togglePane);

  /* ---------- key handling ---------- */
  // Letters match by the character typed (so Colemak/Dvorak users get R = replay); everything else by physical key.
  const norm = (e) => {
    const c = /^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : e.code;
    return (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + c;
  };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.isComposing) return;
    const t = e.target;
    const editable = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (editable && !e.altKey) return;
    if (!editable && (e.key === '?' || (e.key.toLowerCase() === 'h' && !e.shiftKey && !e.altKey))) { e.preventDefault(); togglePane(); return; }
    const k = norm(e);
    let handler = null;
    const num = !editable && k.match(/^(Shift\+)?(?:Digit|Numpad)(\d)$/);
    if (num) {
      const n = (num[2] === '0' ? 10 : +num[2]) + (num[1] ? 10 : 0);
      if (type === 'listen') handler = () => lineToggle(n - 1);
      else if (type !== 'groups') handler = () => pick(n);
      if (endDlg()) handler = null;
    }
    if (!handler) { const a = actions().find((x) => x.run && x.keys.includes(k)); if (a) handler = a.run; }
    if (!handler) return;
    if (!editable && document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    e.preventDefault(); if (endDlg()) swallowUp = e.code; handler();
  }, true);
  // after a dialog hotkey, swallow that key's keyup so the site's own keyup handlers don't fire on the next step
  let swallowUp = null;
  addEventListener('keyup', (e) => { if (swallowUp && e.code === swallowUp) { swallowUp = null; e.stopImmediatePropagation(); } }, true);
  // The site's own Space/Enter handler toggles video on keyup; keep Enter free for "OK" on dialogue-choice pages.
  addEventListener('keyup', (e) => { if (type === 'videoChoice' && e.code === 'Enter') e.stopImmediatePropagation(); }, true);
  // Keep keyboard focus on the page after clicking into the YouTube iframe.
  addEventListener('blur', () => setTimeout(() => {
    const a = document.activeElement;
    if (a && a.tagName === 'IFRAME' && !document.fullscreenElement) a.blur();
  }, 0));

  /* ---------- styles + boot ---------- */
  const css = `
  #kk-pane{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:#f3f3f9;border-top:2px solid #666a9a;
    font:13px/1.2 system-ui,sans-serif;color:#222;box-shadow:0 -2px 8px rgba(0,0,0,.12)}
  #kk-pane .kk-handle{display:block;margin:0 auto;border:0;background:#666a9a;color:#fff;padding:3px 14px;border-radius:0 0 8px 8px;cursor:pointer;font:inherit;position:relative;top:-1px}
  #kk-pane .kk-body{display:flex;flex-wrap:wrap;gap:6px;padding:6px 8px 8px;justify-content:center}
  #kk-pane.kk-collapsed .kk-body{display:none}
  #kk-pane.kk-collapsed{background:transparent;border-top:0;box-shadow:none;pointer-events:none}
  #kk-pane.kk-collapsed .kk-handle{pointer-events:auto;border-radius:8px 8px 0 0;top:0}
  .kk-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border:1px solid #b9bcd6;border-radius:8px;background:#fff;font:inherit;color:#222;cursor:pointer}
  .kk-chip.kk-info{background:transparent;border-style:dashed;cursor:default;color:#555}
  .kk-chip kbd{font:600 12px ui-monospace,monospace;background:#e8e9f4;border:1px solid #b9bcd6;border-radius:4px;padding:1px 5px}
  @media (pointer:coarse){.kk-chip{padding:9px 12px;font-size:15px}.kk-chip kbd{display:none}.kk-chip.kk-info{display:none}}
  .kk-b{position:absolute!important;top:2px!important;left:2px!important;right:auto!important;bottom:auto!important;z-index:5;
    display:inline-block!important;box-sizing:border-box!important;width:auto!important;min-width:16px;height:16px!important;line-height:16px!important;
    padding:0 5px!important;margin:0!important;text-align:center;border-radius:8px;
    background:#666a9a!important;color:#fff!important;font:700 11px system-ui,sans-serif!important;pointer-events:none}
  .kk-b.kk-b-in{position:static!important;margin:0 6px 0 0!important;vertical-align:middle}
  .kk-rel{position:relative}
  .kk-cur{outline:3px solid #e6a100!important;outline-offset:2px}
  iframe.kk-fs{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483100!important;background:#000}
  #kk-toast{position:fixed;top:64px;left:50%;transform:translateX(-50%);background:#222;color:#fff;padding:6px 14px;border-radius:8px;z-index:2147483200;opacity:0;transition:opacity .2s;pointer-events:none;font:14px system-ui}
  body{padding-bottom:var(--kk-h,0px)}
  `;
  // The site's CSP blocks injected <style> tags, so use a constructable stylesheet (CSP-exempt) first.
  try {
    const sheet = new CSSStyleSheet(); sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  } catch (e) {
    const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  }
  document.body.appendChild(pane);
  refresh();
  let deb;
  new MutationObserver(() => { clearTimeout(deb); deb = setTimeout(refresh, 80); })
    .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', applyCollapsed);
})();
