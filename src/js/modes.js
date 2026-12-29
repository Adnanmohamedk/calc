/* ============================================================
   Specialized Casio Modes: EQN, MATRIX, VECTOR, STAT, TABLE
   ============================================================ */
(function (global) {
  const Casio = (global.CasioCalc = global.CasioCalc || {});
  const { formatDecimal, formatComplex, detectExact, exactToText } = Casio.exact;

  /* ---- EQN: 2×2 Linear Simultaneous ---- */
  function solveLinear2(a1, b1, c1, a2, b2, c2) {
    const det = a1 * b2 - a2 * b1;
    if (Math.abs(det) < 1e-12) {
      const same = Math.abs(a1 * c2 - a2 * c1) < 1e-10 && Math.abs(b1 * c2 - b2 * c1) < 1e-10;
      return { status: same ? 'Infinite Sol.' : 'No Solution', results: [] };
    }
    const x = (c1 * b2 - c2 * b1) / det;
    const y = (a1 * c2 - a2 * c1) / det;
    return {
      status: 'ok',
      results: [
        { label: 'X', value: Math.abs(x) < 1e-13 ? 0 : x },
        { label: 'Y', value: Math.abs(y) < 1e-13 ? 0 : y }
      ]
    };
  }

  /* ---- EQN: 3×3 Linear Simultaneous (Gaussian elimination with partial pivoting) ---- */
  function solveLinear3(rows) {
    const m = rows.map(r => r.slice());
    for (let col = 0; col < 3; col++) {
      let piv = col;
      for (let r = col + 1; r < 3; r++) {
        if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r;
      }
      if (Math.abs(m[piv][col]) < 1e-12) {
        return { status: 'No Unique Sol.', results: [] };
      }
      [m[col], m[piv]] = [m[piv], m[col]];
      for (let r = col + 1; r < 3; r++) {
        const f = m[r][col] / m[col][col];
        for (let k = col; k < 4; k++) m[r][k] -= f * m[col][k];
      }
    }
    const z = m[2][3] / m[2][2];
    const y = (m[1][3] - m[1][2] * z) / m[1][1];
    const x = (m[0][3] - m[0][1] * y - m[0][2] * z) / m[0][0];
    return {
      status: 'ok',
      results: [
        { label: 'X', value: Math.abs(x) < 1e-13 ? 0 : x },
        { label: 'Y', value: Math.abs(y) < 1e-13 ? 0 : y },
        { label: 'Z', value: Math.abs(z) < 1e-13 ? 0 : z }
      ]
    };
  }

  /* ---- EQN: Quadratic ax² + bx + c = 0 (real, repeated, complex + vertex) ---- */
  function solveQuadratic(a, b, c) {
    if (Math.abs(a) < 1e-14) {
      if (Math.abs(b) < 1e-14) return { status: 'No Solution', results: [] };
      return { status: 'ok', results: [{ label: 'X', value: -c / b }] };
    }
    const disc = b * b - 4 * a * c;
    const vx = -b / (2 * a);
    const vy = a * vx * vx + b * vx + c;
    const extLabel = a > 0 ? 'Min' : 'Max';
    const results = [];
    if (disc > 1e-12) {
      const sd = Math.sqrt(disc);
      results.push({ label: 'X₁', value: (-b + sd) / (2 * a) });
      results.push({ label: 'X₂', value: (-b - sd) / (2 * a) });
    } else if (Math.abs(disc) <= 1e-12) {
      results.push({ label: 'X', value: vx });
    } else {
      const sd = Math.sqrt(-disc) / (2 * a);
      results.push({ label: 'X₁', complex: { re: vx, im: Math.abs(sd) } });
      results.push({ label: 'X₂', complex: { re: vx, im: -Math.abs(sd) } });
    }
    results.push({ label: `${extLabel} X`, value: vx });
    results.push({ label: `${extLabel} Y`, value: vy });
    return { status: 'ok', results };
  }

  /* ---- EQN: Cubic ax³ + bx² + cx + d = 0 (Cardano/trigonometric) ---- */
  function solveCubic(a, b, c, d) {
    if (Math.abs(a) < 1e-14) return solveQuadratic(b, c, d);
    const A = b / a, B = c / a, C = d / a;
    const p = B - A * A / 3;
    const q = (2 * A * A * A) / 27 - (A * B) / 3 + C;
    const disc = (q * q) / 4 + (p * p * p) / 27;
    const shift = -A / 3;
    const results = [];

    if (disc > 1e-12) {
      const sd = Math.sqrt(disc);
      const u = Math.cbrt(-q / 2 + sd);
      const v = Math.cbrt(-q / 2 - sd);
      const x1 = u + v + shift;
      const re = -(u + v) / 2 + shift;
      const im = (Math.sqrt(3) / 2) * Math.abs(u - v);
      results.push({ label: 'X₁', value: x1 });
      results.push({ label: 'X₂', complex: { re, im } });
      results.push({ label: 'X₃', complex: { re, im: -im } });
    } else if (Math.abs(disc) <= 1e-12) {
      const u = Math.cbrt(-q / 2);
      results.push({ label: 'X₁', value: 2 * u + shift });
      results.push({ label: 'X₂', value: -u + shift });
    } else {
      const r = Math.sqrt(-p * p * p / 27);
      const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))));
      const m = 2 * Math.cbrt(r);
      const roots = [
        m * Math.cos(phi / 3) + shift,
        m * Math.cos((phi + 2 * Math.PI) / 3) + shift,
        m * Math.cos((phi + 4 * Math.PI) / 3) + shift
      ].sort((u, v) => v - u);
      roots.forEach((rv, i) => results.push({ label: `X${['₁','₂','₃'][i]}`, value: Math.abs(rv) < 1e-12 ? 0 : rv }));
    }
    return { status: 'ok', results };
  }

  /* ---- MATRIX helpers (up to 3×3) ---- */
  function matDet(m) {
    const n = m.length;
    if (n === 1) return m[0][0];
    if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
    return (
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
    );
  }

  function matTrn(m) {
    const r = m.length, c = m[0].length;
    return Array.from({ length: c }, (_, j) => Array.from({ length: r }, (_, i) => m[i][j]));
  }

  function matAdd(a, b) {
    if (a.length !== b.length || a[0].length !== b[0].length) throw { type: 'Dimension ERROR' };
    return a.map((row, i) => row.map((v, j) => v + b[i][j]));
  }

  function matSub(a, b) {
    if (a.length !== b.length || a[0].length !== b[0].length) throw { type: 'Dimension ERROR' };
    return a.map((row, i) => row.map((v, j) => v - b[i][j]));
  }

  function matMul(a, b) {
    if (a[0].length !== b.length) throw { type: 'Dimension ERROR' };
    return a.map((row, i) =>
      Array.from({ length: b[0].length }, (_, j) =>
        row.reduce((sum, v, k) => sum + v * b[k][j], 0)
      )
    );
  }

  function matInv(m) {
    const n = m.length;
    if (n !== m[0].length) throw { type: 'Dimension ERROR' };
    const det = matDet(m);
    if (Math.abs(det) < 1e-12) throw { type: 'Math ERROR', msg: 'Singular matrix' };
    if (n === 2) {
      return [
        [m[1][1] / det, -m[0][1] / det],
        [-m[1][0] / det, m[0][0] / det]
      ];
    }
    const cof = Array.from({ length: 3 }, (_, i) =>
      Array.from({ length: 3 }, (_, j) => {
        const minor = [];
        for (let r = 0; r < 3; r++) {
          if (r === i) continue;
          const row = [];
          for (let c = 0; c < 3; c++) if (c !== j) row.push(m[r][c]);
          minor.push(row);
        }
        return ((i + j) % 2 === 0 ? 1 : -1) * matDet(minor);
      })
    );
    return matTrn(cof).map(row => row.map(v => v / det));
  }

  /* ---- VECTOR helpers (3D) ---- */
  function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vCross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function vMag(a) { return Math.hypot(a[0], a[1], a[2]); }
  function vAngle(a, b, unit = 'DEG') {
    const ma = vMag(a), mb = vMag(b);
    if (ma === 0 || mb === 0) throw { type: 'Math ERROR' };
    const cos = Math.max(-1, Math.min(1, vDot(a, b) / (ma * mb)));
    const rad = Math.acos(cos);
    if (unit === 'DEG') return rad * 180 / Math.PI;
    if (unit === 'GRAD') return rad * 200 / Math.PI;
    return rad;
  }

  /* ---- STAT helpers (1-Var & 2-Var Linear Regression) ---- */
  function compute1Var(data) {
    const vals = data.filter(v => Number.isFinite(v));
    const n = vals.length;
    if (n === 0) return null;
    const sum = vals.reduce((a, b) => a + b, 0);
    const sum2 = vals.reduce((a, b) => a + b * b, 0);
    const mean = sum / n;
    const varPop = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
    const varSamp = n > 1 ? vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) : 0;
    const sorted = vals.slice().sort((a, b) => a - b);
    const median = arr => {
      const m = Math.floor(arr.length / 2);
      return arr.length % 2 === 1 ? arr[m] : (arr[m - 1] + arr[m]) / 2;
    };
    const q1 = n >= 2 ? median(sorted.slice(0, Math.floor(n / 2))) : sorted[0];
    const med = median(sorted);
    const q3 = n >= 2 ? median(sorted.slice(Math.ceil(n / 2))) : sorted[n - 1];
    return {
      n, sum, sum2, mean,
      sigmaX: Math.sqrt(Math.max(0, varPop)),
      sX: Math.sqrt(Math.max(0, varSamp)),
      min: sorted[0], max: sorted[n - 1],
      q1, med, q3
    };
  }

  function compute2VarReg(pairs) {
    const pts = pairs.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    const n = pts.length;
    if (n < 2) return null;
    const sx = pts.reduce((a, p) => a + p.x, 0);
    const sy = pts.reduce((a, p) => a + p.y, 0);
    const sxx = pts.reduce((a, p) => a + p.x * p.x, 0);
    const syy = pts.reduce((a, p) => a + p.y * p.y, 0);
    const sxy = pts.reduce((a, p) => a + p.x * p.y, 0);
    const denom = n * sxx - sx * sx;
    if (Math.abs(denom) < 1e-14) return null;
    const b = (n * sxy - sx * sy) / denom;
    const a = (sy - b * sx) / n;
    const rDen = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
    const r = rDen > 1e-14 ? (n * sxy - sx * sy) / rDen : 0;
    return { n, sx, sy, sxx, syy, sxy, a, b, r, meanX: sx / n, meanY: sy / n };
  }

  /* ---- Format helper for EQN/STAT result item ---- */
  function formatResultItem(item, settings, exactAllowed = true) {
    if (item.complex) {
      return formatComplex(item.complex.re, item.complex.im, settings, false);
    }
    if (exactAllowed) {
      const ex = detectExact(item.value);
      if (ex && ex.type !== 'pi' && ex.type !== 'sumrad') return exactToText(ex, false, false);
    }
    return formatDecimal(item.value, settings);
  }

  Casio.modes = {
    solveLinear2,
    solveLinear3,
    solveQuadratic,
    solveCubic,
    matDet, matTrn, matAdd, matSub, matMul, matInv,
    vAdd, vSub, vDot, vCross, vMag, vAngle,
    compute1Var,
    compute2VarReg,
    formatResultItem
  };
})(window);
