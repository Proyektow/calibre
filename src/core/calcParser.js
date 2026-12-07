// Parser matemático y conversor seguro 100% libre de eval() o new Function()

export const DEFAULT_FX_RATES = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.85,
  CHF: 0.94,
  JPY: 162,
  MXN: 21.5,
};

const UNIT_DEFS = {
  // Longitud (base: m)
  mm: { group: 'len', factor: 0.001, label: 'mm' },
  cm: { group: 'len', factor: 0.01, label: 'cm' },
  m: { group: 'len', factor: 1, label: 'm' },
  metro: { group: 'len', factor: 1, label: 'm' },
  metros: { group: 'len', factor: 1, label: 'm' },
  km: { group: 'len', factor: 1000, label: 'km' },
  in: { group: 'len', factor: 0.0254, label: 'in' },
  pulg: { group: 'len', factor: 0.0254, label: 'in' },
  ft: { group: 'len', factor: 0.3048, label: 'ft' },
  yd: { group: 'len', factor: 0.9144, label: 'yd' },
  mi: { group: 'len', factor: 1609.344, label: 'mi' },

  // Peso (base: g)
  mg: { group: 'mass', factor: 0.001, label: 'mg' },
  g: { group: 'mass', factor: 1, label: 'g' },
  gr: { group: 'mass', factor: 1, label: 'g' },
  kg: { group: 'mass', factor: 1000, label: 'kg' },
  oz: { group: 'mass', factor: 28.349523125, label: 'oz' },
  lb: { group: 'mass', factor: 453.59237, label: 'lb' },

  // Volumen (base: ml)
  ml: { group: 'vol', factor: 1, label: 'ml' },
  cl: { group: 'vol', factor: 10, label: 'cl' },
  l: { group: 'vol', factor: 1000, label: 'l' },
  cup: { group: 'vol', factor: 236.588, label: 'cup' },
  floz: { group: 'vol', factor: 29.5735, label: 'floz' },
  gal: { group: 'vol', factor: 3785.41, label: 'gal' },

  // Temperatura
  c: { group: 'temp', label: 'C' },
  f: { group: 'temp', label: 'F' },
  k: { group: 'temp', label: 'K' },

  // Divisas
  eur: { group: 'fx', code: 'EUR', label: 'EUR' },
  usd: { group: 'fx', code: 'USD', label: 'USD' },
  gbp: { group: 'fx', code: 'GBP', label: 'GBP' },
  chf: { group: 'fx', code: 'CHF', label: 'CHF' },
  jpy: { group: 'fx', code: 'JPY', label: 'JPY' },
  mxn: { group: 'fx', code: 'MXN', label: 'MXN' },
};

export function formatNumber(n) {
  if (!Number.isFinite(n)) return 'ERR';
  const rounded = Math.round(n * 1e6) / 1e6;
  if (Math.abs(rounded) < 1e-9) return '0';
  if (Number.isInteger(rounded)) return String(rounded);
  return parseFloat(rounded.toFixed(4)).toString();
}

function normalizeOperators(raw) {
  return String(raw || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/(\d),(\d)/g, '$1.$2')
    .trim();
}

function tokenizeMath(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ('+-*/()%'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let numStr = '';
      let dots = 0;
      while (i < expr.length && (/\d/.test(expr[i]) || expr[i] === '.')) {
        if (expr[i] === '.') dots++;
        numStr += expr[i];
        i++;
      }
      if (dots > 1 || numStr === '.') return null;
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', val });
      continue;
    }
    // Ignorar palabras explicativas mezcladas ("cena 84.50 + vino 18")
    if (/[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ:_@#]/.test(ch)) {
      while (i < expr.length && /[a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ:_@#]/.test(expr[i])) {
        i++;
      }
      continue;
    }
    return null;
  }
  return tokens;
}

function evalTokens(tokens) {
  if (!tokens || tokens.length === 0) return null;
  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];

  function parseExpression() {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
      const op = consume().val;
      // Soporte natural de "80 - 20%" o "100 + 21%"
      const isRightPercent =
        tokens[pos] &&
        tokens[pos].type === 'num' &&
        tokens[pos + 1] &&
        tokens[pos + 1].type === 'op' &&
        tokens[pos + 1].val === '%' &&
        (!tokens[pos + 2] || tokens[pos + 2].val === '+' || tokens[pos + 2].val === '-' || tokens[pos + 2].val === ')');

      if (isRightPercent) {
        const pctVal = consume().val;
        consume(); // '%'
        const delta = left * (pctVal / 100);
        left = op === '+' ? left + delta : left - delta;
      } else {
        const right = parseTerm();
        if (right === null) return null;
        left = op === '+' ? left + right : left - right;
      }
    }
    return left;
  }

  function parseTerm() {
    let left = parseUnary();
    if (left === null) return null;
    while (peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/')) {
      const op = consume().val;
      const right = parseUnary();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  }

  function parseUnary() {
    if (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
      const op = consume().val;
      const val = parseUnary();
      if (val === null) return null;
      return op === '-' ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let val = parsePrimary();
    if (val === null) return null;
    while (peek() && peek().type === 'op' && peek().val === '%') {
      consume();
      val = val / 100;
    }
    return val;
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return tok.val;
    }
    if (tok.type === 'op' && tok.val === '(') {
      consume();
      const inside = parseExpression();
      if (inside === null || !peek() || peek().val !== ')') return null;
      consume();
      return inside;
    }
    return null;
  }

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
}

