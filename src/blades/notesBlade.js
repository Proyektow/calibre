import { stateBus } from '../core/stateBus.js';
import { tactileAudio } from '../audio/tactileAudio.js';

export function mountNotesBlade(container) {
  container.innerHTML = `
    <div style="padding:10px 14px 6px 14px; border-bottom:var(--border); flex-shrink:0;">
      <div class="switch-seg" id="notes-tab-switch">
        <button type="button" data-tab="list" class="is-selected">LISTA RÁPIDA</button>
        <button type="button" data-tab="clips">CLIPS FIJOS</button>
      </div>
    </div>

    <div class="blade-scroll">
      <div id="notes-list-panel">
        <form id="notes-add-form" style="display:flex; gap:6px; margin-bottom:10px;">
          <input type="text" class="tech-input" id="notes-add-input" placeholder="Anotar recado o compra..." aria-label="Nueva tarea" />
          <button type="submit" class="btn-tech" style="background:var(--b4-tab); color:#121417; flex-shrink:0;">+ AÑADIR</button>
        </form>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span class="micro-label" id="notes-count-label">0 PENDIENTES</span>
          <button type="button" class="btn-tech btn-tech-sm" id="notes-clear-done">LIMPIAR TACHADOS</button>
        </div>
        <div id="notes-items-wrap"></div>
      </div>

      <div id="notes-clips-panel" style="display:none;">
        <form id="clips-add-form" class="tech-card" style="margin-bottom:10px;">
          <span class="micro-label" style="display:block; margin-bottom:6px;">NUEVO CLIP DE COPIA EN 1 TOQUE</span>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <input type="text" class="tech-input" id="clip-title-input" placeholder="Título (ej. IBAN, DIRECCIÓN)" aria-label="Título del clip" />
            <input type="text" class="tech-input" id="clip-content-input" placeholder="Texto fijo para copiar en 1 toque" aria-label="Contenido del clip" />
            <button type="submit" class="btn-tech" style="background:var(--b4-tab); color:#121417;">GUARDAR CLIP FIJO</button>
          </div>
        </form>
        <div id="notes-clips-wrap"></div>
      </div>
    </div>
  `;

  const tabSwitch = container.querySelector('#notes-tab-switch');
  const listPanel = container.querySelector('#notes-list-panel');
  const clipsPanel = container.querySelector('#notes-clips-panel');
  const addItemForm = container.querySelector('#notes-add-form');
  const addItemInput = container.querySelector('#notes-add-input');
  const countLabel = container.querySelector('#notes-count-label');
  const clearDoneBtn = container.querySelector('#notes-clear-done');
  const itemsWrap = container.querySelector('#notes-items-wrap');
  const addClipForm = container.querySelector('#clips-add-form');
  const clipTitleInput = container.querySelector('#clip-title-input');
  const clipContentInput = container.querySelector('#clip-content-input');
  const clipsWrap = container.querySelector('#notes-clips-wrap');

  let justCopiedClipId = null;
  let copiedTimer = null;

  tabSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tab]');
    if (!btn) return;
    stateBus.updateSlice('notes', { tab: btn.dataset.tab });
    tactileAudio.tapTick();
  });

  addItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const txt = addItemInput.value.trim();
    if (!txt) return;
    stateBus.update((st) => {
      st.notes.items.unshift({
        id: `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        text: txt,
        done: false,
      });
    });
    addItemInput.value = '';
    tactileAudio.tapTick();
  });

  clearDoneBtn.addEventListener('click', () => {
    stateBus.update((st) => {
      st.notes.items = st.notes.items.filter((i) => !i.done);
    });
    tactileAudio.tapTick();
  });

  addClipForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = clipTitleInput.value.trim().toUpperCase() || 'CLIP';
    const content = clipContentInput.value.trim();
    if (!content) return;
    stateBus.update((st) => {
      st.notes.clips.unshift({
        id: `k_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        title,
        content,
      });
    });
    clipTitleInput.value = '';
    clipContentInput.value = '';
    tactileAudio.bladeLock();
  });

  function renderList(state) {
    const sorted = [
      ...state.notes.items.filter((i) => !i.done),
      ...state.notes.items.filter((i) => i.done),
    ];
    const pendingCount = state.notes.items.filter((i) => !i.done).length;
    countLabel.textContent = `${pendingCount} PENDIENTES`;
    itemsWrap.innerHTML = '';

    if (sorted.length === 0) {
      itemsWrap.innerHTML = `<div class="tech-card" style="text-align:center; color:var(--ink-muted);">HOJA LIMPIA</div>`;
      return;
    }

    sorted.forEach((item) => {
      const row = document.createElement('div');
      row.className = `note-item ${item.done ? 'is-done' : ''}`;

      const check = document.createElement('button');
      check.type = 'button';
      check.className = 'note-check';
      check.textContent = item.done ? 'X' : '';
      check.setAttribute('aria-label', item.done ? 'Desmarcar' : 'Tachar');

      const txt = document.createElement('button');
      txt.type = 'button';
      txt.className = 'note-text';
      txt.style.textAlign = 'left';
      txt.style.fontWeight = '600';
      txt.textContent = item.text;

      const toggleItem = () => {
        stateBus.update((st) => {
          const target = st.notes.items.find((x) => x.id === item.id);
          if (target) target.done = !target.done;
        });
        tactileAudio.tapTick();
      };
      check.addEventListener('click', toggleItem);
      txt.addEventListener('click', toggleItem);

      const rivetBtn = document.createElement('button');
      rivetBtn.type = 'button';
      rivetBtn.className = 'btn-tech btn-tech-sm btn-tech-brass';
      rivetBtn.textContent = '→';
      rivetBtn.title = 'Enviar al Remache';
      rivetBtn.addEventListener('click', () => {
        stateBus.setRivet({
          value: item.text,
          label: 'NOTA',
          sourceBlade: '04',
        });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-tech btn-tech-sm';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        stateBus.update((st) => {
          st.notes.items = st.notes.items.filter((x) => x.id !== item.id);
        });
        tactileAudio.tapTick();
      });

      row.append(check, txt, rivetBtn, delBtn);
      itemsWrap.appendChild(row);
    });
  }

  function renderClips(state) {
    clipsWrap.innerHTML = '';
    if (state.notes.clips.length === 0) {
      clipsWrap.innerHTML = `<div class="tech-card" style="text-align:center; color:var(--ink-muted);">SIN CLIPS FIJOS</div>`;
      return;
    }

    state.notes.clips.forEach((clip) => {
      const card = document.createElement('div');
      card.className = 'clip-card';

      const head = document.createElement('div');
      head.className = 'clip-card-head';
      head.innerHTML = `<span class="clip-title">${clip.title}</span>`;

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.gap = '4px';

      const toRivet = document.createElement('button');
      toRivet.type = 'button';
      toRivet.className = 'btn-tech btn-tech-sm btn-tech-brass';
      toRivet.textContent = '→ REMACHE';
      toRivet.addEventListener('click', () => {
        stateBus.setRivet({
          value: clip.content,
          label: clip.title,
          sourceBlade: '04',
        });
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-tech btn-tech-sm';
      del.textContent = '×';
      del.addEventListener('click', () => {
        stateBus.update((st) => {
          st.notes.clips = st.notes.clips.filter((c) => c.id !== clip.id);
        });
        tactileAudio.tapTick();
      });

      actions.append(toRivet, del);
      head.appendChild(actions);

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      const isCopied = justCopiedClipId === clip.id;
      copyBtn.className = `clip-copy-area ${isCopied ? 'is-copied' : ''}`;
      copyBtn.textContent = isCopied ? `COPIADO: ${clip.content}` : clip.content;
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(clip.content);
        } catch {
          // ignore
        }
        justCopiedClipId = clip.id;
        if (copiedTimer) clearTimeout(copiedTimer);
        copiedTimer = setTimeout(() => {
          justCopiedClipId = null;
          render(stateBus.getState());
        }, 1400);
        render(stateBus.getState());
        tactileAudio.tapTick();
        stateBus.emit('toast', `COPIADO: ${clip.title}`);
      });

      card.append(head, copyBtn);
      clipsWrap.appendChild(card);
    });
  }

  function render(state) {
    tabSwitch.querySelectorAll('button[data-tab]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.tab === state.notes.tab);
    });
    const isList = state.notes.tab === 'list';
    listPanel.style.display = isList ? 'block' : 'none';
    clipsPanel.style.display = isList ? 'none' : 'block';
    if (isList) renderList(state);
    else renderClips(state);
  }

  // Inyección del Remache Conductor en 04 NOTA
  stateBus.registerInjector('04', (rivet) => {
    stateBus.update((st) => {
      if (st.notes.tab === 'clips') {
        st.notes.clips.unshift({
          id: `k_${Date.now().toString(36)}`,
          title: `REMACHE ${rivet.sourceBlade}`,
          content: rivet.value,
        });
      } else {
        st.notes.items.unshift({
          id: `n_${Date.now().toString(36)}`,
          text: rivet.value,
          done: false,
        });
      }
    });
  });

  stateBus.subscribe(render);
  render(stateBus.getState());
}
