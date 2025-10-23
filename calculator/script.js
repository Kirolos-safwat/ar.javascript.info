/*
  Basic calculator logic with clear, teaching-oriented comments.
  Features:
  - Addition, subtraction, multiplication, division
  - Clear (AC), sign toggle (±), percent (%)
  - Decimal input and equals
  - Keyboard support for digits, operators, Enter, Backspace, Escape
*/

// State is kept in simple variables for clarity
let currentValue = '0';      // the number being typed or the last result
let previousValue = null;    // the number before an operator is chosen
let pendingOp = null;        // '+', '-', '*', '/' when waiting for next number
let justEvaluated = false;   // whether last action was '=' (affects next input)

// References to DOM elements we update frequently
const displayEl = document.getElementById('display');
const historyEl = document.querySelector('.display__history');

// Helper: update the on-screen display from our state
function renderDisplay() {
  displayEl.textContent = formatNumberForDisplay(currentValue);
  historyEl.textContent = buildHistoryText();
}

// Helper: format long numbers safely for the small display
function formatNumberForDisplay(textNum) {
  const maxLen = 16; // limit for readability
  // Avoid scientific notation by converting to number then back
  // but keep as string when user is typing '0.' etc.
  if (textNum.includes('e') || textNum.length > maxLen) {
    const num = Number(textNum);
    if (!Number.isFinite(num)) return 'Error';
    return num.toExponential(6).replace(/\+?0*(?=\d)/, '');
  }
  return textNum;
}

// Helper: human-friendly history text like "12 +" or ""
function buildHistoryText() {
  if (previousValue != null && pendingOp) {
    return `${formatNumberForDisplay(String(previousValue))} ${opToSymbol(pendingOp)}`;
  }
  return '';
}

// Convert internal ops to pretty symbols
function opToSymbol(op) {
  return op === '*' ? '×' : op === '/' ? '÷' : op;
}

// Core math execution function
function evaluate(aStr, op, bStr) {
  const a = Number(aStr);
  const b = Number(bStr);

  if (!Number.isFinite(a) || !Number.isFinite(b)) return 'Error';

  switch (op) {
    case '+': return String(a + b);
    case '-': return String(a - b);
    case '*': return String(a * b);
    case '/':
      if (b === 0) return 'Error';
      return String(a / b);
    default: return bStr;
  }
}

// Input handling: digits 0-9 and '.'
function inputDigit(d) {
  // If we just pressed '=', start a new number
  if (justEvaluated) {
    currentValue = '0';
    justEvaluated = false;
  }

  if (d === '.') {
    if (!currentValue.includes('.')) currentValue += '.';
    renderDisplay();
    return;
  }

  // Replace leading zero; otherwise append
  if (currentValue === '0') currentValue = d;
  else currentValue += d;

  renderDisplay();
}

// Handle operator press: queue operation and move current to previous
function setOperator(op) {
  if (pendingOp && !justEvaluated) {
    // If there is a pending op and user chained operators, compute intermediate result
    currentValue = evaluate(previousValue ?? '0', pendingOp, currentValue);
  }
  previousValue = currentValue;
  pendingOp = op;
  justEvaluated = false;
  currentValue = '0';
  renderDisplay();
}

// Compute the pending operation
function doEquals() {
  if (!pendingOp || previousValue == null) return; // nothing to do
  const result = evaluate(previousValue, pendingOp, currentValue);
  currentValue = result;
  previousValue = null;
  pendingOp = null;
  justEvaluated = true;
  renderDisplay();
}

// Clear everything to initial state
function doClear() {
  currentValue = '0';
  previousValue = null;
  pendingOp = null;
  justEvaluated = false;
  renderDisplay();
}

// Toggle sign of the current value
function toggleSign() {
  if (currentValue === '0') return;
  if (currentValue.startsWith('-')) currentValue = currentValue.slice(1);
  else currentValue = '-' + currentValue;
  renderDisplay();
}

// Convert to percent (divide by 100)
function toPercent() {
  const num = Number(currentValue);
  if (!Number.isFinite(num)) return;
  currentValue = String(num / 100);
  renderDisplay();
}

// Wire up click handlers using event delegation
const keysEl = document.querySelector('.keys');
keysEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  const digit = btn.getAttribute('data-digit');
  const op = btn.getAttribute('data-op');
  const action = btn.getAttribute('data-action');

  if (digit != null) return inputDigit(digit);
  if (op != null) return setOperator(op);

  switch (action) {
    case 'equals': return doEquals();
    case 'clear': return doClear();
    case 'sign': return toggleSign();
    case 'percent': return toPercent();
  }
});

// Keyboard support for common keys
window.addEventListener('keydown', (e) => {
  const { key } = e;
  if (/^[0-9]$/.test(key)) return inputDigit(key);
  if (key === '.') return inputDigit('.');
  if (key === '+') return setOperator('+');
  if (key === '-') return setOperator('-');
  if (key === '*') return setOperator('*');
  if (key === '/') return setOperator('/');
  if (key === 'Enter' || key === '=') return doEquals();
  if (key === 'Escape') return doClear();
  if (key === '%') return toPercent();
  if (key === '_') return toggleSign(); // some keyboards make ± tricky
});

// Initialize the UI
renderDisplay();
