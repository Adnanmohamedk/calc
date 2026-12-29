/* ============================================================
   Exact Arithmetic, Radical Simplifier, DMS, ENG & Formatting
   Uses native BigInt for exact fractions — zero dependencies!
   ============================================================ */
(function (global) {
  const Casio = (global.CasioCalc = global.CasioCalc || {});

  function absBig(a) { return a < 0n ? -a : a; }

  function gcdBig(a, b) {
    a = absBig(a);
    b = absBig(b);
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  function normFrac(n, d) {
    if (d === 0n) return null;
    if (d < 0n) { n = -n; d = -d; }
    if (n === 0n) return { n: 0n, d: 1n };
    const g = gcdBig(n, d);
    return { n: n / g, d: d / g };
  }

  function numberToFraction(x, maxDen = 1000000) {
    if (!Number.isFinite(x)) return null;
    if (x === 0) return { n: 0n, d: 1n };
    const sign = x < 0 ? -1n : 1n;
    const ax = Math.abs(x);
    if (ax > 1e12 || ax < 1e-12) return null;
    // Continued fraction approximation
    let h1 = 1n, h2 = 0n, k1 = 0n, k2 = 1n;
    let b = ax;
    for (let i = 0; i < 40; i++) {
      const a = Math.floor(b);
      const aBig = BigInt(a);
      const auxH = aBig * h1 + h2;
      const auxK = aBig * k1 + k2;
      if (auxK > BigInt(maxDen)) break;
      h2 = h1; h1 = auxH;
      k2 = k1; k1 = auxK;
      const approx = Number(h1) / Number(k1);
      if (Math.abs(ax - approx) <= 1e-11 * Math.max(1, ax)) {
        return normFrac(sign * h1, k1);
      }
      const rem = b - a;
      if (rem < 1e-12) break;
      b = 1 / rem;
    }
    const approx = Number(h1) / Number(k1);
    if (Math.abs(ax - approx) <= 1e-10 * Math.max(1, ax)) {
      return normFrac(sign * h1, k1);
    }
    return null;
  }

  /* Simplify square root of positive integer n -> k * sqrt(m) */
  function simplifySqrtInt(n) {
    if (n < 0) return null;
    if (n === 0) return { k: 0, m: 1 };
    let k = 1, m = n;
    for (let i = 2; i * i <= m; i++) {
      while (m % (i * i) === 0) {
        k *= i;
        m = Math.floor(m / (i * i));
      }
    }
    return { k, m };
  }

  /* Detect exact symbolic form for a real float:
     - integer / fraction (p/q)
     - simple radical (p * sqrt(r) / q) for small r in {2,3,5,6,7,10,11,13,14,15}
     - simple rational multiple of pi (p * pi / q)
     - simple sum (a + b*sqrt(r)) / q (common in quadratic roots & trig like sin 15°, tan 75°)
  */
  function detectExact(val) {
    if (!Number.isFinite(val)) return null;
    if (Math.abs(val) < 1e-12) return { type: 'int', n: 0n };

    // 1) Pure fraction
    const f = numberToFraction(val, 9999);
    if (f && f.d <= 9999n && absBig(f.n) <= 9999999n) {
      if (f.d === 1n) return { type: 'int', n: f.n };
      return { type: 'frac', n: f.n, d: f.d };
    }

    // 2) Single radical: (p/q) * sqrt(r)
    const rads = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23, 26, 29, 30];
    for (const r of rads) {
      const ratio = val / Math.sqrt(r);
      const fr = numberToFraction(ratio, 200);
      if (fr && fr.n !== 0n && absBig(fr.n) <= 500n && fr.d <= 200n) {
        if (Math.abs(Number(fr.n) * Math.sqrt(r) / Number(fr.d) - val) < 1e-11 * Math.max(1, Math.abs(val))) {
          return { type: 'rad', n: fr.n, d: fr.d, r };
        }
      }
    }

    // 3) Rational multiple of π: (p/q) * π
    const piRatio = val / Math.PI;
    const fp = numberToFraction(piRatio, 180);
    if (fp && fp.n !== 0n && absBig(fp.n) <= 1000n && fp.d <= 180n) {
      if (Math.abs(Number(fp.n) * Math.PI / Number(fp.d) - val) < 1e-11 * Math.max(1, Math.abs(val))) {
        return { type: 'pi', n: fp.n, d: fp.d };
      }
    }

    // 4) (a + b*sqrt(r)) / d for tiny d & r (catches 1 + √2, (3 + 4√2)/4, sin(15°), etc.)
    const smallRads = [2, 3, 5, 6, 7];
    const smallDens = [1, 2, 3, 4, 6, 8, 12];
    for (const r of smallRads) {
      const sr = Math.sqrt(r);
      for (const d of smallDens) {
        const y = val * d;
        for (let b = -12; b <= 12; b++) {
          if (b === 0) continue;
          const a = Math.round(y - b * sr);
          if (Math.abs(a) > 30) continue;
          const test = (a + b * sr) / d;
          if (Math.abs(test - val) < 1e-11 * Math.max(1, Math.abs(val))) {
            const g = Number(gcdBig(gcdBig(BigInt(Math.abs(a)), BigInt(Math.abs(b))), BigInt(d)));
            const na = a / g, nb = b / g, nd = d / g;
            if (na === 0) return { type: 'rad', n: BigInt(nb), d: BigInt(nd), r };
            return { type: 'sumrad', a: na, b: nb, d: nd, r };
          }
        }
      }
    }

    return null;
  }

  /* Render exact representation as Natural Textbook HTML */
  function exactToHTML(ex, useMixed = false) {
    if (!ex) return '';
    if (ex.type === 'int') return esc(ex.n.toString());

    if (ex.type === 'frac') {
      if (useMixed && absBig(ex.n) > ex.d) {
        const sign = ex.n < 0n ? '−' : '';
        const an = absBig(ex.n);
        const whole = an / ex.d;
        const rem = an % ex.d;
        if (rem === 0n) return `${sign}${whole}`;
        return `<span class="nat-mixed">${sign}${whole}<span class="nat-frac"><span class="nat-num">${rem}</span><span class="nat-den">${ex.d}</span></span></span>`;
      }
      const sign = ex.n < 0n ? '−' : '';
      return `${sign}<span class="nat-frac"><span class="nat-num">${absBig(ex.n)}</span><span class="nat-den">${ex.d}</span></span>`;
    }

    if (ex.type === 'rad') {
      const sign = ex.n < 0n ? '−' : '';
      const an = absBig(ex.n);
      const coef = an === 1n ? '' : an.toString();
      const rad = `<span class="nat-sqrt"><span class="nat-sqrt-sym">√</span><span class="nat-sqrt-body">${ex.r}</span></span>`;
      if (ex.d === 1n) return `${sign}${coef}${rad}`;
      return `${sign}<span class="nat-frac"><span class="nat-num">${coef}${rad}</span><span class="nat-den">${ex.d}</span></span>`;
    }

    if (ex.type === 'pi') {
      const sign = ex.n < 0n ? '−' : '';
      const an = absBig(ex.n);
      const coef = an === 1n ? '' : an.toString();
      if (ex.d === 1n) return `${sign}${coef}π`;
      return `${sign}<span class="nat-frac"><span class="nat-num">${coef}π</span><span class="nat-den">${ex.d}</span></span>`;
    }

    if (ex.type === 'sumrad') {
      const bSign = ex.b < 0 ? '−' : '+';
      const ab = Math.abs(ex.b);
      const bCoef = ab === 1 ? '' : String(ab);
      const top = `${ex.a < 0 ? '−' + Math.abs(ex.a) : ex.a}${bSign}${bCoef}<span class="nat-sqrt"><span class="nat-sqrt-sym">√</span><span class="nat-sqrt-body">${ex.r}</span></span>`;
      if (ex.d === 1) return top;
      return `<span class="nat-frac"><span class="nat-num">${top}</span><span class="nat-den">${ex.d}</span></span>`;
    }

    return '';
  }

  /* Render exact representation as plain text (for history / MS ⌟) */
  function exactToText(ex, useMixed = false, msMode = false) {
    if (!ex) return '';
    if (ex.type === 'int') return ex.n.toString();
    const sep = msMode ? '⌟' : '/';
    if (ex.type === 'frac') {
      const sign = ex.n < 0n ? '-' : '';
      const an = absBig(ex.n);
      if (useMixed && an > ex.d) {
        const w = an / ex.d, r = an % ex.d;
        return r === 0n ? `${sign}${w}` : `${sign}${w}${sep}${r}${sep}${ex.d}`;
      }
      return `${sign}${an}${sep}${ex.d}`;
    }
    if (ex.type === 'rad') {
      const sign = ex.n < 0n ? '-' : '';
      const an = absBig(ex.n);
      const coef = an === 1n ? '' : an.toString();
      const body = `${coef}√${ex.r}`;
      return ex.d === 1n ? `${sign}${body}` : `${sign}${body}/${ex.d}`;
    }
    if (ex.type === 'pi') {
      const sign = ex.n < 0n ? '-' : '';
      const an = absBig(ex.n);
      const coef = an === 1n ? '' : an.toString();
      return ex.d === 1n ? `${sign}${coef}π` : `${sign}${coef}π/${ex.d}`;
    }
    if (ex.type === 'sumrad') {
      const bs = ex.b < 0 ? '-' : '+';
      const bc = Math.abs(ex.b) === 1 ? '' : String(Math.abs(ex.b));
      const top = `${ex.a}${bs}${bc}√${ex.r}`;
      return ex.d === 1 ? top : `(${top})/${ex.d}`;
    }
    return '';
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* Format float according to Fix / Sci / Norm1 / Norm2 */
  function formatDecimal(val, settings = {}) {
    if (!Number.isFinite(val)) return 'Math ERROR';
    if (Math.abs(val) < 1e-14 || Object.is(val, -0)) return '0';
    const mode = settings.numberFormat || 'NORM1';
    const digits = settings.formatDigits ?? 3;

    if (mode === 'FIX') {
      const s = val.toFixed(digits);
      return s.replace(/^-0(\.0*)?$/, '0$1');
    }
    if (mode === 'SCI') {
      const sig = Math.max(0, Math.min(9, digits));
      const str = val.toExponential(sig);
      const [m, e] = str.split('e');
      return formatSciParts(m, parseInt(e, 10));
    }
    // NORM1 / NORM2
    const normExpLow = mode === 'NORM2' ? -9 : -2;
    const ax = Math.abs(val);
    if (ax >= 1e10 || ax < Math.pow(10, normExpLow)) {
      const str = val.toExponential(9);
      let [m, e] = str.split('e');
      m = m.replace(/\.?0+$/, '');
      return formatSciParts(m, parseInt(e, 10));
    }
    // Up to 10 significant digits (Casio standard)
    let out = Number(val.toPrecision(10)).toString();
    if (out.includes('e') || out.includes('E')) {
      let [m, e] = out.split(/[eE]/);
      m = m.replace(/\.?0+$/, '');
      return formatSciParts(m, parseInt(e, 10));
    }
    // Clean tiny float noise like 0.30000000004
    const rounded = Number(val.toFixed(10));
    if (Math.abs(rounded - val) < 1e-12 * Math.max(1, ax)) {
      out = rounded.toString();
    }
    return out;
  }

  function formatSciParts(mantissa, exp) {
    return `${mantissa}×10^${exp}`;
  }

  function sciTextToHTML(str) {
    if (!str.includes('×10^')) return esc(str).replace(/-/g, '−');
    const [m, e] = str.split('×10^');
    return `${esc(m).replace(/-/g, '−')}<span style="font-size:0.74em;margin-left:1px;">×10</span><sup style="font-size:0.6em;">${esc(e).replace(/-/g, '−')}</sup>`;
  }

  /* ENG notation with shift offset (0 = auto, +1 = ×1000, -1 = ÷1000 etc.) */
  function formatENG(val, shiftSteps = 0) {
    if (!Number.isFinite(val)) return 'Math ERROR';
    if (val === 0) return '0';
    const sign = val < 0 ? '-' : '';
    const ax = Math.abs(val);
    let exp = Math.floor(Math.log10(ax));
    let engExp = Math.floor(exp / 3) * 3;
    engExp -= shiftSteps * 3;
    let mant = ax / Math.pow(10, engExp);
    let mStr = Number(mant.toPrecision(10)).toString();
    return `${sign}${mStr}×10^${engExp}`;
  }

  /* DMS: decimal degrees -> d°m′s″ */
  function formatDMS(deg) {
    if (!Number.isFinite(deg)) return 'Math ERROR';
    const sign = deg < 0 ? '−' : '';
    const abs = Math.abs(deg);
    const d = Math.floor(abs + 1e-12);
    const mFloat = (abs - d) * 60;
    const m = Math.floor(mFloat + 1e-10);
    let s = (mFloat - m) * 60;
    s = Math.round(s * 100) / 100;
    if (s >= 60) { s = 0; }
    return `${sign}${d}°${m}′${s}″`;
  }

  /* Format complex number */
  function formatComplex(re, im, settings = {}, polar = false) {
    const cleanRe = Math.abs(re) < 1e-12 ? 0 : re;
    const cleanIm = Math.abs(im) < 1e-12 ? 0 : im;
    if (polar) {
      const r = Math.hypot(cleanRe, cleanIm);
      let theta = Math.atan2(cleanIm, cleanRe);
      if (settings.angleUnit === 'DEG') theta = theta * 180 / Math.PI;
      else if (settings.angleUnit === 'GRAD') theta = theta * 200 / Math.PI;
      return `${formatDecimal(r, settings)}∠${formatDecimal(theta, settings)}`;
    }
    if (cleanIm === 0) return formatDecimal(cleanRe, settings);
    if (cleanRe === 0) {
      if (Math.abs(cleanIm - 1) < 1e-12) return 'i';
      if (Math.abs(cleanIm + 1) < 1e-12) return '-i';
      return `${formatDecimal(cleanIm, settings)}i`;
    }
    const iSign = cleanIm < 0 ? '-' : '+';
    const ai = Math.abs(cleanIm);
    const iPart = Math.abs(ai - 1) < 1e-12 ? 'i' : `${formatDecimal(ai, settings)}i`;
    return `${formatDecimal(cleanRe, settings)}${iSign}${iPart}`;
  }

  /* Split a formatted MS decimal/sci string into { main, exp } for 7-segment display */
  function splitMSDisplay(str) {
    if (str.includes('×10^')) {
      const [m, e] = str.split('×10^');
      return { main: m, exp: e };
    }
    return { main: str, exp: null };
  }

  Casio.exact = {
    gcdBig,
    normFrac,
    numberToFraction,
    simplifySqrtInt,
    detectExact,
    exactToHTML,
    exactToText,
    formatDecimal,
    sciTextToHTML,
    formatENG,
    formatDMS,
    formatComplex,
    splitMSDisplay,
    esc
  };
})(window);
