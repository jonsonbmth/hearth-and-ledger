// Hearth & Ledger — boot, hash router and event wiring.
// All state lives in state.js; every change re-renders the current view.

import { MONTHS } from './data.js';
import { state, setMonth, stepMonth, addTransaction, removeTransaction, addContribution, setBudget } from './state.js';
import { VIEWS } from './views.js';

const app = document.getElementById('app');
const monthLabel = document.getElementById('month-label');
const prevBtn = document.getElementById('month-prev');
const nextBtn = document.getElementById('month-next');

const ROUTES = {
  '': 'overview',
  '/': 'overview',
  '/income': 'income',
  '/expenses': 'expenses',
  '/goals': 'goals',
  '/compare': 'compare',
  '/plan': 'plan',
};

function currentRoute() {
  const hash = window.location.hash.replace(/^#/, '');
  return ROUTES[hash] ?? 'overview';
}

function render() {
  const route = currentRoute();
  const month = MONTHS.find((m) => m.id === state.monthId);
  monthLabel.textContent = month.label;
  const i = MONTHS.findIndex((m) => m.id === state.monthId);
  prevBtn.disabled = i <= 0;
  nextBtn.disabled = i >= MONTHS.length - 1;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === route);
  });
  app.innerHTML = VIEWS[route]();
  window.scrollTo(0, 0);
}

prevBtn.addEventListener('click', () => { stepMonth(-1); render(); });
nextBtn.addEventListener('click', () => { stepMonth(1); render(); });
window.addEventListener('hashchange', render);

// One delegated listener handles every control the views render.
app.addEventListener('click', (ev) => {
  const chip = ev.target.closest('[data-filter]');
  if (chip) {
    state.categoryFilter = chip.dataset.filter;
    render();
    return;
  }
  const del = ev.target.closest('[data-delete-tx]');
  if (del) {
    removeTransaction(del.dataset.deleteTx);
    render();
  }
});

app.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const form = ev.target;

  if (form.matches('.add-tx')) {
    const data = new FormData(form);
    const day = Math.max(1, Math.min(31, Number(data.get('day')) || 1));
    const payee = String(data.get('payee') ?? '').trim() || 'Untitled';
    const amount = Number(data.get('amount'));
    if (!(amount > 0)) return;
    if (form.dataset.kind === 'expense') {
      addTransaction({ m: state.monthId, d: day, cat: String(data.get('cat')), payee, amt: amount, kind: 'expense', note: 'Added just now' });
    } else {
      addTransaction({ m: state.monthId, d: day, cat: 'income', payee, amt: amount, kind: 'income', source: String(data.get('cat')), note: 'Added just now' });
    }
    render();
    return;
  }

  if (form.matches('[data-contribute]')) {
    const data = new FormData(form);
    const amount = Number(data.get('amount'));
    if (addContribution(form.dataset.contribute, amount)) render();
    return;
  }

  if (form.matches('[data-budget]')) {
    const data = new FormData(form);
    const amount = Number(data.get('amount'));
    if (Number.isFinite(amount) && amount >= 0) {
      setBudget(state.monthId, form.dataset.budget, amount);
      render();
    }
  }
});

render();
