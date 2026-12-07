import { stateBus } from '../core/stateBus.js';
import { tactileAudio } from '../audio/tactileAudio.js';

export function mountSensorBlade(container) {
  container.innerHTML = `
    <div style="padding:10px 14px 6px 14px; border-bottom:1.5px solid rgba(243,241,234,0.24); flex-shrink:0;">
      <div class="switch-seg cols-4" id="sensor-mode-switch">
        <button type="button" data-mode="level" class="is-selected">NIVEL 2D</button>
        <button type="button" data-mode="db">SONÓM. dB</button>
        <button type="button" data-mode="ruler">REGLA mm</button>
        <button type="button" data-mode="light">LUZ+BPM</button>
      </div>
    </div>

    <div class="blade-scroll" id="sensor-scroll">
      <!-- 1. NIVEL 2D -->
      <div id="sensor-panel-level">
        <div class="tech-card" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <span class="micro-label">INCLINACIÓN X / Y</span>
            <div style="font-size:18px; font-weight:700;" id="level-readout">X 0.0° · Y 0.0°</div>
          </div>
          <div style="display:flex; gap:5px;">
            <button type="button" class="btn-tech btn-tech-sm" id="level-perm-btn">ACTIVAR SENSORES</button>
            <button type="button" class="btn-tech btn-tech-sm btn-tech-brass" style="color:#121417; background:var(--brass);" id="level-rivet-btn">→</button>
          </div>
        </div>

        <div class="sensor-canvas-box">
          <canvas id="level-canvas" width="260" height="260" style="width:240px; height:240px; display:block;"></canvas>
        </div>

        <div class="tech-card" style="display:flex; justify-content:space-between; align-items:center;">
          <span class="micro-label" id="level-status-label">ARRASTRA LA MIRA O INCLINA EL MÓVIL</span>
          <button type="button" class="btn-tech btn-tech-sm" id="level-zero-btn">CENTRAR 0°</button>
        </div>
      </div>

      <!-- 2. SONÓMETRO dB -->
      <div id="sensor-panel-db" style="display:none;">
        <div class="tech-card" style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <div>
            <span class="micro-label">PRESIÓN SONORA APROX.</span>
            <div style="font-size:24px; font-weight:700; color:var(--b5-cyan);" id="db-readout">-- dB</div>
          </div>
          <div style="text-align:right;">
            <span class="micro-label" id="db-env-label">EN ESPERA</span>
            <div style="font-size:12px; font-weight:700;" id="db-peak-readout">PEAK -- dB</div>
          </div>
        </div>

        <div class="sensor-canvas-box">
          <canvas id="db-canvas" width="320" height="190" style="width:100%; max-width:320px; height:180px; display:block;"></canvas>
        </div>

        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn-tech" id="db-mic-btn" style="flex:1;">ACTIVAR MICRÓFONO</button>
          <button type="button" class="btn-tech" id="db-sim-btn">SIMULAR</button>
          <button type="button" class="btn-tech btn-tech-brass" style="color:#121417; background:var(--brass);" id="db-rivet-btn">→ REMACHE</button>
        </div>
      </div>

      <!-- 3. REGLA REAL mm/cm -->
      <div id="sensor-panel-ruler" style="display:none;">
        <div class="tech-card" style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
          <div>
            <span class="micro-label">MEDICIÓN CURSOR</span>
            <div style="font-size:18px; font-weight:700; color:var(--b5-cyan);" id="ruler-readout">42.0 mm (4.20 cm)</div>
          </div>
          <div style="display:flex; gap:5px;">
            <button type="button" class="btn-tech btn-tech-sm" id="ruler-cal-toggle">CALIBRAR</button>
            <button type="button" class="btn-tech btn-tech-sm btn-tech-brass" style="color:#121417; background:var(--brass);" id="ruler-rivet-btn">→</button>
          </div>
        </div>

        <div class="tech-card" id="ruler-cal-panel" style="display:none; margin-bottom:8px;">
          <span class="micro-label">AJUSTA A UNA TARJETA BANCARIA REAL (85.6 MM)</span>
          <div class="cal-card-preview" id="ruler-cal-box">85.6 MM · TARJETA ESTÁNDAR</div>
          <div style="display:flex; align-items:center; gap:8px;">
            <input type="range" min="2.2" max="6.5" step="0.02" id="ruler-dpi-slider" style="flex:1; accent-color:var(--b5-cyan);" />
            <span id="ruler-dpi-val" style="font-size:11px; font-weight:700;">3.78 px/mm</span>
          </div>
        </div>

        <div class="ruler-stage" id="ruler-stage">
          <canvas id="ruler-canvas" class="ruler-canvas"></canvas>
        </div>
      </div>

      <!-- 4. LUZ + BPM -->
      <div id="sensor-panel-light" style="display:none;">
        <div class="tech-card" style="margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="micro-label">PANEL DE LUZ DE PANTALLA</span>
            <button type="button" class="btn-tech btn-tech-sm" id="light-tone-btn">TONO BLANCO</button>
          </div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
            <span class="micro-label">INTENSIDAD</span>
            <input type="range" min="15" max="100" step="1" id="light-intensity" style="flex:1; accent-color:var(--b5-cyan);" />
            <span id="light-pct" style="font-size:11px; font-weight:700;">85%</span>
          </div>
          <button type="button" class="btn-tech" id="light-open-btn" style="width:100%; background:var(--b5-cyan); color:#121417; border-color:#121417;">
            ENCENDER PANEL DE LUZ
          </button>
        </div>

        <div class="tech-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div>
              <span class="micro-label">MEDIDOR TAP-BPM</span>
              <div style="font-size:24px; font-weight:700; color:var(--b5-cyan);" id="bpm-readout">-- BPM</div>
            </div>
            <div style="display:flex; gap:5px;">
              <button type="button" class="btn-tech btn-tech-sm" id="bpm-reset">RESET</button>
              <button type="button" class="btn-tech btn-tech-sm btn-tech-brass" style="color:#121417; background:var(--brass);" id="bpm-rivet">→</button>
            </div>
          </div>

          <button type="button" class="bpm-pad" id="bpm-pad">
            <span style="font-family:var(--font-display); font-weight:800; font-size:16px; letter-spacing:0.06em;">TOCA AL RITMO</span>
            <span class="micro-label" id="bpm-ms-label">0 PULSOS · 0 MS</span>
          </button>
        </div>
      </div>
    </div>

    <div class="flashlight-overlay" id="flashlight-overlay">
      <button type="button" class="btn-tech" id="light-close-btn" style="padding:12px 20px; border:2px solid #121417;">
        APAGAR LUZ
      </button>
    </div>
  `;

  const modeSwitch = container.querySelector('#sensor-mode-switch');
  const panels = {
    level: container.querySelector('#sensor-panel-level'),
    db: container.querySelector('#sensor-panel-db'),
    ruler: container.querySelector('#sensor-panel-ruler'),
    light: container.querySelector('#sensor-panel-light'),
  };

  // --- 1. NIVEL 2D ---
  const levelCanvas = container.querySelector('#level-canvas');
  const levelCtx = levelCanvas.getContext('2d');
  const levelReadout = container.querySelector('#level-readout');
  const levelStatus = container.querySelector('#level-status-label');
  const levelPermBtn = container.querySelector('#level-perm-btn');

  let tiltX = 0;
  let tiltY = 0;
  let smoothX = 0;
  let smoothY = 0;
  let levelAlignedPrev = false;
  let orientationBound = false;
  let levelDragging = false;

  function onDeviceOrientation(e) {
    if (e.gamma === null || e.beta === null) return;
    tiltX = Math.max(-45, Math.min(45, e.gamma));
    tiltY = Math.max(-45, Math.min(45, e.beta));
    levelStatus.textContent = 'GIROSCOPIO EN VIVO';
  }

  function bindOrientation() {
    if (orientationBound) return;
    window.addEventListener('deviceorientation', onDeviceOrientation);
    orientationBound = true;
  }

  levelPermBtn.addEventListener('click', async () => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res === 'granted') {
          bindOrientation();
          levelStatus.textContent = 'SENSORES ACTIVOS';
        }
      } else {
        bindOrientation();
        levelStatus.textContent = 'SENSORES ACTIVOS (O ARRASTRA MIRA)';
      }
    } catch {
      levelStatus.textContent = 'SIMULACIÓN TÁCTIL ACTIVA';
    }
    tactileAudio.tapTick();
  });

  container.querySelector('#level-zero-btn').addEventListener('click', () => {
    tiltX = 0;
    tiltY = 0;
    tactileAudio.tapTick();
  });

  container.querySelector('#level-rivet-btn').addEventListener('click', () => {
    const mag = Math.round(Math.hypot(tiltX, tiltY) * 10) / 10;
    stateBus.setRivet({
      value: `${mag.toFixed(1)}°`,
      numeric: mag,
      label: 'NIVEL °',
      sourceBlade: '05',
    });
  });

  const updateTiltFromPointer = (clientX, clientY) => {
    const r = levelCanvas.getBoundingClientRect();
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = ((clientY - r.top) / r.height) * 2 - 1;
    tiltX = Math.max(-45, Math.min(45, nx * 30));
    tiltY = Math.max(-45, Math.min(45, ny * 30));
  };

  levelCanvas.addEventListener('pointerdown', (e) => {
    levelDragging = true;
    levelCanvas.setPointerCapture(e.pointerId);
    updateTiltFromPointer(e.clientX, e.clientY);
  });
  levelCanvas.addEventListener('pointermove', (e) => {
    if (!levelDragging) return;
    updateTiltFromPointer(e.clientX, e.clientY);
  });
  levelCanvas.addEventListener('pointerup', () => { levelDragging = false; });
  levelCanvas.addEventListener('pointercancel', () => { levelDragging = false; });

  function drawLevelFrame() {
    smoothX += (tiltX - smoothX) * 0.25;
    smoothY += (tiltY - smoothY) * 0.25;
    const aligned = Math.abs(smoothX) <= 1.0 && Math.abs(smoothY) <= 1.0;

    if (aligned && !levelAlignedPrev) {
      tactileAudio.vibrate(8);
    }
    levelAlignedPrev = aligned;

    levelReadout.textContent = `X ${smoothX.toFixed(1)}° · Y ${smoothY.toFixed(1)}°`;
    levelReadout.style.color = aligned ? '#2BB5C0' : '#F3F1EA';

    const w = levelCanvas.width;
    const h = levelCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = 104;

    levelCtx.clearRect(0, 0, w, h);
    levelCtx.strokeStyle = 'rgba(243,241,234,0.4)';
    levelCtx.lineWidth = 1.5;

    [maxR, maxR * 0.65, 22].forEach((rad, i) => {
      levelCtx.beginPath();
      levelCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      levelCtx.strokeStyle = i === 2 && aligned ? '#2BB5C0' : 'rgba(243,241,234,0.42)';
      levelCtx.lineWidth = i === 2 && aligned ? 2.5 : 1.5;
      levelCtx.stroke();
    });

    // Mira ortogonal
    levelCtx.beginPath();
    levelCtx.moveTo(cx - maxR - 10, cy);
    levelCtx.lineTo(cx + maxR + 10, cy);
    levelCtx.moveTo(cx, cy - maxR - 10);
    levelCtx.lineTo(cx, cy + maxR + 10);
    levelCtx.strokeStyle = aligned ? '#2BB5C0' : 'rgba(243,241,234,0.35)';
    levelCtx.stroke();

    // Burbuja amortiguada
    const bx = cx + (smoothX / 35) * (maxR - 18);
    const by = cy + (smoothY / 35) * (maxR - 18);
    levelCtx.beginPath();
    levelCtx.arc(bx, by, 16, 0, Math.PI * 2);
    levelCtx.fillStyle = aligned ? '#2BB5C0' : 'rgba(43,181,192,0.78)';
    levelCtx.fill();
    levelCtx.lineWidth = 2;
    levelCtx.strokeStyle = '#F3F1EA';
    levelCtx.stroke();
  }

  // --- 2. SONÓMETRO dB ---
  const dbCanvas = container.querySelector('#db-canvas');
  const dbCtx = dbCanvas.getContext('2d');
  const dbReadout = container.querySelector('#db-readout');
  const dbPeakReadout = container.querySelector('#db-peak-readout');
  const dbEnvLabel = container.querySelector('#db-env-label');
  const dbMicBtn = container.querySelector('#db-mic-btn');
  const dbSimBtn = container.querySelector('#db-sim-btn');

  let micStream = null;
  let micCtx = null;
  let micAnalyser = null;
  let micData = null;
  let dbSimulating = false;
  let currentDb = 42;
  let peakDb = 42;

  function stopMic() {
    if (micStream) {
      micStream.getTracks().forEach((tr) => tr.stop());
      micStream = null;
    }
    if (micCtx) {
      micCtx.close().catch(() => {});
      micCtx = null;
    }
    micAnalyser = null;
    micData = null;
  }

  function classifyDb(db) {
    if (db < 45) return 'SILENCIO';
    if (db < 66) return 'CONVERSACIÓN';
    if (db < 82) return 'TRÁFICO';
    return 'ALTO';
  }

  dbMicBtn.addEventListener('click', async () => {
    if (micStream) {
      stopMic();
      dbMicBtn.textContent = 'ACTIVAR MICRÓFONO';
      dbEnvLabel.textContent = 'DETENIDO';
      return;
    }
    dbSimulating = false;
    dbSimBtn.textContent = 'SIMULAR';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      micCtx = new AudioCtx();
      const source = micCtx.createMediaStreamSource(stream);
      micAnalyser = micCtx.createAnalyser();
      micAnalyser.fftSize = 1024;
      micData = new Uint8Array(micAnalyser.fftSize);
      source.connect(micAnalyser);
      micStream = stream;
      peakDb = 0;
      dbMicBtn.textContent = 'DETENER MIC.';
      dbEnvLabel.textContent = 'MIDIENDO EN VIVO';
    } catch {
      dbEnvLabel.textContent = 'SIN MICRÓFONO · USA SIMULAR';
      stateBus.emit('toast', 'MICRÓFONO NO DISPONIBLE');
    }
    tactileAudio.tapTick();
  });

  dbSimBtn.addEventListener('click', () => {
    stopMic();
    dbMicBtn.textContent = 'ACTIVAR MICRÓFONO';
    dbSimulating = !dbSimulating;
    dbSimBtn.textContent = dbSimulating ? 'DETENER SIM.' : 'SIMULAR';
    if (dbSimulating) peakDb = 0;
    tactileAudio.tapTick();
  });

  container.querySelector('#db-rivet-btn').addEventListener('click', () => {
    const val = Math.round(currentDb * 10) / 10;
    stateBus.setRivet({
      value: `${val} dB`,
      numeric: val,
      label: 'SONIDO dB',
      sourceBlade: '05',
    });
  });

  function drawDbFrame(nowMs) {
    if (micAnalyser && micData) {
      micAnalyser.getByteTimeDomainData(micData);
      let sumSq = 0;
      for (let i = 0; i < micData.length; i++) {
        const norm = (micData[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / micData.length);
      const rawDb = Math.max(30, Math.min(110, 20 * Math.log10(Math.max(1e-4, rms)) + 98));
      currentDb = currentDb * 0.72 + rawDb * 0.28;
    } else if (dbSimulating) {
      const wave = 56 + Math.sin(nowMs * 0.004) * 16 + Math.cos(nowMs * 0.011) * 9;
      currentDb = Math.max(32, Math.min(104, wave));
    }

    if ((micAnalyser || dbSimulating) && currentDb > peakDb) {
      peakDb = currentDb;
    }

    if (micAnalyser || dbSimulating) {
      dbReadout.textContent = `${currentDb.toFixed(1)} dB`;
      dbPeakReadout.textContent = `PEAK ${peakDb.toFixed(1)} dB`;
      dbEnvLabel.textContent = classifyDb(currentDb);
    }

    const w = dbCanvas.width;
    const h = dbCanvas.height;
    const cx = w / 2;
    const cy = h - 22;
    const r = 132;
    dbCtx.clearRect(0, 0, w, h);

    // Arco de escala 30..110 dB (-165deg a -15deg)
    const startA = Math.PI * 1.08;
    const endA = Math.PI * 1.92;
    dbCtx.beginPath();
    dbCtx.arc(cx, cy, r, startA, endA);
    dbCtx.strokeStyle = 'rgba(243,241,234,0.5)';
    dbCtx.lineWidth = 2;
    dbCtx.stroke();

    for (let db = 30; db <= 110; db += 10) {
      const t = (db - 30) / 80;
      const ang = startA + t * (endA - startA);
      const x1 = cx + Math.cos(ang) * (r - 12);
      const y1 = cy + Math.sin(ang) * (r - 12);
      const x2 = cx + Math.cos(ang) * r;
      const y2 = cy + Math.sin(ang) * r;
      dbCtx.beginPath();
      dbCtx.moveTo(x1, y1);
      dbCtx.lineTo(x2, y2);
      dbCtx.strokeStyle = db >= 85 ? '#D9531E' : '#F3F1EA';
      dbCtx.lineWidth = 2;
      dbCtx.stroke();

      const lx = cx + Math.cos(ang) * (r - 26);
      const ly = cy + Math.sin(ang) * (r - 26);
      dbCtx.fillStyle = '#F3F1EA';
      dbCtx.font = '700 10px JetBrains Mono, monospace';
      dbCtx.textAlign = 'center';
      dbCtx.textBaseline = 'middle';
      dbCtx.fillText(String(db), lx, ly);
    }

    const ratio = Math.max(0, Math.min(1, (currentDb - 30) / 80));
    const needleAng = startA + ratio * (endA - startA);
    dbCtx.beginPath();
    dbCtx.moveTo(cx, cy);
    dbCtx.lineTo(cx + Math.cos(needleAng) * (r - 8), cy + Math.sin(needleAng) * (r - 8));
    dbCtx.strokeStyle = '#2BB5C0';
    dbCtx.lineWidth = 3;
    dbCtx.stroke();

    dbCtx.beginPath();
    dbCtx.arc(cx, cy, 7, 0, Math.PI * 2);
    dbCtx.fillStyle = '#F3F1EA';
    dbCtx.fill();
  }

  // --- 3. REGLA CALIBRABLE mm/cm ---
  const rulerReadout = container.querySelector('#ruler-readout');
  const rulerCalToggle = container.querySelector('#ruler-cal-toggle');
  const rulerCalPanel = container.querySelector('#ruler-cal-panel');
  const rulerCalBox = container.querySelector('#ruler-cal-box');
  const rulerDpiSlider = container.querySelector('#ruler-dpi-slider');
  const rulerDpiVal = container.querySelector('#ruler-dpi-val');
  const rulerStage = container.querySelector('#ruler-stage');
  const rulerCanvas = container.querySelector('#ruler-canvas');
  const rulerCtx = rulerCanvas.getContext('2d');

  let showCal = false;
  let draggingRuler = false;

  rulerCalToggle.addEventListener('click', () => {
    showCal = !showCal;
    rulerCalPanel.style.display = showCal ? 'block' : 'none';
    tactileAudio.tapTick();
  });

  rulerDpiSlider.addEventListener('input', () => {
    const pxPerMm = parseFloat(rulerDpiSlider.value);
    stateBus.updateSlice('sensor', { rulerPxPerMm: pxPerMm });
  });

  container.querySelector('#ruler-rivet-btn').addEventListener('click', () => {
    const mm = Math.round(stateBus.getState().sensor.rulerCursorMm * 10) / 10;
    stateBus.setRivet({
      value: `${mm} mm`,
      numeric: mm,
      label: 'REGLA mm',
      sourceBlade: '05',
    });
  });

  function updateRulerCursor(clientY) {
    const st = stateBus.getState();
    const rect = rulerStage.getBoundingClientRect();
    const py = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const mm = Math.round((py / st.sensor.rulerPxPerMm) * 2) / 2;
    stateBus.updateSlice('sensor', { rulerCursorMm: Math.max(0, mm) });
  }

  rulerStage.addEventListener('pointerdown', (e) => {
    draggingRuler = true;
    rulerStage.setPointerCapture(e.pointerId);
    updateRulerCursor(e.clientY);
    tactileAudio.vernierTick();
  });
  rulerStage.addEventListener('pointermove', (e) => {
    if (!draggingRuler) return;
    updateRulerCursor(e.clientY);
  });
  rulerStage.addEventListener('pointerup', () => { draggingRuler = false; });
  rulerStage.addEventListener('pointercancel', () => { draggingRuler = false; });

  function drawRuler(state) {
    const pxPerMm = state.sensor.rulerPxPerMm || 3.78;
    const cursorMm = state.sensor.rulerCursorMm ?? 42;

    rulerDpiSlider.value = String(pxPerMm);
    rulerDpiVal.textContent = `${pxPerMm.toFixed(2)} px/mm`;
    rulerCalBox.style.width = `${(85.6 * pxPerMm).toFixed(1)}px`;
    rulerCalBox.style.maxWidth = '100%';
    rulerReadout.textContent = `${cursorMm.toFixed(1)} mm (${(cursorMm / 10).toFixed(2)} cm)`;

    const rect = rulerStage.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width || 320));
    const h = Math.max(320, Math.floor(rect.height || 360));
    if (rulerCanvas.width !== w || rulerCanvas.height !== h) {
      rulerCanvas.width = w;
      rulerCanvas.height = h;
    }

    rulerCtx.clearRect(0, 0, w, h);
    const maxMm = Math.floor(h / pxPerMm);

    for (let mm = 0; mm <= maxMm; mm++) {
      const y = mm * pxPerMm;
      const isCm = mm % 10 === 0;
      const isHalf = mm % 5 === 0;
      const tickW = isCm ? 38 : isHalf ? 24 : 13;

      rulerCtx.beginPath();
      rulerCtx.moveTo(0, y);
      rulerCtx.lineTo(tickW, y);
      rulerCtx.strokeStyle = isCm ? '#F3F1EA' : 'rgba(243,241,234,0.55)';
      rulerCtx.lineWidth = isCm ? 1.8 : 1;
      rulerCtx.stroke();

      if (isCm) {
        rulerCtx.fillStyle = '#F3F1EA';
        rulerCtx.font = '700 11px JetBrains Mono, monospace';
        rulerCtx.fillText(`${mm / 10} cm`, 44, y + 4);
      }
    }

    const cy = Math.min(h - 2, cursorMm * pxPerMm);
    rulerCtx.fillStyle = 'rgba(43, 181, 192, 0.14)';
    rulerCtx.fillRect(0, 0, w, cy);
    rulerCtx.beginPath();
    rulerCtx.moveTo(0, cy);
    rulerCtx.lineTo(w, cy);
    rulerCtx.strokeStyle = '#2BB5C0';
    rulerCtx.lineWidth = 2.5;
    rulerCtx.stroke();

    rulerCtx.fillStyle = '#2BB5C0';
    rulerCtx.fillRect(w - 86, Math.max(4, cy - 22), 78, 18);
    rulerCtx.fillStyle = '#121417';
    rulerCtx.font = '700 11px JetBrains Mono, monospace';
    rulerCtx.fillText(`${cursorMm.toFixed(1)} mm`, w - 80, Math.max(17, cy - 9));
  }

  // --- 4. LUZ + TAP-BPM ---
  const lightToneBtn = container.querySelector('#light-tone-btn');
  const lightIntensity = container.querySelector('#light-intensity');
  const lightPct = container.querySelector('#light-pct');
  const lightOpenBtn = container.querySelector('#light-open-btn');
  const flashlightOverlay = container.querySelector('#flashlight-overlay');
  const lightCloseBtn = container.querySelector('#light-close-btn');
  const bpmReadout = container.querySelector('#bpm-readout');
  const bpmMsLabel = container.querySelector('#bpm-ms-label');
  const bpmPad = container.querySelector('#bpm-pad');

  let taps = [];
  let currentBpm = null;

  lightToneBtn.addEventListener('click', () => {
    const cur = stateBus.getState().sensor.lightWarm;
    stateBus.updateSlice('sensor', { lightWarm: !cur });
    tactileAudio.tapTick();
  });

  lightIntensity.addEventListener('input', () => {
    stateBus.updateSlice('sensor', { lightIntensity: Number(lightIntensity.value) });
  });

  lightOpenBtn.addEventListener('click', () => {
    const { lightWarm, lightIntensity: lvl } = stateBus.getState().sensor;
    const alpha = Math.max(0.25, lvl / 100);
    flashlightOverlay.style.backgroundColor = lightWarm
      ? `rgba(255, 224, 172, ${alpha})`
      : `rgba(255, 255, 255, ${alpha})`;
    flashlightOverlay.classList.add('is-active');
    tactileAudio.bladeLock();
  });

  lightCloseBtn.addEventListener('click', () => {
    flashlightOverlay.classList.remove('is-active');
    tactileAudio.tapTick();
  });

  bpmPad.addEventListener('click', () => {
    const now = performance.now();
    if (taps.length > 0 && now - taps[taps.length - 1] > 2200) {
      taps = [];
    }
    taps.push(now);
    if (taps.length > 8) taps.shift();
    tactileAudio.tapTick();

    if (taps.length >= 2) {
      let sumDiff = 0;
      for (let i = 1; i < taps.length; i++) sumDiff += taps[i] - taps[i - 1];
      const avgMs = sumDiff / (taps.length - 1);
      currentBpm = Math.round(60000 / avgMs);
      bpmReadout.textContent = `${currentBpm} BPM`;
      bpmMsLabel.textContent = `${taps.length} PULSOS · ${Math.round(avgMs)} MS`;
    } else {
      bpmMsLabel.textContent = '1 PULSO · CONTINÚA';
    }
  });

  container.querySelector('#bpm-reset').addEventListener('click', () => {
    taps = [];
    currentBpm = null;
    bpmReadout.textContent = '-- BPM';
    bpmMsLabel.textContent = '0 PULSOS · 0 MS';
    tactileAudio.tapTick();
  });

  container.querySelector('#bpm-rivet').addEventListener('click', () => {
    if (!currentBpm) return;
    stateBus.setRivet({
      value: `${currentBpm} BPM`,
      numeric: currentBpm,
      label: 'TEMPO',
      sourceBlade: '05',
    });
  });

  modeSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    stateBus.updateSlice('sensor', { mode: btn.dataset.mode });
    tactileAudio.tapTick();
  });

  function render(state) {
    const mode = state.sensor.mode || 'level';
    modeSwitch.querySelectorAll('button[data-mode]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.mode === mode);
    });
    Object.entries(panels).forEach(([k, el]) => {
      el.style.display = k === mode ? 'block' : 'none';
    });

    lightToneBtn.textContent = state.sensor.lightWarm ? 'TONO CÁLIDO' : 'TONO BLANCO';
    lightIntensity.value = String(state.sensor.lightIntensity ?? 85);
    lightPct.textContent = `${state.sensor.lightIntensity ?? 85}%`;

    if (mode === 'ruler') {
      requestAnimationFrame(() => drawRuler(stateBus.getState()));
    }
  }

  // Loop de animación ligero solo cuando 05 SENSOR está activo
  let rafId = null;
  function loop(now) {
    const st = stateBus.getState();
    if (st.activeBlade === '05') {
      if (st.sensor.mode === 'level') drawLevelFrame();
      else if (st.sensor.mode === 'db') drawDbFrame(now);
    }
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  stateBus.on('blade:changed', (id) => {
    if (id !== '05') {
      stopMic();
      dbSimulating = false;
      flashlightOverlay.classList.remove('is-active');
    } else if (stateBus.getState().sensor.mode === 'ruler') {
      requestAnimationFrame(() => drawRuler(stateBus.getState()));
    }
  });

  stateBus.registerInjector('05', (rivet) => {
    if (rivet.numeric !== null && rivet.numeric > 0) {
      stateBus.updateSlice('sensor', {
        mode: 'ruler',
        rulerCursorMm: Math.min(120, Math.max(0, rivet.numeric)),
      });
    }
  });

  stateBus.subscribe(render);
  render(stateBus.getState());
  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    stopMic();
  };
}
