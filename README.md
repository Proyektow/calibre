# CALIBRE

**CALIBRE** es una Progressive Web App (PWA) mobile-first, 100% *local-first* y *offline*, diseñada bajo principios de diseño industrial suizo de los años 60 (Pantone, Braun e instrumentos de precisión). Reemplaza 6 utilidades cotidianas mediante una interfaz articulada desde un **Remache de Latón** en la esquina inferior derecha.

---

## Mecánica del Abanico y el Remache Conductor

### 1. El Abanico Táctil (`src/ui/fanDeck.js`)
- Pivote fijo inferior derecho de **64 px** (`#rivet-btn`) accesible con el pulgar.
- Toque simple o gesto de mantener-y-arrastrar despliega las **6 láminas Pantone** en arco radial con física de resorte y respuesta sonora/háptica procedural.
- Atajos rápidos en escritorio: teclas `1` a `6` para cambio directo de lámina y `Tab` / `Escape` para abrir o cerrar el abanico.
- Respaldo portátil en el chasis: `EXPORTAR COPIA` (JSON), `IMPORTAR` y `REINICIAR DATOS` (con confirmación en dos toques).

### 2. El Remache Conductor (`src/core/stateBus.js`)
Cualquier resultado clave de una lámina se puede cargar en el Remache mediante el botón `→ REMACHE` (`→`). Al cambiar de lámina aparece una lengüeta de inyección contextual:
- **En `01 CÁLCULO`**: inserta el valor en la línea activa de la cinta.
- **En `02 CAJA`**: precarga el importe en el formulario listo para `SELLAR GASTO`.
- **En `03 RELÉ`**: interpreta el número como minutos y prepara un temporizador al instante.
- **En `04 NOTA`**: añade el valor como nueva tarea o clip fijo.
- **En `05 SENSOR`**: ajusta el cursor de la regla milimetrada al valor numérico cargado.
- **En `06 SEÑAL`**: genera al instante el código QR offline del valor o texto cargado.

---

## Las 6 Láminas Funcionales

1. **`01 CÁLCULO` — Cinta Matemática Viva (`src/blades/calcBlade.js`)**: cinta continua editable con evaluador seguro sin `eval()` (`src/core/calcParser.js`), aritmética con texto explicativo (`cena 84,50 + vino 18`), porcentajes (`15% de 240`, `80 - 20%`, `100 + 21%`), conversiones de longitud/peso/volumen/temperatura/divisas con tasas locales editables, reparto entre 2 y 12 personas y teclado numérico plegable.
2. **`02 CAJA` — Caja de Bolsillo (`src/blades/ledgerBlade.js`)**: medidor analógico de presupuesto diario libre, sellado en menos de 3 segundos con 5 categorías fijas, recibo diario interactivo, gráfico SVG de 7 días y copia en texto o CSV.
3. **`03 RELÉ` — Multi-temporizadores Vernier y Cronómetro (`src/blades/relayBlade.js`)**: hasta 4 temporizadores simultáneos con regla deslizante Vernier arrastrable, persistencia real basada en `Date.now()`, aviso acústico bicorde y cronómetro a la centésima con parciales (`LAP`).
4. **`04 NOTA` — Lista Rápida y Clips Fijos (`src/blades/notesBlade.js`)**: lista exprés con tachado sólido en tinta y módulo de clips permanentes copiables en 1 toque.
5. **`05 SENSOR` — Placa Técnica de 4 Instrumentos (`src/blades/sensorBlade.js`)**:
   - **Nivel 2D**: mira circular con giroscopio (`DeviceOrientationEvent`) y simulación táctil.
   - **Sonómetro (dB)**: medidor RMS en vivo vía `AnalyserNode` con aguja analógica en Canvas y lectura `PEAK`.
   - **Regla Real (mm/cm)**: regla milimetrada calibrable frente a tarjeta bancaria estándar (`85.6 mm`) persistida en IndexedDB.
   - **Luz + Tap-BPM**: panel de luz blanca/cálida regulable y medidor rítmico de tempo.
6. **`06 SEÑAL` — QR Offline y Árbitro (`src/blades/signalBlade.js`)**: generación de QR en Canvas 100% offline mediante `qrcode` (modo texto/URL y formato Wi-Fi estándar, hasta 4 favoritos locales) + Árbitro con selector multitáctil, ruleta y moneda.

---

## Arquitectura Offline y Desarrollo

- **Stack**: Vite + Vanilla JavaScript (ES6+) + `qrcode` (única dependencia de runtime).
- **Audio Procedural (`src/audio/tactileAudio.js`)**: síntesis Web Audio API sin archivos externos + `navigator.vibrate`.
- **Persistencia Dual**: espejo rápido en `localStorage` + almacenamiento en IndexedDB (`calibre_db`) + Service Worker (`public/sw.js`).

```bash
npm install
npm run dev
npm run build
```
