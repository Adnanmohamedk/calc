/* ============================================================
   Casio Scientific Calculator Engine (COMP, CMPLX, BASE-N,
   Calculus ∫ / d/dx / Σ, SOLVE, Pol/Rec, Constants & Units)
   ============================================================ */
(function (global) {
  const Casio = (global.CasioCalc = global.CasioCalc || {});

  /* Authentic Casio Scientific Constants (CODATA) */
  const CONSTANTS = [
    { id: '01', sym: 'c',  name: 'Speed of light',        val: 299792458,        unit: 'm/s' },
    { id: '02', sym: 'g',  name: 'Std. gravity',          val: 9.80665,          unit: 'm/s²' },
    { id: '03', sym: 'G',  name: 'Gravitational const',   val: 6.67430e-11,      unit: 'm³/kg·s²' },
    { id: '04', sym: 'h',  name: 'Planck constant',       val: 6.62607015e-34,   unit: 'J·s' },
    { id: '05', sym: 'e₀', name: 'Elementary charge',     val: 1.602176634e-19,  unit: 'C' },
    { id: '06', sym: 'Nₐ', name: 'Avogadro constant',     val: 6.02214076e23,    unit: '1/mol' },
    { id: '07', sym: 'R',  name: 'Molar gas constant',    val: 8.314462618,      unit: 'J/mol·K' },
    { id: '08', sym: 'k',  name: 'Boltzmann constant',    val: 1.380649e-23,     unit: 'J/K' },
    { id: '09', sym: 'mₑ', name: 'Electron mass',         val: 9.1093837015e-31, unit: 'kg' },
    { id: '10', sym: 'mₚ', name: 'Proton mass',           val: 1.6726219237e-27, unit: 'kg' },
    { id: '11', sym: 'ε₀', name: 'Vacuum permittivity',   val: 8.8541878128e-12, unit: 'F/m' },
    { id: '12', sym: 'μ₀', name: 'Vacuum permeability',   val: 1.2566370621e-6,  unit: 'N/A²' },
    { id: '13', sym: 'σ',  name: 'Stefan-Boltzmann',      val: 5.670374419e-8,   unit: 'W/m²·K⁴' },
    { id: '14', sym: 'F',  name: 'Faraday constant',      val: 96485.33212,      unit: 'C/mol' },
    { id: '15', sym: 'atm',name: 'Std. atmosphere',       val: 101325,           unit: 'Pa' },
    { id: '16', sym: 'u',  name: 'Atomic mass unit',      val: 1.6605390666e-27, unit: 'kg' }
  ];

  /* Authentic Casio Unit Conversions */
  const CONVERSIONS = [
    { id: '01', label: 'in▸cm',      factor: 2.54 },
    { id: '02', label: 'cm▸in',      factor: 1 / 2.54 },
    { id: '03', label: 'ft▸m',       factor: 0.3048 },
    { id: '04', label: 'm▸ft',       factor: 1 / 0.3048 },
    { id: '05', label: 'mile▸km',    factor: 1.609344 },
    { id: '06', label: 'km▸mile',    factor: 1 / 1.609344 },
    { id: '07', label: 'lb▸kg',      factor: 0.45359237 },
    { id: '08', label: 'kg▸lb',      factor: 1 / 0.45359237 },
    { id: '09', label: 'oz▸g',       factor: 28.349523125 },
    { id: '10', label: 'gal(US)▸L',  factor: 3.785411784 },
    { id: '11', label: 'atm▸Pa',     factor: 101325 },
    { id: '12', label: 'cal▸J',      factor: 4.184 },
    { id: '13', label: 'J▸cal',      factor: 1 / 4.184 },
    { id: '14', label: 'km/h▸m/s',   factor: 1 / 3.6 },
    { id: '15', label: 'm/s▸km/h',   factor: 3.6 },
    { id: '16', label: '°C▸°F',      fn: c => c * 9 / 5 + 32 },
    { id: '17', label: '°F▸°C',      fn: f => (f - 32) * 5 / 9 },
    { id: '18', label: '°C▸K',       fn: c => c + 273.15 }
  ];

  /* Complex arithmetic helpers */
  function C(re, im = 0) { return { re, im }; }
  function isC(v) { return typeof v === 'object' && v !== null && 're' in v; }
  function cAdd(a, b) { return C(a.re + b.re, a.im + b.im); }
  function cSub(a, b) { return C(a.re - b.re, a.im - b.im); }
  function cMul(a, b) { return C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
  function cDiv(a, b) {
    const den = b.re * b.re + b.im * b.im;
    if (den === 0) throw { type: 'Math ERROR', msg: 'Division by zero' };
    return C((a.re * b.re + a.im * b.im) / den, (a.im * b.re - a.re * b.im) / den);
  }
  function cAbs(a) { return Math.hypot(a.re, a.im); }
  function cArg(a, unit) {
    let rad = Math.atan2(a.im, a.re);
    if (unit === 'DEG') return rad * 180 / Math.PI;
    if (unit === 'GRAD') return rad * 200 / Math.PI;
    return rad;
  }
  function cPow(a, b) {
    if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 20) {
      let res = C(1, 0);
      const n = Math.abs(b.re);
      for (let i = 0; i < n; i++) res = cMul(res, a);
      return b.re < 0 ? cDiv(C(1, 0), res) : res;
    }
    const r = cAbs(a);
    if (r === 0) {
      if (b.re > 0 && b.im === 0) return C(0, 0);
      throw { type: 'Math ERROR', msg: 'Zero power' };
    }
    const theta = Math.atan2(a.im, a.re);
    const lnr = Math.log(r);
    const expRe = b.re * lnr - b.im * theta;
    const expIm = b.re * theta + b.im * lnr;
    const mag = Math.exp(expRe);
    return C(mag * Math.cos(expIm), mag * Math.sin(expIm));
  }
  function cSqrt(a) {
    const r = cAbs(a);
    const re = Math.sqrt((r + a.re) / 2);
    const im = (a.im < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - a.re) / 2));
    return C(re, im);
  }
  function cExp(a) {
    const m = Math.exp(a.re);
    return C(m * Math.cos(a.im), m * Math.sin(a.im));
  }
  function cLn(a) {
    const r = cAbs(a);
    if (r === 0) throw { type: 'Math ERROR', msg: 'ln(0)' };
    return C(Math.log(r), Math.atan2(a.im, a.re));
  }

  /* Real math helpers */
  function toRad(x, unit) {
    if (unit === 'DEG') return x * Math.PI / 180;
    if (unit === 'GRAD') return x * Math.PI / 200;
    return x;
  }
  function fromRad(r, unit) {
    if (unit === 'DEG') return r * 180 / Math.PI;
    if (unit === 'GRAD') return r * 200 / Math.PI;
    return r;
  }

  function cleanTrig(fn, angleRad, isTan = false) {
    const degApprox = angleRad * 180 / Math.PI;
    if (isTan) {
      const m = ((degApprox % 180) + 180) % 180;
      if (Math.abs(m - 90) < 1e-11) throw { type: 'Math ERROR', msg: 'Undefined tan' };
      if (Math.abs(m) < 1e-12 || Math.abs(m - 180) < 1e-12) return 0;
    }
    const v = fn(angleRad);
    if (Math.abs(v) < 1e-14) return 0;
    if (Math.abs(v - 1) < 1e-14) return 1;
    if (Math.abs(v + 1) < 1e-14) return -1;
    if (Math.abs(v - 0.5) < 1e-14) return 0.5;
    if (Math.abs(v + 0.5) < 1e-14) return -0.5;
    return v;
  }

  function factorial(n) {
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
      // Allow gamma for half-integers? Standard Casio rejects non-integers!
      throw { type: 'Math ERROR', msg: 'Factorial requires non-negative integer' };
    }
    if (n > 69) throw { type: 'Math ERROR', msg: 'Factorial overflow (>69)' };
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  function nPr(n, r) {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
      throw { type: 'Math ERROR', msg: 'Invalid nPr' };
    }
    let res = 1;
    for (let i = 0; i < r; i++) res *= (n - i);
    if (!Number.isFinite(res)) throw { type: 'Math ERROR', msg: 'Overflow' };
    return res;
  }

  function nCr(n, r) {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
      throw { type: 'Math ERROR', msg: 'Invalid nCr' };
    }
    r = Math.min(r, n - r);
    let res = 1;
    for (let i = 1; i <= r; i++) res = res * (n - r + i) / i;
    if (!Number.isFinite(res)) throw { type: 'Math ERROR', msg: 'Overflow' };
    return Math.round(res);
  }

  function realNthRoot(n, x) {
    if (n === 0) throw { type: 'Math ERROR', msg: '0th root' };
    if (x < 0) {
      if (Number.isInteger(n) && Math.abs(n) % 2 === 1) return -Math.pow(-x, 1 / n);
      throw { type: 'Math ERROR', msg: 'Even root of negative' };
    }
    return Math.pow(x, 1 / n);
  }

  /* Tokenizer */
  const MULTI_FUNCS = [
    '__INT__', '__DERIV__', '__SUM__',
    'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹',
    'sin⁻¹', 'cos⁻¹', 'tan⁻¹',
    'asinh', 'acosh', 'atanh', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh',
    'sin', 'cos', 'tan',
    'sqrt', 'cbrt', 'nroot', 'logb',
    'log', 'ln', 'Abs', 'Intg', 'Int', 'Rnd',
    'Arg', 'Conjg', 'ReP', 'ImP',
    'Pol', 'Rec', 'RanInt#', 'Ran#',
    'PreAns', 'Ans', 'exp',
    'AND', 'OR', 'XOR', 'XNOR', 'Not', 'Neg'
  ];

  function tokenize(raw) {
    const tokens = [];
    let i = 0;
    const s = raw.replace(/\s+/g, '')
      .replace(/−/g, '-')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/√/g, 'sqrt')
      .replace(/∛/g, 'cbrt');

    while (i < s.length) {
      // Quoted raw sub-expression for calculus
      if (s[i] === '"') {
        i++;
        let str = '';
        while (i < s.length && s[i] !== '"') {
          if (s[i] === '\\' && i + 1 < s.length) { str += s[i + 1]; i += 2; }
          else { str += s[i++]; }
        }
        i++; // closing quote
        tokens.push({ type: 'STR', value: str });
        continue;
      }

      // Number (including decimal point)
      if ((s[i] >= '0' && s[i] <= '9') || s[i] === '.') {
        let num = '';
        let dots = 0;
        while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
          if (s[i] === '.') {
            dots++;
            if (dots > 1) throw { type: 'Syntax ERROR', msg: 'Multiple decimals' };
          }
          num += s[i++];
        }
        // Scientific E-notation literal inside token stream (e.g. 2.5E-3)
        if (i < s.length && s[i] === 'E' && (s[i + 1] === '+' || s[i + 1] === '-' || (s[i + 1] >= '0' && s[i + 1] <= '9'))) {
          num += s[i++];
          if (s[i] === '+' || s[i] === '-') num += s[i++];
          while (i < s.length && s[i] >= '0' && s[i] <= '9') num += s[i++];
        }
        tokens.push({ type: 'NUM', value: parseFloat(num) });
        continue;
      }

      // Multi-char functions & keywords
      let matched = false;
      for (const fn of MULTI_FUNCS) {
        if (s.startsWith(fn, i)) {
          // Avoid matching 'Ans' inside something else or 'OR' inside word
          const after = s[i + fn.length];
          if ((fn === 'AND' || fn === 'OR' || fn === 'XOR' || fn === 'XNOR' || fn === 'nPr' || fn === 'nCr') &&
              after && /[a-z]/i.test(after)) {
            continue;
          }
          if (fn === 'PreAns' || fn === 'Ans' || fn === 'Ran#') {
            tokens.push({ type: 'VAR', value: fn });
          } else {
            tokens.push({ type: 'FN', value: fn });
          }
          i += fn.length;
          matched = true;
          break;
        }
      }
      if (matched) continue;

      // Special operator symbols: ⌟ (MS fraction), ˣ√ (nth root infix), nPr/P, nCr/C
      if (s[i] === '⌟') { tokens.push({ type: 'OP', value: '⌟' }); i++; continue; }
      if (s.startsWith('ˣ√', i)) { tokens.push({ type: 'OP', value: 'ˣ√' }); i += 2; continue; }
      if (s.startsWith('∠', i)) { tokens.push({ type: 'OP', value: '∠' }); i++; continue; }
      if (s.startsWith('*10^', i)) { tokens.push({ type: 'OP', value: 'EXP' }); i += 4; continue; }
      if (s[i] === '𝐏' || (s[i] === 'P' && s[i - 1] && /[0-9)]/.test(s[i - 1]))) { tokens.push({ type: 'OP', value: 'P' }); i++; continue; }
      if (s[i] === '𝐂' || (s[i] === 'C' && s[i - 1] && /[0-9)]/.test(s[i - 1]) && s[i + 1] && /[0-9(]/.test(s[i + 1]))) {
        // Check if user literally typed nCr token
        tokens.push({ type: 'OP', value: 'C' }); i++; continue;
      }
      if (s[i] === '°') { tokens.push({ type: 'POST', value: '°' }); i++; continue; }
      if (s[i] === 'ʳ') { tokens.push({ type: 'POST', value: 'ʳ' }); i++; continue; }
      if (s[i] === 'ᵍ') { tokens.push({ type: 'POST', value: 'ᵍ' }); i++; continue; }
      if (s[i] === '!') { tokens.push({ type: 'POST', value: '!' }); i++; continue; }
      if (s[i] === '%') { tokens.push({ type: 'POST', value: '%' }); i++; continue; }
      if (s[i] === '²') { tokens.push({ type: 'POST', value: '²' }); i++; continue; }
      if (s[i] === '³') { tokens.push({ type: 'POST', value: '³' }); i++; continue; }
      if (s.startsWith('⁻¹', i)) { tokens.push({ type: 'POST', value: '⁻¹' }); i += 2; continue; }
      if (s[i] === 'π') { tokens.push({ type: 'VAR', value: 'π' }); i++; continue; }
      if (s[i] === 'e') { tokens.push({ type: 'VAR', value: 'e' }); i++; continue; }
      if (s[i] === 'i') { tokens.push({ type: 'VAR', value: 'i' }); i++; continue; }
      if (s[i] === 'x') { tokens.push({ type: 'VAR', value: 'X' }); i++; continue; }
      if (s[i] === 'y') { tokens.push({ type: 'VAR', value: 'Y' }); i++; continue; }
      if (/^[A-FMXYz]$/.test(s[i])) {
        tokens.push({ type: 'VAR', value: s[i].toUpperCase() });
        i++;
        continue;
      }
      if (s[i] === 'n' && (s.startsWith('nCr', i) || s.startsWith('nPr', i))) {
        tokens.push({ type: 'OP', value: s.startsWith('nCr', i) ? 'C' : 'P' });
        i += 3;
        continue;
      }
      if ('+-*/^'.includes(s[i])) { tokens.push({ type: 'OP', value: s[i] }); i++; continue; }
      if (s[i] === '(') { tokens.push({ type: 'LPAREN', value: '(' }); i++; continue; }
      if (s[i] === ')') { tokens.push({ type: 'RPAREN', value: ')' }); i++; continue; }
      if (s[i] === ',') { tokens.push({ type: 'COMMA', value: ',' }); i++; continue; }
      if (s[i] === '′' || s[i] === '″') { tokens.push({ type: 'POST', value: s[i] }); i++; continue; }
      if (s[i] === ':') { tokens.push({ type: 'COLON', value: ':' }); i++; continue; }

      throw { type: 'Syntax ERROR', msg: `Unexpected character: ${s[i]}` };
    }

    // Insert implicit multiplication tokens where Casio allows it
    const out = [];
    for (let k = 0; k < tokens.length; k++) {
      const cur = tokens[k];
      out.push(cur);
      if (k + 1 >= tokens.length) continue;
      const nxt = tokens[k + 1];
      const curEndsVal = cur.type === 'NUM' || cur.type === 'VAR' || cur.type === 'RPAREN' || cur.type === 'POST';
      const nxtStartsVal = nxt.type === 'LPAREN' || nxt.type === 'VAR' || nxt.type === 'FN' ||
                           (cur.type === 'RPAREN' && nxt.type === 'NUM') ||
                           (cur.type === 'VAR' && nxt.type === 'NUM') ||
                           (cur.type === 'POST' && nxt.type === 'NUM');
      if (curEndsVal && nxtStartsVal) {
        // Distinguish strong implicit mult (2π, 2(3+4), 2sin(30)) — Casio binds it tighter than /
        out.push({ type: 'OP', value: 'IMUL' });
      }
    }
    return out;
  }

  /* Recursive descent parser matching Casio ES PLUS / MS / CW precedence */
  function evaluate(rawExpr, state = {}, overrides = {}) {
    if (!rawExpr || !rawExpr.trim()) throw { type: 'Syntax ERROR', msg: 'Empty expression' };

    const angleUnit = state.angleUnit || 'DEG';
    const isComplex = state.mode === 'CMPLX';
    const vars = Object.assign({}, state.vars || {}, overrides);
    const ans = vars.Ans !== undefined ? vars.Ans : (state.ans ?? 0);
    const preAns = state.preAns ?? 0;

    // Support MS/ES mixed/simple fraction literal like 1⌟2⌟3 or 3⌟4 by pre-converting ⌟ runs!
    const normalized = rawExpr.replace(/(\d+)⌟(\d+)⌟(\d+)/g, '(($1)+($2)/($3))')
                              .replace(/(\d+)⌟(\d+)/g, '(($1)/($2))');

    const tokens = tokenize(normalized);
    let pos = 0;

    function peek() { return tokens[pos] || null; }
    function consume() { return tokens[pos++]; }

    function parseAddSub() {
      let left = parseMulDiv();
      while (peek() && peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        if (isC(left) || isC(right)) {
          const a = isC(left) ? left : C(left, 0);
          const b = isC(right) ? right : C(right, 0);
          left = op === '+' ? cAdd(a, b) : cSub(a, b);
        } else {
          left = op === '+' ? left + right : left - right;
        }
      }
      return left;
    }

    function parseMulDiv() {
      let left = parseIMul();
      while (peek() && peek().type === 'OP' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parseIMul();
        if (isC(left) || isC(right)) {
          const a = isC(left) ? left : C(left, 0);
          const b = isC(right) ? right : C(right, 0);
          left = op === '*' ? cMul(a, b) : cDiv(a, b);
        } else {
          if (op === '/' && right === 0) throw { type: 'Math ERROR', msg: 'Division by zero' };
          left = op === '*' ? left * right : left / right;
        }
      }
      return left;
    }

    // Casio implicit multiplication binds tighter than ÷ (e.g., 1÷2π = 1/(2π))
    function parseIMul() {
      let left = parsePermComb();
      while (peek() && peek().type === 'OP' && peek().value === 'IMUL') {
        consume();
        const right = parsePermComb();
        if (isC(left) || isC(right)) {
          const a = isC(left) ? left : C(left, 0);
          const b = isC(right) ? right : C(right, 0);
          left = cMul(a, b);
        } else {
          left = left * right;
        }
      }
      return left;
    }

    function parsePermComb() {
      let left = parseUnary();
      while (peek() && peek().type === 'OP' && (peek().value === 'P' || peek().value === 'C' || peek().value === '∠' || peek().value === 'EXP')) {
        const op = consume().value;
        const right = parseUnary();
        if (op === 'P') left = nPr(left, right);
        else if (op === 'C') left = nCr(left, right);
        else if (op === 'EXP') left = left * Math.pow(10, right);
        else if (op === '∠') {
          if (!isComplex) throw { type: 'Syntax ERROR', msg: '∠ only in CMPLX mode' };
          const rad = toRad(right, angleUnit);
          left = C(left * Math.cos(rad), left * Math.sin(rad));
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const v = parseUnary();
        if (op === '+') return v;
        return isC(v) ? C(-v.re, -v.im) : -v;
      }
      return parsePower();
    }

    function parsePower() {
      let base = parsePostfix();
      if (peek() && peek().type === 'OP' && (peek().value === '^' || peek().value === 'ˣ√')) {
        const op = consume().value;
        const exp = parseUnary(); // right-associative, handles 2^-3
        if (op === 'ˣ√') {
          if (isC(base) || isC(exp)) throw { type: 'Math ERROR', msg: 'Complex nth root unsupported' };
          return realNthRoot(base, exp);
        }
        if (isC(base) || isC(exp)) {
          return cPow(isC(base) ? base : C(base, 0), isC(exp) ? exp : C(exp, 0));
        }
        if (base < 0 && !Number.isInteger(exp)) {
          throw { type: 'Math ERROR', msg: 'Negative base with fractional exponent' };
        }
        const res = Math.pow(base, exp);
        if (!Number.isFinite(res)) throw { type: 'Math ERROR', msg: 'Overflow' };
        return res;
      }
      return base;
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (peek() && peek().type === 'POST') {
        const op = consume().value;
        if (op === '!') {
          if (isC(val)) throw { type: 'Math ERROR', msg: 'Complex factorial' };
          val = factorial(val);
        } else if (op === '%') {
          val = isC(val) ? C(val.re / 100, val.im / 100) : val / 100;
        } else if (op === '²') {
          val = isC(val) ? cMul(val, val) : val * val;
        } else if (op === '³') {
          val = isC(val) ? cMul(cMul(val, val), val) : val * val * val;
        } else if (op === '⁻¹') {
          val = isC(val) ? cDiv(C(1, 0), val) : (val === 0 ? (() => { throw { type: 'Math ERROR', msg: 'Division by zero' }; })() : 1 / val);
        } else if (op === '°') {
          // Handle DMS sequence d°m′s″ if followed by more DMS parts, else angle override
          if (peek() && peek().type === 'NUM') {
            const m = parsePrimary();
            let sVal = 0;
            if (peek() && peek().type === 'POST' && peek().value === '°') consume();
            if (peek() && peek().type === 'POST' && peek().value === '′') consume();
            if (peek() && peek().type === 'NUM') {
              sVal = parsePrimary();
              if (peek() && peek().type === 'POST' && (peek().value === '°' || peek().value === '″')) consume();
            }
            const sign = val < 0 ? -1 : 1;
            val = sign * (Math.abs(val) + Math.abs(m) / 60 + Math.abs(sVal) / 3600);
          } else {
            // Angle unit override to current unit
            const rad = val * Math.PI / 180;
            val = fromRad(rad, angleUnit);
          }
        } else if (op === 'ʳ') {
          val = fromRad(val, angleUnit);
        } else if (op === 'ᵍ') {
          val = fromRad(val * Math.PI / 200, angleUnit);
        }
      }
      return val;
    }

    function parseArgs() {
      const args = [];
      if (peek() && peek().type === 'LPAREN') {
        consume();
        if (peek() && peek().type !== 'RPAREN') {
          args.push(parseArg());
          while (peek() && peek().type === 'COMMA') {
            consume();
            args.push(parseArg());
          }
        }
        // Real Casio auto-closes missing trailing parentheses on '='!
        if (peek() && peek().type === 'RPAREN') consume();
      } else {
        // Support Casio paren-less functions like sin 30, √9, log 100
        args.push(parseUnary());
      }
      return args;
    }

    function parseArg() {
      if (peek() && peek().type === 'STR') return consume().value;
      return parseAddSub();
    }

    function parsePrimary() {
      const t = peek();
      if (!t) throw { type: 'Syntax ERROR', msg: 'Incomplete expression' };

      if (t.type === 'NUM') {
        consume();
        return t.value;
      }

      if (t.type === 'LPAREN') {
        consume();
        const v = parseAddSub();
        if (peek() && peek().type === 'RPAREN') consume();
        return v;
      }

      if (t.type === 'VAR') {
        consume();
        if (t.value === 'π') return Math.PI;
        if (t.value === 'e') return Math.E;
        if (t.value === 'i') {
          if (!isComplex) throw { type: 'Syntax ERROR', msg: 'Switch to CMPLX mode for i' };
          return C(0, 1);
        }
        if (t.value === 'Ans') return ans;
        if (t.value === 'PreAns') return preAns;
        if (t.value === 'Ran#') return Math.floor(Math.random() * 1000) / 1000;
        return vars[t.value] !== undefined ? vars[t.value] : 0;
      }

      if (t.type === 'FN') {
        const fn = consume().value;
        const args = parseArgs();
        return applyFunction(fn, args, angleUnit, isComplex, state, overrides);
      }

      throw { type: 'Syntax ERROR', msg: `Unexpected token: ${t.value}` };
    }

    const result = parseAddSub();
    if (pos < tokens.length) {
      throw { type: 'Syntax ERROR', msg: `Unexpected trailing: ${tokens[pos].value}` };
    }
    if (!isC(result) && !Number.isFinite(result)) {
      throw { type: 'Math ERROR', msg: 'Result out of range' };
    }
    return result;
  }

  function applyFunction(fn, args, angleUnit, isComplex, state, overrides) {
    const a = args[0];
    const b = args[1];
    const c = args[2];

    // Calculus special templates
    if (fn === '__INT__') {
      if (args.length < 3 || typeof a !== 'string') throw { type: 'Argument ERROR', msg: 'Invalid integral' };
      return integrate(a, b, c, state, overrides);
    }
    if (fn === '__DERIV__') {
      if (args.length < 2 || typeof a !== 'string') throw { type: 'Argument ERROR', msg: 'Invalid derivative' };
      return differentiate(a, b, state, overrides);
    }
    if (fn === '__SUM__') {
      if (args.length < 3 || typeof a !== 'string') throw { type: 'Argument ERROR', msg: 'Invalid summation' };
      return summation(a, b, c, state, overrides);
    }

    if (fn === 'sqrt') {
      if (isC(a)) return cSqrt(a);
      if (a < 0) {
        if (isComplex) return cSqrt(C(a, 0));
        throw { type: 'Math ERROR', msg: 'Square root of negative' };
      }
      return Math.sqrt(a);
    }
    if (fn === 'cbrt') return Math.cbrt(a);
    if (fn === 'nroot') return realNthRoot(a, b);
    if (fn === 'logb') {
      if (a <= 0 || a === 1 || b <= 0) throw { type: 'Math ERROR', msg: 'Invalid log domain' };
      return Math.log(b) / Math.log(a);
    }
    if (fn === 'log') {
      if (isC(a)) return cDiv(cLn(a), C(Math.LN10, 0));
      if (a <= 0) throw { type: 'Math ERROR', msg: 'log domain error' };
      return Math.log10(a);
    }
    if (fn === 'ln') {
      if (isC(a)) return cLn(a);
      if (a <= 0) throw { type: 'Math ERROR', msg: 'ln domain error' };
      return Math.log(a);
    }
    if (fn === 'exp') return isC(a) ? cExp(a) : Math.exp(a);

    if (fn === 'sin') return cleanTrig(Math.sin, toRad(a, angleUnit));
    if (fn === 'cos') return cleanTrig(Math.cos, toRad(a, angleUnit));
    if (fn === 'tan') return cleanTrig(Math.tan, toRad(a, angleUnit), true);

    if (fn === 'sin⁻¹' || fn === 'asin') {
      if (Math.abs(a) > 1) throw { type: 'Math ERROR', msg: 'asin out of [-1,1]' };
      return fromRad(Math.asin(a), angleUnit);
    }
    if (fn === 'cos⁻¹' || fn === 'acos') {
      if (Math.abs(a) > 1) throw { type: 'Math ERROR', msg: 'acos out of [-1,1]' };
      return fromRad(Math.acos(a), angleUnit);
    }
    if (fn === 'tan⁻¹' || fn === 'atan') {
      return fromRad(Math.atan(a), angleUnit);
    }

    if (fn === 'sinh') return Math.sinh(a);
    if (fn === 'cosh') return Math.cosh(a);
    if (fn === 'tanh') return Math.tanh(a);
    if (fn === 'sinh⁻¹' || fn === 'asinh') return Math.asinh(a);
    if (fn === 'cosh⁻¹' || fn === 'acosh') {
      if (a < 1) throw { type: 'Math ERROR', msg: 'acosh domain' };
      return Math.acosh(a);
    }
    if (fn === 'tanh⁻¹' || fn === 'atanh') {
      if (Math.abs(a) >= 1) throw { type: 'Math ERROR', msg: 'atanh domain' };
      return Math.atanh(a);
    }

    if (fn === 'Abs') return isC(a) ? cAbs(a) : Math.abs(a);
    if (fn === 'Int') return Math.trunc(a);
    if (fn === 'Intg') return Math.floor(a);
    if (fn === 'Rnd') return Number(Number(a).toPrecision(10));
    if (fn === 'RanInt#') {
      if (args.length < 2 || a > b) throw { type: 'Argument ERROR', msg: 'RanInt#(a,b)' };
      const lo = Math.ceil(a), hi = Math.floor(b);
      return Math.floor(Math.random() * (hi - lo + 1)) + lo;
    }

    // Complex helpers
    if (fn === 'Arg') return cArg(isC(a) ? a : C(a, 0), angleUnit);
    if (fn === 'Conjg') return isC(a) ? C(a.re, -a.im) : C(a, 0);
    if (fn === 'ReP') return isC(a) ? a.re : a;
    if (fn === 'ImP') return isC(a) ? a.im : 0;

    // Coordinate conversion (updates X and Y memory variables just like Casio!)
    if (fn === 'Pol') {
      if (args.length < 2) throw { type: 'Argument ERROR', msg: 'Pol(x, y)' };
      const r = Math.hypot(a, b);
      const th = fromRad(Math.atan2(b, a), angleUnit);
      if (state.vars) { state.vars.X = r; state.vars.Y = th; }
      return { __multi: `r=${Casio.exact.formatDecimal(r, state)}, θ=${Casio.exact.formatDecimal(th, state)}`, value: r };
    }
    if (fn === 'Rec') {
      if (args.length < 2) throw { type: 'Argument ERROR', msg: 'Rec(r, θ)' };
      const rad = toRad(b, angleUnit);
      const x = a * Math.cos(rad);
      const y = a * Math.sin(rad);
      if (state.vars) { state.vars.X = x; state.vars.Y = y; }
      return { __multi: `X=${Casio.exact.formatDecimal(x, state)}, Y=${Casio.exact.formatDecimal(y, state)}`, value: x };
    }

    throw { type: 'Syntax ERROR', msg: `Unknown function: ${fn}` };
  }

  /* Numerical Derivative using Richardson central difference */
  function differentiate(exprStr, x0, state, overrides) {
    const f = x => {
      const v = evaluate(exprStr, state, Object.assign({}, overrides, { X: x }));
      return isC(v) ? v.re : v;
    };
    const h = Math.max(1e-5, Math.abs(x0) * 1e-5);
    const d1 = (f(x0 + h) - f(x0 - h)) / (2 * h);
    const d2 = (f(x0 + h / 2) - f(x0 - h / 2)) / h;
    const res = (4 * d2 - d1) / 3;
    if (!Number.isFinite(res)) throw { type: 'Math ERROR', msg: 'Derivative undefined' };
    return Math.abs(res) < 1e-11 ? 0 : res;
  }

  /* Numerical Integration using Adaptive Simpson's Rule */
  function integrate(exprStr, a, b, state, overrides) {
    if (a === b) return 0;
    const sign = a > b ? -1 : 1;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const f = x => {
      const v = evaluate(exprStr, state, Object.assign({}, overrides, { X: x }));
      return isC(v) ? v.re : v;
    };
    function simpson(x1, x2, f1, fm, f2) {
      return (x2 - x1) / 6 * (f1 + 4 * fm + f2);
    }
    let evalCount = 0;
    function adaptive(x1, x2, f1, fm, f2, s, eps, depth) {
      if (depth <= 0 || evalCount > 6000) return s;
      const mid = (x1 + x2) / 2;
      const lmid = (x1 + mid) / 2;
      const rmid = (mid + x2) / 2;
      const flm = f(lmid), frm = f(rmid);
      evalCount += 2;
      const sl = simpson(x1, mid, f1, flm, fm);
      const sr = simpson(mid, x2, fm, frm, f2);
      if (Math.abs(sl + sr - s) <= 15 * eps) {
        return sl + sr + (sl + sr - s) / 15;
      }
      return adaptive(x1, mid, f1, flm, fm, sl, eps / 2, depth - 1) +
             adaptive(mid, x2, fm, frm, f2, sr, eps / 2, depth - 1);
    }
    const f1 = f(lo), fm = f((lo + hi) / 2), f2 = f(hi);
    const s = simpson(lo, hi, f1, fm, f2);
    const val = sign * adaptive(lo, hi, f1, fm, f2, s, 1e-9, 14);
    if (!Number.isFinite(val)) throw { type: 'Math ERROR', msg: 'Integral diverged' };
    return Math.abs(val) < 1e-11 ? 0 : val;
  }

  /* Summation Σ(f(x), a, b) */
  function summation(exprStr, a, b, state, overrides) {
    const lo = Math.round(a), hi = Math.round(b);
    if (!Number.isInteger(lo) || !Number.isInteger(hi) || hi < lo) {
      throw { type: 'Argument ERROR', msg: 'Invalid Σ bounds' };
    }
    if (hi - lo > 10000) throw { type: 'Math ERROR', msg: 'Σ range too large' };
    let total = 0;
    for (let k = lo; k <= hi; k++) {
      const v = evaluate(exprStr, state, Object.assign({}, overrides, { X: k }));
      total += isC(v) ? v.re : v;
    }
    return total;
  }

  /* Newton-Raphson + secant SOLVE for f(X) = 0 (supports LHS=RHS split) */
  function solveForX(exprStr, guess = 1, state = {}) {
    let targetExpr = exprStr;
    if (exprStr.includes('=')) {
      const parts = exprStr.split('=');
      targetExpr = `(${parts[0]})-(${parts[1]})`;
    }
    const f = x => evaluate(targetExpr, state, { X: x });
    let x = guess;
    for (let iter = 0; iter < 80; iter++) {
      let fx;
      try { fx = f(x); } catch (_) { x += 0.37; continue; }
      if (Math.abs(fx) < 1e-11) return { x, lr: fx };
      const h = Math.max(1e-6, Math.abs(x) * 1e-6);
      let dfx;
      try { dfx = (f(x + h) - f(x - h)) / (2 * h); } catch (_) { throw { type: 'Can\'t Solve', msg: 'Domain error' }; }
      if (Math.abs(dfx) < 1e-12) { x += 0.5; continue; }
      const nx = x - fx / dfx;
      if (!Number.isFinite(nx)) throw { type: 'Can\'t Solve', msg: 'Diverged' };
      if (Math.abs(nx - x) < 1e-11 * (1 + Math.abs(nx))) return { x: nx, lr: f(nx) };
      x = nx;
    }
    throw { type: 'Can\'t Solve', msg: 'No convergence' };
  }

  /* BASE-N evaluator (32-bit signed integers like Casio) */
  function evalBaseN(rawExpr, base) {
    const radix = base === 'HEX' ? 16 : base === 'BIN' ? 2 : base === 'OCT' ? 8 : 10;
    const cleaned = rawExpr.replace(/\s+/g, '')
      .replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
    if (!cleaned) throw { type: 'Syntax ERROR', msg: 'Empty BASE-N' };

    // Convert operators to JS bitwise/arithmetic on 32-bit ints
    const hasXnor = /\bXNOR\b/.test(cleaned);
    let js = cleaned
      .replace(/\bXNOR\b/g, '^')
      .replace(/\bXOR\b/g, '^')
      .replace(/\bAND\b/g, '&')
      .replace(/\bOR\b/g, '|')
      .replace(/\bNot\(/g, '~(')
      .replace(/\bNeg\(/g, '-(')
      .replace(/[0-9A-F]+/gi, m => {
        const parsed = parseInt(m, radix);
        if (Number.isNaN(parsed)) throw { type: 'Syntax ERROR', msg: `Invalid ${base} digit` };
        for (const ch of m.toUpperCase()) {
          if (parseInt(ch, radix) >= radix || Number.isNaN(parseInt(ch, radix))) {
            throw { type: 'Syntax ERROR', msg: `Invalid ${base} digit: ${ch}` };
          }
        }
        return String(parsed | 0);
      });

    if (hasXnor) js = `~(${js})`;

    if (!/^[0-9+\-*/()&|^~ ]+$/.test(js)) throw { type: 'Syntax ERROR', msg: 'Invalid BASE-N op' };
    // Safe integer arithmetic evaluation via Function on strictly validated chars
    const val = Function(`"use strict"; return (${js});`)();
    if (!Number.isFinite(val)) throw { type: 'Math ERROR', msg: 'Overflow' };
    return (Math.trunc(val)) | 0;
  }

  function formatBaseN(intVal, base) {
    const v = intVal | 0;
    if (base === 'DEC') return String(v);
    const u = v >>> 0;
    if (base === 'HEX') return u.toString(16).toUpperCase();
    if (base === 'OCT') return u.toString(8);
    if (base === 'BIN') return u.toString(2);
    return String(v);
  }

  Casio.engine = {
    CONSTANTS,
    CONVERSIONS,
    C, isC,
    evaluate,
    solveForX,
    integrate,
    differentiate,
    summation,
    evalBaseN,
    formatBaseN
  };
})(window);
