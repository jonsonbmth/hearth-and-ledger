// Hand-rolled SVG charts. Every chart is plain SVG built from numbers —
// no library, no canvas, no network. All functions return an SVG string.

import { money0 } from './format.js';

// A donut chart of parts [{label, value, color}]. The centre shows the total.
export function donut(parts, total, centreLabel) {
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const r = 82;
  const inner = 58;
  const C = 2 * Math.PI * r;
  let offset = 0;
  const slices = parts.filter((p) => p.value > 0).map((p) => {
    const frac = p.value / total;
    const len = frac * C;
    const dash = `${Math.max(len - 2, 0)} ${C - Math.max(len - 2, 0)}`;
    const rot = (offset / total) * 360 - 90;
    offset += p.value;
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.color}" stroke-width="26"
      stroke-dasharray="${dash}" stroke-dashoffset="0" transform="rotate(${rot.toFixed(2)} ${cx} ${cy})">
      <title>${p.label}: ${money0(p.value)}</title></circle>`;
  }).join('');
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category donut chart">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efe9d8" stroke-width="26" />
    ${slices}
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-center" font-size="24">${money0(total)}</text>
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="12" fill="#7d8a81">${centreLabel}</text>
  </svg>`;
}

// A thin progress ring (0..1) used on savings-goal cards.
export function ring(frac, color, size = 64) {
  const r = (size - 10) / 2;
  const C = 2 * Math.PI * r;
  const done = Math.max(0, Math.min(1, frac)) * C;
  const cx = size / 2;
  const cy = size / 2;
  return `<svg class="goal-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img"
      aria-label="${Math.round(frac * 100)} percent of goal saved">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efe9d8" stroke-width="7" />
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="7"
      stroke-linecap="round" stroke-dasharray="${done.toFixed(1)} ${C.toFixed(1)}"
      transform="rotate(-90 ${cx} ${cy})" />
    <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="13" font-weight="700" fill="#14532d">${Math.round(frac * 100)}%</text>
  </svg>`;
}

// Grouped vertical bars: series [{label, color, values:[...]}] over `labels`.
export function groupedBars(labels, series, height = 240) {
  const W = 640;
  const H = height;
  const padL = 52;
  const padB = 30;
  const padT = 14;
  const plotW = W - padL - 16;
  const plotH = H - padT - padB;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const top = Math.ceil(max / 2000) * 2000;
  const groupW = plotW / labels.length;
  const barW = Math.min(30, (groupW - 18) / series.length);
  const y = (v) => padT + plotH - (v / top) * plotH;

  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const v = (top / 4) * g;
    const gy = y(v);
    grid += `<line x1="${padL}" y1="${gy}" x2="${W - 16}" y2="${gy}" stroke="#e4dccb" stroke-width="1" />
      <text x="${padL - 8}" y="${gy + 4}" text-anchor="end" font-size="11" fill="#7d8a81">$${(v / 1000).toFixed(0)}k</text>`;
  }

  let bars = '';
  labels.forEach((lab, i) => {
    const gx = padL + i * groupW + groupW / 2;
    series.forEach((s, j) => {
      const v = s.values[i];
      const bx = gx - (series.length * barW) / 2 + j * barW + 1;
      bars += `<rect x="${bx.toFixed(1)}" y="${y(v).toFixed(1)}" width="${barW - 2}" height="${(padT + plotH - y(v)).toFixed(1)}"
        fill="${s.color}" rx="3"><title>${lab} — ${s.label}: ${money0(v)}</title></rect>`;
    });
    bars += `<text x="${gx.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="12" fill="#4c5b52">${lab}</text>`;
  });

  const legend = series.map((s) => `<span style="display:inline-flex;align-items:center;gap:6px;margin-right:16px;font-size:13px;">
    <span style="width:11px;height:11px;border-radius:3px;background:${s.color};display:inline-block"></span>${s.label}</span>`).join('');

  return `<div class="chart-box"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly income versus spending bar chart">
    ${grid}${bars}
  </svg><div style="margin-top:6px">${legend}</div></div>`;
}

// A simple line chart with a soft area fill: values over `labels`.
export function lineChart(labels, values, color = '#1f6f4a', height = 220) {
  const W = 640;
  const H = height;
  const padL = 56;
  const padB = 30;
  const padT = 16;
  const plotW = W - padL - 16;
  const plotH = H - padT - padB;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const lo = Math.max(0, min - (max - min) * 0.25);
  const hi = max + (max - min) * 0.15;
  const x = (i) => padL + (i / (labels.length - 1)) * plotW;
  const y = (v) => padT + plotH - ((v - lo) / (hi - lo)) * plotH;

  let grid = '';
  for (let g = 0; g <= 3; g++) {
    const v = lo + ((hi - lo) / 3) * g;
    const gy = y(v);
    grid += `<line x1="${padL}" y1="${gy}" x2="${W - 16}" y2="${gy}" stroke="#e4dccb" stroke-width="1" />
      <text x="${padL - 8}" y="${gy + 4}" text-anchor="end" font-size="11" fill="#7d8a81">$${(v / 1000).toFixed(1)}k</text>`;
  }

  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${padL},${padT + plotH} ${pts} ${x(values.length - 1).toFixed(1)},${padT + plotH}`;
  const dots = values.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4.5" fill="#fffdf8" stroke="${color}" stroke-width="2.5">
    <title>${labels[i]}: ${money0(v)}</title></circle>`).join('');
  const xlabels = labels.map((lab, i) => `<text x="${x(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="12" fill="#4c5b52">${lab}</text>`).join('');

  return `<div class="chart-box"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Savings balance over time line chart">
    ${grid}
    <polygon points="${area}" fill="${color}" opacity="0.12" />
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
    ${dots}${xlabels}
  </svg></div>`;
}
