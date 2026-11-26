// Page renderers for Hearth & Ledger. Each view returns an HTML string for
// #app; main.js swaps it in on every hash change or state change.

import { CATEGORIES, HOUSEHOLD, INCOME_SOURCES, MONTHS } from './data.js';
import { money, money0, pct, monthDay, escapeHtml } from './format.js';
import { donut, ring, groupedBars, lineChart } from './charts.js';
import {
  state, monthById, monthTotals, incomeBySource, planFor, planTotal,
  transactionsFor, goalsWithProgress, monthlySeries, txKey,
  categoryById,
} from './state.js';

function kpi(label, value, cls, sub) {
  return `<div class="kpi"><div class="kpi-label">${label}</div>
    <div class="kpi-value ${cls ?? ''}">${value}</div><div class="kpi-sub">${sub}</div></div>`;
}

function txTable(txs, { showDelete = false } = {}) {
  if (!txs.length) return '<p class="empty">No transactions here yet — add one below and it will show up right away.</p>';
  const rows = txs.map((t) => {
    const cat = categoryById(t.cat);
    const when = monthDay(t.m, t.d);
    const chip = t.kind === 'income'
      ? '<span class="cat-chip" style="background:#1f6f4a">Income</span>'
      : `<span class="cat-chip" style="background:${cat.color}">${escapeHtml(cat.label)}</span>`;
    const del = showDelete
      ? `<td><button type="button" class="btn danger" data-delete-tx="${escapeHtml(txKey(t))}">Remove</button></td>` : '';
    return `<tr><td>${when}<span class="sub">${escapeHtml(t.note ?? '')}</span></td>
      <td>${escapeHtml(t.payee)}</td><td>${chip}</td>
      <td class="num">${t.kind === 'income' ? '+' : '−'}${money(t.amt)}</td>${del}</tr>`;
  }).join('');
  return `<div class="table-wrap"><table>
    <thead><tr><th>Date</th><th>Payee</th><th>Category</th><th class="num">Amount</th>${showDelete ? '<th></th>' : ''}</tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function addTxForm(kind, monthId) {
  const cats = kind === 'expense'
    ? CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')
    : INCOME_SOURCES.map((s) => `<option value="${s.id}">${s.label}</option>`).join('');
  const catLabel = kind === 'expense' ? 'Category' : 'Income source';
  return `<form class="add-tx" data-kind="${kind}" data-month="${monthId}">
    <div class="form-grid">
      <div class="field"><label for="tx-day-${kind}">Day of month</label>
        <input id="tx-day-${kind}" name="day" type="number" min="1" max="31" value="26" required></div>
      <div class="field"><label for="tx-payee-${kind}">Description</label>
        <input id="tx-payee-${kind}" name="payee" type="text" maxlength="80" placeholder="e.g. GreenMart" required></div>
      <div class="field"><label for="tx-cat-${kind}">${catLabel}</label>
        <select id="tx-cat-${kind}" name="cat">${cats}</select></div>
      <div class="field"><label for="tx-amt-${kind}">Amount (USD)</label>
        <input id="tx-amt-${kind}" name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>
    </div>
    <p style="margin-top:12px"><button class="btn" type="submit">Add ${kind === 'expense' ? 'expense' : 'income'}</button></p>
    <p class="form-note">Saved in this browser session only — the demo never sends your entries anywhere.</p>
  </form>`;
}

function budgetBars(monthId) {
  const t = monthTotals(monthId);
  const plan = planFor(monthId);
  const rows = CATEGORIES.map((c) => {
    const spent = t.byCat.get(c.id) ?? 0;
    const budget = plan[c.id] ?? 0;
    const frac = budget > 0 ? Math.min(spent / budget, 1) : 0;
    const over = spent - budget;
    const barColor = over > 0 ? '#b3402e' : c.color;
    return `<div class="budget-row">
      <span class="cat">${c.label}</span>
      <span class="bar-track"><span class="bar-fill" style="display:block;width:${(frac * 100).toFixed(1)}%;background:${barColor}"></span></span>
      <span class="nums">${money0(spent)} / ${money0(budget)}</span>
      <span class="delta ${over > 0 ? 'over' : 'under'}">${over > 0 ? '+' : over < 0 ? '−' : ''}${money0(Math.abs(over))}</span>
    </div>`;
  }).join('');
  return rows;
}

// ---------------- Overview ----------------

export function viewOverview() {
  const m = monthById(state.monthId);
  const t = monthTotals(state.monthId);
  const plan = planTotal(state.monthId);
  const rate = t.income > 0 ? t.saved / t.income : 0;
  const series = monthlySeries();
  const goals = goalsWithProgress();
  const topGoal = [...goals].sort((a, b) => b.frac - a.frac)[0];
  const spent = [...t.byCat.entries()]
    .map(([id, value]) => ({ ...categoryById(id), value }))
    .sort((a, b) => b.value - a.value);
  const recent = transactionsFor(state.monthId).slice(0, 8);
  const overCats = CATEGORIES.filter((c) => (t.byCat.get(c.id) ?? 0) > (planFor(state.monthId)[c.id] ?? 0));
  const overNames = overCats.map((c) => c.label);
  const overText = overNames.length === 1 ? overNames[0]
    : overNames.slice(0, -1).join(', ') + ' and ' + overNames[overNames.length - 1];
  const saveTip = rate >= 0.2
    ? `You saved ${pct(rate)} of November income — above the 20% rule of thumb. Nicely done.`
    : `You saved ${pct(rate)} of income this month. The 20% rule of thumb is a good next target.`;

  return `
  <h1>${m.label} at a glance</h1>
  <p class="page-lede">How the Marlowe household is doing this month: money in, money out, what is left, and where it went. Switch months in the header to look back.</p>
  <div class="callout green"><h3>${escapeHtml(saveTip)}</h3>
    <p>${overCats.length ? `Watch ${overText} — ${overCats.length === 1 ? 'it is' : 'they are'} over budget this month.` : 'Every category is inside its budget this month.'}
    Closest goal: <strong>${escapeHtml(topGoal.name)}</strong> is ${pct(topGoal.frac)} funded.</p></div>
  <div class="grid-4">
    ${kpi('Income', money(t.income), 'good', 'Payday 1st &amp; 15th · 2 salaries + freelance')}
    ${kpi('Spending', money(t.spending), '', `of a ${money0(plan)} monthly plan`)}
    ${kpi('Left over', money(t.saved), t.saved >= 0 ? 'good' : 'bad', `Savings rate ${pct(rate)}`)}
    ${kpi('Saved toward goals', money0(goals.reduce((a, g) => a + g.saved, 0)), '', `${goals.length} goals · ${money0(goals.reduce((a, g) => a + g.target, 0))} target`)}
  </div>
  <div class="grid-2">
    <section class="section">
      <div class="section-head"><h2>Where the money went</h2><span class="pill ${overCats.length ? 'warn' : 'good'}">${overCats.length ? overCats.length + ' over budget' : 'All within budget'}</span></div>
      <div class="donut-wrap">
        ${donut(spent, t.spending, 'spent')}
        <ul class="legend">${spent.slice(0, 8).map((c) => `<li><span class="swatch" style="background:${c.color}"></span>${c.label}<span class="pct">${pct(c.value / t.spending)}</span><span class="amt">${money0(c.value)}</span></li>`).join('')}</ul>
      </div>
      <p class="chart-note">Housing is the biggest slice, as usual — the mortgage alone is ${money0(planFor(state.monthId).housing)} a month.</p>
    </section>
    <section class="section">
      <div class="section-head"><h2>Income vs spending</h2><span>Jun – Nov 2026</span></div>
      ${groupedBars(series.map((s) => s.short), [
        { label: 'Income', color: '#1f6f4a', values: series.map((s) => s.income) },
        { label: 'Spending', color: '#d98e1f', values: series.map((s) => s.spending) },
      ])}
      <p class="chart-note">August was the strongest month — Priya’s freelance brought in ${money0(880)} on top of two salaries.</p>
    </section>
  </div>
  <div class="grid-2">
    <section class="section">
      <div class="section-head"><h2>Budget vs actual</h2><a href="#/expenses">See all expenses →</a></div>
      ${budgetBars(state.monthId)}
    </section>
    <section class="section">
      <div class="section-head"><h2>Recent transactions</h2><a href="#/expenses">Full list →</a></div>
      ${txTable(recent)}
    </section>
  </div>`;
}

// ---------------- Income ----------------

export function viewIncome() {
  const m = monthById(state.monthId);
  const t = monthTotals(state.monthId);
  const bySource = incomeBySource(state.monthId);
  const rows = INCOME_SOURCES.map((s) => {
    const amt = bySource.get(s.id) ?? 0;
    const share = t.income > 0 ? amt / t.income : 0;
    return `<tr><td>${s.label}</td><td class="num">${pct(share)}</td><td class="num">${money(amt)}</td></tr>`;
  }).join('');
  const series = monthlySeries();
  const incomeTxs = transactionsFor(state.monthId).filter((x) => x.kind === 'income');
  return `
  <h1>Income — ${m.label}</h1>
  <p class="page-lede">Two salaries, freelance design work and a little interest. Payday is the 1st and the 15th; freelance lands whenever a client pays.</p>
  <div class="grid-3">
    ${kpi('Total income', money(t.income), 'good', `${incomeTxs.length} payments this month`)}
    ${kpi('From salaries', money((bySource.get('daniel') ?? 0) + (bySource.get('priya') ?? 0)), '', `${pct(((bySource.get('daniel') ?? 0) + (bySource.get('priya') ?? 0)) / Math.max(t.income, 1))} of income`)}
    ${kpi('Freelance + interest', money((bySource.get('freelance') ?? 0) + (bySource.get('interest') ?? 0) + (bySource.get('other') ?? 0)), '', 'Variable — the fun part to grow')}
  </div>
  <div class="grid-2">
    <section class="section">
      <div class="section-head"><h2>Income by source</h2><span>${m.label}</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Source</th><th class="num">Share</th><th class="num">Amount</th></tr></thead>
        <tbody>${rows}
        <tr><td><strong>Total</strong></td><td class="num"><strong>100%</strong></td><td class="num"><strong>${money(t.income)}</strong></td></tr></tbody>
      </table></div>
      <p class="chart-note">Daniel’s salary at Northgate Logistics and Priya’s at Riverside Clinic are fixed; freelance is the swing factor.</p>
    </section>
    <section class="section">
      <div class="section-head"><h2>Income over six months</h2><span>Jun – Nov 2026</span></div>
      ${lineChart(series.map((s) => s.short), series.map((s) => s.income))}
      <p class="chart-note">Income is steady around ${money0(11000)} a month; the August bump is Priya’s ${money0(880)} menu-design project.</p>
    </section>
  </div>
  <section class="section">
    <div class="section-head"><h2>Add income</h2><span>It appears in the totals at once</span></div>
    ${addTxForm('income', state.monthId)}
  </section>
  <section class="section">
    <div class="section-head"><h2>Income received</h2><span>${incomeTxs.length} payments</span></div>
    ${txTable(incomeTxs, { showDelete: true })}
  </section>`;
}

// ---------------- Expenses ----------------

export function viewExpenses() {
  const m = monthById(state.monthId);
  const t = monthTotals(state.monthId);
  const f = state.categoryFilter;
  let txs = transactionsFor(state.monthId).filter((x) => x.kind === 'expense');
  if (f !== 'all') txs = txs.filter((x) => x.cat === f);
  const chips = ['all', ...CATEGORIES.map((c) => c.id)].map((id) => {
    const label = id === 'all' ? 'All categories' : categoryById(id).label;
    const n = id === 'all' ? txs.length : transactionsFor(state.monthId).filter((x) => x.kind === 'expense' && x.cat === id).length;
    return `<button type="button" class="chip ${f === id ? 'on' : ''}" data-filter="${id}">${label} · ${id === 'all' ? transactionsFor(state.monthId).filter((x) => x.kind === 'expense').length : n}</button>`;
  }).join('');
  const plan = planFor(state.monthId);
  const over = CATEGORIES.filter((c) => (t.byCat.get(c.id) ?? 0) > (plan[c.id] ?? 0));
  return `
  <h1>Expenses — ${m.label}</h1>
  <p class="page-lede">Every dollar out, by category. Filter the list, compare each category against its budget, and add anything you spent that is missing.</p>
  <div class="grid-3">
    ${kpi('Total spending', money(t.spending), '', `across ${transactionsFor(state.monthId).filter((x) => x.kind === 'expense').length} expenses`)}
    ${kpi('Biggest category', money0(Math.max(...[...t.byCat.values()], 0)), '', `${[...t.byCat.entries()].sort((a, b) => b[1] - a[1])[0] ? categoryById([...t.byCat.entries()].sort((a, b) => b[1] - a[1])[0][0]).label : '—'} this month`)}
    ${kpi('Over budget', over.length ? money0(over.reduce((a, c) => a + (t.byCat.get(c.id) - plan[c.id]), 0)) : money0(0), over.length ? 'bad' : 'good', over.length ? over.map((c) => c.label).join(', ') : 'Nothing over budget — nice')}
  </div>
  <section class="section">
    <div class="section-head"><h2>Spending vs budget</h2><span>Plan total ${money0(planTotal(state.monthId))}</span></div>
    ${budgetBars(state.monthId)}
  </section>
  <section class="section">
    <div class="section-head"><h2>Add an expense</h2><span>It appears in the list and the charts at once</span></div>
    ${addTxForm('expense', state.monthId)}
  </section>
  <section class="section">
    <div class="section-head"><h2>All expenses</h2><span>${txs.length} shown</span></div>
    <div class="chips">${chips}</div>
    ${txTable(txs, { showDelete: true })}
  </section>`;
}

// ---------------- Goals ----------------

export function viewGoals() {
  const goals = goalsWithProgress();
  const totalSaved = goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = goals.reduce((a, g) => a + g.target, 0);
  const funded = goals.filter((g) => g.frac >= 1).length;
  const cards = goals.map((g) => {
    const done = g.frac >= 1;
    return `<article class="goal-card">
      <div class="goal-top">${ring(g.frac, done ? '#1f6f4a' : '#d98e1f')}
        <div><div class="goal-name">${escapeHtml(g.name)}</div>
        <div class="goal-target">Target ${money0(g.target)} · ${done ? 'fully funded' : money0(g.left) + ' to go'}</div></div></div>
      <div class="goal-bar"><span style="width:${Math.min(g.frac * 100, 100).toFixed(1)}%"></span></div>
      <div class="goal-meta"><span>Saved <b>${money0(g.saved)}</b></span><span><b>${pct(g.frac)}</b> funded</span></div>
      <p style="margin:0;font-size:14px;color:var(--ink-soft)">${escapeHtml(g.note)}</p>
      ${done ? '<div class="goal-done">Goal reached — time to celebrate, then set the next one.</div>' : `
      <form class="inline-form" data-contribute="${g.id}">
        <label for="contrib-${g.id}" style="font-size:13.5px;font-weight:700">Add to this goal</label>
        <input id="contrib-${g.id}" name="amount" type="number" min="1" step="1" placeholder="$" required>
        <button class="btn small" type="submit">Contribute</button>
      </form>`}
    </article>`;
  }).join('');
  const series = monthlySeries();
  const bestMonth = [...series].sort((a, b) => b.saved - a.saved)[0];
  return `
  <h1>Savings goals</h1>
  <p class="page-lede">Five things the family is saving for, from the emergency fund to a week in Kyoto. Every month’s leftover money is split across them — add a contribution and watch the rings move.</p>
  <div class="grid-3">
    ${kpi('Saved in total', money0(totalSaved), 'good', `of ${money0(totalTarget)} in targets`)}
    ${kpi('Overall progress', pct(totalSaved / totalTarget), '', `${goals.length} goals tracked`)}
    ${kpi('Goals funded', String(funded), funded ? 'good' : '', funded ? 'Fully funded — well done' : 'None fully funded yet')}
  </div>
  <div class="grid-2">
    <section class="section">
      <div class="section-head"><h2>Leftover money, month by month</h2><span>Jun – Nov 2026</span></div>
      ${lineChart(series.map((s) => s.short), series.map((s) => s.saved), '#d98e1f')}
      <p class="chart-note">${bestMonth.label} left the most — ${money0(bestMonth.saved)}, thanks to Priya’s freelance work. Every leftover dollar is assigned to a goal the same week it lands.</p>
    </section>
    <section class="section">
      <div class="section-head"><h2>How the family saves</h2></div>
      <ul class="tip-list">
        <li><strong>Pay yourself first:</strong> ${money0(2200)} moves to savings on the 2nd of every month, before anything else is spent.</li>
        <li><strong>Split the leftover:</strong> whatever remains on the 28th is divided — 50% emergency fund, 25% Japan trip, 25% car.</li>
        <li><strong>Windfalls have a rule:</strong> half of any freelance over ${money0(500)} goes straight to the college fund.</li>
        <li><strong>Round-ups:</strong> card purchases round up to the dollar; the spare change lands in the renovation pot.</li>
      </ul>
    </section>
  </div>
  <div class="grid-2">${cards}</div>`;
}

// ---------------- Compare ----------------

export function viewCompare() {
  const series = monthlySeries();
  const rows = series.map((s) => {
    const rate = s.income > 0 ? s.saved / s.income : 0;
    const best = s.saved === Math.max(...series.map((x) => x.saved));
    return `<tr><td><strong>${s.label}</strong>${best ? ' <span class="pill good">Best saver</span>' : ''}</td>
      <td class="num">${money(s.income)}</td><td class="num">${money(s.spending)}</td>
      <td class="num">${money(s.saved)}</td><td class="num">${pct(rate)}</td></tr>`;
  }).join('');
  const avgIncome = series.reduce((a, s) => a + s.income, 0) / series.length;
  const avgSpending = series.reduce((a, s) => a + s.spending, 0) / series.length;
  const avgSaved = series.reduce((a, s) => a + s.saved, 0) / series.length;
  const biggestSwing = series.reduce((best, s, i) => {
    if (i === 0) return best;
    const swing = Math.abs(s.spending - series[i - 1].spending);
    return swing > best.swing ? { month: s.label, swing, dir: s.spending > series[i - 1].spending ? 'up' : 'down' } : best;
  }, { month: '', swing: 0, dir: 'up' });
  return `
  <h1>Compare months</h1>
  <p class="page-lede">Six months side by side. Spending is steadiest in September; August earned the most. The table shows the whole story — the chart shows it at a glance.</p>
  <div class="grid-3">
    ${kpi('Average income', money(avgIncome), 'good', 'per month, Jun – Nov')}
    ${kpi('Average spending', money(avgSpending), '', 'per month, Jun – Nov')}
    ${kpi('Average left over', money(avgSaved), 'good', `savings rate ${pct(avgSaved / avgIncome)} on average`)}
  </div>
  <section class="section">
    <div class="section-head"><h2>Income vs spending, month by month</h2><span>Jun – Nov 2026</span></div>
    ${groupedBars(series.map((s) => s.short), [
      { label: 'Income', color: '#1f6f4a', values: series.map((s) => s.income) },
      { label: 'Spending', color: '#d98e1f', values: series.map((s) => s.spending) },
    ])}
  </section>
  <section class="section">
    <div class="section-head"><h2>The numbers</h2><span>All figures in USD</span></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Left over</th><th class="num">Savings rate</th></tr></thead>
      <tbody>${rows}
      <tr><td><strong>Average</strong></td><td class="num"><strong>${money(avgIncome)}</strong></td>
      <td class="num"><strong>${money(avgSpending)}</strong></td><td class="num"><strong>${money(avgSaved)}</strong></td>
      <td class="num"><strong>${pct(avgSaved / avgIncome)}</strong></td></tr></tbody>
    </table></div>
    <p class="chart-note">Biggest month-to-month swing: spending moved ${biggestSwing.dir} by ${money0(biggestSwing.swing)} in ${biggestSwing.month} — summer camp fees landing in July explain most of it.</p>
  </section>`;
}

// ---------------- Plan ----------------

export function viewPlan() {
  const m = monthById(state.monthId);
  const plan = planFor(state.monthId);
  const total = planTotal(state.monthId);
  const t = monthTotals(state.monthId);
  const rows = CATEGORIES.map((c) => {
    const spent = t.byCat.get(c.id) ?? 0;
    return `<tr><td><span class="swatch" style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${c.color};margin-right:8px"></span>${c.label}</td>
      <td class="num">${money0(spent)}</td>
      <td class="num"><form class="inline-form" data-budget="${c.id}" style="justify-content:flex-end">
        <input name="amount" type="number" min="0" step="5" value="${plan[c.id] ?? 0}" aria-label="Budget for ${c.label}" style="width:110px">
        <button class="btn small ghost" type="submit">Set</button></form></td></tr>`;
  }).join('');
  return `
  <h1>Budget plan — ${m.label}</h1>
  <p class="page-lede">The plan is set at the start of each month, together, over coffee. Change any number below and the whole site — overview, expenses, everything — updates to match.</p>
  <div class="grid-3">
    ${kpi('Planned spending', money0(total), '', `${CATEGORIES.length} categories`)}
    ${kpi('Actually spent', money(t.spending), t.spending <= total ? 'good' : 'bad', `${money0(Math.abs(total - t.spending))} ${t.spending <= total ? 'under' : 'over'} plan`)}
    ${kpi('Planned saving', money(t.income - total), 'good', `of ${money(t.income)} income`)}
  </div>
  <div class="grid-2">
    <section class="section">
      <div class="section-head"><h2>Set the monthly budgets</h2><span>${m.label}</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Category</th><th class="num">Spent so far</th><th class="num">Budget</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <p class="chart-note">Budgets are per month. Housing never moves; groceries flex with the season.</p>
    </section>
    <div>
      <section class="section">
        <div class="section-head"><h2>Household profile</h2></div>
        <div class="table-wrap"><table><tbody>
          <tr><td>Household</td><td>${escapeHtml(HOUSEHOLD.name)}</td></tr>
          <tr><td>Members</td><td>${escapeHtml(HOUSEHOLD.members)}</td></tr>
          <tr><td>Home</td><td>${escapeHtml(HOUSEHOLD.home)}</td></tr>
          <tr><td>Payday</td><td>${escapeHtml(HOUSEHOLD.payday)}</td></tr>
          <tr><td>Currency</td><td>US dollars (USD)</td></tr>
        </tbody></table></div>
      </section>
      <section class="section">
        <div class="section-head"><h2>Five rules that keep it working</h2></div>
        <ul class="tip-list">
          <li><strong>50 / 30 / 20, roughly:</strong> about half the income on needs, a third on wants, a fifth saved. November runs close to it.</li>
          <li><strong>One weekly shop:</strong> a list, one trip, no mid-week top-ups — it cut grocery spending by about ${money0(120)} a month.</li>
          <li><strong>Cash for fun money:</strong> ${money0(120)} each a month in cash. When the wallet is empty, the fun stops.</li>
          <li><strong>Review on the 28th:</strong> ten minutes, together, before the month closes. No blame, just the numbers.</li>
          <li><strong>Every dollar has a job:</strong> leftover money is assigned to a goal the same day, never left to drift.</li>
        </ul>
      </section>
    </div>
  </div>`;
}

export const VIEWS = {
  overview: viewOverview,
  income: viewIncome,
  expenses: viewExpenses,
  goals: viewGoals,
  compare: viewCompare,
  plan: viewPlan,
};
