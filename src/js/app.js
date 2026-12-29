/* ============================================================
   Casio Scientific Calculator Lab — Main Interactive Controller
   Supports: fx-991ES PLUS, fx-991MS, fx-991CW (ClassWiz)
   ============================================================ */
(function (global) {
  const Casio = global.CasioCalc;
  const Expr = Casio.expr;
  const Eng = Casio.engine;
  const Exact = Casio.exact;
  const Modes = Casio.modes;
  const Models = Casio.models;
  const Guide = Casio.guide;

  /* ---- Application State ---- */
  const state = {
    model: 'esplus',       // 'esplus' | 'ms' | 'cw'
    powerOn: true,
    mode: 'COMP',          // 'COMP' | 'CMPLX' | 'BASE' | 'EQN' | 'STAT' | 'TABLE' | 'MATRIX' | 'VECTOR'
    angleUnit: 'DEG',      // 'DEG' | 'RAD' | 'GRAD'
    mathIO: true,          // Natural Display I/O (ES PLUS / CW)
    numberFormat: 'NORM1', // 'NORM1' | 'NORM2' | 'FIX' | 'SCI'
    formatDigits: 3,
    base: 'DEC',           // 'DEC' | 'HEX' | 'BIN' | 'OCT'
    shift: false,
    alpha: false,
    stoPending: false,
    rclPending: false,

    editor: Expr.createEditor(),
    justEvaluated: false,
    lastResult: null,      // { kind: 'real'|'complex'|'base'|'multi', value, exact, text, multi }
    displayMode: 'exact',  // 'exact' | 'decimal' | 'mixed' | 'dms' | 'eng' | 'polar'
    engShift: 0,
    error: null,           // { type, msg }

    ans: 0,
    preAns: 0,
    vars: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 },

    history: [],           // [{ model, mode, exprText, ansText, editorSnapshot }]
    replayIdx: -1,

    // Active LCD overlay/screen: null (normal calc) or { type, ... }
    screen: null,

    // Persisted mode data
    matrices: {
      A: [[1, 2], [3, 4]],
      B: [[5, 6], [7, 8]],
      C: [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    },
    vectors: {
      A: [1, 2, 3],
      B: [4, -1, 2]
    },
    statData1: [10, 12, 15, 18, 20, 25],
    statData2: [
      { x: 1, y: 2.1 },
      { x: 2, y: 3.9 },
      { x: 3, y: 6.2 },
      { x: 4, y: 7.8 },
      { x: 5, y: 10.1 }
    ],
    tableCfg: { expr: 'X^2 - 2*X - 3', start: -2, end: 4, step: 1 }
  };

  /* ---- DOM References ---- */
  const landingView = document.getElementById('landing-view');
  const workspaceView = document.getElementById('workspace-view');
  const calcMount = document.getElementById('calculator-mount');
  const activeModelLabel = document.getElementById('active-model-label');
  const activeModeBadge = document.getElementById('active-mode-badge');
  const sidePanel = document.getElementById('side-panel');
  const sideBackdrop = document.getElementById('side-backdrop');
  const panelGuide = document.getElementById('panel-guide');
  const panelHistory = document.getElementById('panel-history');
  const panelMemory = document.getElementById('panel-memory');
  const historyList = document.getElementById('history-list');
  const memoryGrid = document.getElementById('memory-grid');
  const toastEl = document.getElementById('last-key-toast');

  let lcdStatusEl = null;
  let lcdBodyEl = null;
  let keyMap = {};
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.opacity = '0.55'; }, 1600);
  }

  /* ---- View Switching ---- */
  function openModel(model) {
    state.model = model;
    state.shift = false;
    state.alpha = false;
    state.stoPending = false;
    state.rclPending = false;
    state.error = null;
    state.screen = null;
    state.powerOn = true;
    state.mathIO = model !== 'ms';
    if (model === 'ms' && state.displayMode === 'exact') state.displayMode = 'decimal';

    landingView.classList.add('hidden');
    workspaceView.classList.remove('hidden');

    mountCalculator();
    updateTopBar();
    renderGuide();
    renderMemory();
    renderHistory();
    renderLCD();
    showToast(`Loaded ${Models.MODEL_META[model].name} — ready for calculations`);
  }

  function backToLanding() {
    workspaceView.classList.add('hidden');
    landingView.classList.remove('hidden');
  }

  function mountCalculator() {
    const html = state.model === 'ms' ? Models.renderMS()
               : state.model === 'cw' ? Models.renderCW()
               : Models.renderESPlus();
    calcMount.innerHTML = html;
    keyMap = Models.getKeyMap(state.model);
    lcdStatusEl = document.getElementById('lcd-status');
    lcdBodyEl = document.getElementById('lcd-body');

    // Bind button clicks
    calcMount.querySelectorAll('[data-key-id]').forEach(btn => {
      btn.addEventListener('click', () => handleKey(btn.dataset.keyId));
    });
    calcMount.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => handleNav(btn.dataset.nav));
    });
  }

  function updateTopBar() {
    activeModelLabel.textContent = Models.MODEL_META[state.model].name;
    activeModeBadge.textContent = state.mode === 'BASE' ? `BASE:${state.base}` : state.mode;
    document.querySelectorAll('.switch-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.switch === state.model);
    });
  }

  /* ---- Key Visual Feedback & Modifiers ---- */
  function updateModifierVisuals() {
    const sBtn = calcMount.querySelector('[data-key-id="SHIFT"]');
    const aBtn = calcMount.querySelector('[data-key-id="ALPHA"]');
    if (sBtn) sBtn.classList.toggle('shift-active', state.shift);
    if (aBtn) aBtn.classList.toggle('alpha-active', state.alpha);
  }

  function flashKey(keyId) {
    const btn = calcMount.querySelector(`[data-key-id="${keyId}"]`);
    if (!btn) return;
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 100);
  }

  /* ---- Main Key Handler ---- */
  function handleKey(keyId) {
    const def = keyMap[keyId];
    if (!def) return;
    flashKey(keyId);

    // If calculator is OFF, only ON wakes it
    if (!state.powerOn) {
      if (keyId === 'ON') {
        state.powerOn = true;
        state.error = null;
        state.screen = null;
        Casio.audio.click('exec');
        renderLCD();
        showToast('Powered ON');
      }
      return;
    }

    // Audio feedback
    if (def.action === 'exec') Casio.audio.click('exec');
    else if (def.action === 'ac' || def.action === 'del') Casio.audio.click('clear');
    else Casio.audio.click('normal');

    // Error state: AC cancels, left/right jumps to expression
    if (state.error) {
      if (keyId === 'AC' || keyId === 'ON' || keyId === 'BACK') {
        state.error = null;
        renderLCD();
        return;
      }
      return;
    }

    // SHIFT / ALPHA toggles
    if (def.action === 'shift') {
      state.shift = !state.shift;
      if (state.shift) state.alpha = false;
      updateModifierVisuals();
      renderStatus();
      showToast(state.shift ? 'SHIFT active — press a key for its yellow function' : 'SHIFT off');
      return;
    }
    if (def.action === 'alpha') {
      state.alpha = !state.alpha;
      if (state.alpha) state.shift = false;
      updateModifierVisuals();
      renderStatus();
      showToast(state.alpha ? 'ALPHA active — press a key for its red letter/variable' : 'ALPHA off');
      return;
    }

    // STO / RCL pending variable selection (A-F, X, Y, M)
    if (state.stoPending || state.rclPending) {
      const varLetter = def.aTok || (['NEG','DMS','HYP','SIN','COS','TAN','RP','SD','COMMA','MPLUS'].includes(keyId) ? def.legA : null);
      if (varLetter && /^[A-FMXY]$/.test(varLetter)) {
        if (state.stoPending) {
          const val = state.lastResult && state.lastResult.kind === 'real' ? state.lastResult.value : state.ans;
          state.vars[varLetter] = val;
          state.stoPending = false;
          state.shift = false;
          state.alpha = false;
          showToast(`Stored ${Exact.formatDecimal(val, state)} → ${varLetter}`);
          renderMemory();
          renderStatus();
          renderLCD();
          return;
        }
        if (state.rclPending) {
          state.rclPending = false;
          state.shift = false;
          state.alpha = false;
          if (state.justEvaluated) { Expr.clear(state.editor); state.justEvaluated = false; }
          Expr.insertTok(state.editor, varLetter);
          showToast(`Recalled ${varLetter} = ${Exact.formatDecimal(state.vars[varLetter], state)}`);
          renderStatus();
          renderLCD();
          return;
        }
      }
      if (keyId === 'AC' || keyId === 'BACK') {
        state.stoPending = false;
        state.rclPending = false;
        renderStatus();
        return;
      }
    }

    // Number shortcuts inside interactive LCD menus!
    if (state.screen && state.screen.type === 'menu' && !state.shift && !state.alpha && /^[1-9]$/.test(keyId)) {
      const idx = parseInt(keyId, 10) - 1;
      if (idx < state.screen.items.length) {
        selectMenuItem(state.screen.items[idx]);
        return;
      }
    }

    // Handle active sub-screen special actions (AC, BACK, DEL, EXEC/EQ)
    if (state.screen) {
      if (keyId === 'AC' || keyId === 'ON') {
        state.screen = null;
        state.shift = false;
        state.alpha = false;
        renderLCD();
        updateModifierVisuals();
        return;
      }
      if (keyId === 'BACK') {
        if (state.screen.parent) {
          state.screen = state.screen.parent;
        } else {
          state.screen = null;
        }
        renderLCD();
        return;
      }
      // Inside numeric input sub-screens (EQN/MATRIX/VECTOR/STAT/TABLE/SOLVE/CALC)
      if (handleSubScreenKey(keyId, def)) return;
    }

    // Resolve SHIFT / ALPHA / Normal action
    const useShift = state.shift;
    const useAlpha = state.alpha;
    state.shift = false;
    state.alpha = false;
    updateModifierVisuals();

    // SHIFT overrides
    if (useShift) {
      if (def.sAction === 'off') { state.powerOn = false; state.screen = null; renderLCD(); showToast('OFF — press ON to turn back on'); return; }
      if (def.sAction === 'menu') { openMenu(def.sMenu); return; }
      if (def.sAction === 'tmpl') { prepareEditForInsert(); insertTemplateHelper(def.sTmpl); renderLCD(); return; }
      if (def.sAction === 'toggleIns') { state.editor.insMode = !state.editor.insMode; showToast(state.editor.insMode ? 'Insert mode' : 'Overwrite mode'); renderLCD(); return; }
      if (def.sAction === 'toggleMixed') { toggleMixedResult(); return; }
      if (def.sAction === 'sto') { state.stoPending = true; showToast('STO — press a variable key (A–F, X, Y, M)'); renderStatus(); return; }
      if (def.sAction === 'mminus') { applyMemDelta(-1); return; }
      if (def.sAction === 'engBack') { shiftENG(-1); return; }
      if (def.sAction === 'dms') { toggleDMSResult(); return; }
      if (def.sAction === 'pow10') {
        prepareEditForInsert();
        Expr.insertTok(state.editor, '10');
        Expr.insertTemplate(state.editor, 'pow', 2, 1, true);
        renderLCD();
        return;
      }
      if (def.sAction === 'powe') {
        prepareEditForInsert();
        Expr.insertTok(state.editor, 'e');
        Expr.insertTemplate(state.editor, 'pow', 2, 1, true);
        renderLCD();
        return;
      }
      if (def.sAction === 'solve') { openSolveScreen(); return; }
      if (def.sAction === 'execApprox') { evaluateCurrent(true); return; }
      if (def.sExp) { prepareEditForInsert(); insertPowerConst(def.sExp); renderLCD(); return; }
      if (def.sTok) {
        if (def.sTok === '%' && state.justEvaluated && state.lastResult && state.lastResult.kind === 'real') {
          Expr.clear(state.editor);
          Expr.insertTok(state.editor, 'Ans');
          Expr.insertTok(state.editor, '%');
          state.justEvaluated = false;
          evaluateCurrent(false);
          return;
        }
        prepareEditForInsert(def.sTok);
        Expr.insertTok(state.editor, def.sTok);
        renderLCD();
        return;
      }
      renderLCD();
      return;
    }

    // ALPHA overrides
    if (useAlpha) {
      if (def.aTok) {
        prepareEditForInsert(def.aTok);
        Expr.insertTok(state.editor, def.aTok);
        renderLCD();
      }
      return;
    }

    // Normal actions
    switch (def.action) {
      case 'on':
        Expr.clear(state.editor);
        state.error = null;
        state.screen = null;
        state.justEvaluated = false;
        state.lastResult = null;
        renderLCD();
        break;
      case 'ac':
        Expr.clear(state.editor);
        state.error = null;
        state.justEvaluated = false;
        state.lastResult = null;
        state.replayIdx = -1;
        renderLCD();
        break;
      case 'back':
        state.screen = null;
        renderLCD();
        break;
      case 'del':
        if (state.justEvaluated) {
          state.justEvaluated = false;
        } else {
          Expr.backspace(state.editor);
        }
        renderLCD();
        break;
      case 'menu':
        openMenu(def.menu);
        break;
      case 'tmpl':
        prepareEditForInsert();
        insertTemplateHelper(def.tmpl);
        renderLCD();
        break;
      case 'powConst':
        prepareEditForInsert(def.exp === '2' ? '²' : '³');
        insertPowerConst(def.exp);
        renderLCD();
        break;
      case 'tok':
        if (def.tok === 'CALC') { openCalcScreen(); return; }
        // In MS mode, pressing a b/c right after evaluation toggles fraction ↔ decimal!
        if (state.model === 'ms' && keyId === 'ABC' && state.justEvaluated && state.lastResult && state.lastResult.kind === 'real') {
          toggleSD();
          return;
        }
        prepareEditForInsert(def.tok);
        Expr.insertTok(state.editor, def.tok);
        renderLCD();
        break;
      case 'exec':
        evaluateCurrent(false);
        break;
      case 'sd':
        toggleSD();
        break;
      case 'eng':
        shiftENG(1);
        break;
      case 'dms':
        if (state.justEvaluated && state.lastResult && state.lastResult.kind === 'real') {
          toggleDMSResult();
        } else {
          prepareEditForInsert('°');
          Expr.insertTok(state.editor, '°');
          renderLCD();
        }
        break;
      case 'mplus':
        applyMemDelta(1);
        break;
      case 'rcl':
        state.rclPending = true;
        showToast('RCL — press a variable key (A–F, X, Y, M)');
        renderStatus();
        break;
    }
  }

  function insertPowerConst(expStr) {
    if (state.model === 'ms' || !state.mathIO) {
      Expr.insertTok(state.editor, expStr === '2' ? '²' : '³');
    } else {
      Expr.insertTemplate(state.editor, 'pow', 2, 0, true);
      const frame = state.editor.path[state.editor.path.length - 1];
      if (frame && frame.parent && frame.parent.type === 'pow' && frame.parent.slots[0].length > 0) {
        // Put exponent in slot[1] and exit template
        state.editor.path.pop();
        frame.parent.slots[1].push({ id: Date.now() + Math.random(), type: 'tok', text: expStr });
        state.editor.cursor = frame.ownerIdx + 1;
      } else if (frame && frame.parent && frame.parent.type === 'pow') {
        // Base is empty: pre-fill exponent with 2/3, keep cursor inside base slot[0]!
        frame.parent.slots[1].push({ id: Date.now() + Math.random(), type: 'tok', text: expStr });
      }
    }
  }

  function insertTemplateHelper(tmpl) {
    if (state.model === 'ms' && tmpl !== 'frac') {
      // MS uses linear symbols
      const map = { sqrt: '√(', cbrt: '∛(', nroot: 'ˣ√', pow: '^', logbase: 'log(', abs: 'Abs(', int: '∫(', deriv: 'd/dx(', sum: 'Σ(' };
      Expr.insertTok(state.editor, map[tmpl] || '');
      return;
    }
    if (tmpl === 'frac') Expr.insertTemplate(state.editor, 'frac', 2, 0, true);
    else if (tmpl === 'mixed') Expr.insertTemplate(state.editor, 'mixed', 3, 0, false);
    else if (tmpl === 'sqrt') Expr.insertTemplate(state.editor, 'sqrt', 1, 0, false);
    else if (tmpl === 'cbrt') Expr.insertTemplate(state.editor, 'cbrt', 1, 0, false);
    else if (tmpl === 'nroot') Expr.insertTemplate(state.editor, 'nroot', 2, 0, true);
    else if (tmpl === 'pow') Expr.insertTemplate(state.editor, 'pow', 2, 0, true);
    else if (tmpl === 'logbase') Expr.insertTemplate(state.editor, 'logbase', 2, 0, false);
    else if (tmpl === 'abs') Expr.insertTemplate(state.editor, 'abs', 1, 0, false);
    else if (tmpl === 'int') Expr.insertTemplate(state.editor, 'int', 3, 0, false);
    else if (tmpl === 'deriv') Expr.insertTemplate(state.editor, 'deriv', 2, 0, false);
    else if (tmpl === 'sum') Expr.insertTemplate(state.editor, 'sum', 3, 0, false);
  }

  /* If user just hit '=', typing an operator chains from Ans; typing a digit/func starts fresh */
  function prepareEditForInsert(nextTok = '') {
    if (!state.justEvaluated) return;
    state.justEvaluated = false;
    state.engShift = 0;
    const isBinaryCont = /^[+\-×÷*/^!²³⁻¹%]$/.test(nextTok) || nextTok === 'nPr' || nextTok === 'nCr';
    Expr.clear(state.editor);
    if (isBinaryCont) {
      Expr.insertTok(state.editor, 'Ans');
    }
  }

  /* ---- Directional Pad / REPLAY Handler ---- */
  function handleNav(dir) {
    if (!state.powerOn) return;
    Casio.audio.click('nav');

    // Error recovery: Left/Right jumps back to expression editor
    if (state.error) {
      if (dir === 'left' || dir === 'right' || dir === 'ok') {
        state.error = null;
        if (dir === 'left') Expr.moveEnd(state.editor);
        else Expr.moveStart(state.editor);
        renderLCD();
      }
      return;
    }

    // Sub-screen navigation
    if (state.screen) {
      handleScreenNav(dir);
      return;
    }

    // Normal calculation editor navigation & history replay
    if (dir === 'left') {
      if (state.justEvaluated) { state.justEvaluated = false; Expr.moveEnd(state.editor); }
      else Expr.moveLeft(state.editor);
      renderLCD();
    } else if (dir === 'right') {
      if (state.justEvaluated) { state.justEvaluated = false; Expr.moveStart(state.editor); }
      else Expr.moveRight(state.editor);
      renderLCD();
    } else if (dir === 'up') {
      if (!Expr.moveUp(state.editor)) {
        // Replay previous expression from history
        if (state.history.length > 0) {
          if (state.replayIdx < state.history.length - 1) state.replayIdx++;
          const item = state.history[state.replayIdx];
          if (item && item.editorSnapshot) {
            state.editor = Expr.cloneEditor(item.editorSnapshot);
            state.justEvaluated = false;
            showToast(`REPLAY (${state.replayIdx + 1}/${state.history.length})`);
          }
        }
      }
      renderLCD();
    } else if (dir === 'down') {
      if (!Expr.moveDown(state.editor)) {
        if (state.replayIdx > 0) {
          state.replayIdx--;
          const item = state.history[state.replayIdx];
          if (item && item.editorSnapshot) {
            state.editor = Expr.cloneEditor(item.editorSnapshot);
            state.justEvaluated = false;
          }
        } else if (state.replayIdx === 0) {
          state.replayIdx = -1;
          Expr.clear(state.editor);
        }
      }
      renderLCD();
    } else if (dir === 'ok') {
      evaluateCurrent(false);
    }
  }

  /* ---- Evaluation ---- */
  function evaluateCurrent(forceDecimal = false) {
    if (Expr.isEmpty(state.editor)) return;
    state.error = null;
    state.engShift = 0;

    try {
      const exprText = Expr.toDisplayString(state.editor);
      const evalStr = Expr.toEvalString(state.editor);

      if (state.mode === 'BASE') {
        const val = Eng.evalBaseN(evalStr, state.base);
        const formatted = Eng.formatBaseN(val, state.base);
        state.preAns = state.ans;
        state.ans = val;
        state.lastResult = { kind: 'base', value: val, text: formatted };
        state.justEvaluated = true;
        pushHistory(exprText, `${formatted} (${state.base})`);
        renderLCD();
        return;
      }

      const res = Eng.evaluate(evalStr, state);

      if (res && typeof res === 'object' && res.__multi) {
        state.preAns = state.ans;
        state.ans = res.value;
        state.lastResult = { kind: 'multi', value: res.value, text: res.__multi };
        state.justEvaluated = true;
        pushHistory(exprText, res.__multi);
        renderMemory();
        renderLCD();
        return;
      }

      if (Eng.isC(res)) {
        state.preAns = state.ans;
        state.ans = res;
        const txt = Exact.formatComplex(res.re, res.im, state, state.displayMode === 'polar');
        state.lastResult = { kind: 'complex', value: res, text: txt };
        state.displayMode = state.displayMode === 'polar' ? 'polar' : 'exact';
        state.justEvaluated = true;
        pushHistory(exprText, txt);
        renderLCD();
        return;
      }

      // Real number
      state.preAns = state.ans;
      state.ans = res;
      const ex = (state.mathIO && !forceDecimal && state.numberFormat === 'NORM1') ? Exact.detectExact(res) : null;
      const decText = Exact.formatDecimal(res, state);
      state.lastResult = { kind: 'real', value: res, exact: ex, text: decText };
      if (forceDecimal) state.displayMode = 'decimal';
      else if (state.model === 'ms') state.displayMode = (exprText.includes('⌟') && ex && ex.type === 'frac') ? 'mixed' : 'decimal';
      else state.displayMode = (ex && state.mathIO) ? 'exact' : 'decimal';

      state.justEvaluated = true;
      state.replayIdx = -1;
      const histAns = (state.displayMode === 'exact' && ex) ? Exact.exactToText(ex, false, false) : decText;
      pushHistory(exprText, histAns);
      renderLCD();
    } catch (err) {
      state.error = { type: (err && err.type) || 'Syntax ERROR', msg: (err && err.msg) || '' };
      renderLCD();
    }
  }

  /* ---- Result Format Toggles (S⇔D, a b/c⇔d/c, ENG, DMS, CW FORMAT) ---- */
  function toggleSD() {
    if (!state.lastResult) return;
    if (state.lastResult.kind === 'complex') {
      state.displayMode = state.displayMode === 'polar' ? 'exact' : 'polar';
      renderLCD();
      return;
    }
    if (state.lastResult.kind !== 'real') return;
    const ex = state.lastResult.exact || Exact.detectExact(state.lastResult.value);
    state.lastResult.exact = ex;
    if (!ex || ex.type === 'int') {
      state.displayMode = 'decimal';
    } else if (state.displayMode === 'exact' || state.displayMode === 'mixed') {
      state.displayMode = 'decimal';
    } else {
      state.displayMode = state.model === 'ms' ? 'mixed' : 'exact';
    }
    renderLCD();
  }

  function toggleMixedResult() {
    if (!state.lastResult || state.lastResult.kind !== 'real') return;
    const ex = state.lastResult.exact || Exact.detectExact(state.lastResult.value);
    state.lastResult.exact = ex;
    if (ex && ex.type === 'frac') {
      state.displayMode = state.displayMode === 'mixed' ? 'exact' : 'mixed';
      renderLCD();
    }
  }

  function shiftENG(step) {
    if (!state.lastResult || state.lastResult.kind !== 'real') return;
    if (state.displayMode !== 'eng') { state.displayMode = 'eng'; state.engShift = 0; }
    else state.engShift += step;
    renderLCD();
  }

  function toggleDMSResult() {
    if (!state.lastResult || state.lastResult.kind !== 'real') return;
    state.displayMode = state.displayMode === 'dms' ? 'decimal' : 'dms';
    renderLCD();
  }

  function applyMemDelta(sign) {
    let delta = 0;
    if (!Expr.isEmpty(state.editor) && !state.justEvaluated) {
      evaluateCurrent(false);
    }
    if (state.lastResult && state.lastResult.kind === 'real') delta = state.lastResult.value;
    else if (typeof state.ans === 'number') delta = state.ans;
    state.vars.M = (state.vars.M || 0) + sign * delta;
    showToast(`${sign > 0 ? 'M+' : 'M−'} → M = ${Exact.formatDecimal(state.vars.M, state)}`);
    renderMemory();
    renderStatus();
  }

  /* ---- History & Memory Panels ---- */
  function pushHistory(exprText, ansText) {
    state.history.unshift({
      model: state.model,
      mode: state.mode,
      exprText,
      ansText,
      editorSnapshot: Expr.cloneEditor(state.editor),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    if (state.history.length > 40) state.history.pop();
    renderHistory();
  }

  function renderHistory() {
    if (!historyList) return;
    if (state.history.length === 0) {
      historyList.innerHTML = `<p class="empty-msg">No calculations yet. Try an expression on the calculator!</p>`;
      return;
    }
    historyList.innerHTML = state.history.map((h, i) => `
      <div class="history-item" data-hist-idx="${i}" title="Click to recall into editor">
        <div class="hist-meta"><span>${Models.MODEL_META[h.model].short} · ${h.mode}</span><span>${h.time}</span></div>
        <div class="hist-expr">${Exact.esc(h.exprText)}</div>
        <div class="hist-ans">= ${Exact.esc(h.ansText)}</div>
      </div>
    `).join('');
    historyList.querySelectorAll('.history-item').forEach(el => {
      el.addEventListener('click', () => {
        const item = state.history[parseInt(el.dataset.histIdx, 10)];
        if (item && item.editorSnapshot) {
          state.editor = Expr.cloneEditor(item.editorSnapshot);
          state.justEvaluated = false;
          state.screen = null;
          state.error = null;
          renderLCD();
          if (window.innerWidth <= 960) closeSidePanel();
          showToast('Recalled expression from history');
        }
      });
    });
  }

  function renderMemory() {
    if (!memoryGrid) return;
    const keys = ['Ans', 'PreAns', 'M', 'A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y'];
    memoryGrid.innerHTML = keys.map(k => {
      const v = k === 'Ans' ? state.ans : k === 'PreAns' ? state.preAns : state.vars[k];
      const txt = Eng.isC(v) ? Exact.formatComplex(v.re, v.im, state, false) : Exact.formatDecimal(Number(v) || 0, state);
      return `<div class="mem-card"><div class="mem-name">${k}</div><div class="mem-val">${Exact.esc(txt)}</div></div>`;
    }).join('');
  }

  function renderGuide() {
    if (!panelGuide) return;
    panelGuide.innerHTML = Guide.renderGuideHTML(state.model);
    panelGuide.querySelectorAll('[data-guide-example]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.guideExample, 10);
        const ex = Guide.GUIDES[state.model].examples[idx];
        if (!ex) return;
        state.error = null;
        if (ex.openMode) {
          if (ex.openMode === 'EQN_QUAD') { state.mode = 'EQN'; openEqnEditor('QUAD'); }
          else if (ex.openMode === 'EQN_MENU') { state.mode = 'EQN'; openMenu('eqn'); }
          else if (ex.openMode === 'STAT_1VAR') { state.mode = 'STAT'; openStatEditor(1); }
          else if (ex.openMode === 'TABLE_EDIT') { state.mode = 'TABLE'; openTableConfig(); }
          updateTopBar();
          return;
        }
        state.mode = 'COMP';
        state.screen = null;
        state.mathIO = state.model !== 'ms';
        Expr.clear(state.editor);
        buildDemoAST(ex.demo(), state.editor);
        state.justEvaluated = false;
        updateTopBar();
        renderLCD();
        evaluateCurrent(false);
    // Recall example on mobile closes the sheet so student immediately sees the LCD result!
        if (window.innerWidth <= 960) closeSidePanel();
        showToast(`Ran example: ${ex.title}`);
      });
    });
  }

  function buildDemoAST(items, ed) {
    items.forEach(item => {
      if (item.tok !== undefined) {
        Expr.insertTok(ed, item.tok);
      } else if (item.tmpl) {
        const count = item.slots.length;
        Expr.insertTemplate(ed, item.tmpl, count, 0, false);
        const parentNode = ed.path[ed.path.length - 1].parent;
        item.slots.forEach((slotItems, sIdx) => {
          const targetSlot = parentNode.slots[sIdx];
          const tempEd = { root: targetSlot, path: [{ arr: targetSlot }], cursor: 0, insMode: true };
          slotItems.forEach(si => {
            if (typeof si === 'string') Expr.insertTok(tempEd, si);
            else buildDemoAST([si], tempEd);
          });
        });
        // Exit template
        const frame = ed.path.pop();
        ed.cursor = frame.ownerIdx + 1;
      }
    });
  }

  /* ============================================================
     MENUS & INTERACTIVE SUB-SCREENS
     ============================================================ */
  function openMenu(name) {
    state.error = null;
    if (name === 'cwHome') {
      const apps = [
        { id: 'COMP',   icon: '1+2',  label: 'Calculate',  run: () => setMode('COMP') },
        { id: 'STAT',   icon: 'Σx',   label: 'Statistics', run: () => openMenu('stat') },
        { id: 'TABLE',  icon: 'f(x)', label: 'Table',      run: () => { setMode('TABLE'); openTableConfig(); } },
        { id: 'EQN',    icon: 'ax²',  label: 'Equation',   run: () => openMenu('eqn') },
        { id: 'CMPLX',  icon: 'a+bi', label: 'Complex',    run: () => setMode('CMPLX') },
        { id: 'BASE',   icon: '0xF',  label: 'Base-N',     run: () => setMode('BASE') },
        { id: 'MATRIX', icon: '[M]',  label: 'Matrix',     run: () => openMenu('matrix') },
        { id: 'VECTOR', icon: 'v⃗',   label: 'Vector',     run: () => openMenu('vector') }
      ];
      const selIdx = Math.max(0, apps.findIndex(a => a.id === state.mode));
      state.screen = { type: 'cwHome', apps, sel: selIdx };
      renderLCD();
      return;
    }

    if (name === 'mode') {
      state.screen = {
        type: 'menu', title: 'MODE', sel: 0, cols: 2,
        items: [
          { label: '1:COMP',   run: () => setMode('COMP') },
          { label: '2:CMPLX',  run: () => setMode('CMPLX') },
          { label: '3:STAT',   run: () => openMenu('stat') },
          { label: '4:BASE-N', run: () => setMode('BASE') },
          { label: '5:EQN',    run: () => openMenu('eqn') },
          { label: '6:MATRIX', run: () => openMenu('matrix') },
          { label: '7:TABLE',  run: () => { setMode('TABLE'); openTableConfig(); } },
          { label: '8:VECTOR', run: () => openMenu('vector') }
        ]
      };
    } else if (name === 'setup') {
      state.screen = {
        type: 'menu', title: state.model === 'cw' ? 'SETTINGS' : 'SETUP', sel: 0, cols: 2,
        items: [
          { label: `1:MthIO ${state.mathIO ? '●' : ''}`,  run: () => { state.mathIO = true; showToast('MathI/MathO ON'); } },
          { label: `2:LineIO ${!state.mathIO ? '●' : ''}`,run: () => { state.mathIO = false; showToast('LineIO ON'); } },
          { label: `3:Deg ${state.angleUnit === 'DEG' ? '●' : ''}`,  run: () => { state.angleUnit = 'DEG'; } },
          { label: `4:Rad ${state.angleUnit === 'RAD' ? '●' : ''}`,  run: () => { state.angleUnit = 'RAD'; } },
          { label: `5:Gra ${state.angleUnit === 'GRAD' ? '●' : ''}`, run: () => { state.angleUnit = 'GRAD'; } },
          { label: `6:Fix (${state.formatDigits})`, run: () => { state.numberFormat = 'FIX'; openDigitsPicker('FIX'); return 'keep'; } },
          { label: `7:Sci (${state.formatDigits})`, run: () => { state.numberFormat = 'SCI'; openDigitsPicker('SCI'); return 'keep'; } },
          { label: `8:Norm 1/2`, run: () => { state.numberFormat = state.numberFormat === 'NORM1' ? 'NORM2' : 'NORM1'; showToast(`Format: ${state.numberFormat}`); } }
        ]
      };
    } else if (name === 'clr') {
      state.screen = {
        type: 'menu', title: 'CLR (Reset?)', sel: 0, cols: 1,
        items: [
          { label: '1:Setup',  run: () => { state.angleUnit = 'DEG'; state.numberFormat = 'NORM1'; showToast('Setup reset'); } },
          { label: '2:Memory', run: () => { resetMemory(); showToast('Memory cleared'); } },
          { label: '3:All',    run: () => { state.angleUnit = 'DEG'; state.numberFormat = 'NORM1'; resetMemory(); Expr.clear(state.editor); state.mode = 'COMP'; updateTopBar(); showToast('All cleared'); } }
        ]
      };
    } else if (name === 'hyp') {
      state.screen = {
        type: 'menu', title: 'hyp', sel: 0, cols: 2,
        items: [
          { label: '1:sinh',  run: () => insertFnToken('sinh(') },
          { label: '2:cosh',  run: () => insertFnToken('cosh(') },
          { label: '3:tanh',  run: () => insertFnToken('tanh(') },
          { label: '4:sinh⁻¹',run: () => insertFnToken('sinh⁻¹(') },
          { label: '5:cosh⁻¹',run: () => insertFnToken('cosh⁻¹(') },
          { label: '6:tanh⁻¹',run: () => insertFnToken('tanh⁻¹(') }
        ]
      };
    } else if (name === 'drg') {
      state.screen = {
        type: 'menu', title: 'DRG▸ Angle Unit', sel: 0, cols: 3,
        items: [
          { label: '1:°', run: () => insertFnToken('°') },
          { label: '2:ʳ', run: () => insertFnToken('ʳ') },
          { label: '3:ᵍ', run: () => insertFnToken('ᵍ') }
        ]
      };
    } else if (name === 'format') {
      state.screen = {
        type: 'menu', title: 'FORMAT', sel: 0, cols: 2,
        items: [
          { label: '1:Standard', run: () => { state.displayMode = 'exact'; } },
          { label: '2:Decimal',  run: () => { state.displayMode = 'decimal'; } },
          { label: '3:Mixed a b/c', run: () => { state.displayMode = 'mixed'; } },
          { label: '4:ENG Not.', run: () => { shiftENG(0); } },
          { label: '5:DMS °′″',  run: () => { state.displayMode = 'dms'; } },
          { label: '6:Polar r∠θ',run: () => { state.displayMode = 'polar'; } }
        ]
      };
    } else if (name === 'const') {
      state.screen = {
        type: 'menu', title: 'CONST (Scientific)', sel: 0, cols: 2,
        items: Eng.CONSTANTS.slice(0, 12).map(c => ({
          label: `${c.id}:${c.sym} (${c.unit})`,
          run: () => { prepareEditForInsert(); Expr.insertTok(state.editor, String(c.val)); showToast(`${c.name}: ${c.val} ${c.unit}`); }
        }))
      };
    } else if (name === 'conv') {
      state.screen = {
        type: 'menu', title: 'CONV (Units)', sel: 0, cols: 2,
        items: Eng.CONVERSIONS.slice(0, 12).map(cv => ({
          label: `${cv.id}:${cv.label}`,
          run: () => applyConversion(cv)
        }))
      };
    } else if (name === 'cmplx') {
      state.screen = {
        type: 'menu', title: 'CMPLX', sel: 0, cols: 2,
        items: [
          { label: '1:arg(',   run: () => insertFnToken('Arg(') },
          { label: '2:Conjg(', run: () => insertFnToken('Conjg(') },
          { label: '3:▸r∠θ',   run: () => { state.displayMode = 'polar'; } },
          { label: '4:▸a+bi',  run: () => { state.displayMode = 'exact'; } },
          { label: '5:Abs(',   run: () => insertFnToken('Abs(') },
          { label: '6:i',      run: () => { setMode('CMPLX'); insertFnToken('i'); } }
        ]
      };
    } else if (name === 'base') {
      state.screen = {
        type: 'menu', title: 'BASE-N', sel: 0, cols: 2,
        items: [
          { label: '1:DEC',  run: () => switchBase('DEC') },
          { label: '2:HEX',  run: () => switchBase('HEX') },
          { label: '3:BIN',  run: () => switchBase('BIN') },
          { label: '4:OCT',  run: () => switchBase('OCT') },
          { label: '5:AND',  run: () => insertFnToken(' AND ') },
          { label: '6:OR',   run: () => insertFnToken(' OR ') },
          { label: '7:XOR',  run: () => insertFnToken(' XOR ') },
          { label: '8:Not(', run: () => insertFnToken('Not(') }
        ]
      };
    } else if (name === 'catalog') {
      state.screen = {
        type: 'menu', title: 'CATALOG', sel: 0, cols: 2,
        items: [
          { label: '1:Func ∫/d/dx/Σ', run: () => { openMenu('calcFns'); return 'keep'; } },
          { label: '2:Hyperbolic',    run: () => { openMenu('hyp'); return 'keep'; } },
          { label: '3:Probability',   run: () => { openMenu('prob'); return 'keep'; } },
          { label: '4:Complex',       run: () => { openMenu('cmplx'); return 'keep'; } },
          { label: '5:Base-N Ops',    run: () => { openMenu('base'); return 'keep'; } },
          { label: '6:Constants',     run: () => { openMenu('const'); return 'keep'; } },
          { label: '7:Unit Conv.',    run: () => { openMenu('conv'); return 'keep'; } },
          { label: '8:Pol / Rec',     run: () => { openMenu('polrec'); return 'keep'; } }
        ]
      };
    } else if (name === 'tools') {
      state.screen = {
        type: 'menu', title: 'TOOLS', sel: 0, cols: 2,
        items: [
          { label: '1:SOLVE f(x)=0', run: () => { openSolveScreen(); return 'keep'; } },
          { label: '2:CALC vars',    run: () => { openCalcScreen(); return 'keep'; } },
          { label: '3:Equation',     run: () => { openMenu('eqn'); return 'keep'; } },
          { label: '4:Matrix Calc',  run: () => { openMenu('matrix'); return 'keep'; } },
          { label: '5:Vector Calc',  run: () => { openMenu('vector'); return 'keep'; } },
          { label: '6:Statistics',   run: () => { openMenu('stat'); return 'keep'; } }
        ]
      };
    } else if (name === 'calcFns') {
      state.screen = {
        type: 'menu', title: 'Func Analysis', sel: 0, cols: 2,
        items: [
          { label: '1:∫□ Integral',  run: () => insertTemplateHelper('int') },
          { label: '2:d/dx Deriv.',  run: () => insertTemplateHelper('deriv') },
          { label: '3:Σ Summation',  run: () => insertTemplateHelper('sum') },
          { label: '4:|□| Abs',      run: () => insertTemplateHelper('abs') },
          { label: '5:Int(',         run: () => insertFnToken('Int(') },
          { label: '6:Intg(',        run: () => insertFnToken('Intg(') }
        ]
      };
    } else if (name === 'prob') {
      state.screen = {
        type: 'menu', title: 'Probability', sel: 0, cols: 2,
        items: [
          { label: '1:!',        run: () => insertFnToken('!') },
          { label: '2:nPr',      run: () => insertFnToken('nPr') },
          { label: '3:nCr',      run: () => insertFnToken('nCr') },
          { label: '4:Ran#',     run: () => insertFnToken('Ran#') },
          { label: '5:RanInt#(', run: () => insertFnToken('RanInt#(') }
        ]
      };
    } else if (name === 'polrec') {
      state.screen = {
        type: 'menu', title: 'Coord Conv.', sel: 0, cols: 2,
        items: [
          { label: '1:Pol(x,y)', run: () => insertFnToken('Pol(') },
          { label: '2:Rec(r,θ)', run: () => insertFnToken('Rec(') }
        ]
      };
    } else if (name === 'vars') {
      state.screen = {
        type: 'menu', title: 'VARIABLES', sel: 0, cols: 3,
        items: ['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'M'].map(v => ({
          label: `${v}=${Exact.formatDecimal(state.vars[v], { numberFormat: 'NORM1' })}`,
          run: () => insertFnToken(v)
        }))
      };
    } else if (name === 'eqn') {
      state.mode = 'EQN';
      updateTopBar();
      state.screen = {
        type: 'menu', title: 'EQN', sel: 0, cols: 1,
        items: [
          { label: '1: anX+bnY=cn (2 unknowns)', run: () => { openEqnEditor('LIN2'); return 'keep'; } },
          { label: '2: anX+bnY+cnZ=dn (3 unk.)', run: () => { openEqnEditor('LIN3'); return 'keep'; } },
          { label: '3: aX²+bX+c=0 (Quadratic)',  run: () => { openEqnEditor('QUAD'); return 'keep'; } },
          { label: '4: aX³+bX²+cX+d=0 (Cubic)',  run: () => { openEqnEditor('CUBIC'); return 'keep'; } }
        ]
      };
    } else if (name === 'stat') {
      state.mode = 'STAT';
      updateTopBar();
      state.screen = {
        type: 'menu', title: 'STAT', sel: 0, cols: 1,
        items: [
          { label: '1: 1-VAR (Mean, σx, Med, Q1, Q3)', run: () => { openStatEditor(1); return 'keep'; } },
          { label: '2: A+BX (Linear Regression)',      run: () => { openStatEditor(2); return 'keep'; } },
          { label: '3: View 1-VAR Summary',            run: () => { showStatResults(1); return 'keep'; } },
          { label: '4: View Regression Summary',       run: () => { showStatResults(2); return 'keep'; } }
        ]
      };
    } else if (name === 'table') {
      setMode('TABLE');
      openTableConfig();
      return;
    } else if (name === 'matrix') {
      state.mode = 'MATRIX';
      updateTopBar();
      state.screen = {
        type: 'menu', title: 'MATRIX (MatA/B 2×2)', sel: 0, cols: 2,
        items: [
          { label: '1:Edit MatA', run: () => { openMatrixEditor('A'); return 'keep'; } },
          { label: '2:Edit MatB', run: () => { openMatrixEditor('B'); return 'keep'; } },
          { label: '3:det(MatA)', run: () => { showMatrixScalar('det(MatA)', Modes.matDet(state.matrices.A)); return 'keep'; } },
          { label: '4:MatA⁻¹',    run: () => { showMatrixResult('MatA⁻¹', Modes.matInv(state.matrices.A)); return 'keep'; } },
          { label: '5:MatA×MatB', run: () => { showMatrixResult('MatA×MatB', Modes.matMul(state.matrices.A, state.matrices.B)); return 'keep'; } },
          { label: '6:MatA+MatB', run: () => { showMatrixResult('MatA+MatB', Modes.matAdd(state.matrices.A, state.matrices.B)); return 'keep'; } },
          { label: '7:Trn(MatA)', run: () => { showMatrixResult('Trn(MatA)', Modes.matTrn(state.matrices.A)); return 'keep'; } },
          { label: '8:det(MatB)', run: () => { showMatrixScalar('det(MatB)', Modes.matDet(state.matrices.B)); return 'keep'; } }
        ]
      };
    } else if (name === 'vector') {
      state.mode = 'VECTOR';
      updateTopBar();
      state.screen = {
        type: 'menu', title: 'VECTOR (3D)', sel: 0, cols: 2,
        items: [
          { label: '1:Edit VctA', run: () => { openVectorEditor('A'); return 'keep'; } },
          { label: '2:Edit VctB', run: () => { openVectorEditor('B'); return 'keep'; } },
          { label: '3:A · B Dot', run: () => { showMatrixScalar('VctA · VctB', Modes.vDot(state.vectors.A, state.vectors.B)); return 'keep'; } },
          { label: '4:A × B',     run: () => { showVectorResult('VctA × VctB', Modes.vCross(state.vectors.A, state.vectors.B)); return 'keep'; } },
          { label: '5:|VctA|',    run: () => { showMatrixScalar('|VctA|', Modes.vMag(state.vectors.A)); return 'keep'; } },
          { label: '6:Angle(A,B)',run: () => { showMatrixScalar('∠(A,B)', Modes.vAngle(state.vectors.A, state.vectors.B, state.angleUnit)); return 'keep'; } }
        ]
      };
    }
    renderLCD();
  }

  function openDigitsPicker(fmt) {
    state.screen = {
      type: 'menu', title: `${fmt} 0~9?`, sel: state.formatDigits, cols: 5,
      items: Array.from({ length: 10 }, (_, d) => ({
        label: String(d),
        run: () => { state.formatDigits = d; state.numberFormat = fmt; showToast(`${fmt} ${d} digits`); }
      }))
    };
    renderLCD();
  }

  function selectMenuItem(item) {
    try {
      const keep = item.run();
      if (keep !== 'keep') {
        state.screen = null;
      }
      renderLCD();
    } catch (err) {
      state.screen = null;
      state.error = { type: (err && err.type) || 'Math ERROR', msg: (err && err.msg) || '' };
      renderLCD();
    }
  }

  function setMode(m) {
    state.mode = m;
    state.screen = null;
    state.error = null;
    updateTopBar();
    showToast(`Mode: ${m}`);
    renderLCD();
  }

  function switchBase(b) {
    if (state.mode === 'BASE' && state.lastResult && state.lastResult.kind === 'base') {
      state.base = b;
      const converted = Eng.formatBaseN(state.lastResult.value, b);
      state.lastResult.text = converted;
      updateTopBar();
      renderLCD();
      return;
    }
    state.mode = 'BASE';
    state.base = b;
    updateTopBar();
    showToast(`BASE-N: ${b}`);
  }

  function insertFnToken(tok) {
    prepareEditForInsert(tok);
    Expr.insertTok(state.editor, tok);
    renderLCD();
  }

  function applyConversion(cv) {
    const val = (state.lastResult && state.lastResult.kind === 'real') ? state.lastResult.value : (typeof state.ans === 'number' ? state.ans : 0);
    const out = cv.fn ? cv.fn(val) : val * cv.factor;
    state.ans = out;
    state.lastResult = { kind: 'real', value: out, exact: null, text: Exact.formatDecimal(out, state) };
    state.displayMode = 'decimal';
    state.justEvaluated = true;
    pushHistory(`${val} ${cv.label}`, state.lastResult.text);
    showToast(`${cv.label} → ${state.lastResult.text}`);
  }

  function resetMemory() {
    state.ans = 0;
    state.preAns = 0;
    Object.keys(state.vars).forEach(k => { state.vars[k] = 0; });
    renderMemory();
  }

  /* ---- Interactive Equation Editor (EQN) ---- */
  function openEqnEditor(kind) {
    let fields, title, compute;
    if (kind === 'QUAD') {
      title = 'aX²+bX+c=0';
      fields = [{ k: 'a', v: '1' }, { k: 'b', v: '-3' }, { k: 'c', v: '2' }];
      compute = vals => Modes.solveQuadratic(vals[0], vals[1], vals[2]);
    } else if (kind === 'CUBIC') {
      title = 'aX³+bX²+cX+d=0';
      fields = [{ k: 'a', v: '1' }, { k: 'b', v: '-6' }, { k: 'c', v: '11' }, { k: 'd', v: '-6' }];
      compute = vals => Modes.solveCubic(vals[0], vals[1], vals[2], vals[3]);
    } else if (kind === 'LIN2') {
      title = 'aX+bY=c (2×2)';
      fields = [
        { k: 'a₁', v: '2' }, { k: 'b₁', v: '1' }, { k: 'c₁', v: '5' },
        { k: 'a₂', v: '1' }, { k: 'b₂', v: '-1' }, { k: 'c₂', v: '1' }
      ];
      compute = vals => Modes.solveLinear2(vals[0], vals[1], vals[2], vals[3], vals[4], vals[5]);
    } else {
      title = 'aX+bY+cZ=d (3×3)';
      fields = [
        { k: 'a₁', v: '1' }, { k: 'b₁', v: '1' }, { k: 'c₁', v: '1' }, { k: 'd₁', v: '6' },
        { k: 'a₂', v: '0' }, { k: 'b₂', v: '2' }, { k: 'c₂', v: '5' }, { k: 'd₂', v: '-4' },
        { k: 'a₃', v: '2' }, { k: 'b₃', v: '5' }, { k: 'c₃', v: '-1' }, { k: 'd₃', v: '27' }
      ];
      compute = vals => Modes.solveLinear3([
        vals.slice(0, 4), vals.slice(4, 8), vals.slice(8, 12)
      ]);
    }
    state.screen = { type: 'form', title, fields, idx: 0, editing: false, buf: '', compute };
    renderLCD();
  }

  /* ---- Interactive Matrix Editor ---- */
  function openMatrixEditor(name) {
    const m = state.matrices[name];
    const fields = [];
    for (let i = 0; i < m.length; i++) {
      for (let j = 0; j < m[0].length; j++) {
        fields.push({ k: `[${i + 1},${j + 1}]`, v: String(m[i][j]), i, j });
      }
    }
    state.screen = {
      type: 'form', title: `Edit Mat${name}`, fields, idx: 0, editing: false, buf: '',
      compute: vals => {
        fields.forEach((f, idx) => { state.matrices[name][f.i][f.j] = vals[idx]; });
        return {
          status: 'ok',
          results: [{ label: `det(Mat${name})`, value: Modes.matDet(state.matrices[name]) }]
        };
      }
    };
    renderLCD();
  }

  function showMatrixScalar(title, value) {
    state.screen = { type: 'results', title, results: [{ label: title, value }], idx: 0 };
    renderLCD();
  }

  function showMatrixResult(title, mat) {
    const results = [];
    mat.forEach((row, i) => {
      results.push({ label: `R${i + 1}`, rawText: '[ ' + row.map(v => Exact.formatDecimal(v, state)).join(' , ') + ' ]' });
    });
    state.screen = { type: 'results', title, results, idx: 0 };
    renderLCD();
  }

  /* ---- Interactive Vector Editor ---- */
  function openVectorEditor(name) {
    const v = state.vectors[name];
    const fields = [
      { k: 'x', v: String(v[0]) },
      { k: 'y', v: String(v[1]) },
      { k: 'z', v: String(v[2]) }
    ];
    state.screen = {
      type: 'form', title: `Edit Vct${name}`, fields, idx: 0, editing: false, buf: '',
      compute: vals => {
        state.vectors[name] = [vals[0], vals[1], vals[2]];
        return { status: 'ok', results: [{ label: `|Vct${name}|`, value: Modes.vMag(state.vectors[name]) }] };
      }
    };
    renderLCD();
  }

  function showVectorResult(title, vec) {
    state.screen = {
      type: 'results', title, idx: 0,
      results: [
        { label: 'x', value: vec[0] },
        { label: 'y', value: vec[1] },
        { label: 'z', value: vec[2] }
      ]
    };
    renderLCD();
  }

  /* ---- Interactive Statistics Editor & Results ---- */
  function openStatEditor(varsCount) {
    if (varsCount === 1) {
      const fields = state.statData1.map((v, i) => ({ k: `x${i + 1}`, v: String(v) }));
      fields.push({ k: `x${fields.length + 1}`, v: '' });
      state.screen = {
        type: 'form', title: '1-VAR Data', fields, idx: 0, editing: false, buf: '',
        compute: vals => {
          const clean = vals.filter((_, i) => fields[i].v.trim() !== '');
          state.statData1 = clean.length ? clean : [0];
          const res = Modes.compute1Var(state.statData1);
          return stat1ToResults(res);
        }
      };
    } else {
      const fields = [];
      state.statData2.forEach((p, i) => {
        fields.push({ k: `x${i + 1}`, v: String(p.x) });
        fields.push({ k: `y${i + 1}`, v: String(p.y) });
      });
      state.screen = {
        type: 'form', title: 'A+BX Reg Data', fields, idx: 0, editing: false, buf: '',
        compute: vals => {
          const pairs = [];
          for (let i = 0; i < vals.length; i += 2) pairs.push({ x: vals[i], y: vals[i + 1] });
          state.statData2 = pairs;
          return stat2ToResults(Modes.compute2VarReg(pairs));
        }
      };
    }
    renderLCD();
  }

  function stat1ToResults(s) {
    if (!s) return { status: 'No Data', results: [] };
    return {
      status: 'ok',
      results: [
        { label: 'n', value: s.n },
        { label: 'x̄', value: s.mean },
        { label: 'Σx', value: s.sum },
        { label: 'Σx²', value: s.sum2 },
        { label: 'σx', value: s.sigmaX },
        { label: 'sx', value: s.sX },
        { label: 'minX', value: s.min },
        { label: 'Q1', value: s.q1 },
        { label: 'Med', value: s.med },
        { label: 'Q3', value: s.q3 },
        { label: 'maxX', value: s.max }
      ]
    };
  }

  function stat2ToResults(r) {
    if (!r) return { status: 'Need ≥2 pts', results: [] };
    return {
      status: 'ok',
      results: [
        { label: 'a (intercept)', value: r.a },
        { label: 'b (slope)', value: r.b },
        { label: 'r (corr.)', value: r.r },
        { label: 'n', value: r.n },
        { label: 'x̄', value: r.meanX },
        { label: 'ȳ', value: r.meanY }
      ]
    };
  }

  function showStatResults(varsCount) {
    const out = varsCount === 1
      ? stat1ToResults(Modes.compute1Var(state.statData1))
      : stat2ToResults(Modes.compute2VarReg(state.statData2));
    state.screen = { type: 'results', title: varsCount === 1 ? '1-VAR Results' : 'Reg (y=a+bx)', results: out.results, status: out.status, idx: 0 };
    renderLCD();
  }

  /* ---- Interactive TABLE Screen ---- */
  function openTableConfig() {
    const fields = [
      { k: 'f(x)=', v: state.tableCfg.expr, isText: true },
      { k: 'Start', v: String(state.tableCfg.start) },
      { k: 'End',   v: String(state.tableCfg.end) },
      { k: 'Step',  v: String(state.tableCfg.step) }
    ];
    state.screen = {
      type: 'form', title: 'TABLE Setup', fields, idx: 0, editing: false, buf: '',
      compute: vals => {
        const expr = fields[0].v;
        const start = vals[1], end = vals[2], step = vals[3];
        if (step <= 0 || end < start || (end - start) / step > 40) {
          throw { type: 'Range ERROR', msg: 'Keep ≤40 rows' };
        }
        state.tableCfg = { expr, start, end, step };
        const rows = [];
        for (let x = start; x <= end + 1e-9; x += step) {
          const rx = Math.abs(x) < 1e-12 ? 0 : Number(x.toPrecision(8));
          let y = NaN;
          try { y = Eng.evaluate(expr, state, { X: rx }); } catch (_) {}
          rows.push({ x: rx, y });
        }
        return { tableRows: rows, status: 'table' };
      }
    };
    renderLCD();
  }

  /* ---- Interactive CALC & SOLVE Screens ---- */
  function openCalcScreen() {
    if (Expr.isEmpty(state.editor)) { showToast('Enter an expression with X (or A,B) first'); return; }
    const exprStr = Expr.toEvalString(state.editor);
    const vars = ['X', 'Y', 'A', 'B', 'C'].filter(v => new RegExp(`\\b${v}\\b`).test(exprStr));
    if (vars.length === 0) { evaluateCurrent(false); return; }
    const fields = vars.map(v => ({ k: `${v}?`, v: String(state.vars[v] || 0), varName: v }));
    state.screen = {
      type: 'form', title: 'CALC Values', fields, idx: 0, editing: false, buf: '',
      compute: vals => {
        const ov = {};
        fields.forEach((f, i) => { state.vars[f.varName] = vals[i]; ov[f.varName] = vals[i]; });
        const r = Eng.evaluate(exprStr, state, ov);
        state.ans = r;
        state.lastResult = { kind: 'real', value: r, exact: Exact.detectExact(r), text: Exact.formatDecimal(r, state) };
        renderMemory();
        return { status: 'ok', results: [{ label: 'Result', value: r }] };
      }
    };
    renderLCD();
  }

  function openSolveScreen() {
    if (Expr.isEmpty(state.editor)) { showToast('Enter f(X) or LHS=RHS first, then SHIFT+CALC'); return; }
    const exprStr = Expr.toEvalString(state.editor);
    const fields = [{ k: 'Init X', v: String(state.vars.X || 1) }];
    state.screen = {
      type: 'form', title: 'SOLVE f(X)=0', fields, idx: 0, editing: false, buf: '',
      compute: vals => {
        const sol = Eng.solveForX(exprStr, vals[0], state);
        state.vars.X = sol.x;
        state.ans = sol.x;
        renderMemory();
        return {
          status: 'ok',
          results: [
            { label: 'X', value: sol.x },
            { label: 'L−R', value: Math.abs(sol.lr) < 1e-11 ? 0 : sol.lr }
          ]
        };
      }
    };
    renderLCD();
  }

  /* ---- Sub-screen Key & Nav Handling ---- */
  function handleSubScreenKey(keyId, def) {
    const sc = state.screen;
    if (sc.type === 'cwHome') {
      if (keyId === 'EQ' || keyId === 'EXE') {
        sc.apps[sc.sel].run();
        return true;
      }
      return false;
    }
    if (sc.type === 'menu') {
      if (keyId === 'EQ' || keyId === 'EXE') {
        selectMenuItem(sc.items[sc.sel]);
        return true;
      }
      return false;
    }
    if (sc.type === 'results' || sc.type === 'table') {
      if (keyId === 'EQ' || keyId === 'EXE') {
        state.screen = null;
        renderLCD();
        return true;
      }
      return false;
    }
    if (sc.type === 'form') {
      const f = sc.fields[sc.idx];
      if (keyId === 'DEL') {
        sc.editing = true;
        f.v = f.v.slice(0, -1);
        renderLCD();
        return true;
      }
      if (keyId === 'EQ' || keyId === 'EXE') {
        // Move to next field; on last field (or with SHIFT), compute!
        if (sc.idx < sc.fields.length - 1 && !state.shift) {
          sc.idx++;
          sc.editing = false;
          renderLCD();
          return true;
        }
        try {
          const vals = sc.fields.map(item => item.isText ? 0 : (item.v.trim() === '' ? 0 : parseFloat(item.v)));
          const out = sc.compute(vals);
          if (out.status === 'table') {
            state.screen = { type: 'table', title: `TABLE: ${state.tableCfg.expr}`, rows: out.tableRows, scroll: 0 };
          } else {
            state.screen = { type: 'results', title: sc.title, status: out.status, results: out.results, idx: 0 };
          }
          renderLCD();
        } catch (err) {
          state.screen = null;
          state.error = { type: (err && err.type) || 'Math ERROR', msg: (err && err.msg) || '' };
          renderLCD();
        }
        return true;
      }
      // Typing digits/minus/dot/tokens into field
      const tok = def.tok;
      if (tok && (/^[0-9.\-]$/.test(tok) || f.isText)) {
        if (!sc.editing && !f.isText) { f.v = ''; sc.editing = true; }
        f.v += tok.replace('−', '-').replace('×', '*').replace('÷', '/');
        renderLCD();
        return true;
      }
      return true;
    }
    return false;
  }

  function handleScreenNav(dir) {
    const sc = state.screen;
    if (sc.type === 'cwHome') {
      const len = sc.apps.length;
      if (dir === 'right') sc.sel = (sc.sel + 1) % len;
      else if (dir === 'left') sc.sel = (sc.sel - 1 + len) % len;
      else if (dir === 'down') sc.sel = (sc.sel + 4) % len;
      else if (dir === 'up') sc.sel = (sc.sel - 4 + len) % len;
      else if (dir === 'ok') { sc.apps[sc.sel].run(); return; }
      renderLCD();
      return;
    }
    if (sc.type === 'menu') {
      const len = sc.items.length;
      const step = sc.cols || 2;
      if (dir === 'right') sc.sel = (sc.sel + 1) % len;
      else if (dir === 'left') sc.sel = (sc.sel - 1 + len) % len;
      else if (dir === 'down') sc.sel = (sc.sel + step) % len;
      else if (dir === 'up') sc.sel = (sc.sel - step + len) % len;
      else if (dir === 'ok') { selectMenuItem(sc.items[sc.sel]); return; }
      renderLCD();
      return;
    }
    if (sc.type === 'form') {
      if (dir === 'down' || dir === 'right') sc.idx = (sc.idx + 1) % sc.fields.length;
      else if (dir === 'up' || dir === 'left') sc.idx = (sc.idx - 1 + sc.fields.length) % sc.fields.length;
      else if (dir === 'ok') { handleSubScreenKey('EXE', {}); return; }
      sc.editing = false;
      renderLCD();
      return;
    }
    if (sc.type === 'results') {
      if (sc.results.length > 0) {
        if (dir === 'down' || dir === 'right') sc.idx = (sc.idx + 1) % sc.results.length;
        else if (dir === 'up' || dir === 'left') sc.idx = (sc.idx - 1 + sc.results.length) % sc.results.length;
        else if (dir === 'ok') { state.screen = null; }
      } else if (dir === 'ok') {
        state.screen = null;
      }
      renderLCD();
      return;
    }
    if (sc.type === 'table') {
      if (dir === 'down') sc.scroll = Math.min(Math.max(0, sc.rows.length - 4), sc.scroll + 1);
      else if (dir === 'up') sc.scroll = Math.max(0, sc.scroll - 1);
      else if (dir === 'ok') state.screen = null;
      renderLCD();
    }
  }

  /* ============================================================
     LCD RENDERER
     ============================================================ */
  function renderStatus() {
    if (!lcdStatusEl) return;
    if (!state.powerOn) { lcdStatusEl.innerHTML = ''; return; }
    const hasM = Math.abs(state.vars.M || 0) > 1e-12;
    const degInd = state.angleUnit === 'DEG' ? 'D' : state.angleUnit === 'RAD' ? 'R' : 'G';
    const modeTag = state.mode === 'COMP' ? '' : (state.mode === 'BASE' ? state.base : state.mode);
    const fmtTag = state.numberFormat === 'FIX' ? 'FIX' : state.numberFormat === 'SCI' ? 'SCI' : '';

    lcdStatusEl.innerHTML = `
      <span class="lcd-ind ${state.shift ? 'box-on' : ''}">S</span>
      <span class="lcd-ind ${state.alpha ? 'box-on' : ''}">A</span>
      <span class="lcd-ind ${hasM ? 'on' : ''}">M</span>
      <span class="lcd-ind ${state.stoPending ? 'box-on' : ''}">STO</span>
      <span class="lcd-ind ${state.rclPending ? 'box-on' : ''}">RCL</span>
      <span class="lcd-ind box-on">${degInd}</span>
      <span class="lcd-ind ${fmtTag ? 'on' : ''}">${fmtTag}</span>
      <span class="lcd-ind ${modeTag ? 'on' : ''}">${modeTag}</span>
      <span class="lcd-ind-spacer"></span>
      <span class="lcd-ind ${state.mathIO && state.model !== 'ms' ? 'on' : ''}">Math</span>
      <span class="lcd-ind ${state.history.length > 0 ? 'on' : ''}">▲▼</span>
    `;
  }

  function renderLCD() {
    if (!lcdBodyEl) return;
    renderStatus();

    if (!state.powerOn) {
      lcdBodyEl.innerHTML = '';
      return;
    }

    if (state.error) {
      lcdBodyEl.innerHTML = `
        <div class="es-error-box">
          <div class="es-error-title">${Exact.esc(state.error.type)}</div>
          <div class="es-error-hint">[AC] :Cancel<br>[◀][▶] :Goto</div>
        </div>`;
      return;
    }

    if (state.screen) {
      renderSubScreen();
      return;
    }

    // Normal expression & result screen
    const isMS = state.model === 'ms';
    const isCW = state.model === 'cw';
    const exprCls = isMS ? 'ms-expr-line' : isCW ? 'cw-expr-line' : 'es-expr-line';
    const ansCls  = isMS ? 'ms-ans-line'  : isCW ? 'cw-ans-line'  : 'es-ans-line';

    const exprHTML = (isMS || !state.mathIO)
      ? Expr.toLinearHTML(state.editor, !state.justEvaluated)
      : Expr.toHTML(state.editor, !state.justEvaluated);

    const ansHTML = renderResultHTML(isMS);

    lcdBodyEl.innerHTML = `
      <div class="${exprCls}">${exprHTML}</div>
      <div class="${ansCls}">${ansHTML}</div>
    `;
    // Auto-scroll expression line right so cursor stays visible
    const exprEl = lcdBodyEl.querySelector(`.${exprCls}`);
    if (exprEl) exprEl.scrollLeft = exprEl.scrollWidth;
  }

  function renderResultHTML(isMS) {
    if (!state.lastResult) {
      return isMS ? '0.' : '';
    }
    const r = state.lastResult;
    if (r.kind === 'base' || r.kind === 'multi') {
      return `<span style="font-size:${r.kind === 'multi' ? '0.68em' : '1em'}">${Exact.esc(r.text)}</span>`;
    }
    if (r.kind === 'complex') {
      const txt = Exact.formatComplex(r.value.re, r.value.im, state, state.displayMode === 'polar');
      return `<span style="font-size:${txt.length > 13 ? '0.72em' : '0.9em'}">${Exact.esc(txt).replace(/-/g, '−')}</span>`;
    }

    // Real number display modes
    if (state.displayMode === 'dms') {
      return `<span style="font-size:0.86em">${Exact.esc(Exact.formatDMS(r.value))}</span>`;
    }
    if (state.displayMode === 'eng') {
      const engStr = Exact.formatENG(r.value, state.engShift);
      if (isMS) {
        const sp = Exact.splitMSDisplay(engStr);
        return `<span>${Exact.esc(sp.main)}</span>${sp.exp !== null ? `<span class="ms-ans-exp-tag">×10</span><span class="ms-ans-exp">${Exact.esc(sp.exp)}</span>` : ''}`;
      }
      return Exact.sciTextToHTML(engStr);
    }

    if (r.exact && (state.displayMode === 'exact' || state.displayMode === 'mixed')) {
      const useMixed = state.displayMode === 'mixed';
      if (isMS) {
        return `<span style="font-size:0.78em">${Exact.esc(Exact.exactToText(r.exact, useMixed, true))}</span>`;
      }
      return `<span class="nat-expr">${Exact.exactToHTML(r.exact, useMixed)}</span>`;
    }

    const dec = Exact.formatDecimal(r.value, state);
    if (isMS) {
      const sp = Exact.splitMSDisplay(dec);
      const shrink = sp.main.length > 10 ? 'style="font-size:0.82em"' : '';
      return `<span ${shrink}>${Exact.esc(sp.main)}</span>${sp.exp !== null ? `<span class="ms-ans-exp-tag">×10</span><span class="ms-ans-exp">${Exact.esc(sp.exp)}</span>` : ''}`;
    }
    return Exact.sciTextToHTML(dec);
  }

  function renderSubScreen() {
    const sc = state.screen;
    if (sc.type === 'cwHome') {
      const tiles = sc.apps.map((a, i) => `
        <button type="button" class="cw-app-tile ${i === sc.sel ? 'selected' : ''}" data-cw-app="${i}">
          <span>${a.icon}</span>
          <small>${a.label}</small>
        </button>`).join('');
      lcdBodyEl.innerHTML = `
        <div class="cw-home-wrap">
          <div class="cw-home-grid">${tiles}</div>
          <div class="cw-home-caption">${sc.apps[sc.sel].label}</div>
        </div>`;
      lcdBodyEl.querySelectorAll('[data-cw-app]').forEach(el => {
        el.addEventListener('click', () => {
          const i = parseInt(el.dataset.cwApp, 10);
          sc.sel = i;
          sc.apps[i].run();
        });
      });
      return;
    }

    if (sc.type === 'menu') {
      const cols = sc.cols || 2;
      // Show a rolling window of items so menu fits cleanly inside LCD
      const maxRows = 4;
      const pageSize = cols * maxRows;
      const pageStart = Math.floor(sc.sel / pageSize) * pageSize;
      const slice = sc.items.slice(pageStart, pageStart + pageSize);
      const itemsHTML = slice.map((item, k) => {
        const realIdx = pageStart + k;
        return `<div class="lcd-menu-item ${realIdx === sc.sel ? 'selected' : ''}" data-menu-idx="${realIdx}">${Exact.esc(item.label)}</div>`;
      }).join('');
      lcdBodyEl.innerHTML = `
        <div class="lcd-menu">
          <div class="lcd-menu-title"><span>${Exact.esc(sc.title)}</span><span>${sc.sel + 1}/${sc.items.length}</span></div>
          <div class="lcd-menu-grid" style="grid-template-columns:repeat(${cols},1fr)">${itemsHTML}</div>
        </div>`;
      lcdBodyEl.querySelectorAll('[data-menu-idx]').forEach(el => {
        el.addEventListener('click', () => {
          const idx = parseInt(el.dataset.menuIdx, 10);
          sc.sel = idx;
          selectMenuItem(sc.items[idx]);
        });
      });
      return;
    }

    if (sc.type === 'form') {
      const maxShow = 4;
      const start = Math.max(0, Math.min(sc.idx - maxShow + 1, sc.fields.length - maxShow));
      const rows = sc.fields.slice(start, start + maxShow).map((f, k) => {
        const realIdx = start + k;
        const active = realIdx === sc.idx;
        return `<tr><td class="idx-cell">${Exact.esc(f.k)}</td><td class="${active ? 'active-cell' : ''}" data-field-idx="${realIdx}">${Exact.esc(f.v || '0')}${active ? '▏' : ''}</td></tr>`;
      }).join('');
      lcdBodyEl.innerHTML = `
        <div class="lcd-menu">
          <div class="lcd-menu-title"><span>${Exact.esc(sc.title)}</span><span>[=]:Next/Solve</span></div>
          <table class="lcd-table"><tbody>${rows}</tbody></table>
        </div>`;
      lcdBodyEl.querySelectorAll('[data-field-idx]').forEach(td => {
        td.addEventListener('click', () => {
          sc.idx = parseInt(td.dataset.fieldIdx, 10);
          sc.editing = false;
          renderLCD();
        });
      });
      return;
    }

    if (sc.type === 'results') {
      if (!sc.results || sc.results.length === 0) {
        lcdBodyEl.innerHTML = `
          <div class="lcd-menu">
            <div class="lcd-menu-title"><span>${Exact.esc(sc.title)}</span><span>[AC]:Exit</span></div>
            <div style="padding:12px 4px;font-weight:800;font-size:13px">${Exact.esc(sc.status || 'No Solution')}</div>
          </div>`;
        return;
      }
      const cur = sc.results[sc.idx];
      const valStr = cur.rawText || Modes.formatResultItem(cur, state, state.mathIO && state.model !== 'ms');
      lcdBodyEl.innerHTML = `
        <div class="lcd-menu" style="height:100%;justify-content:space-between">
          <div class="lcd-menu-title"><span>${Exact.esc(sc.title)}</span><span>${sc.idx + 1}/${sc.results.length} ▲▼</span></div>
          <div style="font-size:13px;font-weight:800;margin-top:4px">${Exact.esc(cur.label)} =</div>
          <div style="font-size:${valStr.length > 14 ? '14px' : '20px'};font-weight:900;text-align:right;margin-bottom:2px">${Exact.esc(valStr)}</div>
        </div>`;
      return;
    }

    if (sc.type === 'table') {
      const slice = sc.rows.slice(sc.scroll, sc.scroll + 4);
      const rows = slice.map((r, i) => `
        <tr>
          <td class="idx-cell">${sc.scroll + i + 1}</td>
          <td>${Exact.formatDecimal(r.x, state)}</td>
          <td>${Number.isFinite(r.y) ? Exact.formatDecimal(r.y, state) : 'ERR'}</td>
        </tr>`).join('');
      lcdBodyEl.innerHTML = `
        <div class="lcd-menu">
          <div class="lcd-menu-title"><span>${Exact.esc(sc.title)}</span><span>▲▼</span></div>
          <table class="lcd-table">
            <thead><tr><th>#</th><th>x</th><th>f(x)</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    }
  }

  /* ---- Side Panel Controls ---- */
  function setSideTab(tab) {
    sidePanel.classList.remove('hidden');
    if (sideBackdrop) sideBackdrop.classList.remove('hidden');
    document.querySelectorAll('.side-tab').forEach(b => b.classList.toggle('active', b.dataset.sideTab === tab));
    panelGuide.classList.toggle('hidden', tab !== 'guide');
    panelHistory.classList.toggle('hidden', tab !== 'history');
    panelMemory.classList.toggle('hidden', tab !== 'memory');
    document.getElementById('btn-toggle-guide').classList.toggle('active', tab === 'guide');
    document.getElementById('btn-toggle-history').classList.toggle('active', tab === 'history');
  }

  function closeSidePanel() {
    sidePanel.classList.add('hidden');
    if (sideBackdrop) sideBackdrop.classList.add('hidden');
    document.getElementById('btn-toggle-guide').classList.remove('active');
    document.getElementById('btn-toggle-history').classList.remove('active');
  }

  /* ---- Physical Keyboard Support ---- */
  function onKeyDown(e) {
    if (workspaceView.classList.contains('hidden')) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const k = e.key;
    const execKey = state.model === 'cw' ? 'EXE' : 'EQ';
    const map = {
      '0':'0','1':'1','2':'2','3':'3','4':'4','5':'5','6':'6','7':'7','8':'8','9':'9',
      '.':'DOT', '+':'ADD', '-':'SUB', '*':'MUL', '/':'DIV',
      '(':'LP', ')':'RP', ',':'COMMA',
      'Enter': execKey, '=': execKey,
      'Backspace':'DEL', 'Delete':'DEL',
      'Escape':'AC', 'c':'AC', 'C':'AC'
    };

    if (k === 'ArrowLeft')  { e.preventDefault(); handleNav('left'); return; }
    if (k === 'ArrowRight') { e.preventDefault(); handleNav('right'); return; }
    if (k === 'ArrowUp')    { e.preventDefault(); handleNav('up'); return; }
    if (k === 'ArrowDown')  { e.preventDefault(); handleNav('down'); return; }
    if (k === '^') { e.preventDefault(); handleKey('POW'); return; }
    if (k === 's' || k === 'S') { handleKey('SIN'); return; }
    if (k === 'p' || k === 'P') { state.shift = true; handleKey('EXP'); return; }
    if (k === 'x' || k === 'X') {
      prepareEditForInsert('X');
      Expr.insertTok(state.editor, 'X');
      renderLCD();
      return;
    }

    if (map[k] && keyMap[map[k]]) {
      e.preventDefault();
      handleKey(map[k]);
    }
  }

  /* ---- Bind Global UI Events ---- */
  function init() {
    // Landing model cards
    document.querySelectorAll('[data-select-model]').forEach(card => {
      const m = card.dataset.selectModel;
      card.addEventListener('click', () => openModel(m));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModel(m); }
      });
    });

    // Top bar
    document.getElementById('btn-back-home').addEventListener('click', backToLanding);
    document.querySelectorAll('.switch-tab').forEach(tab => {
      tab.addEventListener('click', () => openModel(tab.dataset.switch));
    });

    document.getElementById('btn-toggle-guide').addEventListener('click', () => {
      if (!sidePanel.classList.contains('hidden') && !panelGuide.classList.contains('hidden')) closeSidePanel();
      else setSideTab('guide');
    });
    document.getElementById('btn-toggle-history').addEventListener('click', () => {
      if (!sidePanel.classList.contains('hidden') && !panelHistory.classList.contains('hidden')) closeSidePanel();
      else setSideTab('history');
    });
    document.getElementById('btn-close-panel').addEventListener('click', closeSidePanel);
    if (sideBackdrop) sideBackdrop.addEventListener('click', closeSidePanel);
    document.querySelectorAll('.side-tab').forEach(b => {
      b.addEventListener('click', () => setSideTab(b.dataset.sideTab));
    });

    document.getElementById('btn-clear-history').addEventListener('click', () => {
      state.history = [];
      state.replayIdx = -1;
      renderHistory();
    });
    document.getElementById('btn-clear-memory').addEventListener('click', () => {
      resetMemory();
      showToast('All variables & memory cleared');
    });

    // Sound toggle
    const soundBtn = document.getElementById('btn-toggle-sound');
    soundBtn.addEventListener('click', () => {
      const on = Casio.audio.toggle();
      soundBtn.setAttribute('aria-pressed', String(on));
      document.getElementById('icon-sound-on').classList.toggle('hidden', !on);
      document.getElementById('icon-sound-off').classList.toggle('hidden', on);
      showToast(on ? 'Key click sound ON' : 'Key click sound muted');
    });

    // Theme toggle
    document.getElementById('btn-toggle-theme').addEventListener('click', () => {
      const dark = document.body.classList.toggle('theme-dark');
      document.body.classList.toggle('theme-light', !dark);
      document.getElementById('icon-moon').classList.toggle('hidden', dark);
      document.getElementById('icon-sun').classList.toggle('hidden', !dark);
      const tc = document.querySelector('meta[name="theme-color"]');
      if (tc) tc.setAttribute('content', dark ? '#0f141c' : '#eef1f5');
    });

    document.addEventListener('keydown', onKeyDown);
  }

  init();
})(window);
