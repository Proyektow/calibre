import { stateBus, todayKey } from '../core/stateBus.js';
import { evaluateCalcLine, formatNumber } from '../core/calcParser.js';
import { tactileAudio } from '../audio/tactileAudio.js';

export const BLADE_META = [
  {
    id: '01',
    name: 'CÁLCULO',
    subtitle: 'CINTA VIVA · CONVERSOR · REPARTO',
    bg: '#F7F4EC',
    tab: '#1D4E89',
    tabFg: '#FAF9F6',
    dark: false,
    angle: -65,
    len: '305px',
  },
  {
    id: '02',
    name: 'CAJA',
    subtitle: 'GASTO DIARIO · RECIBO · 7 DÍAS',
    bg: '#F3F0E6',
    tab: '#1B6B50',
    tabFg: '#FAF9F6',
    dark: false,
    angle: -52,
    len: '362px',
  },
  {
    id: '03',
    name: 'RELÉ',
    subtitle: 'TEMPORIZADORES VERNIER · CRONO',
    bg: '#F1ECE1',
    tab: '#D9531E',
    tabFg: '#FAF9F6',
    dark: false,
    angle: -39,
    len: '415px',
  },
  {
    id: '04',
    name: 'NOTA',
    subtitle: 'LISTA EXPRÉS · CLIPS EN 1 TOQUE',
    bg: '#EFF1F3',
    tab: '#C99214',
    tabFg: '#121417',
    dark: false,
    angle: -26,
    len: '466px',
  },
  {
    id: '05',
    name: 'SENSOR',
    subtitle: 'NIVEL · SONÓMETRO · REGLA · LUZ',
    bg: '#16191D',
    tab: '#2BB5C0',
    tabFg: '#121417',
    dark: true,
    angle: -13,
    len: '515px',
  },
  {
    id: '06',
    name: 'SEÑAL',
    subtitle: 'QR OFFLINE · ÁRBITRO MULTITÁCTIL',
    bg: '#FAF9F6',
    tab: '#B8293D',
    tabFg: '#FAF9F6',
    dark: false,
    angle: 0,
    len: '562px',
  },
];

function computeBladePreview(bladeId, state) {
  switch (bladeId) {
    case '01': {
      const lines = state.calc.lines;
      for (let i = lines.length - 1; i >= 0; i--) {
        const res = evaluateCalcLine(lines[i].text, state.calc.fxRates);
        if (res.ok) return res.display;
      }
      return `${lines.length} LÍN`;
    }
    case '02': {
      const tKey = todayKey(0);
      const spent = state.ledger.entries
        .filter((e) => e.date === tKey)
        .reduce((acc, e) => acc + Number(e.amount || 0), 0);
      const rem = state.ledger.dailyBudget - spent;
      return `${rem >= 0 ? 'LIBRE' : 'EXCESO'} ${formatNumber(Math.abs(rem))}€`;
    }
    case '03': {
      const running = state.relay.timers.find((t) => t.running);
      if (running) {
        const leftSec = Math.max(0, Math.ceil((running.endAt - Date.now()) / 1000));
        const mm = String(Math.floor(leftSec / 60)).padStart(2, '0');
        const ss = String(leftSec % 60).padStart(2, '0');
        return `${running.label} ${mm}:${ss}`;
      }
      return `${state.relay.timers.length} RELES`;
    }
    case '04': {
      const pending = state.notes.items.filter((i) => !i.done).length;
      return `${pending} PEND · ${state.notes.clips.length} CLIP`;
    }
    case '05':
      return state.sensor.mode.toUpperCase();
    case '06':
      return state.signal.tab === 'qr' ? `QR ${state.signal.qrMode.toUpperCase()}` : 'ÁRBITRO';
    default:
      return '';
  }
}

