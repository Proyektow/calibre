import { stateBus } from '../core/stateBus.js';
import { tactileAudio } from '../audio/tactileAudio.js';

function formatTimerMs(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const min = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function formatStopwatchMs(ms) {
  const safe = Math.max(0, Math.floor(ms));
  const min = Math.floor(safe / 60000);
  const sec = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

// Regla no lineal cómoda: 0..0.5 -> 1..30 min; 0.5..1.0 -> 30..120 min
function posToMinutes(ratio) {
  const r = Math.min(1, Math.max(0, ratio));
  if (r <= 0.5) {
    return Math.round(1 + (r / 0.5) * 29);
  }
  return Math.round(30 + ((r - 0.5) / 0.5) * 90);
}

function minutesToPos(min) {
  const m = Math.min(120, Math.max(1, min));
  if (m <= 30) return ((m - 1) / 29) * 0.5;
  return 0.5 + ((m - 30) / 90) * 0.5;
}

export function mountRelayBlade(container) {
  container.innerHTML = `
    <div style="padding:10px 14px 6px 14px; border-bottom:var(--border); flex-shrink:0;">
      <div class="switch-seg" id="relay-mode-switch">
        <button type="button" data-mode="timers" class="is-selected">TEMPORIZADORES (4)</button>
        <button type="button" data-mode="stopwatch">CRONÓMETRO</button>
      </div>
    </div>

    <div class="blade-scroll" id="relay-scroll">
      <div id="relay-timers-panel"></div>

      <div id="relay-stopwatch-panel" style="display:none;">
        <div class="stopwatch-display" id="sw-display">00:00.00</div>
        <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:6px; margin-bottom:10px;">
          <button type="button" class="btn-tech" id="sw-toggle" style="background:var(--b3-tab); color:#FAF9F6;">INICIAR</button>
          <button type="button" class="btn-tech" id="sw-lap">VUELTA</button>
          <button type="button" class="btn-tech" id="sw-reset">RESET</button>
          <button type="button" class="btn-tech btn-tech-brass" id="sw-rivet">→ REM.</button>
        </div>
        <div class="tech-card">
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <span class="micro-label">REGISTRO DE VUELTAS</span>
            <span class="micro-label">PARCIAL / DIF</span>
          </div>
          <div id="sw-laps-list"></div>
        </div>
      </div>
    </div>
  `;

  const modeSwitch = container.querySelector('#relay-mode-switch');
  const timersPanel = container.querySelector('#relay-timers-panel');
  const stopwatchPanel = container.querySelector('#relay-stopwatch-panel');
  const swDisplay = container.querySelector('#sw-display');
  const swToggle = container.querySelector('#sw-toggle');
  const swLap = container.querySelector('#sw-lap');
  const swReset = container.querySelector('#sw-reset');
  const swRivet = container.querySelector('#sw-rivet');
  const swLapsList = container.querySelector('#sw-laps-list');

  let tickerId = null;
  let lastDoneAlertIds = new Set();

  modeSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    stateBus.updateSlice('relay', { mode: btn.dataset.mode });
    tactileAudio.tapTick();
  });

  function getStopwatchElapsed(sw) {
    if (!sw.running || !sw.startedAt) return sw.elapsedBeforeMs;
    return sw.elapsedBeforeMs + (Date.now() - sw.startedAt);
  }

  swToggle.addEventListener('click', () => {
    stateBus.update((st) => {
      const sw = st.relay.stopwatch;
      if (sw.running) {
        sw.elapsedBeforeMs = getStopwatchElapsed(sw);
        sw.running = false;
        sw.startedAt = null;
      } else {
        sw.running = true;
        sw.startedAt = Date.now();
      }
    });
    tactileAudio.bladeLock();
  });

  swLap.addEventListener('click', () => {
    const st = stateBus.getState();
    const total = getStopwatchElapsed(st.relay.stopwatch);
    if (total <= 0) return;
    stateBus.update((s) => {
      const laps = s.relay.stopwatch.laps;
      const prevTotal = laps.length > 0 ? laps[0].totalMs : 0;
      laps.unshift({
        id: Date.now().toString(36),
        num: laps.length + 1,
        totalMs: total,
        splitMs: total - prevTotal,
      });
    });
    tactileAudio.vernierTick();
  });

  swReset.addEventListener('click', () => {
    stateBus.update((st) => {
      st.relay.stopwatch = { running: false, startedAt: null, elapsedBeforeMs: 0, laps: [] };
    });
    tactileAudio.tapTick();
  });

  swRivet.addEventListener('click', () => {
    const ms = getStopwatchElapsed(stateBus.getState().relay.stopwatch);
    const sec = Math.round((ms / 1000) * 100) / 100;
    stateBus.setRivet({
      value: formatStopwatchMs(ms),
      numeric: sec,
      label: 'CRONO s',
      sourceBlade: '03',
    });
  });

  function renderTimers(state) {
    const activeLabelId =
      document.activeElement?.classList?.contains('relay-label-input')
        ? document.activeElement.dataset.timerId
        : null;

    timersPanel.innerHTML = '';
    state.relay.timers.forEach((timer) => {
      const remaining = timer.running ? Math.max(0, timer.endAt - Date.now()) : timer.remainingMs;
      const isDone = !timer.running && remaining === 0;
      const totalMins = Math.max(1, Math.round(timer.durationMs / 60000));
      const ratioPos = minutesToPos(totalMins);
      const progressPct = timer.durationMs > 0 ? Math.min(100, (remaining / timer.durationMs) * 100) : 0;

      const card = document.createElement('div');
      card.className = `relay-card ${timer.running ? 'is-running' : ''} ${isDone ? 'is-done' : ''}`;
      card.dataset.timerId = timer.id;

      card.innerHTML = `
        <div class="relay-card-top">
          <input
            type="text"
            class="relay-label-input"
            data-timer-id="${timer.id}"
            value="${timer.label.replace(/"/g, '&quot;')}"
            aria-label="Etiqueta temporizador"
          />
          <div class="relay-time-readout" data-readout="${timer.id}">${formatTimerMs(remaining)}</div>
        </div>

        <div class="vernier-track" data-vernier="${timer.id}" title="Arrastra para ajustar minutos">
          <div class="vernier-progress" style="width:${progressPct.toFixed(1)}%"></div>
          <div class="vernier-head" style="left:${(ratioPos * 100).toFixed(1)}%"></div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; gap:5px; flex-wrap:wrap;">
          <div style="display:flex; gap:4px;">
            <button type="button" class="btn-tech btn-tech-sm" data-adj="-1">-1M</button>
            <button type="button" class="btn-tech btn-tech-sm" data-adj="1">+1M</button>
          </div>
          <div style="display:flex; gap:4px;">
            <button type="button" class="btn-tech btn-tech-sm" data-action="toggle" style="background:${timer.running ? '#121417' : 'var(--b3-tab)'}; color:#FAF9F6;">
              ${timer.running ? 'PAUSAR' : 'ARRANCAR'}
            </button>
            <button type="button" class="btn-tech btn-tech-sm" data-action="reset">RESET</button>
            <button type="button" class="btn-tech btn-tech-sm btn-tech-brass" data-action="rivet">→</button>
          </div>
        </div>
      `;

      const labelInp = card.querySelector('.relay-label-input');
      labelInp.addEventListener('change', () => {
        stateBus.update((st) => {
          const t = st.relay.timers.find((x) => x.id === timer.id);
          if (t) t.label = labelInp.value.trim().toUpperCase() || 'RELÉ';
        });
      });

      const vernier = card.querySelector('[data-vernier]');
      let dragging = false;
      let lastTickMins = totalMins;

      const applyVernierPointer = (clientX) => {
        const rect = vernier.getBoundingClientRect();
        const ratio = (clientX - rect.left) / Math.max(1, rect.width);
        const mins = posToMinutes(ratio);
        if (mins !== lastTickMins) {
          lastTickMins = mins;
          tactileAudio.vernierTick();
          stateBus.update((st) => {
            const t = st.relay.timers.find((x) => x.id === timer.id);
            if (!t) return;
            t.durationMs = mins * 60000;
            t.remainingMs = mins * 60000;
            t.running = false;
            t.endAt = null;
          });
        }
      };

      vernier.addEventListener('pointerdown', (e) => {
        dragging = true;
        vernier.setPointerCapture(e.pointerId);
        applyVernierPointer(e.clientX);
      });
      vernier.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        applyVernierPointer(e.clientX);
      });
      const endVernier = () => {
        dragging = false;
      };
      vernier.addEventListener('pointerup', endVernier);
      vernier.addEventListener('pointercancel', endVernier);

      card.querySelectorAll('button[data-adj]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const deltaMin = Number(btn.dataset.adj);
          stateBus.update((st) => {
            const t = st.relay.timers.find((x) => x.id === timer.id);
            if (!t) return;
            const curRemaining = t.running ? Math.max(0, t.endAt - Date.now()) : t.remainingMs;
            const nextMs = Math.max(60000, Math.min(180 * 60000, curRemaining + deltaMin * 60000));
            t.remainingMs = nextMs;
            t.durationMs = Math.max(t.durationMs, nextMs);
            if (t.running) {
              t.endAt = Date.now() + nextMs;
            }
          });
          tactileAudio.vernierTick();
        });
      });

      card.querySelector('[data-action="toggle"]').addEventListener('click', () => {
        lastDoneAlertIds.delete(timer.id);
        stateBus.update((st) => {
          const t = st.relay.timers.find((x) => x.id === timer.id);
          if (!t) return;
          if (t.running) {
            t.remainingMs = Math.max(0, t.endAt - Date.now());
            t.running = false;
            t.endAt = null;
          } else {
            if (t.remainingMs <= 0) t.remainingMs = t.durationMs;
            t.running = true;
            t.endAt = Date.now() + t.remainingMs;
          }
        });
        tactileAudio.bladeLock();
      });

      card.querySelector('[data-action="reset"]').addEventListener('click', () => {
        lastDoneAlertIds.delete(timer.id);
        stateBus.update((st) => {
          const t = st.relay.timers.find((x) => x.id === timer.id);
          if (!t) return;
          t.running = false;
          t.endAt = null;
          t.remainingMs = t.durationMs;
        });
        tactileAudio.tapTick();
      });

      card.querySelector('[data-action="rivet"]').addEventListener('click', () => {
        const mins = Math.round((remaining / 60000) * 100) / 100;
        stateBus.setRivet({
          value: String(mins),
          numeric: mins,
          label: `${timer.label} m`,
          sourceBlade: '03',
        });
      });

      timersPanel.appendChild(card);
      if (activeLabelId === timer.id) {
        labelInp.focus();
      }
    });
  }

  function renderStopwatch(state) {
    const sw = state.relay.stopwatch;
    swDisplay.textContent = formatStopwatchMs(getStopwatchElapsed(sw));
    swToggle.textContent = sw.running ? 'PAUSAR' : 'INICIAR';
    swToggle.style.background = sw.running ? '#121417' : 'var(--b3-tab)';

    swLapsList.innerHTML = '';
    if (sw.laps.length === 0) {
      swLapsList.innerHTML = `<div style="font-size:11px; color:var(--ink-muted); padding:6px 0;">PULSA VUELTA PARA REGISTRAR PARCIALES</div>`;
      return;
    }

    sw.laps.forEach((lap, idx) => {
      const prevLap = sw.laps[idx + 1];
      const deltaMs = prevLap ? lap.splitMs - prevLap.splitMs : 0;
      const deltaStr = prevLap
        ? `${deltaMs >= 0 ? '+' : '-'}${(Math.abs(deltaMs) / 1000).toFixed(2)}s`
        : 'BASE';
      const row = document.createElement('div');
      row.className = 'lap-row';
      row.innerHTML = `
        <strong>#${String(lap.num).padStart(2, '0')}</strong>
        <span>${formatStopwatchMs(lap.totalMs)}</span>
        <span style="text-align:right;">${formatStopwatchMs(lap.splitMs)} (${deltaStr})</span>
      `;
      swLapsList.appendChild(row);
    });
  }

  function tickLoop() {
    const st = stateBus.getState();
    let anyCompleted = false;

    st.relay.timers.forEach((t) => {
      if (t.running && t.endAt !== null) {
        const left = t.endAt - Date.now();
        if (left <= 0) {
          anyCompleted = true;
          if (!lastDoneAlertIds.has(t.id)) {
            lastDoneAlertIds.add(t.id);
            tactileAudio.relayChime();
            stateBus.emit('toast', `RELÉ COMPLETADO: ${t.label}`);
          }
        }
      }
    });

    if (anyCompleted) {
      stateBus.update((s) => {
        s.relay.timers.forEach((t) => {
          if (t.running && t.endAt !== null && t.endAt <= Date.now()) {
            t.running = false;
            t.endAt = null;
            t.remainingMs = 0;
          }
        });
      });
      return;
    }

    // Actualización DOM ligera sin reconstruir tarjetas
    st.relay.timers.forEach((t) => {
      if (!t.running) return;
      const readout = timersPanel.querySelector(`[data-readout="${t.id}"]`);
      if (readout) {
        const left = Math.max(0, t.endAt - Date.now());
        readout.textContent = formatTimerMs(left);
      }
    });

    if (st.relay.stopwatch.running && st.relay.mode === 'stopwatch') {
      swDisplay.textContent = formatStopwatchMs(getStopwatchElapsed(st.relay.stopwatch));
    }
  }

  function render(state) {
    modeSwitch.querySelectorAll('button[data-mode]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.mode === state.relay.mode);
    });

    const isTimers = state.relay.mode === 'timers';
    timersPanel.style.display = isTimers ? 'block' : 'none';
    stopwatchPanel.style.display = isTimers ? 'none' : 'block';

    if (isTimers) {
      renderTimers(state);
    } else {
      renderStopwatch(state);
    }
  }

  // Inyección del Remache Conductor en 03 RELÉ
  stateBus.registerInjector('03', (rivet) => {
    if (rivet.numeric !== null && rivet.numeric > 0) {
      const mins = Math.min(180, Math.max(0.5, rivet.numeric));
      const ms = Math.round(mins * 60000);
      stateBus.update((st) => {
        st.relay.mode = 'timers';
        const slot = st.relay.timers.find((t) => !t.running) || st.relay.timers[0];
        slot.durationMs = ms;
        slot.remainingMs = ms;
        slot.running = false;
        slot.endAt = null;
        if (rivet.label && rivet.label !== 'CALC') {
          slot.label = rivet.label.slice(0, 12).toUpperCase();
        }
      });
    } else {
      stateBus.update((st) => {
        st.relay.mode = 'timers';
        const slot = st.relay.timers.find((t) => !t.running) || st.relay.timers[0];
        slot.label = rivet.value.slice(0, 16).toUpperCase();
      });
    }
  });

  tickerId = setInterval(tickLoop, 100);
  stateBus.subscribe(render);
  render(stateBus.getState());
  return () => clearInterval(tickerId);
}
