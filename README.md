# hearth-and-ledger

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/jonsonbmth/hearth-and-ledger/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/jonsonbmth/hearth-and-ledger/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Hearth & Ledger is a household budget planner for the fictional Marlowe family (Daniel & Priya, Maya, 9, and Leo, 6) — a complete, working budgeting site with real figures across six months: income, spending by category, savings goals, month-by-month comparison and a monthly budget plan.

Every page is a working tool, not a mockup: switch months in the header, add income or expenses and watch the totals, charts and budget bars update at once; filter the expense list by category; contribute to a savings goal and see its ring move; set a category budget for the month. All charts are hand-drawn SVG in vanilla JavaScript — no framework, no chart library, no network request. The site is static files and works offline.

## Pages

- **Overview** — income, spending, leftover and savings rate for the month, a spending-by-category donut, income vs spending over six months, budget vs actual bars, and recent transactions.
- **Income** — income by source (two salaries, freelance, interest), a six-month income trend, an add-income form, and the full list of payments received.
- **Expenses** — spending vs budget per category, an add-expense form, and the full expense list with category filters.
- **Savings goals** — five goals with progress rings, a savings-balance trend, the family's saving rules, and a contribute form on each goal.
- **Compare months** — income vs spending chart and a full table for June–November 2026, with averages and the best-saving month flagged.
- **Budget plan** — set the budget for every category for the month, plus the household profile and the five rules that keep the budget working.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no install. Any static server works too: serve `app/` at its root.

## Layout

- `app/` — the site: `index.html`, `style.css`, `main.js` (router + wiring), `views.js` (the six pages), `state.js` (state and figures), `charts.js` (hand-rolled SVG charts), `data.js` (the household's figures), `format.js` (money and date helpers).
- `screenshots/` — four screenshots of the site running in a browser (the first is the cover; the last is a phone view).
- `main.ts` — the hand-in program: copies `app/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-frontend.ts` — the kit's dossier builder, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=a14mmr4n&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>

---
