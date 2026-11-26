// App state and derived figures for Hearth & Ledger.
// State lives in memory for the session: edits update every view at once.
// The starting data comes from data.js; the user-added rows are kept here.

import { MONTHS, CATEGORIES, PLANS, GOALS, TRANSACTIONS, RECURRING } from './data.js';

export const state = {
  monthId: '2026-11',
  categoryFilter: 'all',
  // Rows the household added in this session (kept separate from the demo data).
  added: [],
  // Transaction ids the household removed in this session.
  removed: new Set(),
  // Extra contributions to goals, in dollars, by goal id.
  contributions: {},
  // Budget overrides: { '2026-11': { groceries: 950 } }.
  planOverrides: {},
  // The month the compare view highlights.
  compareMonth: '2026-11',
};

let nextId = 1;

export function monthIndex(id) {
  return MONTHS.findIndex((m) => m.id === id);
}

export function monthById(id) {
  return MONTHS.find((m) => m.id === id) ?? MONTHS[MONTHS.length - 1];
}

export function setMonth(id) {
  if (MONTHS.some((m) => m.id === id)) state.monthId = id;
}

export function stepMonth(dir) {
  const i = monthIndex(state.monthId) + dir;
  if (i >= 0 && i < MONTHS.length) state.monthId = MONTHS[i].id;
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) ?? { id, label: id, color: '#7d8a81' };
}

// All transactions for a month: demo rows minus removed, the monthly bills,
// plus rows added in this session.
export function transactionsFor(monthId) {
  const base = TRANSACTIONS.filter((t) => t.m === monthId && !state.removed.has(txKey(t)));
  const bills = RECURRING
    .map((r) => ({ ...r, m: monthId }))
    .filter((t) => !state.removed.has(txKey(t)));
  const added = state.added.filter((t) => t.m === monthId);
  return [...base, ...bills, ...added].sort((a, b) => b.d - a.d || b.amt - a.amt);
}

export function txKey(t) {
  return `${t.m}|${t.d}|${t.payee}|${t.amt}`;
}

export function monthTotals(monthId) {
  const txs = transactionsFor(monthId);
  let income = 0;
  let spending = 0;
  const byCat = new Map();
  for (const t of txs) {
    if (t.kind === 'income') {
      income += t.amt;
    } else {
      spending += t.amt;
      byCat.set(t.cat, (byCat.get(t.cat) ?? 0) + t.amt);
    }
  }
  return { income, spending, saved: income - spending, byCat };
}

export function incomeBySource(monthId) {
  const txs = transactionsFor(monthId).filter((t) => t.kind === 'income');
  const out = new Map();
  for (const t of txs) {
    const key = t.source ?? 'other';
    out.set(key, (out.get(key) ?? 0) + t.amt);
  }
  return out;
}

export function planFor(monthId) {
  return { ...PLANS[monthId], ...(state.planOverrides[monthId] ?? {}) };
}

export function setBudget(monthId, catId, amount) {
  if (!state.planOverrides[monthId]) state.planOverrides[monthId] = {};
  state.planOverrides[monthId][catId] = amount;
}

export function planTotal(monthId) {
  return Object.values(planFor(monthId)).reduce((a, b) => a + b, 0);
}

// Savings-goal figures, including this session's contributions.
export function goalsWithProgress() {
  return GOALS.map((g) => {
    const extra = state.contributions[g.id] ?? 0;
    const saved = g.saved + extra;
    return { ...g, saved, frac: saved / g.target, left: Math.max(0, g.target - saved) };
  });
}

export function addContribution(goalId, amount) {
  if (!(amount > 0)) return false;
  state.contributions[goalId] = (state.contributions[goalId] ?? 0) + amount;
  return true;
}

export function addTransaction(tx) {
  const row = { ...tx, _added: true, _seq: nextId++ };
  state.added.push(row);
  return row;
}

export function removeTransaction(key) {
  const addedIdx = state.added.findIndex((t) => txKey(t) === key);
  if (addedIdx >= 0) {
    state.added.splice(addedIdx, 1);
    return true;
  }
  state.removed.add(key);
  return true;
}

// Six-month series used by the overview and compare views.
export function monthlySeries() {
  return MONTHS.map((m) => {
    const t = monthTotals(m.id);
    return { ...m, income: t.income, spending: t.spending, saved: t.saved };
  });
}
