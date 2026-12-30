"use strict";
const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("de-DE");
const pct = (n, total) =>
  total
    ? ((100 * n) / total).toLocaleString("de-DE", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }) + " %"
    : "–";
const months = "Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez".split(" ");
const days = "So Mo Di Mi Do Fr Sa".split(" ");
const kinds = [
  "",
  "Mit Getöteten",
  "Mit Schwerverletzten",
  "Mit Leichtverletzten",
];
const modes = [
  "Rad",
  "Pkw",
  "Fußverkehr",
  "Kraftrad",
  "Güterkraftfahrzeug",
  "Sonstige",
];
const lights = ["Tageslicht", "Dämmerung", "Dunkelheit"];
const participants = (r) => modes.filter((_, i) => r.b & (1 << i)).join(", ");
function stats(rows) {
  const n = rows.length;
  const count = (fn) => rows.reduce((s, r) => s + Number(Boolean(fn(r))), 0);
  return {
    n,
    bike: count((r) => r.b & 1),
    foot: count((r) => r.b & 4),
    fatal: count((r) => r.k === 1),
    heavy: count((r) => r.k <= 2),
  };
}
function distance(lat, lon, r) {
  const rad = Math.PI / 180;
  const z =
    Math.sin(((lat - r.a) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(r.a * rad) *
      Math.sin(((lon - r.x) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(z));
}
// DBSCAN with a grid index, then exact great-circle checks. Cell sizes cover Hamburg.
function cluster(rows, eps = 100, minPts = 5) {
  const bins = new Map(),
    key = (x, y) => x + ":" + y;
  const coords = rows.map((r, i) => {
    const x = Math.floor((r.x * 63500) / eps),
      y = Math.floor((r.a * 111000) / eps);
    const k = key(x, y);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(i);
    return [x, y];
  });
  function near(i) {
    const [x, y] = coords[i],
      out = [],
      r = rows[i];
    for (let a = x - 1; a <= x + 1; a++)
      for (let b = y - 1; b <= y + 1; b++)
        for (const j of bins.get(key(a, b)) || [])
          if (distance(r.a, r.x, rows[j]) <= eps) out.push(j);
    return out;
  }
  const mark = new Int32Array(rows.length),
    groups = [];
  for (let i = 0; i < rows.length; i++) {
    if (mark[i]) continue;
    const start = near(i);
    if (start.length < minPts) {
      mark[i] = -1;
      continue;
    }
    const group = [],
      id = groups.push(group),
      queue = new Set(start);
    for (const j of queue) {
      if (mark[j] > 0) continue;
      if (!mark[j]) {
        const adj = near(j);
        if (adj.length >= minPts)
          for (const k of adj) if (mark[k] <= 0) queue.add(k);
      }
      mark[j] = id;
      group.push(rows[j]);
    }
  }
  return groups.sort((a, b) => b.length - a.length);
}

// Descriptive hourly profile: 24 totals across the entire filtered period.
function hourly(rows) {
  const counts = Array(24).fill(0);
  for (const r of rows) counts[r.h]++;
  const sorted = [...counts].sort((a, b) => a - b);
  const mean = rows.length / 24;
  const sd = Math.sqrt(
    counts.reduce((sum, n) => sum + (n - mean) ** 2, 0) / 24,
  );
  return {
    counts,
    mean,
    median: (sorted[11] + sorted[12]) / 2,
    sd,
    max: sorted[23],
  };
}
