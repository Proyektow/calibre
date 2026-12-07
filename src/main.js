import './styles/tokens.css';
import './styles/base.css';
import './styles/fan.css';
import './styles/blades.css';

import { stateBus } from './core/stateBus.js';
import { mountShell } from './ui/fanDeck.js';
import { mountCalcBlade } from './blades/calcBlade.js';
import { mountLedgerBlade } from './blades/ledgerBlade.js';
import { mountRelayBlade } from './blades/relayBlade.js';
import { mountNotesBlade } from './blades/notesBlade.js';
import { mountSensorBlade } from './blades/sensorBlade.js';
import { mountSignalBlade } from './blades/signalBlade.js';

function boot() {
  stateBus.loadSync();
  stateBus.hydrateAsync();

  const root = document.getElementById('app');
  if (!root) return;

  mountShell(root);

  mountCalcBlade(root.querySelector('#blade-view-01'));
  mountLedgerBlade(root.querySelector('#blade-view-02'));
  mountRelayBlade(root.querySelector('#blade-view-03'));
  mountNotesBlade(root.querySelector('#blade-view-04'));
  mountSensorBlade(root.querySelector('#blade-view-05'));
  mountSignalBlade(root.querySelector('#blade-view-06'));

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

boot();