function buildBrassRivetSvg() {
  const teeth = [];
  for (let i = 0; i < 36; i++) {
    const angle = (i * 10 * Math.PI) / 180;
    const x1 = 32 + Math.cos(angle) * 26.5;
    const y1 = 32 + Math.sin(angle) * 26.5;
    const x2 = 32 + Math.cos(angle) * 30.2;
    const y2 = 32 + Math.sin(angle) * 30.2;
    teeth.push(
      `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="#121417" stroke-width="1.35" />`
    );
  }
  return `
    <svg class="rivet-svg" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30.5" fill="#C49A3D" stroke="#121417" stroke-width="1.8" />
      ${teeth.join('')}
      <circle cx="32" cy="32" r="25.5" fill="#C49A3D" stroke="#121417" stroke-width="1.4" />
      <circle cx="32" cy="32" r="19" fill="none" stroke="#8A681F" stroke-width="1.2" />
      <circle cx="32" cy="32" r="13.5" fill="#DFBE6A" stroke="#121417" stroke-width="1.4" />
      <line x1="22" y1="22" x2="42" y2="42" stroke="#121417" stroke-width="2.4" stroke-linecap="square" />
    </svg>
  `;
}

export function mountShell(rootEl) {
  rootEl.innerHTML = `
    <svg class="paper-grain" aria-hidden="true">
      <filter id="calibre-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
      </filter>
      <rect width="100%" height="100%" filter="url(#calibre-grain)" />
    </svg>

    <div class="chassis-shell" id="chassis-shell">
      <div class="reg-marks" aria-hidden="true">
        <span class="reg-mark reg-tl" data-reg>+ CALIBRE // CH-64</span>
        <span class="reg-mark reg-tr" data-reg>1:1 · OFF-LINE +</span>
        <span class="reg-mark reg-bl" data-reg>+ REV.01</span>
      </div>

      <header class="blade-header" id="blade-header">
        <div class="blade-title-group">
          <span class="blade-tab-chip" id="hdr-chip">01</span>
          <h1 class="blade-title-main" id="hdr-title">CÁLCULO</h1>
        </div>
        <div class="header-controls">
          <button type="button" class="relay-live-badge" id="hdr-relay-badge" title="Ir a 03 RELÉ">
            <span class="relay-dot"></span>
            <span id="hdr-relay-text">00:00</span>
          </button>
          <button type="button" class="audio-toggle" id="hdr-audio-btn">SON</button>
        </div>
      </header>

      <div class="inject-bar" id="inject-bar">
        <span class="inject-label" id="inject-label">REMACHE LISTO</span>
        <div class="inject-actions">
          <button type="button" class="btn-inject" id="inject-exec-btn">INYECTAR</button>
          <button type="button" class="btn-inject-clear" id="inject-clear-btn" aria-label="Vaciar Remache">×</button>
        </div>
      </div>

      <main class="blade-stage" id="blade-stage">
        <section class="blade-view blade-01" data-blade-view="01" id="blade-view-01"></section>
        <section class="blade-view blade-02" data-blade-view="02" id="blade-view-02"></section>
        <section class="blade-view blade-03" data-blade-view="03" id="blade-view-03"></section>
        <section class="blade-view blade-04" data-blade-view="04" id="blade-view-04"></section>
        <section class="blade-view blade-05" data-blade-view="05" id="blade-view-05"></section>
        <section class="blade-view blade-06" data-blade-view="06" id="blade-view-06"></section>
      </main>

      <div class="toast-strip" id="toast-strip" role="status" aria-live="polite"></div>

      <div class="fan-overlay" id="fan-overlay" aria-hidden="true">
        <div class="fan-top-info">
          <div>
            <div class="fan-brand">CALIBRE</div>
            <div class="fan-sub">MUESTRARIO TÉCNICO · 6 LÁMINAS · LOCAL-FIRST</div>
          </div>
          <span class="fan-kbd-hint">1-6 · TAB</span>
        </div>

        <div class="fan-deck-stage" id="fan-deck-stage">
          ${BLADE_META.map(
            (b, idx) => `
              <button
                type="button"
                class="fan-swatch"
                data-swatch-id="${b.id}"
                data-swatch-idx="${idx}"
                style="--swatch-angle: ${b.angle}deg; --swatch-len: min(${b.len}, 68dvh); z-index: ${10 + (BLADE_META.length - idx)}; background: ${b.bg}; color: ${b.dark ? '#F3F1EA' : '#121417'};"
              >
                <div class="fan-swatch-head" style="background: ${b.tab}; color: ${b.tabFg};">
                  <div class="fan-swatch-num-row">
                    <span class="fan-swatch-num">${b.id}</span>
                    <span class="fan-swatch-live-dot" data-swatch-dot="${b.id}"></span>
                  </div>
                  <span class="fan-swatch-name">${b.name}</span>
                </div>
                <div class="fan-swatch-body">
                  <div class="fan-swatch-meta" data-swatch-meta="${b.id}">---</div>
                  <div class="fan-swatch-code">SW-${b.id}</div>
                </div>
              </button>
            `
          ).join('')}
        </div>

        <div class="fan-utils-bar">
          <button type="button" class="fan-util-btn" id="btn-export-backup">EXPORTAR COPIA</button>
          <button type="button" class="fan-util-btn" id="btn-import-backup">IMPORTAR</button>
          <button type="button" class="fan-util-btn" id="btn-reset-data">REINICIAR DATOS</button>
          <input type="file" id="import-backup-input" accept="application/json,.json" hidden />
        </div>
      </div>

      <div class="rivet-pill" id="rivet-pill">
        <span class="rivet-pill-tag" id="rivet-pill-src">01</span>
        <span class="rivet-pill-val" id="rivet-pill-val">---</span>
        <button type="button" class="rivet-pill-clear" id="rivet-pill-clear" aria-label="Soltar dato">×</button>
      </div>

      <div class="rivet-anchor" id="rivet-anchor">
        <div class="rivet-charge-ring"></div>
        <button
          type="button"
          class="rivet-btn"
          id="rivet-btn"
          aria-label="Abrir abanico de láminas"
          aria-expanded="false"
        >
          ${buildBrassRivetSvg()}
        </button>
      </div>
    </div>
  `;

  const shell = rootEl.querySelector('#chassis-shell');
  const hdrChip = rootEl.querySelector('#hdr-chip');
  const hdrTitle = rootEl.querySelector('#hdr-title');
  const hdrRelayBadge = rootEl.querySelector('#hdr-relay-badge');
  const hdrRelayText = rootEl.querySelector('#hdr-relay-text');
  const hdrAudioBtn = rootEl.querySelector('#hdr-audio-btn');
  const injectBar = rootEl.querySelector('#inject-bar');
  const injectLabel = rootEl.querySelector('#inject-label');
  const injectExecBtn = rootEl.querySelector('#inject-exec-btn');
  const injectClearBtn = rootEl.querySelector('#inject-clear-btn');
  const fanOverlay = rootEl.querySelector('#fan-overlay');
  const rivetAnchor = rootEl.querySelector('#rivet-anchor');
  const rivetBtn = rootEl.querySelector('#rivet-btn');
  const rivetPill = rootEl.querySelector('#rivet-pill');
  const rivetPillSrc = rootEl.querySelector('#rivet-pill-src');
  const rivetPillVal = rootEl.querySelector('#rivet-pill-val');
  const rivetPillClear = rootEl.querySelector('#rivet-pill-clear');
  const toastStrip = rootEl.querySelector('#toast-strip');
  const swatches = Array.from(rootEl.querySelectorAll('.fan-swatch'));
  const regMarks = Array.from(rootEl.querySelectorAll('[data-reg]'));

  let isFanOpen = false;
  let highlightedId = null;
  let toastTimer = null;
  let resetConfirmArmed = false;
  let resetArmedTimer = null;

  function showToast(msg) {
    toastStrip.textContent = msg;
    toastStrip.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastStrip.classList.remove('is-visible');
    }, 1800);
  }

  stateBus.on('toast', showToast);

  function refreshSwatches(state) {
    swatches.forEach((sw) => {
      const id = sw.dataset.swatchId;
      sw.classList.toggle('is-current', id === state.activeBlade);
      sw.classList.toggle('is-highlighted', id === highlightedId);
      const metaEl = sw.querySelector(`[data-swatch-meta="${id}"]`);
      if (metaEl) metaEl.textContent = computeBladePreview(id, state);
      const dotEl = sw.querySelector(`[data-swatch-dot="${id}"]`);
      if (dotEl) {
        const hasLiveRelay = id === '03' && state.relay.timers.some((t) => t.running);
        dotEl.classList.toggle('is-active', hasLiveRelay);
      }
    });
  }

  function renderChrome(state) {
    const activeMeta = BLADE_META.find((b) => b.id === state.activeBlade) || BLADE_META[0];
    shell.style.backgroundColor = activeMeta.bg;

    hdrChip.textContent = activeMeta.id;
    hdrChip.style.backgroundColor = activeMeta.tab;
    hdrChip.style.color = activeMeta.tabFg;
    hdrTitle.textContent = activeMeta.name;
    hdrTitle.style.color = activeMeta.dark ? '#F3F1EA' : '#121417';

    regMarks.forEach((m) => m.classList.toggle('is-dark-surface', activeMeta.dark && !isFanOpen));

    hdrAudioBtn.textContent = state.audioEnabled ? 'SON' : 'OFF';
    hdrAudioBtn.classList.toggle('is-off', !state.audioEnabled);

    const runningRelay = state.relay.timers.find((t) => t.running);
    if (runningRelay) {
      const sec = Math.max(0, Math.ceil((runningRelay.endAt - Date.now()) / 1000));
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      hdrRelayText.textContent = `${runningRelay.label} ${mm}:${ss}`;
      hdrRelayBadge.classList.add('active');
    } else {
      hdrRelayBadge.classList.remove('active');
    }

    // Mostrar lámina activa
    rootEl.querySelectorAll('.blade-view').forEach((view) => {
      view.classList.toggle('is-active', view.dataset.bladeView === state.activeBlade);
    });

    // Remache Conductor
    const rv = state.rivet;
    rivetAnchor.classList.toggle('has-rivet', Boolean(rv));
    if (rv) {
      rivetPill.classList.add('is-visible');
      rivetPillSrc.textContent = rv.sourceBlade;
      rivetPillVal.textContent = rv.value;
      injectBar.classList.add('visible');
      injectLabel.textContent = `REMACHE (${rv.sourceBlade})`;
      injectExecBtn.textContent = `INYECTAR ${rv.value}`;
    } else {
      rivetPill.classList.remove('is-visible');
      injectBar.classList.remove('visible');
    }

    refreshSwatches(state);
  }

  function setFanOpen(open) {
    if (isFanOpen === open) return;
    isFanOpen = open;
    fanOverlay.classList.toggle('is-open', open);
    fanOverlay.setAttribute('aria-hidden', open ? 'false' : 'true');
    rivetBtn.classList.toggle('is-open', open);
    rivetBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    rivetPill.classList.toggle('is-hidden-by-fan', open);
    if (open) {
      highlightedId = stateBus.getState().activeBlade;
      tactileAudio.fanSweep(Number(highlightedId) - 1);
      refreshSwatches(stateBus.getState());
    } else {
      highlightedId = null;
    }
    const activeMeta = BLADE_META.find((b) => b.id === stateBus.getState().activeBlade);
    regMarks.forEach((m) => m.classList.toggle('is-dark-surface', Boolean(activeMeta?.dark && !isFanOpen)));
  }

  function selectBlade(bladeId) {
    setFanOpen(false);
    tactileAudio.bladeLock();
    stateBus.setActiveBlade(bladeId);
  }

  // Gesto de mantener pulsado y arrastrar desde el Remache
  let dragState = null;

  function detectSwatchAtPoint(clientX, clientY) {
    const anchorRect = rivetAnchor.getBoundingClientRect();
    const px = anchorRect.left + anchorRect.width / 2;
    const py = anchorRect.top + anchorRect.height / 2;
    const dx = clientX - px;
    const dy = clientY - py;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) return null;

    // Ángulo relativo desde el pivote inferior derecho hacia arriba/izquierda
    // dy < 0 arriba, dx <= 0 izquierda
    const deg = (Math.atan2(dx, -dy) * 180) / Math.PI; // -90 izq, 0 arriba
    let best = BLADE_META[0];
    let minDiff = Infinity;
    for (const meta of BLADE_META) {
      const diff = Math.abs(deg - meta.angle);
      if (diff < minDiff) {
        minDiff = diff;
        best = meta;
      }
    }
    return best.id;
  }

  rivetBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      movedOutside: false,
      wasOpen: isFanOpen,
    };
    rivetBtn.setPointerCapture(e.pointerId);
  });

  rivetBtn.addEventListener('pointermove', (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const travel = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    if (travel > 22) {
      dragState.movedOutside = true;
      if (!isFanOpen) setFanOpen(true);
      const swId = detectSwatchAtPoint(e.clientX, e.clientY);
      if (swId && swId !== highlightedId) {
        highlightedId = swId;
        const idx = BLADE_META.findIndex((b) => b.id === swId);
        tactileAudio.fanSweep(idx);
        refreshSwatches(stateBus.getState());
      }
    }
  });

  const endRivetDrag = (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const wasMoved = dragState.movedOutside;
    const wasOpen = dragState.wasOpen;
    dragState = null;

    if (wasMoved && highlightedId) {
      selectBlade(highlightedId);
    } else {
      setFanOpen(!wasOpen);
    }
  };

  rivetBtn.addEventListener('pointerup', endRivetDrag);
  rivetBtn.addEventListener('pointercancel', endRivetDrag);

  swatches.forEach((sw) => {
    sw.addEventListener('pointerenter', () => {
      if (!isFanOpen) return;
      const id = sw.dataset.swatchId;
      if (highlightedId !== id) {
        highlightedId = id;
        tactileAudio.fanSweep(Number(sw.dataset.swatchIdx || 0));
        refreshSwatches(stateBus.getState());
      }
    });
    sw.addEventListener('click', (e) => {
      e.stopPropagation();
      selectBlade(sw.dataset.swatchId);
    });
  });

  fanOverlay.addEventListener('click', (e) => {
    if (e.target === fanOverlay || e.target.id === 'fan-deck-stage') {
      setFanOpen(false);
    }
  });

  // Controles de cabecera e inyección
  hdrAudioBtn.addEventListener('click', () => {
    stateBus.setAudioEnabled(!stateBus.getState().audioEnabled);
    tactileAudio.tapTick();
  });

  hdrRelayBadge.addEventListener('click', () => {
    selectBlade('03');
  });

  injectExecBtn.addEventListener('click', () => {
    stateBus.injectRivetIntoActiveBlade();
  });

  injectClearBtn.addEventListener('click', () => {
    stateBus.clearRivet();
    tactileAudio.tapTick();
  });

  rivetPillClear.addEventListener('click', (e) => {
    e.stopPropagation();
    stateBus.clearRivet();
    tactileAudio.tapTick();
  });

  // Respaldo JSON e importación / reinicio
  const exportBtn = rootEl.querySelector('#btn-export-backup');
  const importBtn = rootEl.querySelector('#btn-import-backup');
  const importInput = rootEl.querySelector('#import-backup-input');
  const resetBtn = rootEl.querySelector('#btn-reset-data');

  exportBtn.addEventListener('click', () => {
    const blob = new Blob([stateBus.exportBackupJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calibre-copia-${todayKey(0)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('COPIA JSON EXPORTADA');
  });

  importBtn.addEventListener('click', () => {
    importInput.click();
  });

  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      stateBus.importBackupJson(text);
      setFanOpen(false);
    } catch {
      showToast('ARCHIVO JSON NO VÁLIDO');
    } finally {
      importInput.value = '';
    }
  });

  resetBtn.addEventListener('click', () => {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      resetBtn.textContent = 'CONFIRMAR REINICIO';
      resetBtn.classList.add('is-danger-confirm');
      if (resetArmedTimer) clearTimeout(resetArmedTimer);
      resetArmedTimer = setTimeout(() => {
        resetConfirmArmed = false;
        resetBtn.textContent = 'REINICIAR DATOS';
        resetBtn.classList.remove('is-danger-confirm');
      }, 3000);
      return;
    }
    resetConfirmArmed = false;
    if (resetArmedTimer) clearTimeout(resetArmedTimer);
    resetBtn.textContent = 'REINICIAR DATOS';
    resetBtn.classList.remove('is-danger-confirm');
    stateBus.resetAllData();
    setFanOpen(false);
  });

  // Atajos de teclado en escritorio: 1..6 y Tab
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape' && isFanOpen) {
      e.preventDefault();
      setFanOpen(false);
      return;
    }

    if (e.key === 'Tab' && !isTyping) {
      e.preventDefault();
      setFanOpen(!isFanOpen);
      return;
    }

    if (!isTyping && ['1', '2', '3', '4', '5', '6'].includes(e.key)) {
      e.preventDefault();
      selectBlade(`0${e.key}`);
    }
  });

  // Actualización periódica para badge del relé en tiempo real
  setInterval(() => {
    const st = stateBus.getState();
    if (st.relay.timers.some((t) => t.running)) {
      renderChrome(st);
    }
  }, 500);

  stateBus.subscribe(renderChrome);
  renderChrome(stateBus.getState());
}
