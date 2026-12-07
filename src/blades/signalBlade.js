import QRCode from 'qrcode';
import { stateBus } from '../core/stateBus.js';
import { tactileAudio } from '../audio/tactileAudio.js';

function escapeWifiField(val) {
  return String(val || '').replace(/([\\;,:"])/g, '\\$1');
}

function buildWifiPayload({ ssid, password, security }) {
  const sec = security || 'WPA';
  return `WIFI:T:${sec};S:${escapeWifiField(ssid)};P:${escapeWifiField(password)};;`;
}

export function mountSignalBlade(container) {
  container.innerHTML = `
    <div style="padding:10px 14px 6px 14px; border-bottom:var(--border); flex-shrink:0;">
      <div class="switch-seg" id="signal-tab-switch">
        <button type="button" data-tab="qr" class="is-selected">QR OFFLINE</button>
        <button type="button" data-tab="arbiter">ÁRBITRO</button>
      </div>
    </div>

    <div class="blade-scroll">
      <!-- PANEL 1: QR OFFLINE -->
      <div id="signal-qr-panel">
        <div class="switch-seg" id="qr-mode-switch" style="margin-bottom:8px;">
          <button type="button" data-qrmode="text" class="is-selected">TEXTO / ENLACE</button>
          <button type="button" data-qrmode="wifi">WI-FI</button>
        </div>

        <div id="qr-text-inputs">
          <textarea
            id="qr-text-input"
            class="tech-input"
            rows="2"
            placeholder="Texto, importe o URL..."
            aria-label="Contenido del código QR"
          ></textarea>
        </div>

        <div id="qr-wifi-inputs" style="display:none; flex-direction:column; gap:6px;">
          <input type="text" class="tech-input" id="qr-wifi-ssid" placeholder="Nombre de red (SSID)" aria-label="SSID Wi-Fi" />
          <div style="display:grid; grid-template-columns: 1fr 90px; gap:6px;">
            <input type="text" class="tech-input" id="qr-wifi-pass" placeholder="Contraseña" aria-label="Contraseña Wi-Fi" />
            <select class="tech-input" id="qr-wifi-sec" aria-label="Seguridad Wi-Fi">
              <option value="WPA">WPA</option>
              <option value="WEP">WEP</option>
              <option value="nopass">LIBRE</option>
            </select>
          </div>
        </div>

        <div class="qr-frame">
          <canvas id="signal-qr-canvas" class="qr-canvas" width="210" height="210"></canvas>
          <div class="micro-label" id="qr-payload-caption" style="max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></div>
        </div>

        <div style="display:flex; gap:6px; margin-bottom:10px;">
          <button type="button" class="btn-tech" id="qr-save-fav" style="flex:1; background:var(--b6-tab); color:#FAF9F6;">GUARDAR FRECUENTE (MAX 4)</button>
          <button type="button" class="btn-tech btn-tech-brass" id="qr-send-rivet">→ REMACHE</button>
        </div>

        <div>
          <span class="micro-label" style="display:block; margin-bottom:6px;">QRS FRECUENTES LOCALES</span>
          <div id="qr-favs-list" style="display:grid; grid-template-columns: repeat(2, 1fr); gap:6px;"></div>
        </div>
      </div>

      <!-- PANEL 2: ÁRBITRO -->
      <div id="signal-arbiter-panel" style="display:none;">
        <div class="switch-seg cols-3" id="arbiter-mode-switch" style="margin-bottom:8px;">
          <button type="button" data-amode="touch" class="is-selected">MULTITÁCTIL</button>
          <button type="button" data-amode="wheel">RULETA</button>
          <button type="button" data-amode="coin">MONEDA</button>
        </div>

        <!-- 2A. Selector Multitáctil -->
        <div id="arbiter-touch-panel">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="micro-label" id="touch-status">APOYA 2+ DEDOS A LA VEZ (O CLIC EN PC)</span>
            <button type="button" class="btn-tech btn-tech-sm" id="touch-clear-btn">LIMPIAR</button>
          </div>
          <div class="arbiter-arena" id="arbiter-arena"></div>
          <button type="button" class="btn-tech" id="touch-decide-btn" style="width:100%; background:var(--b6-tab); color:#FAF9F6;">
            ELEGIR GANADOR AHORA
          </button>
        </div>

        <!-- 2B. Ruleta -->
        <div id="arbiter-wheel-panel" style="display:none;">
          <div class="tech-card" style="margin-bottom:8px;">
            <span class="micro-label" style="display:block; margin-bottom:5px;">OPCIONES (SEPARADAS POR COMA O LÍNEA)</span>
            <textarea class="tech-input" id="wheel-options-input" rows="2"></textarea>
          </div>
          <div class="tech-card" style="text-align:center;">
            <canvas id="wheel-canvas" width="220" height="220" style="width:200px; height:200px; display:block; margin:0 auto;"></canvas>
            <div style="font-family:var(--font-display); font-weight:800; font-size:18px; margin:6px 0; color:var(--b6-tab);" id="wheel-result">LISTA</div>
            <button type="button" class="btn-tech" id="wheel-spin-btn" style="width:100%; background:var(--b6-tab); color:#FAF9F6;">GIRAR RULETA</button>
          </div>
        </div>

        <!-- 2C. Moneda -->
        <div id="arbiter-coin-panel" style="display:none;">
          <div class="tech-card" style="text-align:center;">
            <div class="coin-disc" id="coin-disc">CARA</div>
            <div class="micro-label" id="coin-stats" style="margin-bottom:10px;">CARA 0 · CRUZ 0</div>
            <button type="button" class="btn-tech" id="coin-flip-btn" style="width:100%; background:var(--b6-tab); color:#FAF9F6;">LANZAR MONEDA</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const tabSwitch = container.querySelector('#signal-tab-switch');
  const qrPanel = container.querySelector('#signal-qr-panel');
  const arbiterPanel = container.querySelector('#signal-arbiter-panel');

  // QR DOM
  const qrModeSwitch = container.querySelector('#qr-mode-switch');
  const qrTextInputs = container.querySelector('#qr-text-inputs');
  const qrWifiInputs = container.querySelector('#qr-wifi-inputs');
  const qrTextInput = container.querySelector('#qr-text-input');
  const qrWifiSsid = container.querySelector('#qr-wifi-ssid');
  const qrWifiPass = container.querySelector('#qr-wifi-pass');
  const qrWifiSec = container.querySelector('#qr-wifi-sec');
  const qrCanvas = container.querySelector('#signal-qr-canvas');
  const qrPayloadCaption = container.querySelector('#qr-payload-caption');
  const qrFavsList = container.querySelector('#qr-favs-list');

  let lastRenderedPayload = null;

  function computeQrPayload(state) {
    if (state.signal.qrMode === 'wifi') {
      return buildWifiPayload(state.signal.wifi);
    }
    return state.signal.qrText || 'CALIBRE';
  }

  async function drawQr(payload) {
    if (payload === lastRenderedPayload) return;
    lastRenderedPayload = payload;
    qrPayloadCaption.textContent = payload;
    try {
      await QRCode.toCanvas(qrCanvas, payload || 'CALIBRE', {
        width: 210,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#121417',
          light: '#FAF9F6',
        },
      });
    } catch {
      const ctx = qrCanvas.getContext('2d');
      ctx.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
    }
  }

  tabSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tab]');
    if (!btn) return;
    stateBus.updateSlice('signal', { tab: btn.dataset.tab });
    tactileAudio.tapTick();
  });

  qrModeSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-qrmode]');
    if (!btn) return;
    lastRenderedPayload = null;
    stateBus.updateSlice('signal', { qrMode: btn.dataset.qrmode });
    tactileAudio.tapTick();
  });

  qrTextInput.addEventListener('input', () => {
    stateBus.updateSlice('signal', { qrText: qrTextInput.value });
  });

  const updateWifi = () => {
    stateBus.update((st) => {
      st.signal.wifi = {
        ssid: qrWifiSsid.value,
        password: qrWifiPass.value,
        security: qrWifiSec.value,
      };
    });
  };
  qrWifiSsid.addEventListener('input', updateWifi);
  qrWifiPass.addEventListener('input', updateWifi);
  qrWifiSec.addEventListener('change', updateWifi);

  container.querySelector('#qr-save-fav').addEventListener('click', () => {
    const st = stateBus.getState();
    const payload = computeQrPayload(st);
    const label =
      st.signal.qrMode === 'wifi'
        ? `WI-FI ${st.signal.wifi.ssid || 'RED'}`
        : payload.slice(0, 14);
    stateBus.update((s) => {
      const next = [
        { id: `q_${Date.now().toString(36)}`, label: label.toUpperCase(), kind: s.signal.qrMode, payload },
        ...s.signal.savedQrs.filter((q) => q.payload !== payload),
      ].slice(0, 4);
      s.signal.savedQrs = next;
    });
    tactileAudio.bladeLock();
    stateBus.emit('toast', 'QR GUARDADO');
  });

  container.querySelector('#qr-send-rivet').addEventListener('click', () => {
    const payload = computeQrPayload(stateBus.getState());
    stateBus.setRivet({
      value: payload,
      label: 'QR',
      sourceBlade: '06',
    });
  });

  // --- ÁRBITRO ---
  const arbiterModeSwitch = container.querySelector('#arbiter-mode-switch');
  const arbiterTouchPanel = container.querySelector('#arbiter-touch-panel');
  const arbiterWheelPanel = container.querySelector('#arbiter-wheel-panel');
  const arbiterCoinPanel = container.querySelector('#arbiter-coin-panel');

  // 2A Multitáctil
  const arena = container.querySelector('#arbiter-arena');
  const touchStatus = container.querySelector('#touch-status');
  const touchPucks = new Map();
  let touchCountdownTimer = null;
  let winnerPuckId = null;

  function renderPucks() {
    arena.innerHTML = '';
    let idx = 1;
    for (const [id, p] of touchPucks.entries()) {
      const el = document.createElement('div');
      el.className = `touch-puck ${winnerPuckId === id ? 'is-winner' : ''}`;
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
      el.textContent = String(idx++);
      arena.appendChild(el);
    }
  }

  function runTouchTensionAndPick() {
    if (touchCountdownTimer) clearInterval(touchCountdownTimer);
    if (touchPucks.size < 2) return;
    winnerPuckId = null;
    let step = 0;
    touchStatus.textContent = 'ELIGIENDO...';
    touchCountdownTimer = setInterval(() => {
      tactileAudio.arbiterPulse(step);
      step++;
      if (step >= 5) {
        clearInterval(touchCountdownTimer);
        touchCountdownTimer = null;
        const keys = Array.from(touchPucks.keys());
        if (keys.length === 0) return;
        const chosen = keys[Math.floor(Math.random() * keys.length)];
        winnerPuckId = chosen;
        const idx = keys.indexOf(chosen) + 1;
        touchStatus.textContent = `GANADOR: PUNTO #${idx}`;
        tactileAudio.arbiterResolve();
        renderPucks();
      }
    }, 360);
  }

  arena.addEventListener('pointerdown', (e) => {
    const rect = arena.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (e.pointerType === 'mouse') {
      // Modo demo en escritorio: cada clic añade un puck persistente
      const id = `mouse_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      winnerPuckId = null;
      touchPucks.set(id, { x, y, pointerType: 'mouse' });
      renderPucks();
      tactileAudio.tapTick();
      touchStatus.textContent =
        touchPucks.size >= 2
          ? `${touchPucks.size} PUNTOS · PULSA ELEGIR`
          : 'AÑADE OTRO CLIC PARA SORTEAR';
      return;
    }

    winnerPuckId = null;
    touchPucks.set(String(e.pointerId), { x, y, pointerType: e.pointerType });
    renderPucks();
    if (touchPucks.size >= 2) {
      runTouchTensionAndPick();
    } else {
      touchStatus.textContent = 'ESPERANDO OTRO DEDO...';
    }
  });

  arena.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') return;
    const id = String(e.pointerId);
    if (!touchPucks.has(id)) return;
    const rect = arena.getBoundingClientRect();
    touchPucks.set(id, { x: e.clientX - rect.left, y: e.clientY - rect.top, pointerType: e.pointerType });
    renderPucks();
  });

  const removeTouchPointer = (e) => {
    if (e.pointerType === 'mouse') return;
    const id = String(e.pointerId);
    if (!touchPucks.has(id)) return;
    if (!winnerPuckId) {
      touchPucks.delete(id);
      if (touchPucks.size < 2 && touchCountdownTimer) {
        clearInterval(touchCountdownTimer);
        touchCountdownTimer = null;
        touchStatus.textContent = 'APOYA 2+ DEDOS A LA VEZ';
      }
      renderPucks();
    }
  };
  arena.addEventListener('pointerup', removeTouchPointer);
  arena.addEventListener('pointercancel', removeTouchPointer);

  container.querySelector('#touch-clear-btn').addEventListener('click', () => {
    if (touchCountdownTimer) clearInterval(touchCountdownTimer);
    touchPucks.clear();
    winnerPuckId = null;
    touchStatus.textContent = 'APOYA 2+ DEDOS A LA VEZ (O CLIC EN PC)';
    renderPucks();
    tactileAudio.tapTick();
  });

  container.querySelector('#touch-decide-btn').addEventListener('click', () => {
    if (touchPucks.size < 2) {
      stateBus.emit('toast', 'COLOCA AL MENOS 2 PUNTOS');
      return;
    }
    runTouchTensionAndPick();
  });

  // 2B Ruleta
  const wheelInput = container.querySelector('#wheel-options-input');
  const wheelCanvas = container.querySelector('#wheel-canvas');
  const wheelCtx = wheelCanvas.getContext('2d');
  const wheelResult = container.querySelector('#wheel-result');
  const wheelSpinBtn = container.querySelector('#wheel-spin-btn');
  let wheelAngle = 0;
  let spinning = false;

  const WHEEL_COLORS = ['#1D4E89', '#1B6B50', '#D9531E', '#C99214', '#B8293D', '#525760'];

  function drawWheel(options, angle) {
    const w = wheelCanvas.width;
    const h = wheelCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = 92;
    wheelCtx.clearRect(0, 0, w, h);

    const list = options.length > 0 ? options : ['OPCIÓN A', 'OPCIÓN B'];
    const slice = (Math.PI * 2) / list.length;

    list.forEach((label, idx) => {
      const a0 = angle + idx * slice;
      const a1 = a0 + slice;
      wheelCtx.beginPath();
      wheelCtx.moveTo(cx, cy);
      wheelCtx.arc(cx, cy, r, a0, a1);
      wheelCtx.closePath();
      wheelCtx.fillStyle = WHEEL_COLORS[idx % WHEEL_COLORS.length];
      wheelCtx.fill();
      wheelCtx.strokeStyle = '#121417';
      wheelCtx.lineWidth = 1.5;
      wheelCtx.stroke();

      wheelCtx.save();
      wheelCtx.translate(cx, cy);
      wheelCtx.rotate(a0 + slice / 2);
      wheelCtx.fillStyle = idx % WHEEL_COLORS.length === 3 ? '#121417' : '#FAF9F6';
      wheelCtx.font = '700 10px JetBrains Mono, monospace';
      wheelCtx.textAlign = 'right';
      wheelCtx.fillText(label.slice(0, 10), r - 10, 4);
      wheelCtx.restore();
    });

    // Puntero superior fijo
    wheelCtx.beginPath();
    wheelCtx.moveTo(cx - 8, 4);
    wheelCtx.lineTo(cx + 8, 4);
    wheelCtx.lineTo(cx, 18);
    wheelCtx.closePath();
    wheelCtx.fillStyle = '#121417';
    wheelCtx.fill();
  }

  wheelInput.addEventListener('input', () => {
    const parsed = wheelInput.value
      .split(/[\n,]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    stateBus.updateSlice('signal', { wheelOptions: parsed });
  });

  wheelSpinBtn.addEventListener('click', () => {
    if (spinning) return;
    const list = stateBus.getState().signal.wheelOptions;
    if (list.length < 2) return;
    spinning = true;
    const startAngle = wheelAngle;
    const delta = Math.PI * 6 + Math.random() * Math.PI * 4;
    const duration = 1500;
    const t0 = performance.now();
    let lastSliceIdx = -1;

    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      wheelAngle = startAngle + delta * eased;
      drawWheel(list, wheelAngle);

      // Detectar qué porción está bajo el puntero superior (-PI/2)
      const norm = (((-Math.PI / 2 - wheelAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const idx = Math.floor(norm / ((Math.PI * 2) / list.length)) % list.length;
      if (idx !== lastSliceIdx) {
        lastSliceIdx = idx;
        tactileAudio.vernierTick();
      }

      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        spinning = false;
        wheelResult.textContent = list[idx];
        tactileAudio.arbiterResolve();
      }
    };
    requestAnimationFrame(step);
  });

  // 2C Moneda
  const coinDisc = container.querySelector('#coin-disc');
  const coinStats = container.querySelector('#coin-stats');
  let coinFaces = { CARA: 0, CRUZ: 0 };

  container.querySelector('#coin-flip-btn').addEventListener('click', () => {
    coinDisc.classList.remove('is-flipping');
    void coinDisc.offsetWidth;
    coinDisc.classList.add('is-flipping');
    tactileAudio.fanSweep(2);
    setTimeout(() => {
      const res = Math.random() < 0.5 ? 'CARA' : 'CRUZ';
      coinFaces[res]++;
      coinDisc.textContent = res;
      coinStats.textContent = `CARA ${coinFaces.CARA} · CRUZ ${coinFaces.CRUZ}`;
      tactileAudio.arbiterResolve();
    }, 260);
  });

  arbiterModeSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-amode]');
    if (!btn) return;
    stateBus.updateSlice('signal', { arbiterMode: btn.dataset.amode });
    tactileAudio.tapTick();
  });

  function render(state) {
    const isQr = state.signal.tab === 'qr';
    tabSwitch.querySelectorAll('button[data-tab]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.tab === state.signal.tab);
    });
    qrPanel.style.display = isQr ? 'block' : 'none';
    arbiterPanel.style.display = isQr ? 'none' : 'block';

    // QR
    const isWifi = state.signal.qrMode === 'wifi';
    qrModeSwitch.querySelectorAll('button[data-qrmode]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.qrmode === state.signal.qrMode);
    });
    qrTextInputs.style.display = isWifi ? 'none' : 'block';
    qrWifiInputs.style.display = isWifi ? 'flex' : 'none';

    if (document.activeElement !== qrTextInput) qrTextInput.value = state.signal.qrText || '';
    if (document.activeElement !== qrWifiSsid) qrWifiSsid.value = state.signal.wifi.ssid || '';
    if (document.activeElement !== qrWifiPass) qrWifiPass.value = state.signal.wifi.password || '';
    qrWifiSec.value = state.signal.wifi.security || 'WPA';

    drawQr(computeQrPayload(state));

    qrFavsList.innerHTML = '';
    state.signal.savedQrs.forEach((fav) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-tech btn-tech-sm';
      btn.style.justifyContent = 'flex-start';
      btn.style.overflow = 'hidden';
      btn.style.textOverflow = 'ellipsis';
      btn.style.whiteSpace = 'nowrap';
      btn.textContent = fav.label;
      btn.addEventListener('click', () => {
        lastRenderedPayload = null;
        stateBus.updateSlice('signal', {
          qrMode: 'text',
          qrText: fav.payload,
        });
        tactileAudio.tapTick();
      });
      qrFavsList.appendChild(btn);
    });

    // Árbitro
    const amode = state.signal.arbiterMode || 'touch';
    arbiterModeSwitch.querySelectorAll('button[data-amode]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.amode === amode);
    });
    arbiterTouchPanel.style.display = amode === 'touch' ? 'block' : 'none';
    arbiterWheelPanel.style.display = amode === 'wheel' ? 'block' : 'none';
    arbiterCoinPanel.style.display = amode === 'coin' ? 'block' : 'none';

    if (document.activeElement !== wheelInput) {
      wheelInput.value = (state.signal.wheelOptions || []).join(', ');
    }
    if (amode === 'wheel' && !spinning) {
      drawWheel(state.signal.wheelOptions || [], wheelAngle);
    }
  }

  // Inyección del Remache Conductor en 06 SEÑAL
  stateBus.registerInjector('06', (rivet) => {
    lastRenderedPayload = null;
    stateBus.updateSlice('signal', {
      tab: 'qr',
      qrMode: 'text',
      qrText: rivet.value,
    });
  });

  stateBus.subscribe(render);
  render(stateBus.getState());
}
