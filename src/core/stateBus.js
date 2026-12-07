import { DEFAULT_FX_RATES } from './calcParser.js';
import { tactileAudio } from '../audio/tactileAudio.js';

const LS_KEY = 'calibre_state_v1';
const IDB_NAME = 'calibre_db';
const IDB_STORE = 'kv';
const IDB_KEY = 'app_state';

export function todayKey(offsetDays = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSeedState() {
  const today = todayKey(0);
  const yesterday = todayKey(-1);
  const twoDaysAgo = todayKey(-2);

  return {
    version: 1,
    activeBlade: '01',
    audioEnabled: true,
    rivet: null,
    calc: {
      lines: [
        { id: 'c1', text: 'cena 84,50 + vino 18' },
        { id: 'c2', text: '12 km a mi' },
      ],
      activeLineId: 'c1',
      splitCount: 4,
      keypadVisible: true,
      fxRates: { ...DEFAULT_FX_RATES },
    },
    ledger: {
      dailyBudget: 25,
      currency: 'EUR',
      entries: [
        {
          id: 'e1',
          amount: 3.4,
          category: 'CAFÉ',
          note: 'Cortado + tostada',
          date: today,
          createdAt: Date.now() - 3600000,
        },
        {
          id: 'e2',
          amount: 14.8,
          category: 'SÚPER',
          note: 'Fruta y pan',
          date: today,
          createdAt: Date.now() - 1800000,
        },
        {
          id: 'e3',
          amount: 19.5,
          category: 'OCIO',
          note: 'Cine matinal',
          date: yesterday,
          createdAt: Date.now() - 86400000,
        },
        {
          id: 'e4',
          amount: 11.2,
          category: 'TRANSPORTE',
          note: 'Abono metro',
          date: twoDaysAgo,
          createdAt: Date.now() - 172800000,
        },
      ],
    },
    relay: {
      mode: 'timers',
      timers: [
        { id: 't1', label: 'CAFÉ', durationMs: 4 * 60000, remainingMs: 4 * 60000, running: false, endAt: null },
        { id: 't2', label: 'DESCANSO', durationMs: 15 * 60000, remainingMs: 15 * 60000, running: false, endAt: null },
        { id: 't3', label: 'PASTA', durationMs: 9 * 60000, remainingMs: 9 * 60000, running: false, endAt: null },
        { id: 't4', label: 'LAVADORA', durationMs: 45 * 60000, remainingMs: 45 * 60000, running: false, endAt: null },
      ],
      stopwatch: {
        running: false,
        startedAt: null,
        elapsedBeforeMs: 0,
        laps: [],
      },
    },
    notes: {
      tab: 'list',
      items: [
        { id: 'n1', text: 'Comprar café en grano', done: false },
        { id: 'n2', text: 'Medir hueco estantería (mm)', done: false },
        { id: 'n3', text: 'Enviar factura mensual', done: true },
      ],
      clips: [
        { id: 'k1', title: 'WI-FI CASA', content: 'WIFI:T:WPA;S:Estudio-64;P:Suiza1964;;' },
        { id: 'k2', title: 'CORREO', content: 'estudio@calibre-taller.local' },
      ],
    },
    sensor: {
      mode: 'level',
      rulerPxPerMm: 3.78,
      rulerCursorMm: 42,
      lightWarm: false,
      lightIntensity: 85,
    },
    signal: {
      tab: 'qr',
      qrMode: 'text',
      qrText: 'https://proyektow.github.io/calibre/',
      wifi: { ssid: 'Estudio-64', password: 'Suiza1964', security: 'WPA' },
      savedQrs: [
        {
          id: 'q1',
          label: 'CALIBRE URL',
          kind: 'text',
          payload: 'https://proyektow.github.io/calibre/',
        },
        {
          id: 'q2',
          label: 'WI-FI ESTUDIO',
          kind: 'wifi',
          payload: 'WIFI:T:WPA;S:Estudio-64;P:Suiza1964;;',
        },
      ],
      arbiterMode: 'touch',
      wheelOptions: ['PIZZA', 'RAMEN', 'TACOS', 'ENSALADA'],
    },
  };
}

function deepMergeSeed(loaded) {
  const seed = createSeedState();
  if (!loaded || typeof loaded !== 'object') return seed;
  return {
    ...seed,
    ...loaded,
    calc: { ...seed.calc, ...(loaded.calc || {}) },
    ledger: { ...seed.ledger, ...(loaded.ledger || {}) },
    relay: {
      ...seed.relay,
      ...(loaded.relay || {}),
      stopwatch: { ...seed.relay.stopwatch, ...(loaded.relay?.stopwatch || {}) },
    },
    notes: { ...seed.notes, ...(loaded.notes || {}) },
    sensor: { ...seed.sensor, ...(loaded.sensor || {}) },
    signal: {
      ...seed.signal,
      ...(loaded.signal || {}),
      wifi: { ...seed.signal.wifi, ...(loaded.signal?.wifi || {}) },
    },
  };
}

function openIDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  try {
    const db = await openIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet(key, value) {
  try {
    const db = await openIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback silencioso a localStorage
  }
}

class StateBus {
  constructor() {
    this.state = createSeedState();
    this.listeners = new Set();
    this.events = new Map();
    this.injectors = new Map();
    this._saveTimer = null;
    this._hydratedFromLS = false;
  }

  loadSync() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        this.state = deepMergeSeed(JSON.parse(raw));
        this._hydratedFromLS = true;
      } else {
        this.state = createSeedState();
        this._persistLocal();
      }
    } catch {
      this.state = createSeedState();
    }
    tactileAudio.setEnabled(this.state.audioEnabled);
    return this.state;
  }

  async hydrateAsync() {
    const fromIdb = await idbGet(IDB_KEY);
    if (fromIdb && !this._hydratedFromLS) {
      this.state = deepMergeSeed(fromIdb);
      tactileAudio.setEnabled(this.state.audioEnabled);
      this._persistLocal();
      this._notify();
    } else if (!fromIdb) {
      await idbSet(IDB_KEY, this.state);
    }
  }

  getState() {
    return this.state;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  on(eventName, fn) {
    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }
    this.events.get(eventName).add(fn);
    return () => this.events.get(eventName).delete(fn);
  }

  emit(eventName, detail) {
    const set = this.events.get(eventName);
    if (!set) return;
    for (const fn of set) fn(detail);
  }

  registerInjector(bladeId, fn) {
    this.injectors.set(bladeId, fn);
  }

  _persistLocal() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(this.state));
    } catch {
      // Ignorar cuota llena
    }
  }

  _schedulePersist() {
    this._persistLocal();
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      idbSet(IDB_KEY, this.state);
    }, 180);
  }

  _notify() {
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  update(mutator, { silent = false } = {}) {
    mutator(this.state);
    this._schedulePersist();
    if (!silent) {
      this._notify();
    }
  }

  updateSlice(sliceKey, patch, options) {
    this.update((st) => {
      st[sliceKey] = { ...st[sliceKey], ...patch };
    }, options);
  }

  setActiveBlade(bladeId) {
    if (this.state.activeBlade === bladeId) return;
    this.update((st) => {
      st.activeBlade = bladeId;
    });
    this.emit('blade:changed', bladeId);
  }

  setAudioEnabled(enabled) {
    const val = Boolean(enabled);
    tactileAudio.setEnabled(val);
    this.update((st) => {
      st.audioEnabled = val;
    });
  }

  setRivet({ value, numeric = null, label = '', sourceBlade = '01' }) {
    const cleanVal = String(value ?? '').trim();
    if (!cleanVal) return;
    const parsedNum =
      numeric !== null && Number.isFinite(Number(numeric))
        ? Number(numeric)
        : /^-?\d+(\.\d+)?$/.test(cleanVal.replace(',', '.'))
          ? Number(cleanVal.replace(',', '.'))
          : null;

    this.update((st) => {
      st.rivet = {
        value: cleanVal,
        numeric: parsedNum,
        label: label || sourceBlade,
        sourceBlade,
        timestamp: Date.now(),
      };
    });
    tactileAudio.rivetLoad();
    this.emit('toast', `REMACHE CARGADO: ${cleanVal}`);
  }

  clearRivet() {
    this.update((st) => {
      st.rivet = null;
    });
  }

  injectRivetIntoActiveBlade() {
    const { rivet, activeBlade } = this.state;
    if (!rivet) return false;
    const handler = this.injectors.get(activeBlade);
    if (!handler) return false;
    const ok = handler(rivet);
    if (ok !== false) {
      tactileAudio.rivetLoad();
      this.emit('toast', `INYECTADO EN ${activeBlade}: ${rivet.value}`);
    }
    return ok;
  }

  exportBackupJson() {
    return JSON.stringify(this.state, null, 2);
  }

  importBackupJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    this.state = deepMergeSeed(parsed);
    tactileAudio.setEnabled(this.state.audioEnabled);
    this._persistLocal();
    idbSet(IDB_KEY, this.state);
    this._notify();
    this.emit('toast', 'COPIA RESTAURADA');
  }

  resetAllData() {
    this.state = createSeedState();
    tactileAudio.setEnabled(this.state.audioEnabled);
    this._persistLocal();
    idbSet(IDB_KEY, this.state);
    this._notify();
    this.emit('toast', 'DATOS REINICIADOS');
  }
}

export const stateBus = new StateBus();
