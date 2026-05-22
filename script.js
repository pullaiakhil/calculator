/* ============================================================
   CALC — Premium Calculator  |  script.js
   ============================================================ */

(() => {
  'use strict';

  /* ── State ─────────────────────────────────────────────────── */
  const state = {
    current:    '0',
    previous:   '',
    operator:   null,
    waitingForOperand: false,
    justEvaluated: false,
    history:    [],
    sciOpen:    false,
    histOpen:   false,
    theme:      'dark',
  };

  /* ── DOM refs ───────────────────────────────────────────────── */
  const resultLine    = document.getElementById('resultLine');
  const expressionLine= document.getElementById('expressionLine');
  const display       = document.getElementById('display');
  const sciPanel      = document.getElementById('sciPanel');
  const historyPanel  = document.getElementById('historyPanel');
  const historyList   = document.getElementById('historyList');
  const sciToggle     = document.getElementById('sciToggle');
  const historyToggle = document.getElementById('historyToggle');
  const themeToggle   = document.getElementById('themeToggle');
  const clearHistBtn  = document.getElementById('clearHistory');
  const allBtns       = document.querySelectorAll('.btn');
  const opBtns        = document.querySelectorAll('.btn-op');

  /* ── Render ─────────────────────────────────────────────────── */
  function renderDisplay() {
    const val = state.current;
    resultLine.textContent = val;

    // Dynamic font scaling
    const len = val.replace('-','').length;
    resultLine.classList.remove('size-lg','size-xl','size-xxl');
    if (len > 14) resultLine.classList.add('size-xxl');
    else if (len > 10) resultLine.classList.add('size-xl');
    else if (len > 7)  resultLine.classList.add('size-lg');

    // Bump animation
    resultLine.classList.remove('bump');
    void resultLine.offsetWidth; // reflow
    resultLine.classList.add('bump');
  }

  function setExpression(expr) {
    expressionLine.textContent = expr;
  }

  function highlightOp(op) {
    opBtns.forEach(b => b.classList.remove('selected'));
    if (op) {
      opBtns.forEach(b => { if (b.dataset.action === op) b.classList.add('selected'); });
    }
  }

  /* ── Core calculator logic ──────────────────────────────────── */
  const OP_SYMBOLS = { '÷': '/', '×': '*', '−': '-', '+': '+' };
  const DISPLAY_OPS = { '/': '÷', '*': '×', '-': '−', '+': '+' };

  function applyOp(a, b, op) {
    const fa = parseFloat(a), fb = parseFloat(b);
    switch(op) {
      case '+': return fa + fb;
      case '-': return fa - fb;
      case '*': return fa * fb;
      case '/':
        if (fb === 0) return 'Error';
        return fa / fb;
    }
  }

  function formatNumber(n) {
    if (n === 'Error' || n === 'Infinity' || n === '-Infinity') return 'Error';
    const num = parseFloat(n);
    if (isNaN(num)) return 'Error';
    // Avoid floating point display issues
    const str = String(parseFloat(num.toPrecision(12)));
    return str;
  }

  /* ── Input handlers ─────────────────────────────────────────── */
  function inputDigit(digit) {
    if (state.current === 'Error') { clearAll(); }

    if (state.waitingForOperand || state.justEvaluated) {
      state.current = String(digit);
      state.waitingForOperand = false;
      state.justEvaluated = false;
    } else {
      if (state.current === '0' && digit !== '.') {
        state.current = String(digit);
      } else {
        if (state.current.length >= 15) return; // limit display length
        state.current = state.current + digit;
      }
    }
    renderDisplay();
  }

  function inputDecimal() {
    if (state.current === 'Error') { clearAll(); }
    if (state.waitingForOperand || state.justEvaluated) {
      state.current = '0.';
      state.waitingForOperand = false;
      state.justEvaluated = false;
      renderDisplay();
      return;
    }
    if (!state.current.includes('.')) {
      state.current += '.';
      renderDisplay();
    }
  }

  function inputOperator(displayOp) {
    if (state.current === 'Error') return;
    const jsOp = OP_SYMBOLS[displayOp] || displayOp;

    // If we have pending operator and new input, evaluate first
    if (state.operator && !state.waitingForOperand) {
      const result = applyOp(state.previous, state.current, state.operator);
      const formatted = formatNumber(result);
      if (formatted === 'Error') { showError(); return; }
      setExpression(`${state.previous} ${DISPLAY_OPS[state.operator] || state.operator} ${state.current} ${displayOp}`);
      state.previous = formatted;
      state.current  = formatted;
      renderDisplay();
    } else {
      state.previous = state.current;
      setExpression(`${state.current} ${displayOp}`);
    }

    state.operator = jsOp;
    state.waitingForOperand = true;
    state.justEvaluated = false;
    highlightOp(displayOp);
  }

  function evaluate() {
    if (!state.operator || state.waitingForOperand) return;

    const expr = `${state.previous} ${DISPLAY_OPS[state.operator] || state.operator} ${state.current} =`;
    const result = applyOp(state.previous, state.current, state.operator);
    const formatted = formatNumber(result);

    if (formatted === 'Error') { showError(); return; }

    // Save to history
    addToHistory(expr, formatted);

    setExpression(expr);
    state.current  = formatted;
    state.previous = '';
    state.operator = null;
    state.waitingForOperand = false;
    state.justEvaluated = true;

    highlightOp(null);
    renderDisplay();
  }

  function clearAll() {
    state.current  = '0';
    state.previous = '';
    state.operator = null;
    state.waitingForOperand = false;
    state.justEvaluated = false;
    setExpression('');
    highlightOp(null);
    renderDisplay();
  }

  function deleteChar() {
    if (state.current === 'Error' || state.justEvaluated) { clearAll(); return; }
    if (state.current.length <= 1 || (state.current.length === 2 && state.current[0] === '-')) {
      state.current = '0';
    } else {
      state.current = state.current.slice(0, -1);
    }
    renderDisplay();
  }

  function toggleSign() {
    if (state.current === '0' || state.current === 'Error') return;
    state.current = state.current.startsWith('-')
      ? state.current.slice(1)
      : '-' + state.current;
    renderDisplay();
  }

  function percent() {
    if (state.current === 'Error') return;
    const val = parseFloat(state.current);
    if (state.previous && state.operator) {
      state.current = formatNumber(parseFloat(state.previous) * val / 100);
    } else {
      state.current = formatNumber(val / 100);
    }
    renderDisplay();
  }

  /* ── Scientific functions ────────────────────────────────────── */
  function applySci(action) {
    if (state.current === 'Error') return;
    const val = parseFloat(state.current);
    let result;
    const toRad = (d) => d * Math.PI / 180;

    switch(action) {
      case 'sin':    result = Math.sin(toRad(val)); break;
      case 'cos':    result = Math.cos(toRad(val)); break;
      case 'tan':    result = Math.tan(toRad(val)); break;
      case 'log':    result = val > 0 ? Math.log10(val) : 'Error'; break;
      case 'ln':     result = val > 0 ? Math.log(val) : 'Error'; break;
      case 'sqrt':   result = val >= 0 ? Math.sqrt(val) : 'Error'; break;
      case 'square': result = val * val; break;
      case 'pi':     result = Math.PI; break;
      case 'e':      result = Math.E; break;
      case 'inv':    result = val !== 0 ? 1 / val : 'Error'; break;
      default: return;
    }

    if (result === 'Error') { showError(); return; }
    const formatted = formatNumber(result);
    if (formatted === 'Error') { showError(); return; }

    setExpression(`${action}(${state.current}) =`);
    state.current = formatted;
    state.justEvaluated = true;
    state.operator = null;
    state.waitingForOperand = false;
    highlightOp(null);
    renderDisplay();
  }

  /* ── Error display ───────────────────────────────────────────── */
  function showError() {
    state.current = 'Error';
    state.previous = '';
    state.operator = null;
    state.waitingForOperand = false;
    state.justEvaluated = false;
    highlightOp(null);
    renderDisplay();
    display.classList.remove('error');
    void display.offsetWidth;
    display.classList.add('error');
    setTimeout(() => display.classList.remove('error'), 500);
  }

  /* ── History ─────────────────────────────────────────────────── */
  function addToHistory(expr, result) {
    state.history.unshift({ expr: expr.replace(' =',''), result });
    if (state.history.length > 50) state.history.pop();
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = '';
    if (state.history.length === 0) {
      const li = document.createElement('li');
      li.className = 'history-empty';
      li.textContent = 'No calculations yet';
      historyList.appendChild(li);
      return;
    }
    state.history.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.style.animationDelay = `${idx * 0.04}s`;
      li.innerHTML = `
        <div class="history-expr">${escapeHtml(item.expr)}</div>
        <div class="history-result">${escapeHtml(item.result)}</div>
      `;
      li.addEventListener('click', () => {
        state.current = item.result;
        state.justEvaluated = true;
        state.operator = null;
        state.waitingForOperand = false;
        setExpression(item.expr + ' =');
        highlightOp(null);
        renderDisplay();
      });
      historyList.appendChild(li);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ── UI toggles ──────────────────────────────────────────────── */
  sciToggle.addEventListener('click', () => {
    state.sciOpen = !state.sciOpen;
    sciPanel.classList.toggle('open', state.sciOpen);
    sciPanel.setAttribute('aria-hidden', String(!state.sciOpen));
    sciToggle.classList.toggle('active', state.sciOpen);
  });

  historyToggle.addEventListener('click', () => {
    state.histOpen = !state.histOpen;
    historyPanel.classList.toggle('open', state.histOpen);
    historyPanel.setAttribute('aria-hidden', String(!state.histOpen));
    historyToggle.classList.toggle('active', state.histOpen);
  });

  themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme === 'light' ? 'light' : '');
    themeToggle.classList.toggle('active', state.theme === 'light');
  });

  clearHistBtn.addEventListener('click', () => {
    state.history = [];
    renderHistory();
  });

  /* ── Button click dispatcher ─────────────────────────────────── */
  function ripple(btn, e) {
    const rect = btn.getBoundingClientRect();
    btn.style.setProperty('--rx', `${(e.clientX - rect.left)}px`);
    btn.style.setProperty('--ry', `${(e.clientY - rect.top)}px`);
    btn.classList.remove('ripple');
    void btn.offsetWidth;
    btn.classList.add('ripple');
  }

  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      ripple(btn, e);
      dispatch(btn.dataset.action);
    });
  });

  function dispatch(action) {
    if (!action) return;

    // Digits
    if (/^[0-9]$/.test(action)) { inputDigit(action); return; }

    // Decimal
    if (action === '.') { inputDecimal(); return; }

    // Operators
    if (['÷','×','−','+'].includes(action)) { inputOperator(action); return; }

    // Special
    switch (action) {
      case '=':       evaluate();    break;
      case 'clear':   clearAll();    break;
      case 'delete':  deleteChar();  break;
      case 'sign':    toggleSign();  break;
      case 'percent': percent();     break;
      default:
        // Scientific
        applySci(action);
    }
  }

  /* ── Keyboard support ────────────────────────────────────────── */
  const KEY_MAP = {
    '0':'0','1':'1','2':'2','3':'3','4':'4',
    '5':'5','6':'6','7':'7','8':'8','9':'9',
    '.':'.', ',':'.',
    '+':'+', '-':'−', '*':'×', '/':'÷',
    'Enter':'=', '=':'=',
    'Backspace':'delete', 'Delete':'clear', 'Escape':'clear',
    '%':'percent',
  };

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const action = KEY_MAP[e.key];
    if (action) {
      e.preventDefault();
      dispatch(action);
      // Flash corresponding button
      const btn = [...allBtns].find(b => b.dataset.action === action);
      if (btn) {
        btn.classList.add('key-active');
        setTimeout(() => btn.classList.remove('key-active'), 120);
      }
    }
  });

  /* ── Initialise ──────────────────────────────────────────────── */
  renderDisplay();
  renderHistory();

})();