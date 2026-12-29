/* ============================================================
   Cursor-based Natural Textbook Expression Editor (ES PLUS / CW)
   & S-V.P.A.M. Linear Expression Editor (MS)
   ============================================================ */
(function (global) {
  const Casio = (global.CasioCalc = global.CasioCalc || {});
  const { esc } = Casio.exact;

  let nextId = 1;
  function uid() { return nextId++; }

  /* A container is an array of nodes:
     - { id, type: 'tok', text: '7' }           (also 'sin(', 'π', '+', etc.)
     - { id, type: 'frac', slots: [num, den] }
     - { id, type: 'mixed', slots: [whole, num, den] }
     - { id, type: 'sqrt', slots: [body] }
     - { id, type: 'cbrt', slots: [body] }
     - { id, type: 'nroot', slots: [idx, body] }
     - { id, type: 'pow', slots: [base, exp] }
     - { id, type: 'logbase', slots: [base, arg] }
     - { id, type: 'abs', slots: [body] }
     - { id, type: 'int', slots: [body, low, high] }
     - { id, type: 'deriv', slots: [body, at] }
     - { id, type: 'sum', slots: [body, low, high] }
  */

  function createEditor() {
    const root = [];
    return {
      root,
      // Stack of { arr, idx } — cursor lives inside the top container at index `idx`
      // Simpler: store direct pointer to current container + index + parent path
      path: [{ arr: root, slotLabel: 'root' }],
      cursor: 0,
      insMode: true
    };
  }

  function currentArr(ed) {
    return ed.path[ed.path.length - 1].arr;
  }

  function clear(ed) {
    ed.root.length = 0;
    ed.path = [{ arr: ed.root, slotLabel: 'root' }];
    ed.cursor = 0;
  }

  function isEmpty(ed) {
    return ed.root.length === 0;
  }

  function cloneNodes(arr) {
    return arr.map(n => {
      if (n.type === 'tok') return { id: uid(), type: 'tok', text: n.text };
      return { id: uid(), type: n.type, slots: n.slots.map(cloneNodes) };
    });
  }

  function cloneEditor(ed) {
    const copy = createEditor();
    copy.root = cloneNodes(ed.root);
    copy.path = [{ arr: copy.root, slotLabel: 'root' }];
    copy.cursor = copy.root.length;
    return copy;
  }

  function insertTok(ed, text) {
    const arr = currentArr(ed);
    const node = { id: uid(), type: 'tok', text };
    if (!ed.insMode && ed.cursor < arr.length && arr[ed.cursor].type === 'tok') {
      arr.splice(ed.cursor, 1, node);
    } else {
      arr.splice(ed.cursor, 0, node);
    }
    ed.cursor++;
  }

  /* Insert a structured template and jump into its first slot */
  function insertTemplate(ed, type, slotCount, initialSlot = 0, prefillBase = false) {
    const arr = currentArr(ed);
    const slots = Array.from({ length: slotCount }, () => []);

    // If prefillBase (like pressing x² or x^□ right after typing a number or Ans or ')' ),
    // pull the preceding operand into slot[0]!
    if (prefillBase && ed.cursor > 0) {
      const grabbed = grabPrevOperand(arr, ed.cursor);
      if (grabbed.length > 0) {
        ed.cursor -= grabbed.length;
        arr.splice(ed.cursor, grabbed.length);
        slots[0].push(...grabbed);
        if (initialSlot === 0 && slotCount > 1) initialSlot = 1;
      }
    }

    const node = { id: uid(), type, slots };
    arr.splice(ed.cursor, 0, node);
    // Move cursor into desired slot
    ed.path.push({ arr: node.slots[initialSlot], parent: node, slotIdx: initialSlot, ownerArr: arr, ownerIdx: ed.cursor });
    ed.cursor = node.slots[initialSlot].length;
  }

  function grabPrevOperand(arr, endIdx) {
    if (endIdx <= 0) return [];
    const last = arr[endIdx - 1];
    // If previous node is a closing paren, grab matching (...)
    if (last.type === 'tok' && last.text === ')') {
      let depth = 0;
      for (let i = endIdx - 1; i >= 0; i--) {
        const t = arr[i];
        if (t.type === 'tok' && t.text === ')') depth++;
        else if (t.type === 'tok' && (t.text === '(' || t.text.endsWith('('))) {
          depth--;
          if (depth === 0) return arr.slice(i, endIdx);
        }
      }
    }
    // If previous node is a structured node, grab just it
    if (last.type !== 'tok') return [last];
    // If previous is a constant/variable/Ans
    if (/^(Ans|PreAns|π|e|i|[A-FMXY])$/.test(last.text)) return [last];
    // Grab contiguous digits/decimal point
    let start = endIdx - 1;
    while (start > 0 && arr[start - 1].type === 'tok' && /^[0-9.]+$/.test(arr[start - 1].text)) {
      start--;
    }
    if (/^[0-9.]+$/.test(last.text)) return arr.slice(start, endIdx);
    return [];
  }

  function backspace(ed) {
    const arr = currentArr(ed);
    if (ed.cursor > 0) {
      const target = arr[ed.cursor - 1];
      if (target.type === 'tok') {
        arr.splice(ed.cursor - 1, 1);
        ed.cursor--;
      } else {
        // Delete structured template cleanly (or unwrap if slot has content? Casio deletes whole or steps in; deleting node is snappy & predictable)
        arr.splice(ed.cursor - 1, 1);
        ed.cursor--;
      }
      return;
    }
    // If at start of a slot inside a template, exit and remove template if empty
    if (ed.path.length > 1) {
      const frame = ed.path.pop();
      const parentArr = currentArr(ed);
      const isAllEmpty = frame.parent.slots.every(s => s.length === 0);
      if (isAllEmpty) {
        parentArr.splice(frame.ownerIdx, 1);
        ed.cursor = frame.ownerIdx;
      } else {
        ed.cursor = frame.ownerIdx;
      }
    }
  }

  function moveLeft(ed) {
    const arr = currentArr(ed);
    if (ed.cursor > 0) {
      const prev = arr[ed.cursor - 1];
      if (prev.type !== 'tok') {
        // Enter last slot of template from the right
        const sIdx = prev.slots.length - 1;
        ed.path.push({ arr: prev.slots[sIdx], parent: prev, slotIdx: sIdx, ownerArr: arr, ownerIdx: ed.cursor - 1 });
        ed.cursor = prev.slots[sIdx].length;
      } else {
        ed.cursor--;
      }
      return;
    }
    if (ed.path.length > 1) {
      const frame = ed.path.pop();
      if (frame.slotIdx > 0) {
        const nextIdx = frame.slotIdx - 1;
        const targetSlot = frame.parent.slots[nextIdx];
        ed.path.push({ arr: targetSlot, parent: frame.parent, slotIdx: nextIdx, ownerArr: frame.ownerArr, ownerIdx: frame.ownerIdx });
        ed.cursor = targetSlot.length;
      } else {
        ed.cursor = frame.ownerIdx;
      }
    } else {
      // Wrap to end
      ed.cursor = ed.root.length;
    }
  }

  function moveRight(ed) {
    const arr = currentArr(ed);
    if (ed.cursor < arr.length) {
      const next = arr[ed.cursor];
      if (next.type !== 'tok') {
        // Enter first slot of template from the left
        ed.path.push({ arr: next.slots[0], parent: next, slotIdx: 0, ownerArr: arr, ownerIdx: ed.cursor });
        ed.cursor = 0;
      } else {
        ed.cursor++;
      }
      return;
    }
    if (ed.path.length > 1) {
      const frame = ed.path.pop();
      if (frame.slotIdx < frame.parent.slots.length - 1) {
        const nextIdx = frame.slotIdx + 1;
        const targetSlot = frame.parent.slots[nextIdx];
        ed.path.push({ arr: targetSlot, parent: frame.parent, slotIdx: nextIdx, ownerArr: frame.ownerArr, ownerIdx: frame.ownerIdx });
        ed.cursor = 0;
      } else {
        ed.cursor = frame.ownerIdx + 1;
      }
    } else {
      // Wrap to start
      ed.cursor = 0;
    }
  }

  function moveDown(ed) {
    if (ed.path.length > 1) {
      const frame = ed.path[ed.path.length - 1];
      const p = frame.parent;
      if ((p.type === 'frac' && frame.slotIdx === 0) ||
          (p.type === 'mixed' && frame.slotIdx === 1) ||
          (p.type === 'int' && frame.slotIdx === 2) ||
          (p.type === 'sum' && frame.slotIdx === 2)) {
        const dest = p.type === 'frac' ? 1 : p.type === 'mixed' ? 2 : 1;
        ed.path.pop();
        const s = p.slots[dest];
        ed.path.push({ arr: s, parent: p, slotIdx: dest, ownerArr: frame.ownerArr, ownerIdx: frame.ownerIdx });
        ed.cursor = s.length;
        return true;
      }
      if (p.type === 'pow' && frame.slotIdx === 1) {
        ed.path.pop();
        ed.cursor = frame.ownerIdx + 1;
        return true;
      }
    }
    return false;
  }

  function moveUp(ed) {
    if (ed.path.length > 1) {
      const frame = ed.path[ed.path.length - 1];
      const p = frame.parent;
      if ((p.type === 'frac' && frame.slotIdx === 1) ||
          (p.type === 'mixed' && frame.slotIdx === 2) ||
          (p.type === 'int' && frame.slotIdx === 1) ||
          (p.type === 'sum' && frame.slotIdx === 1)) {
        const dest = p.type === 'frac' ? 0 : p.type === 'mixed' ? 1 : 2;
        ed.path.pop();
        const s = p.slots[dest];
        ed.path.push({ arr: s, parent: p, slotIdx: dest, ownerArr: frame.ownerArr, ownerIdx: frame.ownerIdx });
        ed.cursor = s.length;
        return true;
      }
    }
    return false;
  }

  function moveEnd(ed) {
    ed.path = [{ arr: ed.root, slotLabel: 'root' }];
    ed.cursor = ed.root.length;
  }

  function moveStart(ed) {
    ed.path = [{ arr: ed.root, slotLabel: 'root' }];
    ed.cursor = 0;
  }

  /* Jump to an index inside the flat root (used by [◀][▶]:Goto on error) */
  function setRootCursor(ed, pos) {
    ed.path = [{ arr: ed.root, slotLabel: 'root' }];
    ed.cursor = Math.max(0, Math.min(ed.root.length, pos));
  }

  /* Render AST array to Natural Textbook HTML with cursor */
  function renderNodesHTML(arr, ed, showCursor) {
    const activeArr = currentArr(ed);
    const isHere = showCursor && arr === activeArr;
    const cursorHTML = `<span class="lcd-cursor ${ed.insMode ? 'ins-mode' : 'overwrite-mode'}"></span>`;
    let out = '';

    for (let i = 0; i < arr.length; i++) {
      if (isHere && i === ed.cursor) out += cursorHTML;
      const n = arr[i];
      out += renderNodeHTML(n, ed, showCursor);
    }
    if (isHere && ed.cursor === arr.length) out += cursorHTML;
    return out;
  }

  function slotHTML(slot, ed, showCursor) {
    const isActive = showCursor && slot === currentArr(ed);
    const inner = renderNodesHTML(slot, ed, showCursor);
    const emptyCls = slot.length === 0 && !isActive ? ' empty' : '';
    return `<span class="nat-box${emptyCls}">${inner}</span>`;
  }

  function renderNodeHTML(n, ed, showCursor) {
    if (n.type === 'tok') {
      const disp = n.text.replace(/\*/g, '×').replace(/-/g, '−');
      return `<span class="nat-tok">${esc(disp)}</span>`;
    }
    if (n.type === 'frac') {
      return `<span class="nat-frac"><span class="nat-num">${slotHTML(n.slots[0], ed, showCursor)}</span><span class="nat-den">${slotHTML(n.slots[1], ed, showCursor)}</span></span>`;
    }
    if (n.type === 'mixed') {
      return `<span class="nat-mixed">${slotHTML(n.slots[0], ed, showCursor)}<span class="nat-frac"><span class="nat-num">${slotHTML(n.slots[1], ed, showCursor)}</span><span class="nat-den">${slotHTML(n.slots[2], ed, showCursor)}</span></span></span>`;
    }
    if (n.type === 'sqrt') {
      return `<span class="nat-sqrt"><span class="nat-sqrt-sym">√</span><span class="nat-sqrt-body">${slotHTML(n.slots[0], ed, showCursor)}</span></span>`;
    }
    if (n.type === 'cbrt') {
      return `<span class="nat-sqrt"><span class="nat-nroot-idx">3</span><span class="nat-sqrt-sym">√</span><span class="nat-sqrt-body">${slotHTML(n.slots[0], ed, showCursor)}</span></span>`;
    }
    if (n.type === 'nroot') {
      return `<span class="nat-sqrt"><span class="nat-nroot-idx">${slotHTML(n.slots[0], ed, showCursor)}</span><span class="nat-sqrt-sym">√</span><span class="nat-sqrt-body">${slotHTML(n.slots[1], ed, showCursor)}</span></span>`;
    }
    if (n.type === 'pow') {
      return `<span class="nat-pow">${slotHTML(n.slots[0], ed, showCursor)}<span class="nat-sup">${slotHTML(n.slots[1], ed, showCursor)}</span></span>`;
    }
    if (n.type === 'logbase') {
      return `<span class="nat-logbase"><span class="nat-tok">log</span><span class="nat-sub">${slotHTML(n.slots[0], ed, showCursor)}</span><span class="nat-tok">(</span>${slotHTML(n.slots[1], ed, showCursor)}<span class="nat-tok">)</span></span>`;
    }
    if (n.type === 'abs') {
      return `<span class="nat-abs">${slotHTML(n.slots[0], ed, showCursor)}</span>`;
    }
    if (n.type === 'int') {
      return `<span class="nat-int"><span class="nat-int-sym">∫</span><span class="nat-int-limits">${slotHTML(n.slots[2], ed, showCursor)}${slotHTML(n.slots[1], ed, showCursor)}</span><span class="nat-tok">(</span>${slotHTML(n.slots[0], ed, showCursor)}<span class="nat-tok">)dx</span></span>`;
    }
    if (n.type === 'deriv') {
      return `<span class="nat-deriv"><span class="nat-frac"><span class="nat-num">d</span><span class="nat-den">dx</span></span><span class="nat-tok">(</span>${slotHTML(n.slots[0], ed, showCursor)}<span class="nat-tok">)</span><span class="nat-deriv-bar">x=${slotHTML(n.slots[1], ed, showCursor)}</span></span>`;
    }
    if (n.type === 'sum') {
      return `<span class="nat-sum"><span class="nat-sum-stack"><span class="nat-sum-lim">${slotHTML(n.slots[2], ed, showCursor)}</span><span class="nat-sum-sym">Σ</span><span class="nat-sum-lim">x=${slotHTML(n.slots[1], ed, showCursor)}</span></span><span class="nat-tok">(</span>${slotHTML(n.slots[0], ed, showCursor)}<span class="nat-tok">)</span></span>`;
    }
    return '';
  }

  function toHTML(ed, showCursor = true) {
    return `<span class="nat-expr">${renderNodesHTML(ed.root, ed, showCursor)}</span>`;
  }

  /* Render linear text HTML for fx-991MS (with cursor) */
  function toLinearHTML(ed, showCursor = true) {
    const activeArr = currentArr(ed);
    const isHere = showCursor && ed.root === activeArr;
    const cursorHTML = `<span class="lcd-cursor ${ed.insMode ? 'ins-mode' : 'overwrite-mode'}"></span>`;
    let out = '';
    for (let i = 0; i < ed.root.length; i++) {
      if (isHere && i === ed.cursor) out += cursorHTML;
      out += esc(nodeToDisplayText(ed.root[i]));
    }
    if (isHere && ed.cursor === ed.root.length) out += cursorHTML;
    return out;
  }

  function nodeToDisplayText(n) {
    if (n.type === 'tok') return n.text;
    const s = n.slots.map(arrToDisplayText);
    if (n.type === 'frac') return `(${s[0]})/(${s[1]})`;
    if (n.type === 'mixed') return `(${s[0]}+(${s[1]})/(${s[2]}))`;
    if (n.type === 'sqrt') return `√(${s[0]})`;
    if (n.type === 'cbrt') return `∛(${s[0]})`;
    if (n.type === 'nroot') return `${s[0]}ˣ√(${s[1]})`;
    if (n.type === 'pow') return `${s[0]}^(${s[1]})`;
    if (n.type === 'logbase') return `log_${s[0]}(${s[1]})`;
    if (n.type === 'abs') return `Abs(${s[0]})`;
    if (n.type === 'int') return `∫(${s[0]},${s[1]},${s[2]})`;
    if (n.type === 'deriv') return `d/dx(${s[0]},${s[1]})`;
    if (n.type === 'sum') return `Σ(${s[0]},${s[1]},${s[2]})`;
    return '';
  }

  function arrToDisplayText(arr) {
    return arr.map(nodeToDisplayText).join('');
  }

  /* Serialize AST to evaluable internal expression string for engine.js */
  function nodesToEval(arr) {
    let out = '';
    for (const n of arr) {
      if (n.type === 'tok') {
        out += n.text;
      } else if (n.type === 'frac') {
        const num = nodesToEval(n.slots[0]);
        const den = nodesToEval(n.slots[1]);
        if (!num.trim() || !den.trim()) throw { type: 'Syntax ERROR', msg: 'Empty fraction' };
        out += `((${num})÷(${den}))`;
      } else if (n.type === 'mixed') {
        const w = nodesToEval(n.slots[0]);
        const num = nodesToEval(n.slots[1]);
        const den = nodesToEval(n.slots[2]);
        if (!w.trim() || !num.trim() || !den.trim()) throw { type: 'Syntax ERROR', msg: 'Empty mixed fraction' };
        out += `((${w})+((${num})÷(${den})))`;
      } else if (n.type === 'sqrt') {
        const b = nodesToEval(n.slots[0]);
        if (!b.trim()) throw { type: 'Syntax ERROR', msg: 'Empty sqrt' };
        out += `sqrt(${b})`;
      } else if (n.type === 'cbrt') {
        const b = nodesToEval(n.slots[0]);
        if (!b.trim()) throw { type: 'Syntax ERROR', msg: 'Empty cbrt' };
        out += `cbrt(${b})`;
      } else if (n.type === 'nroot') {
        const idx = nodesToEval(n.slots[0]);
        const b = nodesToEval(n.slots[1]);
        if (!idx.trim() || !b.trim()) throw { type: 'Syntax ERROR', msg: 'Empty root' };
        out += `nroot(${idx},${b})`;
      } else if (n.type === 'pow') {
        const base = nodesToEval(n.slots[0]);
        const exp = nodesToEval(n.slots[1]);
        if (!base.trim() || !exp.trim()) throw { type: 'Syntax ERROR', msg: 'Empty power' };
        out += `((${base})^(${exp}))`;
      } else if (n.type === 'logbase') {
        const base = nodesToEval(n.slots[0]);
        const arg = nodesToEval(n.slots[1]);
        if (!base.trim() || !arg.trim()) throw { type: 'Syntax ERROR', msg: 'Empty log' };
        out += `logb(${base},${arg})`;
      } else if (n.type === 'abs') {
        const b = nodesToEval(n.slots[0]);
        if (!b.trim()) throw { type: 'Syntax ERROR', msg: 'Empty Abs' };
        out += `Abs(${b})`;
      } else if (n.type === 'int') {
        const body = nodesToEval(n.slots[0]);
        const low = nodesToEval(n.slots[1]);
        const high = nodesToEval(n.slots[2]);
        if (!body.trim() || !low.trim() || !high.trim()) throw { type: 'Syntax ERROR', msg: 'Empty integral' };
        out += `__INT__(${quoteArg(body)},${low},${high})`;
      } else if (n.type === 'deriv') {
        const body = nodesToEval(n.slots[0]);
        const at = nodesToEval(n.slots[1]);
        if (!body.trim() || !at.trim()) throw { type: 'Syntax ERROR', msg: 'Empty derivative' };
        out += `__DERIV__(${quoteArg(body)},${at})`;
      } else if (n.type === 'sum') {
        const body = nodesToEval(n.slots[0]);
        const low = nodesToEval(n.slots[1]);
        const high = nodesToEval(n.slots[2]);
        if (!body.trim() || !low.trim() || !high.trim()) throw { type: 'Syntax ERROR', msg: 'Empty summation' };
        out += `__SUM__(${quoteArg(body)},${low},${high})`;
      }
    }
    return out;
  }

  function quoteArg(str) {
    // Encode raw sub-expression safely inside double quotes for __INT__/__DERIV__/__SUM__
    return `"${str.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }

  function toEvalString(ed) {
    return nodesToEval(ed.root);
  }

  function toDisplayString(ed) {
    return arrToDisplayText(ed.root);
  }

  /* Quick check if expression has unresolved 'X' or other variables */
  function containsToken(arr, re) {
    for (const n of arr) {
      if (n.type === 'tok' && re.test(n.text)) return true;
      if (n.slots && n.slots.some(s => containsToken(s, re))) return true;
    }
    return false;
  }

  Casio.expr = {
    createEditor,
    clear,
    isEmpty,
    cloneEditor,
    insertTok,
    insertTemplate,
    backspace,
    moveLeft,
    moveRight,
    moveUp,
    moveDown,
    moveStart,
    moveEnd,
    setRootCursor,
    toHTML,
    toLinearHTML,
    toEvalString,
    toDisplayString,
    containsToken,
    currentArr
  };
})(window);