function evaluatePureMath(expr) {
  const tokens = tokenizeMath(expr);
  return evalTokens(tokens);
}

function convertTemp(value, from, to) {
  let c = value;
  if (from === 'f') c = ((value - 32) * 5) / 9;
  else if (from === 'k') c = value - 273.15;

  if (to === 'c') return c;
  if (to === 'f') return (c * 9) / 5 + 32;
  if (to === 'k') return c + 273.15;
  return null;
}

function convertValue(value, fromKey, toKey, fxRates) {
  const from = UNIT_DEFS[fromKey];
  const to = UNIT_DEFS[toKey];
  if (!from || !to || from.group !== to.group) return null;

  if (from.group === 'temp') {
    return convertTemp(value, fromKey, toKey);
  }
  if (from.group === 'fx') {
    const rates = { ...DEFAULT_FX_RATES, ...(fxRates || {}) };
    const rFrom = Number(rates[from.code]);
    const rTo = Number(rates[to.code]);
    if (!Number.isFinite(rFrom) || !Number.isFinite(rTo) || rFrom <= 0 || rTo <= 0) return null;
    return (value / rFrom) * rTo;
  }
  return (value * from.factor) / to.factor;
}

export function evaluateCalcLine(rawLine, fxRates = DEFAULT_FX_RATES) {
  const normalized = normalizeOperators(rawLine);
  if (!normalized) {
    return { ok: false, value: null, unit: '', display: '', raw: rawLine };
  }

  // 1. Conversión de unidades o divisas: "<expr> <unit1> a|en|to|-> <unit2>"
  const convMatch = normalized.match(/^(.+?)\s+([a-zA-Z]+)\s+(?:a|en|to|->)\s+([a-zA-Z]+)$/i);
  if (convMatch) {
    const [, exprPart, fromRaw, toRaw] = convMatch;
    const fromKey = fromRaw.toLowerCase();
    const toKey = toRaw.toLowerCase();
    const baseVal = evaluatePureMath(exprPart);
    if (baseVal !== null && UNIT_DEFS[fromKey] && UNIT_DEFS[toKey]) {
      const converted = convertValue(baseVal, fromKey, toKey, fxRates);
      if (converted !== null && Number.isFinite(converted)) {
        const unitLabel = UNIT_DEFS[toKey].label;
        return {
          ok: true,
          value: converted,
          unit: unitLabel,
          display: `${formatNumber(converted)} ${unitLabel}`,
          raw: rawLine,
        };
      }
    }
  }

  // 2. Porcentaje explícito: "15% de 240"
  const pctOfMatch = normalized.match(/^(.+?)%\s+(?:de|of)\s+(.+)$/i);
  if (pctOfMatch) {
    const pct = evaluatePureMath(pctOfMatch[1]);
    const base = evaluatePureMath(pctOfMatch[2]);
    if (pct !== null && base !== null) {
      const val = (pct / 100) * base;
      return {
        ok: true,
        value: val,
        unit: '',
        display: formatNumber(val),
        raw: rawLine,
      };
    }
  }

  // 3. Aritmética pura o mezclada con palabras explicativas ("cena 84,50 + vino 18")
  const mathVal = evaluatePureMath(normalized);
  if (mathVal !== null) {
    return {
      ok: true,
      value: mathVal,
      unit: '',
      display: formatNumber(mathVal),
      raw: rawLine,
    };
  }

  return { ok: false, value: null, unit: '', display: '---', raw: rawLine };
}
