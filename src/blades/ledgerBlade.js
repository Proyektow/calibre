import { stateBus, todayKey } from '../core/stateBus.js';
import { formatNumber } from '../core/calcParser.js';
import { tactileAudio } from '../audio/tactileAudio.js';

const CATEGORIES = ['CAFÉ', 'SÚPER', 'TRANSPORTE', 'OCIO', 'VARIOS'];

function shortDayLabel(offset) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const days = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SÁ'];
  return days[d.getDay()];
}

export function mountLedgerBlade(container) {
  container.innerHTML = `
    <div class="blade-scroll">
      <div class="ledger-gauge-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <span class="micro-label">PRESUPUESTO DIARIO LIBRE</span>
            <div style="font-size:20px; font-weight:800; color:var(--b2-tab);" id="ledger-free-readout">0.00 €</div>
          </div>
          <div style="display:flex; align-items:center; gap:5px;">
            <button type="button" class="btn-tech btn-tech-sm" id="ledger-budget-btn">25 €/DÍA</button>
            <button type="button" class="btn-tech btn-tech-sm btn-tech-brass" id="ledger-today-rivet">→ REMACHE</button>
          </div>
        </div>

        <div class="ledger-gauge-track">
          <div class="ledger-gauge-fill" id="ledger-gauge-fill" style="width:0%"></div>
        </div>

        <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:700;">
          <span>HOY: <strong id="ledger-today-total">0.00 €</strong></span>
          <span>SEMANA 7D: <strong id="ledger-week-total">0.00 €</strong></span>
        </div>

        <div id="ledger-budget-editor" style="display:none; margin-top:8px; gap:6px; align-items:center;">
          <input type="number" step="1" min="1" class="tech-input" id="ledger-budget-input" style="max-width:110px;" />
          <button type="button" class="btn-tech btn-tech-sm" id="ledger-budget-save">FIJAR DIARIO</button>
        </div>
      </div>

      <form class="tech-card" id="ledger-form" style="margin-bottom:10px;">
        <div style="display:grid; grid-template-columns: 115px 1fr; gap:6px;">
          <input
            type="text"
            inputmode="decimal"
            class="tech-input"
            id="ledger-amount"
            placeholder="0.00"
            aria-label="Importe del gasto"
          />
          <input
            type="text"
            class="tech-input"
            id="ledger-note"
            placeholder="Concepto breve (opcional)"
            aria-label="Nota del gasto"
          />
        </div>

        <div class="ledger-cats" id="ledger-cats">
          ${CATEGORIES.map(
            (cat, i) => `
              <button type="button" class="ledger-cat-btn ${i === 0 ? 'is-selected' : ''}" data-cat="${cat}">${cat}</button>
            `
          ).join('')}
        </div>

        <button
          type="submit"
          class="btn-tech"
          id="ledger-stamp-btn"
          style="width:100%; background:var(--b2-tab); color:#FAF9F6; padding:9px 10px;"
        >
          SELLAR GASTO
        </button>
      </form>

      <div class="tech-card" style="margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span class="micro-label">ÚLTIMOS 7 DÍAS</span>
          <div style="display:flex; gap:5px;">
            <button type="button" class="btn-tech btn-tech-sm" id="ledger-copy-summary">COPIAR RESUMEN</button>
            <button type="button" class="btn-tech btn-tech-sm" id="ledger-copy-csv">CSV</button>
          </div>
        </div>
        <div id="ledger-chart-box"></div>
      </div>

      <div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="micro-label">RECIBO DE HOY</span>
          <span class="micro-label" id="ledger-today-count">0 MOVIMIENTOS</span>
        </div>
        <div class="ledger-ticket-list" id="ledger-ticket-list"></div>
      </div>
    </div>
  `;

  const freeReadout = container.querySelector('#ledger-free-readout');
  const budgetBtn = container.querySelector('#ledger-budget-btn');
  const budgetEditor = container.querySelector('#ledger-budget-editor');
  const budgetInput = container.querySelector('#ledger-budget-input');
  const budgetSave = container.querySelector('#ledger-budget-save');
  const gaugeFill = container.querySelector('#ledger-gauge-fill');
  const todayTotalEl = container.querySelector('#ledger-today-total');
  const weekTotalEl = container.querySelector('#ledger-week-total');
  const amountInput = container.querySelector('#ledger-amount');
  const noteInput = container.querySelector('#ledger-note');
  const stampBtn = container.querySelector('#ledger-stamp-btn');
  const form = container.querySelector('#ledger-form');
  const catsWrap = container.querySelector('#ledger-cats');
  const chartBox = container.querySelector('#ledger-chart-box');
  const ticketList = container.querySelector('#ledger-ticket-list');
  const todayCountEl = container.querySelector('#ledger-today-count');

  let selectedCat = CATEGORIES[0];
  let showBudgetEdit = false;

  catsWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    selectedCat = btn.dataset.cat;
    catsWrap.querySelectorAll('.ledger-cat-btn').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.cat === selectedCat);
    });
    tactileAudio.tapTick();
  });

  budgetBtn.addEventListener('click', () => {
    showBudgetEdit = !showBudgetEdit;
    budgetEditor.style.display = showBudgetEdit ? 'flex' : 'none';
    if (showBudgetEdit) {
      budgetInput.value = String(stateBus.getState().ledger.dailyBudget);
      budgetInput.focus();
    }
    tactileAudio.tapTick();
  });

  budgetSave.addEventListener('click', () => {
    const val = parseFloat(budgetInput.value);
    if (Number.isFinite(val) && val > 0) {
      stateBus.updateSlice('ledger', { dailyBudget: val });
      showBudgetEdit = false;
      budgetEditor.style.display = 'none';
      tactileAudio.tapTick();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawAmt = amountInput.value.trim().replace(',', '.');
    const num = parseFloat(rawAmt);
    if (!Number.isFinite(num) || num <= 0) {
      stateBus.emit('toast', 'INTRODUCE UN IMPORTE VÁLIDO');
      amountInput.focus();
      return;
    }

    const note = noteInput.value.trim() || selectedCat;
    const entry = {
      id: `e_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      amount: Math.round(num * 100) / 100,
      category: selectedCat,
      note,
      date: todayKey(0),
      createdAt: Date.now(),
    };

    stateBus.update((st) => {
      st.ledger.entries.unshift(entry);
    });

    amountInput.value = '';
    noteInput.value = '';
    tactileAudio.receiptStamp();
    stampBtn.classList.remove('ledger-stamp-anim');
    void stampBtn.offsetWidth;
    stampBtn.classList.add('ledger-stamp-anim');
    stateBus.emit('toast', `SELLADO ${entry.amount.toFixed(2)} €`);
  });

  container.querySelector('#ledger-today-rivet').addEventListener('click', () => {
    const tKey = todayKey(0);
    const total = stateBus
      .getState()
      .ledger.entries.filter((e) => e.date === tKey)
      .reduce((acc, e) => acc + Number(e.amount || 0), 0);
    stateBus.setRivet({
      value: total.toFixed(2),
      numeric: Math.round(total * 100) / 100,
      label: 'HOY €',
      sourceBlade: '02',
    });
  });

  container.querySelector('#ledger-copy-summary').addEventListener('click', async () => {
    const st = stateBus.getState();
    const tKey = todayKey(0);
    const rows = st.ledger.entries.filter((e) => e.date === tKey);
    const total = rows.reduce((a, b) => a + b.amount, 0);
    const text = [
      `CALIBRE CAJA — ${tKey}`,
      `Presupuesto diario: ${st.ledger.dailyBudget.toFixed(2)} EUR`,
      ...rows.map((r) => `- [${r.category}] ${r.note}: ${r.amount.toFixed(2)} EUR`),
      `TOTAL HOY: ${total.toFixed(2)} EUR`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    stateBus.emit('toast', 'RESUMEN COPIADO');
    tactileAudio.tapTick();
  });

  container.querySelector('#ledger-copy-csv').addEventListener('click', async () => {
    const rows = stateBus.getState().ledger.entries;
    const csv = ['fecha,categoria,nota,importe', ...rows.map((r) => `${r.date},"${r.category}","${r.note.replace(/"/g, '""')}",${r.amount.toFixed(2)}`)].join('\n');
    try {
      await navigator.clipboard.writeText(csv);
    } catch {
      // ignore
    }
    stateBus.emit('toast', 'CSV COPIADO');
    tactileAudio.tapTick();
  });

  function renderChart(state) {
    const days = [];
    for (let offset = -6; offset <= 0; offset++) {
      const k = todayKey(offset);
      const sum = state.ledger.entries
        .filter((e) => e.date === k)
        .reduce((acc, e) => acc + Number(e.amount || 0), 0);
      days.push({ key: k, label: shortDayLabel(offset), sum });
    }
    const maxVal = Math.max(state.ledger.dailyBudget * 1.15, ...days.map((d) => d.sum), 10);
    const w = 310;
    const h = 76;
    const padB = 16;
    const plotH = h - padB - 6;
    const budgetY = 6 + plotH * (1 - state.ledger.dailyBudget / maxVal);
    const barW = 28;
    const gap = (w - days.length * barW) / (days.length + 1);

    const barsSvg = days
      .map((d, idx) => {
        const x = gap + idx * (barW + gap);
        const barH = Math.max(2, (d.sum / maxVal) * plotH);
        const y = 6 + plotH - barH;
        const fill = d.sum > state.ledger.dailyBudget ? '#B8293D' : idx === 6 ? '#1B6B50' : '#121417';
        return `
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" fill="${fill}" stroke="#121417" stroke-width="1" />
          <text x="${(x + barW / 2).toFixed(1)}" y="${h - 3}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" fill="#121417">${d.label}</text>
        `;
      })
      .join('');

    chartBox.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:76px; display:block;">
        <line x1="0" y1="${budgetY.toFixed(1)}" x2="${w}" y2="${budgetY.toFixed(1)}" stroke="#121417" stroke-width="1" stroke-dasharray="4 3" />
        ${barsSvg}
      </svg>
    `;
  }

  function render(state) {
    const tKey = todayKey(0);
    const weekKeys = new Set([-6, -5, -4, -3, -2, -1, 0].map((d) => todayKey(d)));
    const todayEntries = state.ledger.entries.filter((e) => e.date === tKey);
    const todayTotal = todayEntries.reduce((acc, e) => acc + Number(e.amount || 0), 0);
    const weekTotal = state.ledger.entries
      .filter((e) => weekKeys.has(e.date))
      .reduce((acc, e) => acc + Number(e.amount || 0), 0);

    const free = state.ledger.dailyBudget - todayTotal;
    freeReadout.textContent = `${free >= 0 ? '' : 'EXCESO '}${formatNumber(Math.round(Math.abs(free) * 100) / 100)} €`;
    freeReadout.style.color = free >= 0 ? 'var(--b2-tab)' : 'var(--b6-tab)';
    budgetBtn.textContent = `${formatNumber(state.ledger.dailyBudget)} €/DÍA`;

    const pct = Math.min(100, Math.round((todayTotal / Math.max(1, state.ledger.dailyBudget)) * 100));
    gaugeFill.style.width = `${pct}%`;
    gaugeFill.classList.toggle('is-over', todayTotal > state.ledger.dailyBudget);

    todayTotalEl.textContent = `${todayTotal.toFixed(2)} €`;
    weekTotalEl.textContent = `${weekTotal.toFixed(2)} €`;
    todayCountEl.textContent = `${todayEntries.length} MOVIMIENTOS`;

    renderChart(state);

    ticketList.innerHTML = '';
    if (todayEntries.length === 0) {
      ticketList.innerHTML = `<div class="tech-card" style="text-align:center; color:var(--ink-muted);">SIN GASTOS SELLADOS HOY</div>`;
      return;
    }

    todayEntries.forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'ledger-row';

      const cat = document.createElement('span');
      cat.className = 'ledger-cat-tag';
      cat.textContent = entry.category;

      const note = document.createElement('span');
      note.style.overflow = 'hidden';
      note.style.textOverflow = 'ellipsis';
      note.style.whiteSpace = 'nowrap';
      note.textContent = entry.note;

      const amt = document.createElement('strong');
      amt.textContent = `${Number(entry.amount).toFixed(2)} €`;

      const toRivet = document.createElement('button');
      toRivet.type = 'button';
      toRivet.className = 'btn-tech btn-tech-sm btn-tech-brass';
      toRivet.textContent = '→';
      toRivet.title = 'Enviar importe al Remache';
      toRivet.addEventListener('click', () => {
        stateBus.setRivet({
          value: Number(entry.amount).toFixed(2),
          numeric: Number(entry.amount),
          label: entry.category,
          sourceBlade: '02',
        });
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-tech btn-tech-sm';
      del.textContent = '×';
      del.title = 'Borrar gasto';
      del.addEventListener('click', () => {
        stateBus.update((st) => {
          st.ledger.entries = st.ledger.entries.filter((e) => e.id !== entry.id);
        });
        tactileAudio.tapTick();
      });

      row.append(cat, note, amt, toRivet, del);
      ticketList.appendChild(row);
    });
  }

  // Inyección del Remache Conductor en 02 CAJA
  stateBus.registerInjector('02', (rivet) => {
    if (rivet.numeric !== null) {
      amountInput.value = (Math.round(rivet.numeric * 100) / 100).toFixed(2);
      if (rivet.label && !noteInput.value) {
        noteInput.value = `Desde ${rivet.sourceBlade} (${rivet.label})`;
      }
      amountInput.focus();
    } else {
      noteInput.value = rivet.value;
      noteInput.focus();
    }
  });

  stateBus.subscribe(render);
  render(stateBus.getState());
}
