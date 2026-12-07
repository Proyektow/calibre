import { stateBus } from '../core/stateBus.js';
import { DEFAULT_FX_RATES, evaluateCalcLine, formatNumber } from '../core/calcParser.js';
import { tactileAudio } from '../audio/tactileAudio.js';

export function mountCalcBlade(container) {
  container.innerHTML = `
    <div class="calc-split-bar">
      <div class="calc-split-row">
        <span class="micro-label">REPARTO ENTRE <strong id="calc-split-count">4</strong> PERSONAS</span>
        <span style="font-size: 13px; font-weight: 800; color: var(--b1-tab);" id="calc-split-share">0 / PERS</span>
      </div>
      <div class="calc-split-slider-row">
        <button type="button" class="btn-tech btn-tech-sm" id="calc-split-minus">−</button>
        <input type="range" min="2" max="12" step="1" value="4" class="calc-split-slider" id="calc-split-range" aria-label="Repartir entre personas" />
        <button type="button" class="btn-tech btn-tech-sm" id="calc-split-plus">+</button>
        <button type="button" class="btn-tech btn-tech-sm btn-tech-brass" id="calc-split-rivet">→ REMACHE</button>
        <button type="button" class="btn-tech btn-tech-sm" id="calc-split-copy">COPIAR</button>
        <button type="button" class="btn-tech btn-tech-sm" id="calc-fx-toggle">TASAS</button>
      </div>
    </div>

    <div class="calc-fx-drawer" id="calc-fx-drawer">
      <div class="calc-split-row">
        <span class="micro-label">TASAS LOCALES BASE 1 EUR</span>
        <button type="button" class="btn-tech btn-tech-sm" id="calc-fx-reset">RESTAURAR</button>
      </div>
      <div class="calc-fx-grid" id="calc-fx-grid"></div>
    </div>

    <div class="calc-tape" id="calc-tape"></div>

    <div class="calc-action-strip" id="calc-action-strip">
      <div style="display:flex; align-items:center; gap:6px; min-width:0;">
        <span class="micro-label">ACTIVO</span>
        <strong id="calc-active-result" style="font-size:14px; color:var(--b1-tab); white-space:nowrap;">0</strong>
      </div>
      <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
        <button type="button" class="btn-tech btn-tech-sm" id="calc-add-line">+ LÍNEA</button>
        <button type="button" class="btn-tech btn-tech-sm btn-tech-brass" id="calc-send-rivet">→ REMACHE</button>
        <button type="button" class="btn-tech btn-tech-sm" id="calc-toggle-keypad">TECLADO</button>
      </div>
    </div>

    <div class="calc-keypad" id="calc-keypad">
      <button type="button" class="calc-key is-op" data-key="C">C</button>
      <button type="button" class="calc-key is-op" data-key="()">()</button>
      <button type="button" class="calc-key is-op" data-key="%">%</button>
      <button type="button" class="calc-key is-op" data-key=" / ">÷</button>

      <button type="button" class="calc-key" data-key="7">7</button>
      <button type="button" class="calc-key" data-key="8">8</button>
      <button type="button" class="calc-key" data-key="9">9</button>
      <button type="button" class="calc-key is-op" data-key=" * ">×</button>

      <button type="button" class="calc-key" data-key="4">4</button>
      <button type="button" class="calc-key" data-key="5">5</button>
      <button type="button" class="calc-key" data-key="6">6</button>
      <button type="button" class="calc-key is-op" data-key=" - ">−</button>

      <button type="button" class="calc-key" data-key="1">1</button>
      <button type="button" class="calc-key" data-key="2">2</button>
      <button type="button" class="calc-key" data-key="3">3</button>
      <button type="button" class="calc-key is-op" data-key=" + ">+</button>

      <button type="button" class="calc-key" data-key="0">0</button>
      <button type="button" class="calc-key" data-key=",">,</button>
      <button type="button" class="calc-key is-op" data-key="DEL">⌫</button>
      <button type="button" class="calc-key is-enter" data-key="ENTER">↵</button>
    </div>
  `;

  const tapeEl = container.querySelector('#calc-tape');
  const splitCountEl = container.querySelector('#calc-split-count');
  const splitShareEl = container.querySelector('#calc-split-share');
  const splitRange = container.querySelector('#calc-split-range');
  const fxDrawer = container.querySelector('#calc-fx-drawer');
  const fxGrid = container.querySelector('#calc-fx-grid');
  const activeResultEl = container.querySelector('#calc-active-result');
  const actionStrip = container.querySelector('#calc-action-strip');
  const keypadEl = container.querySelector('#calc-keypad');
  const toggleKeypadBtn = container.querySelector('#calc-toggle-keypad');

  let showFx = false;

  function getLatestValidEval(state) {
    const activeLine = state.calc.lines.find((l) => l.id === state.calc.activeLineId);
    if (activeLine) {
      const r = evaluateCalcLine(activeLine.text, state.calc.fxRates);
      if (r.ok) return r;
    }
    for (let i = state.calc.lines.length - 1; i >= 0; i--) {
      const r = evaluateCalcLine(state.calc.lines[i].text, state.calc.fxRates);
      if (r.ok) return r;
    }
    return null;
  }

  function renderFxGrid(fxRates) {
    fxGrid.innerHTML = Object.keys(DEFAULT_FX_RATES)
      .filter((code) => code !== 'EUR')
      .map(
        (code) => `
          <label class="calc-fx-cell">
            <span>${code}</span>
            <input type="number" step="0.01" min="0.001" data-fx-code="${code}" value="${fxRates[code] ?? DEFAULT_FX_RATES[code]}" />
          </label>
        `
      )
      .join('');

    fxGrid.querySelectorAll('input[data-fx-code]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const code = inp.dataset.fxCode;
        const val = parseFloat(inp.value);
        if (!Number.isFinite(val) || val <= 0) return;
        stateBus.update((st) => {
          st.calc.fxRates = { ...st.calc.fxRates, [code]: val };
        });
      });
    });
  }

  function refreshDerivedSummaries(state) {
    const valid = getLatestValidEval(state);
    const total = valid ? valid.value : 0;
    const share = total / Math.max(2, state.calc.splitCount);
    splitCountEl.textContent = String(state.calc.splitCount);
    splitRange.value = String(state.calc.splitCount);
    splitShareEl.textContent = `${formatNumber(Math.round(share * 100) / 100)} / PERS`;

    const activeLine = state.calc.lines.find((l) => l.id === state.calc.activeLineId) || state.calc.lines[state.calc.lines.length - 1];
    const activeEval = activeLine ? evaluateCalcLine(activeLine.text, state.calc.fxRates) : null;
    activeResultEl.textContent = activeEval && activeEval.ok ? activeEval.display : valid ? valid.display : '0';
  }

  function renderTape(state) {
    const activeFocusId =
      document.activeElement?.classList?.contains('calc-line-input')
        ? document.activeElement.dataset.lineId
        : null;
    const selStart = activeFocusId ? document.activeElement.selectionStart : null;

    tapeEl.innerHTML = '';
    state.calc.lines.forEach((line, idx) => {
      const ev = evaluateCalcLine(line.text, state.calc.fxRates);
      const row = document.createElement('div');
      row.className = `calc-line ${line.id === state.calc.activeLineId ? 'is-active' : ''}`;
      row.dataset.lineId = line.id;

      const idxSpan = document.createElement('span');
      idxSpan.className = 'calc-line-idx';
      idxSpan.textContent = String(idx + 1).padStart(2, '0');

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'calc-line-input';
      input.dataset.lineId = line.id;
      input.value = line.text;
      input.placeholder = 'ej. 15% de 240 · 12 km a mi';
      input.setAttribute('aria-label', `Expresión línea ${idx + 1}`);

      input.addEventListener('focus', () => {
        if (stateBus.getState().calc.activeLineId !== line.id) {
          stateBus.update((st) => {
            st.calc.activeLineId = line.id;
          }, { silent: true });
          tapeEl.querySelectorAll('.calc-line').forEach((el) => {
            el.classList.toggle('is-active', el.dataset.lineId === line.id);
          });
          refreshDerivedSummaries(stateBus.getState());
        }
      });

      input.addEventListener('input', () => {
        const val = input.value;
        stateBus.update((st) => {
          const item = st.calc.lines.find((l) => l.id === line.id);
          if (item) item.text = val;
          st.calc.activeLineId = line.id;
        }, { silent: true });
        const freshEv = evaluateCalcLine(val, stateBus.getState().calc.fxRates);
        resBtn.textContent = freshEv.ok ? freshEv.display : '---';
        resBtn.classList.toggle('is-err', !freshEv.ok);
        refreshDerivedSummaries(stateBus.getState());
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addNewLine();
        }
      });

      const resBtn = document.createElement('button');
      resBtn.type = 'button';
      resBtn.className = `calc-line-res ${ev.ok ? '' : 'is-err'}`;
      resBtn.textContent = ev.ok ? ev.display : '---';
      resBtn.title = 'Tocar para insertar este resultado en la línea activa';
      resBtn.addEventListener('click', () => {
        const curEv = evaluateCalcLine(input.value, stateBus.getState().calc.fxRates);
        if (!curEv.ok) return;
        const numStr = formatNumber(curEv.value);
        insertIntoActiveLine(numStr);
        tactileAudio.tapTick();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'calc-line-del';
      delBtn.textContent = '×';
      delBtn.title = 'Borrar línea';
      delBtn.addEventListener('click', () => {
        stateBus.update((st) => {
          if (st.calc.lines.length <= 1) {
            st.calc.lines[0].text = '';
            return;
          }
          st.calc.lines = st.calc.lines.filter((l) => l.id !== line.id);
          if (!st.calc.lines.some((l) => l.id === st.calc.activeLineId)) {
            st.calc.activeLineId = st.calc.lines[st.calc.lines.length - 1].id;
          }
        });
        tactileAudio.tapTick();
      });

      row.append(idxSpan, input, resBtn, delBtn);
      tapeEl.appendChild(row);

      if (activeFocusId === line.id) {
        input.focus();
        if (selStart !== null) {
          input.setSelectionRange(selStart, selStart);
        }
      }
    });
  }

  function addNewLine(initialText = '') {
    const newId = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    stateBus.update((st) => {
      st.calc.lines.push({ id: newId, text: initialText });
      st.calc.activeLineId = newId;
    });
    const newInp = tapeEl.querySelector(`input[data-line-id="${newId}"]`);
    if (newInp) newInp.focus();
    tapeEl.scrollTop = tapeEl.scrollHeight;
  }

  function insertIntoActiveLine(snippet) {
    stateBus.update((st) => {
      let line = st.calc.lines.find((l) => l.id === st.calc.activeLineId);
      if (!line) {
        line = st.calc.lines[st.calc.lines.length - 1];
        st.calc.activeLineId = line.id;
      }
      const needsSpace =
        line.text.length > 0 &&
        !/[\s+\-*/(]$/.test(line.text) &&
        !/^[\s+\-*/)%.,]/.test(snippet);
      line.text = `${line.text}${needsSpace ? ' + ' : ''}${snippet}`;
    });
  }

  function renderAll(state) {
    const kpVisible = state.calc.keypadVisible !== false;
    keypadEl.classList.toggle('is-hidden', !kpVisible);
    actionStrip.classList.toggle('no-keypad', !kpVisible);
    tapeEl.classList.toggle('no-keypad', !kpVisible);
    toggleKeypadBtn.textContent = kpVisible ? 'OCULTAR TEC.' : 'TECLADO';
    fxDrawer.classList.toggle('is-open', showFx);
    if (showFx) renderFxGrid(state.calc.fxRates);

    renderTape(state);
    refreshDerivedSummaries(state);
  }

  // Controles barra reparto
  splitRange.addEventListener('input', () => {
    stateBus.updateSlice('calc', { splitCount: Number(splitRange.value) });
  });

  container.querySelector('#calc-split-minus').addEventListener('click', () => {
    const cur = stateBus.getState().calc.splitCount;
    stateBus.updateSlice('calc', { splitCount: Math.max(2, cur - 1) });
    tactileAudio.tapTick();
  });

  container.querySelector('#calc-split-plus').addEventListener('click', () => {
    const cur = stateBus.getState().calc.splitCount;
    stateBus.updateSlice('calc', { splitCount: Math.min(12, cur + 1) });
    tactileAudio.tapTick();
  });

  container.querySelector('#calc-split-rivet').addEventListener('click', () => {
    const st = stateBus.getState();
    const valid = getLatestValidEval(st);
    if (!valid) return;
    const share = Math.round((valid.value / st.calc.splitCount) * 100) / 100;
    stateBus.setRivet({
      value: formatNumber(share),
      numeric: share,
      label: `1/${st.calc.splitCount}`,
      sourceBlade: '01',
    });
  });

  container.querySelector('#calc-split-copy').addEventListener('click', async () => {
    const st = stateBus.getState();
    const valid = getLatestValidEval(st);
    if (!valid) return;
    const share = Math.round((valid.value / st.calc.splitCount) * 100) / 100;
    const txt = `Total: ${valid.display} / ${st.calc.splitCount} pers = ${formatNumber(share)} por persona`;
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      // Fallback silencioso
    }
    stateBus.emit('toast', 'DESGLOSE COPIADO');
    tactileAudio.tapTick();
  });

  container.querySelector('#calc-fx-toggle').addEventListener('click', () => {
    showFx = !showFx;
    renderAll(stateBus.getState());
    tactileAudio.tapTick();
  });

  container.querySelector('#calc-fx-reset').addEventListener('click', () => {
    stateBus.updateSlice('calc', { fxRates: { ...DEFAULT_FX_RATES } });
    tactileAudio.tapTick();
  });

  container.querySelector('#calc-add-line').addEventListener('click', () => {
    addNewLine('');
    tactileAudio.tapTick();
  });

  container.querySelector('#calc-send-rivet').addEventListener('click', () => {
    const st = stateBus.getState();
    const active = st.calc.lines.find((l) => l.id === st.calc.activeLineId);
    const activeEval = active ? evaluateCalcLine(active.text, st.calc.fxRates) : null;
    const target = activeEval?.ok ? activeEval : getLatestValidEval(st);
    if (!target) {
      stateBus.emit('toast', 'SIN VALOR VÁLIDO');
      return;
    }
    stateBus.setRivet({
      value: formatNumber(target.value),
      numeric: target.value,
      label: target.unit || 'CALC',
      sourceBlade: '01',
    });
  });

  toggleKeypadBtn.addEventListener('click', () => {
    const cur = stateBus.getState().calc.keypadVisible !== false;
    stateBus.updateSlice('calc', { keypadVisible: !cur });
    tactileAudio.tapTick();
  });

  // Teclado numérico en pantalla
  keypadEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-key]');
    if (!btn) return;
    const key = btn.dataset.key;
    tactileAudio.tapTick();

    if (key === 'ENTER') {
      addNewLine('');
      return;
    }

    stateBus.update((st) => {
      let line = st.calc.lines.find((l) => l.id === st.calc.activeLineId);
      if (!line) {
        line = st.calc.lines[st.calc.lines.length - 1];
        st.calc.activeLineId = line.id;
      }
      if (key === 'C') {
        line.text = '';
      } else if (key === 'DEL') {
        line.text = line.text.slice(0, -1);
      } else if (key === '()') {
        const opens = (line.text.match(/\(/g) || []).length;
        const closes = (line.text.match(/\)/g) || []).length;
        line.text += opens > closes ? ')' : '(';
      } else {
        line.text += key;
      }
    });
  });

  // Inyección del Remache Conductor en 01 CÁLCULO
  stateBus.registerInjector('01', (rivet) => {
    const token = rivet.numeric !== null ? formatNumber(rivet.numeric) : rivet.value;
    insertIntoActiveLine(token);
  });

  stateBus.subscribe(renderAll);
  renderAll(stateBus.getState());
}
