// Small formatting helpers: money, dates and percents. No dependencies.

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usd0 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function money(n) {
  return usd.format(n);
}

export function money0(n) {
  return usd0.format(n);
}

export function signedMoney(n) {
  return (n < 0 ? '−' : '+') + usd.format(Math.abs(n));
}

export function pct(n, digits = 0) {
  return (n * 100).toFixed(digits) + '%';
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function monthDay(monthId, day) {
  const [y, m] = monthId.split('-').map(Number);
  return `${MONTH_NAMES[m - 1].slice(0, 3)} ${day}, ${y}`;
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
