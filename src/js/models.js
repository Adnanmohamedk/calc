/* ============================================================
   Authentic Keyboards & Faceplates for:
   1. Casio fx-991ES PLUS (2nd Edition)
   2. Casio fx-991MS (S-V.P.A.M. 2nd Edition)
   3. Casio fx-991CW (ClassWiz)
   ============================================================ */
(function (global) {
  const Casio = (global.CasioCalc = global.CasioCalc || {});

  const FRAC_ICON = `<span class="k-frac"><span>□</span><span>□</span></span>`;
  const MIXED_ICON = `<span>□</span><span class="k-frac"><span>□</span><span>□</span></span>`;

  /* ---- 1. fx-991ES PLUS Key Definition ---- */
  const ES_KEYS = {
    topLeft: [
      { id: 'SHIFT', label: 'SHIFT', cls: 'es-key es-key-util', legS: '', legA: '', action: 'shift' },
      { id: 'ALPHA', label: 'ALPHA', cls: 'es-key es-key-util', legS: '', legA: '', action: 'alpha' },
      { id: 'CALC',  label: 'CALC',  cls: 'es-key es-key-sci small-text', legS: 'SOLVE', legA: '=', action: 'tok', tok: 'CALC', sAction: 'solve', aTok: '=' },
      { id: 'INT',   label: '∫□',    cls: 'es-key es-key-sci', legS: 'd/dx', legA: ':', action: 'tmpl', tmpl: 'int', sAction: 'tmpl', sTmpl: 'deriv', aTok: ':' }
    ],
    topRight: [
      { id: 'MODE', label: 'MODE',   cls: 'es-key es-key-util', legS: 'SETUP', legA: '', action: 'menu', menu: 'mode', sAction: 'menu', sMenu: 'setup' },
      { id: 'ON',   label: 'ON',     cls: 'es-key es-key-util', legS: '', legA: '', action: 'on' },
      { id: 'INV',  label: 'x⁻¹',    cls: 'es-key es-key-sci', legS: 'x!', legA: '', action: 'tok', tok: '⁻¹', sTok: '!' },
      { id: 'LOGB', label: 'log<sub>□</sub>', cls: 'es-key es-key-sci', legS: 'Σ', legA: '', action: 'tmpl', tmpl: 'logbase', sAction: 'tmpl', sTmpl: 'sum' }
    ],
    sci: [
      { id: 'FRAC', label: FRAC_ICON, cls: 'es-key es-key-sci', legS: MIXED_ICON, legA: '', action: 'tmpl', tmpl: 'frac', sAction: 'tmpl', sTmpl: 'mixed' },
      { id: 'SQRT', label: '√□',      cls: 'es-key es-key-sci', legS: '∛□', legA: '', action: 'tmpl', tmpl: 'sqrt', sAction: 'tmpl', sTmpl: 'cbrt' },
      { id: 'SQR',  label: 'x²',      cls: 'es-key es-key-sci', legS: 'x³', legA: '', action: 'powConst', exp: '2', sExp: '3' },
      { id: 'POW',  label: 'x<sup>□</sup>', cls: 'es-key es-key-sci', legS: 'ˣ√□', legA: '', action: 'tmpl', tmpl: 'pow', sAction: 'tmpl', sTmpl: 'nroot' },
      { id: 'LOG',  label: 'log',     cls: 'es-key es-key-sci', legS: '10<sup>□</sup>', legA: '', action: 'tok', tok: 'log(', sAction: 'pow10' },
      { id: 'LN',   label: 'ln',      cls: 'es-key es-key-sci', legS: 'e<sup>□</sup>', legA: 'e', action: 'tok', tok: 'ln(', sAction: 'powe', aTok: 'e' },

      { id: 'NEG',  label: '(−)',     cls: 'es-key es-key-sci', legS: '', legA: 'A', action: 'tok', tok: '-', aTok: 'A' },
      { id: 'DMS',  label: '°′″',     cls: 'es-key es-key-sci', legS: '←', legA: 'B', action: 'dms', sAction: 'dms', aTok: 'B' },
      { id: 'HYP',  label: 'hyp',     cls: 'es-key es-key-sci', legS: 'Abs', legA: 'C', action: 'menu', menu: 'hyp', sAction: 'tmpl', sTmpl: 'abs', aTok: 'C' },
      { id: 'SIN',  label: 'sin',     cls: 'es-key es-key-sci', legS: 'sin⁻¹', legA: 'D', action: 'tok', tok: 'sin(', sTok: 'sin⁻¹(', aTok: 'D' },
      { id: 'COS',  label: 'cos',     cls: 'es-key es-key-sci', legS: 'cos⁻¹', legA: 'E', action: 'tok', tok: 'cos(', sTok: 'cos⁻¹(', aTok: 'E' },
      { id: 'TAN',  label: 'tan',     cls: 'es-key es-key-sci', legS: 'tan⁻¹', legA: 'F', action: 'tok', tok: 'tan(', sTok: 'tan⁻¹(', aTok: 'F' },

      { id: 'RCL',  label: 'RCL',     cls: 'es-key es-key-sci small-text', legS: 'STO', legA: '', action: 'rcl', sAction: 'sto' },
      { id: 'ENG',  label: 'ENG',     cls: 'es-key es-key-sci small-text', legS: '←', legA: 'i', action: 'eng', sAction: 'engBack', aTok: 'i' },
      { id: 'LP',   label: '(',       cls: 'es-key es-key-sci', legS: '%', legA: '', action: 'tok', tok: '(', sTok: '%' },
      { id: 'RP',   label: ')',       cls: 'es-key es-key-sci', legS: ',', legA: 'X', action: 'tok', tok: ')', sTok: ',', aTok: 'X' },
      { id: 'SD',   label: 'S⇔D',     cls: 'es-key es-key-sci small-text', legS: 'b/c⇔d/c', legA: 'Y', action: 'sd', sAction: 'toggleMixed', aTok: 'Y' },
      { id: 'MPLUS',label: 'M+',      cls: 'es-key es-key-sci small-text', legS: 'M−', legA: 'M', action: 'mplus', sAction: 'mminus', aTok: 'M' }
    ],
    num: [
      { id: '7',   label: '7',   cls: 'es-key es-key-num', legS: 'CONST', legA: '', action: 'tok', tok: '7', sAction: 'menu', sMenu: 'const' },
      { id: '8',   label: '8',   cls: 'es-key es-key-num', legS: 'CONV',  legA: '', action: 'tok', tok: '8', sAction: 'menu', sMenu: 'conv' },
      { id: '9',   label: '9',   cls: 'es-key es-key-num', legS: 'CLR',   legA: '', action: 'tok', tok: '9', sAction: 'menu', sMenu: 'clr' },
      { id: 'DEL', label: 'DEL', cls: 'es-key es-key-accent', legS: 'INS', legA: '', action: 'del', sAction: 'toggleIns' },
      { id: 'AC',  label: 'AC',  cls: 'es-key es-key-accent', legS: 'OFF', legA: '', action: 'ac', sAction: 'off' },

      { id: '4',   label: '4',   cls: 'es-key es-key-num', legS: 'MATRIX', legA: '', action: 'tok', tok: '4', sAction: 'menu', sMenu: 'matrix' },
      { id: '5',   label: '5',   cls: 'es-key es-key-num', legS: 'VECTOR', legA: '', action: 'tok', tok: '5', sAction: 'menu', sMenu: 'vector' },
      { id: '6',   label: '6',   cls: 'es-key es-key-num', legS: '',       legA: '', action: 'tok', tok: '6' },
      { id: 'MUL', label: '×',   cls: 'es-key es-key-op',  legS: 'nPr',    legA: '', action: 'tok', tok: '×', sTok: 'nPr' },
      { id: 'DIV', label: '÷',   cls: 'es-key es-key-op',  legS: 'nCr',    legA: '', action: 'tok', tok: '÷', sTok: 'nCr' },

      { id: '1',   label: '1',   cls: 'es-key es-key-num', legS: 'STAT',  legA: '', action: 'tok', tok: '1', sAction: 'menu', sMenu: 'stat' },
      { id: '2',   label: '2',   cls: 'es-key es-key-num', legS: 'CMPLX', legA: '', action: 'tok', tok: '2', sAction: 'menu', sMenu: 'cmplx' },
      { id: '3',   label: '3',   cls: 'es-key es-key-num', legS: 'BASE',  legA: '', action: 'tok', tok: '3', sAction: 'menu', sMenu: 'base' },
      { id: 'ADD', label: '+',   cls: 'es-key es-key-op',  legS: 'Pol',   legA: '', action: 'tok', tok: '+', sTok: 'Pol(' },
      { id: 'SUB', label: '−',   cls: 'es-key es-key-op',  legS: 'Rec',   legA: '', action: 'tok', tok: '−', sTok: 'Rec(' },

      { id: '0',   label: '0',       cls: 'es-key es-key-num', legS: 'Rnd',  legA: '', action: 'tok', tok: '0', sTok: 'Rnd(' },
      { id: 'DOT', label: '.',       cls: 'es-key es-key-num', legS: 'Ran#', legA: 'RanInt', action: 'tok', tok: '.', sTok: 'Ran#', aTok: 'RanInt#(' },
      { id: 'EXP', label: '×10<sup>x</sup>', cls: 'es-key es-key-num small-text', legS: 'π', legA: 'e', action: 'tok', tok: '×10^', sTok: 'π', aTok: 'e' },
      { id: 'ANS', label: 'Ans',     cls: 'es-key es-key-op small-text', legS: 'DRG▸', legA: '', action: 'tok', tok: 'Ans', sAction: 'menu', sMenu: 'drg' },
      { id: 'EQ',  label: '=',       cls: 'es-key es-key-op', legS: '≈', legA: '', action: 'exec', sAction: 'execApprox' }
    ]
  };

  /* ---- 2. fx-991MS Key Definition ---- */
  const MS_KEYS = {
    topLeft: [
      { id: 'SHIFT', label: 'SHIFT', cls: 'ms-key ms-key-util', legS: '', legA: '', action: 'shift' },
      { id: 'ALPHA', label: 'ALPHA', cls: 'ms-key ms-key-util', legS: '', legA: '', action: 'alpha' },
      { id: 'INV',   label: 'x⁻¹',   cls: 'ms-key ms-key-sci', legS: 'x!', legA: '', action: 'tok', tok: '⁻¹', sTok: '!' },
      { id: 'NCR',   label: 'nCr',   cls: 'ms-key ms-key-sci small-text', legS: 'nPr', legA: '', action: 'tok', tok: 'nCr', sTok: 'nPr' }
    ],
    topRight: [
      { id: 'MODE', label: 'MODE', cls: 'ms-key ms-key-util', legS: 'CLR', legA: '', action: 'menu', menu: 'mode', sAction: 'menu', sMenu: 'clr' },
      { id: 'ON',   label: 'ON',   cls: 'ms-key ms-key-util', legS: '', legA: '', action: 'on' },
      { id: 'POL',  label: 'Pol(', cls: 'ms-key ms-key-sci small-text', legS: 'Rec(', legA: ':', action: 'tok', tok: 'Pol(', sTok: 'Rec(', aTok: ':' },
      { id: 'CUBE', label: 'x³',   cls: 'ms-key ms-key-sci', legS: '∛', legA: '', action: 'tok', tok: '³', sTok: '∛(' }
    ],
    sci: [
      { id: 'ABC',  label: 'a b/c', cls: 'ms-key ms-key-sci small-text', legS: 'd/c', legA: '', action: 'tok', tok: '⌟', sAction: 'toggleMixed' },
      { id: 'SQRT', label: '√',     cls: 'ms-key ms-key-sci', legS: '', legA: '', action: 'tok', tok: '√(' },
      { id: 'SQR',  label: 'x²',    cls: 'ms-key ms-key-sci', legS: '', legA: '', action: 'tok', tok: '²' },
      { id: 'POW',  label: '^',     cls: 'ms-key ms-key-sci', legS: 'ˣ√', legA: '', action: 'tok', tok: '^', sTok: 'ˣ√' },
      { id: 'LOG',  label: 'log',   cls: 'ms-key ms-key-sci', legS: '10ˣ', legA: '', action: 'tok', tok: 'log(', sTok: '10^(' },
      { id: 'LN',   label: 'ln',    cls: 'ms-key ms-key-sci', legS: 'eˣ', legA: 'e', action: 'tok', tok: 'ln(', sTok: 'exp(', aTok: 'e' },

      { id: 'NEG',  label: '(−)',   cls: 'ms-key ms-key-sci', legS: '', legA: 'A', action: 'tok', tok: '-', aTok: 'A' },
      { id: 'DMS',  label: '°′″',   cls: 'ms-key ms-key-sci', legS: '←', legA: 'B', action: 'dms', sAction: 'dms', aTok: 'B' },
      { id: 'HYP',  label: 'hyp',   cls: 'ms-key ms-key-sci', legS: '', legA: 'C', action: 'menu', menu: 'hyp', aTok: 'C' },
      { id: 'SIN',  label: 'sin',   cls: 'ms-key ms-key-sci', legS: 'sin⁻¹', legA: 'D', action: 'tok', tok: 'sin(', sTok: 'sin⁻¹(', aTok: 'D' },
      { id: 'COS',  label: 'cos',   cls: 'ms-key ms-key-sci', legS: 'cos⁻¹', legA: 'E', action: 'tok', tok: 'cos(', sTok: 'cos⁻¹(', aTok: 'E' },
      { id: 'TAN',  label: 'tan',   cls: 'ms-key ms-key-sci', legS: 'tan⁻¹', legA: 'F', action: 'tok', tok: 'tan(', sTok: 'tan⁻¹(', aTok: 'F' },

      { id: 'RCL',  label: 'RCL',   cls: 'ms-key ms-key-sci small-text', legS: 'STO', legA: '', action: 'rcl', sAction: 'sto' },
      { id: 'ENG',  label: 'ENG',   cls: 'ms-key ms-key-sci small-text', legS: '←', legA: 'i', action: 'eng', sAction: 'engBack', aTok: 'i' },
      { id: 'LP',   label: '(',     cls: 'ms-key ms-key-sci', legS: '', legA: '', action: 'tok', tok: '(' },
      { id: 'RP',   label: ')',     cls: 'ms-key ms-key-sci', legS: '', legA: 'X', action: 'tok', tok: ')', aTok: 'X' },
      { id: 'COMMA',label: ',',     cls: 'ms-key ms-key-sci', legS: ';', legA: 'Y', action: 'tok', tok: ',', sTok: ',', aTok: 'Y' },
      { id: 'MPLUS',label: 'M+',    cls: 'ms-key ms-key-sci small-text', legS: 'M−', legA: 'M', action: 'mplus', sAction: 'mminus', aTok: 'M' }
    ],
    num: [
      { id: '7',   label: '7',   cls: 'ms-key ms-key-num', legS: 'CONST', legA: '', action: 'tok', tok: '7', sAction: 'menu', sMenu: 'const' },
      { id: '8',   label: '8',   cls: 'ms-key ms-key-num', legS: 'CONV',  legA: '', action: 'tok', tok: '8', sAction: 'menu', sMenu: 'conv' },
      { id: '9',   label: '9',   cls: 'ms-key ms-key-num', legS: 'CLR',   legA: '', action: 'tok', tok: '9', sAction: 'menu', sMenu: 'clr' },
      { id: 'DEL', label: 'DEL', cls: 'ms-key ms-key-accent', legS: 'INS', legA: '', action: 'del', sAction: 'toggleIns' },
      { id: 'AC',  label: 'AC',  cls: 'ms-key ms-key-accent', legS: 'OFF', legA: '', action: 'ac', sAction: 'off' },

      { id: '4',   label: '4',   cls: 'ms-key ms-key-num', legS: 'MAT', legA: '', action: 'tok', tok: '4', sAction: 'menu', sMenu: 'matrix' },
      { id: '5',   label: '5',   cls: 'ms-key ms-key-num', legS: 'VCT', legA: '', action: 'tok', tok: '5', sAction: 'menu', sMenu: 'vector' },
      { id: '6',   label: '6',   cls: 'ms-key ms-key-num', legS: '',    legA: '', action: 'tok', tok: '6' },
      { id: 'MUL', label: '×',   cls: 'ms-key ms-key-op',  legS: '',    legA: '', action: 'tok', tok: '×' },
      { id: 'DIV', label: '÷',   cls: 'ms-key ms-key-op',  legS: '',    legA: '', action: 'tok', tok: '÷' },

      { id: '1',   label: '1',   cls: 'ms-key ms-key-num', legS: 'S-SUM', legA: '', action: 'tok', tok: '1', sAction: 'menu', sMenu: 'stat' },
      { id: '2',   label: '2',   cls: 'ms-key ms-key-num', legS: 'S-VAR', legA: '', action: 'tok', tok: '2', sAction: 'menu', sMenu: 'stat' },
      { id: '3',   label: '3',   cls: 'ms-key ms-key-num', legS: 'BASE',  legA: '', action: 'tok', tok: '3', sAction: 'menu', sMenu: 'base' },
      { id: 'ADD', label: '+',   cls: 'ms-key ms-key-op',  legS: '',      legA: '', action: 'tok', tok: '+' },
      { id: 'SUB', label: '−',   cls: 'ms-key ms-key-op',  legS: '',      legA: '', action: 'tok', tok: '−' },

      { id: '0',   label: '0',   cls: 'ms-key ms-key-num', legS: 'Rnd',  legA: '', action: 'tok', tok: '0', sTok: 'Rnd(' },
      { id: 'DOT', label: '.',   cls: 'ms-key ms-key-num', legS: 'Ran#', legA: '', action: 'tok', tok: '.', sTok: 'Ran#' },
      { id: 'EXP', label: 'EXP', cls: 'ms-key ms-key-num small-text', legS: 'π', legA: '', action: 'tok', tok: '×10^', sTok: 'π' },
      { id: 'ANS', label: 'Ans', cls: 'ms-key ms-key-op small-text',  legS: 'DRG▸', legA: '', action: 'tok', tok: 'Ans', sAction: 'menu', sMenu: 'drg' },
      { id: 'EQ',  label: '=',   cls: 'ms-key ms-key-op', legS: '%', legA: '', action: 'exec', sTok: '%' }
    ]
  };

  /* ---- 3. fx-991CW (ClassWiz) Key Definition ---- */
  const CW_KEYS = {
    navLeft: [
      { id: 'ON',   label: 'ON',   cls: 'cw-key cw-key-nav cw-key-on', legS: '', legA: '', action: 'on' },
      { id: 'HOME', label: '⌂ HOME', cls: 'cw-key cw-key-nav cw-key-home', legS: '', legA: '', action: 'menu', menu: 'cwHome' }
    ],
    navRight: [
      { id: 'SETTINGS', label: '⚙ SET', cls: 'cw-key cw-key-nav', legS: '', legA: '', action: 'menu', menu: 'setup' },
      { id: 'BACK',     label: '↩ BACK', cls: 'cw-key cw-key-nav', legS: '', legA: '', action: 'back' }
    ],
    meta: [
      { id: 'SHIFT',   label: 'SHIFT',   cls: 'cw-key cw-key-meta', legS: '', legA: '', action: 'shift' },
      { id: 'VAR',     label: 'VAR',     cls: 'cw-key cw-key-meta', legS: 'STO', legA: '', action: 'menu', menu: 'vars', sAction: 'sto' },
      { id: 'FX',      label: 'f(x)',    cls: 'cw-key cw-key-meta', legS: 'g(x)', legA: '', action: 'tok', tok: 'X', sAction: 'menu', sMenu: 'table' },
      { id: 'CATALOG', label: 'CATALOG', cls: 'cw-key cw-key-meta', legS: 'CONST', legA: '', action: 'menu', menu: 'catalog', sAction: 'menu', sMenu: 'const' },
      { id: 'TOOLS',   label: 'TOOLS',   cls: 'cw-key cw-key-meta', legS: 'CONV', legA: '', action: 'menu', menu: 'tools', sAction: 'menu', sMenu: 'conv' }
    ],
    sci: [
      { id: 'XVAR', label: 'x',      cls: 'cw-key cw-key-sci', legS: 'SOLVE', legA: '', action: 'tok', tok: 'X', sAction: 'solve' },
      { id: 'FRAC', label: FRAC_ICON,cls: 'cw-key cw-key-sci', legS: MIXED_ICON, legA: '', action: 'tmpl', tmpl: 'frac', sAction: 'tmpl', sTmpl: 'mixed' },
      { id: 'SQRT', label: '√□',     cls: 'cw-key cw-key-sci', legS: '∛□', legA: '', action: 'tmpl', tmpl: 'sqrt', sAction: 'tmpl', sTmpl: 'cbrt' },
      { id: 'SQR',  label: 'x²',     cls: 'cw-key cw-key-sci', legS: 'x³', legA: '', action: 'powConst', exp: '2', sExp: '3' },
      { id: 'POW',  label: 'x<sup>□</sup>', cls: 'cw-key cw-key-sci', legS: 'ˣ√□', legA: '', action: 'tmpl', tmpl: 'pow', sAction: 'tmpl', sTmpl: 'nroot' },
      { id: 'LOGB', label: 'log<sub>□</sub>', cls: 'cw-key cw-key-sci', legS: 'Σ', legA: '', action: 'tmpl', tmpl: 'logbase', sAction: 'tmpl', sTmpl: 'sum' },

      { id: 'NEG',  label: '(−)',    cls: 'cw-key cw-key-sci', legS: '∫□', legA: '', action: 'tok', tok: '-', sAction: 'tmpl', sTmpl: 'int' },
      { id: 'DMS',  label: '°′″',    cls: 'cw-key cw-key-sci', legS: 'd/dx', legA: '', action: 'dms', sAction: 'tmpl', sTmpl: 'deriv' },
      { id: 'INV',  label: 'x⁻¹',    cls: 'cw-key cw-key-sci', legS: 'x!', legA: '', action: 'tok', tok: '⁻¹', sTok: '!' },
      { id: 'SIN',  label: 'sin',    cls: 'cw-key cw-key-sci', legS: 'sin⁻¹', legA: '', action: 'tok', tok: 'sin(', sTok: 'sin⁻¹(' },
      { id: 'COS',  label: 'cos',    cls: 'cw-key cw-key-sci', legS: 'cos⁻¹', legA: '', action: 'tok', tok: 'cos(', sTok: 'cos⁻¹(' },
      { id: 'TAN',  label: 'tan',    cls: 'cw-key cw-key-sci', legS: 'tan⁻¹', legA: '', action: 'tok', tok: 'tan(', sTok: 'tan⁻¹(' },

      { id: 'LN',   label: 'ln',     cls: 'cw-key cw-key-sci', legS: 'e<sup>□</sup>', legA: '', action: 'tok', tok: 'ln(', sAction: 'powe' },
      { id: 'LOG',  label: 'log',    cls: 'cw-key cw-key-sci', legS: '10<sup>□</sup>', legA: '', action: 'tok', tok: 'log(', sAction: 'pow10' },
      { id: 'ENG',  label: 'ENG',    cls: 'cw-key cw-key-sci small-text', legS: 'Abs', legA: '', action: 'eng', sAction: 'tmpl', sTmpl: 'abs' },
      { id: 'LP',   label: '(',      cls: 'cw-key cw-key-sci', legS: '%', legA: '', action: 'tok', tok: '(', sTok: '%' },
      { id: 'RP',   label: ')',      cls: 'cw-key cw-key-sci', legS: ',', legA: '', action: 'tok', tok: ')', sTok: ',' },
      { id: 'ANS',  label: 'Ans',    cls: 'cw-key cw-key-sci small-text', legS: 'PreAns', legA: '', action: 'tok', tok: 'Ans', sTok: 'PreAns' }
    ],
    num: [
      { id: '7',   label: '7',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '7' },
      { id: '8',   label: '8',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '8' },
      { id: '9',   label: '9',   cls: 'cw-key cw-key-num', legS: 'CLR', legA: '', action: 'tok', tok: '9', sAction: 'menu', sMenu: 'clr' },
      { id: 'DEL', label: '⌫',   cls: 'cw-key cw-key-accent', legS: 'INS', legA: '', action: 'del', sAction: 'toggleIns' },
      { id: 'AC',  label: 'AC',  cls: 'cw-key cw-key-accent', legS: 'OFF', legA: '', action: 'ac', sAction: 'off' },

      { id: '4',   label: '4',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '4' },
      { id: '5',   label: '5',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '5' },
      { id: '6',   label: '6',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '6' },
      { id: 'MUL', label: '×',   cls: 'cw-key cw-key-op',  legS: 'nPr', legA: '', action: 'tok', tok: '×', sTok: 'nPr' },
      { id: 'DIV', label: '÷',   cls: 'cw-key cw-key-op',  legS: 'nCr', legA: '', action: 'tok', tok: '÷', sTok: 'nCr' },

      { id: '1',   label: '1',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '1' },
      { id: '2',   label: '2',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '2' },
      { id: '3',   label: '3',   cls: 'cw-key cw-key-num', legS: '', legA: '', action: 'tok', tok: '3' },
      { id: 'ADD', label: '+',   cls: 'cw-key cw-key-op',  legS: 'Pol', legA: '', action: 'tok', tok: '+', sTok: 'Pol(' },
      { id: 'SUB', label: '−',   cls: 'cw-key cw-key-op',  legS: 'Rec', legA: '', action: 'tok', tok: '−', sTok: 'Rec(' },

      { id: '0',   label: '0',      cls: 'cw-key cw-key-num', legS: 'Rnd', legA: '', action: 'tok', tok: '0', sTok: 'Rnd(' },
      { id: 'DOT', label: '.',      cls: 'cw-key cw-key-num', legS: 'i',   legA: '', action: 'tok', tok: '.', sTok: 'i' },
      { id: 'EXP', label: '×10<sup>x</sup>', cls: 'cw-key cw-key-num small-text', legS: 'π', legA: 'e', action: 'tok', tok: '×10^', sTok: 'π', aTok: 'e' },
      { id: 'FMT', label: 'FORMAT', cls: 'cw-key cw-key-op small-text', legS: 'DRG▸', legA: '', action: 'menu', menu: 'format', sAction: 'menu', sMenu: 'drg' },
      { id: 'EXE', label: 'EXE',    cls: 'cw-key cw-key-exe', legS: '≈', legA: '', action: 'exec', sAction: 'execApprox' }
    ]
  };

  /* Helper to render a key wrapper with its SHIFT/ALPHA legends */
  function renderKey(k) {
    const hasLeg = k.legS || k.legA;
    const legHTML = hasLeg
      ? `<div class="key-legend"><span class="leg-s">${k.legS || ''}</span><span class="leg-a">${k.legA || ''}</span></div>`
      : `<div class="key-legend"></div>`;
    return `<div class="calc-key-wrap">${legHTML}<button type="button" class="${k.cls}" data-key-id="${k.id}">${k.label}</button></div>`;
  }

  function renderESPlus() {
    return `
      <div class="calc-esplus" id="calc-shell">
        <div class="es-head">
          <div class="es-brand-col">
            <div class="es-brand">CASIO</div>
            <div class="es-model">fx-991ES PLUS</div>
            <div class="es-subbrand">NATURAL-V.P.A.M.</div>
          </div>
          <div class="es-solar-col">
            <div class="es-solar" title="Solar Cell (Two Way Power)"></div>
            <div class="es-two-way">TWO WAY POWER</div>
          </div>
        </div>
        <div class="es-edition-bar">
          <span>2nd edition</span>
          <span>417 FUNCTIONS</span>
        </div>
        <div class="es-lcd-bezel">
          <div class="es-lcd" id="calc-lcd">
            <div class="es-status" id="lcd-status"></div>
            <div class="es-screen-body" id="lcd-body"></div>
          </div>
        </div>
        <div class="es-keypad">
          <div class="es-top-deck">
            ${renderKey(ES_KEYS.topLeft[0])}
            ${renderKey(ES_KEYS.topLeft[1])}
            <div class="es-dpad-slot">
              <div class="es-replay">
                <span class="es-replay-label">REPLAY</span>
                <button type="button" class="es-dpad-btn es-dpad-up"    data-nav="up"    aria-label="Up">▲</button>
                <button type="button" class="es-dpad-btn es-dpad-down"  data-nav="down"  aria-label="Down">▼</button>
                <button type="button" class="es-dpad-btn es-dpad-left"  data-nav="left"  aria-label="Left">◀</button>
                <button type="button" class="es-dpad-btn es-dpad-right" data-nav="right" aria-label="Right">▶</button>
              </div>
            </div>
            ${renderKey(ES_KEYS.topRight[0])}
            ${renderKey(ES_KEYS.topRight[1])}
            ${renderKey(ES_KEYS.topLeft[2])}
            ${renderKey(ES_KEYS.topLeft[3])}
            ${renderKey(ES_KEYS.topRight[2])}
            ${renderKey(ES_KEYS.topRight[3])}
          </div>
          <div class="es-sci-grid">${ES_KEYS.sci.map(renderKey).join('')}</div>
          <div class="es-num-grid">${ES_KEYS.num.map(renderKey).join('')}</div>
        </div>
      </div>
    `;
  }

  function renderMS() {
    return `
      <div class="calc-ms" id="calc-shell">
        <div class="ms-head">
          <div class="ms-brand-col">
            <div class="ms-brand">CASIO</div>
            <div class="ms-model">fx-991MS</div>
            <div class="ms-subbrand">S-V.P.A.M.</div>
          </div>
          <div class="ms-solar-col">
            <div class="ms-solar" title="Solar Cell (Two Way Power)"></div>
            <div class="ms-two-way">TWO WAY POWER</div>
          </div>
        </div>
        <div class="ms-lcd-bezel">
          <div class="ms-lcd" id="calc-lcd">
            <div class="ms-status" id="lcd-status"></div>
            <div class="ms-screen-body" id="lcd-body"></div>
          </div>
        </div>
        <div class="ms-keypad">
          <div class="ms-top-deck">
            ${renderKey(MS_KEYS.topLeft[0])}
            ${renderKey(MS_KEYS.topLeft[1])}
            <div class="ms-dpad-slot">
              <div class="ms-replay">
                <span class="ms-replay-label">REPLAY</span>
                <button type="button" class="ms-dpad-btn ms-dpad-up"    data-nav="up"    aria-label="Up">▲</button>
                <button type="button" class="ms-dpad-btn ms-dpad-down"  data-nav="down"  aria-label="Down">▼</button>
                <button type="button" class="ms-dpad-btn ms-dpad-left"  data-nav="left"  aria-label="Left">◀</button>
                <button type="button" class="ms-dpad-btn ms-dpad-right" data-nav="right" aria-label="Right">▶</button>
              </div>
            </div>
            ${renderKey(MS_KEYS.topRight[0])}
            ${renderKey(MS_KEYS.topRight[1])}
            ${renderKey(MS_KEYS.topLeft[2])}
            ${renderKey(MS_KEYS.topLeft[3])}
            ${renderKey(MS_KEYS.topRight[2])}
            ${renderKey(MS_KEYS.topRight[3])}
          </div>
          <div class="ms-sci-grid">${MS_KEYS.sci.map(renderKey).join('')}</div>
          <div class="ms-num-grid">${MS_KEYS.num.map(renderKey).join('')}</div>
        </div>
      </div>
    `;
  }

  function renderCW() {
    return `
      <div class="calc-cw" id="calc-shell">
        <div class="cw-head">
          <div class="cw-brand-col">
            <div class="cw-brand">CASIO</div>
            <div class="cw-model-line">
              <span class="cw-model">fx-991CW</span>
              <span class="cw-subbrand">CLASSWIZ</span>
            </div>
          </div>
          <div class="cw-solar" title="Solar Panel"></div>
        </div>
        <div class="cw-lcd-bezel">
          <div class="cw-lcd" id="calc-lcd">
            <div class="cw-status" id="lcd-status"></div>
            <div class="cw-screen-body" id="lcd-body"></div>
          </div>
        </div>
        <div class="cw-keypad">
          <div class="cw-nav-deck">
            ${renderKey(CW_KEYS.navLeft[0])}
            <div class="cw-dpad-slot">
              <div class="cw-dpad">
                <button type="button" class="cw-dpad-btn cw-dpad-up"    data-nav="up"    aria-label="Up">▲</button>
                <button type="button" class="cw-dpad-btn cw-dpad-down"  data-nav="down"  aria-label="Down">▼</button>
                <button type="button" class="cw-dpad-btn cw-dpad-left"  data-nav="left"  aria-label="Left">◀</button>
                <button type="button" class="cw-dpad-btn cw-dpad-right" data-nav="right" aria-label="Right">▶</button>
                <button type="button" class="cw-ok-btn" data-nav="ok" aria-label="OK">OK</button>
              </div>
            </div>
            ${renderKey(CW_KEYS.navRight[0])}
            ${renderKey(CW_KEYS.navLeft[1])}
            ${renderKey(CW_KEYS.navRight[1])}
          </div>
          <div class="cw-meta-row">${CW_KEYS.meta.map(renderKey).join('')}</div>
          <div class="cw-sci-grid">${CW_KEYS.sci.map(renderKey).join('')}</div>
          <div class="cw-num-grid">${CW_KEYS.num.map(renderKey).join('')}</div>
        </div>
      </div>
    `;
  }

  function getKeyMap(model) {
    const src = model === 'ms' ? MS_KEYS : model === 'cw' ? CW_KEYS : ES_KEYS;
    const map = {};
    Object.values(src).forEach(group => {
      if (Array.isArray(group)) group.forEach(k => { map[k.id] = k; });
    });
    return map;
  }

  const MODEL_META = {
    esplus: { name: 'fx-991ES PLUS', short: 'ES PLUS', natural: true },
    ms:     { name: 'fx-991MS',      short: 'MS',      natural: false },
    cw:     { name: 'fx-991CW',      short: 'CW',      natural: true }
  };

  Casio.models = {
    MODEL_META,
    renderESPlus,
    renderMS,
    renderCW,
    getKeyMap
  };
})(window);
