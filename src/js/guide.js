/* ============================================================
   Model-Specific Educational Student Guide & Worked Examples
   ============================================================ */
(function (global) {
  const Casio = (global.CasioCalc = global.CasioCalc || {});

  const GUIDES = {
    esplus: {
      title: 'fx-991ES PLUS Quick Guide',
      intro: 'Natural-V.P.A.M. displays fractions, square roots, integrals, and summations exactly as printed in textbooks.',
      tips: [
        'Use the yellow SHIFT key for gold legends above buttons (e.g. SHIFT+MODE for SETUP, SHIFT+9 for CLR).',
        'Use the red ALPHA key for variables A–F, X, Y, M and e.',
        'Press S⇔D to toggle between exact answers (like 3/4 or √2/2) and decimals.',
        'Press ▲/▼ inside fractions, integrals, or powers to jump between boxes.',
        'Press SHIFT+CALC (SOLVE) to numerically solve equations for X.'
      ],
      examples: [
        {
          title: 'Exact Fraction + Radical',
          keys: ['□/□', '3', '▼', '4', '▶', '+', '√□', '2', '='],
          demo: () => [
            { tmpl: 'frac', slots: [['3'], ['4']] },
            { tok: '+' },
            { tmpl: 'sqrt', slots: [['2']] }
          ],
          note: 'Outputs (3+4√2)/4 — press S⇔D for 2.164213562.'
        },
        {
          title: 'Exact Trigonometry (DEG)',
          keys: ['sin', '6', '0', ')', '+', 'cos', '3', '0', ')', '='],
          demo: () => [
            { tok: 'sin(' }, { tok: '6' }, { tok: '0' }, { tok: ')' },
            { tok: '+' },
            { tok: 'cos(' }, { tok: '3' }, { tok: '0' }, { tok: ')' }
          ],
          note: 'Gives √3 exact!'
        },
        {
          title: 'Definite Integral ∫₀¹ x² dx',
          keys: ['∫□', 'ALPHA', 'X', 'x²', '▶', '0', '▲', '1', '='],
          demo: () => [
            { tmpl: 'int', slots: [[{ tok: 'X' }, { tok: '²' }], ['0'], ['1']] }
          ],
          note: 'Evaluates numerically to 1/3 (0.3333333333).'
        },
        {
          title: 'Summation Σ(x, 1, 100)',
          keys: ['SHIFT', 'log□', 'ALPHA', 'X', '▶', '1', '▲', '1', '0', '0', '='],
          demo: () => [
            { tmpl: 'sum', slots: [[{ tok: 'X' }], ['1'], ['1', '0', '0']] }
          ],
          note: 'Gives Gauss’s famous 5050.'
        },
        {
          title: 'Solve Quadratic Equation',
          keys: ['MODE', 'EQN (5)', 'ax²+bx+c=0 (3)'],
          openMode: 'EQN_QUAD',
          note: 'Enter a, b, c to get real or complex roots plus vertex.'
        }
      ]
    },
    ms: {
      title: 'fx-991MS Quick Guide',
      intro: 'Classic 2-line S-V.P.A.M. calculator with dot-matrix top line and 7-segment result display.',
      tips: [
        'Use the a b/c key to type fractions — they appear with the iconic ⌟ symbol (e.g. 3⌟4).',
        'Press SHIFT + a b/c (d/c) to switch between mixed and improper fraction output.',
        'Use EXP for scientific notation (×10ˣ) and SHIFT+EXP for π.',
        'Press MODE to switch between COMP, CMPLX, SD, REG, BASE, EQN, MAT, and VCT.',
        'DEL removes a character; SHIFT+DEL toggles Insert mode.'
      ],
      examples: [
        {
          title: 'Fraction Arithmetic (3/4 + 2/5)',
          keys: ['3', 'a b/c', '4', '+', '2', 'a b/c', '5', '='],
          demo: () => [
            { tok: '3' }, { tok: '⌟' }, { tok: '4' }, { tok: '+' }, { tok: '2' }, { tok: '⌟' }, { tok: '5' }
          ],
          note: 'Displays 1⌟3⌟20 (mixed number) — press a b/c to see decimal!'
        },
        {
          title: 'Combinations (10C3)',
          keys: ['1', '0', 'nCr', '3', '='],
          demo: () => [
            { tok: '1' }, { tok: '0' }, { tok: 'nCr' }, { tok: '3' }
          ],
          note: 'Equals 120.'
        },
        {
          title: 'Scientific Notation (EXP)',
          keys: ['6', '.', '0', '2', 'EXP', '2', '3', '÷', '2', '='],
          demo: () => [
            { tok: '6' }, { tok: '.' }, { tok: '0' }, { tok: '2' }, { tok: '×10^' }, { tok: '2' }, { tok: '3' }, { tok: '÷' }, { tok: '2' }
          ],
          note: 'Displays 3.01 ×10²³ on the 7-segment row.'
        },
        {
          title: 'Polar Conversion Pol(3, 4)',
          keys: ['Pol(', '3', ',', '4', ')', '='],
          demo: () => [
            { tok: 'Pol(' }, { tok: '3' }, { tok: ',' }, { tok: '4' }, { tok: ')' }
          ],
          note: 'Returns r=5, θ=53.13° and saves them to X and Y.'
        },
        {
          title: '1-Variable Statistics (SD)',
          keys: ['MODE', 'SD', 'enter values'],
          openMode: 'STAT_1VAR',
          note: 'Compute mean (x̄), Σx, σx, sx, Q1, Median, Q3.'
        }
      ]
    },
    cw: {
      title: 'fx-991CW ClassWiz Guide',
      intro: 'Modern menu-driven scientific calculator with icon HOME apps, high-res 4-gradation LCD, and dedicated FORMAT/CATALOG/TOOLS keys.',
      tips: [
        'Press HOME to browse apps using the ▲▼◀▶ pad and press OK to launch.',
        'There is no ALPHA key! Use x for the variable X, and VAR for A–F, X, Y.',
        'Press CATALOG for extra functions (∫, d/dx, Σ, Abs, nPr, nCr, constants, units).',
        'Press FORMAT after EXE to switch between Standard, Decimal, Mixed Fraction, ENG, and DMS!',
        'Press SETTINGS (gear) for Angle Unit, Fix/Sci/Norm, and Input/Output mode.'
      ],
      examples: [
        {
          title: 'Natural Fraction + Power',
          keys: ['□/□', '5', '▼', '2', '▶', '+', 'x²', '3', 'EXE'],
          demo: () => [
            { tmpl: 'frac', slots: [['5'], ['2']] },
            { tok: '+' },
            { tmpl: 'pow', slots: [['3'], ['2']] }
          ],
          note: 'Outputs 23/2 — press FORMAT to switch to 11 1/2 or 11.5!'
        },
        {
          title: 'Derivative d/dx(x³) at x = 2',
          keys: ['SHIFT', '°′″ (d/dx)', 'x', 'x^□', '3', '▶', '2', 'EXE'],
          demo: () => [
            { tmpl: 'deriv', slots: [[{ tmpl: 'pow', slots: [['X'], ['3']] }], ['2']] }
          ],
          note: 'Computes d/dx(x³)|ₓ₌₂ = 12!'
        },
        {
          title: 'Log with Custom Base log₂(64)',
          keys: ['log□', '2', '▶', '6', '4', 'EXE'],
          demo: () => [
            { tmpl: 'logbase', slots: [['2'], ['6', '4']] }
          ],
          note: 'Gives 6 directly.'
        },
        {
          title: 'Open Equation Solver App',
          keys: ['HOME', 'Equation', 'OK'],
          openMode: 'EQN_MENU',
          note: 'Solve 2/3-unknown simultaneous, quadratic & cubic equations.'
        },
        {
          title: 'Open Function Table App',
          keys: ['HOME', 'Table', 'OK'],
          openMode: 'TABLE_EDIT',
          note: 'Generate (x, f(x)) value tables for any function.'
        }
      ]
    }
  };

  function renderGuideHTML(model) {
    const g = GUIDES[model] || GUIDES.esplus;
    const tipsHTML = g.tips.map(t => `<li>${t}</li>`).join('');
    const exHTML = g.examples.map((ex, idx) => {
      const keyTags = ex.keys.map(k => {
        const cls = k.startsWith('SHIFT') ? 'gkey shift' : k.startsWith('ALPHA') ? 'gkey alpha' : 'gkey';
        return `<span class="${cls}">${k}</span>`;
      }).join('');
      return `
        <div class="guide-example">
          <div class="guide-example-title">${ex.title}</div>
          <div class="guide-keys">${keyTags}</div>
          <p>${ex.note}</p>
          <button type="button" class="guide-try-btn" data-guide-example="${idx}">Try on calculator</button>
        </div>
      `;
    }).join('');

    return `
      <div class="guide-section">
        <h4>${g.title}</h4>
        <p>${g.intro}</p>
      </div>
      <div class="guide-section">
        <h4>Key Tips</h4>
        <ul class="guide-tips">${tipsHTML}</ul>
      </div>
      <div class="guide-section">
        <h4>Worked Examples</h4>
        ${exHTML}
      </div>
    `;
  }

  Casio.guide = { GUIDES, renderGuideHTML };
})(window);
