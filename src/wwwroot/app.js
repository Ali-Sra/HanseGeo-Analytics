let events = [],
  areas = [],
  summary = [],
  focus = [],
  previous = [],
  pageNo = 0,
  eventPage = 0,
  sortBy = "n",
  direction = -1,
  chart;
const fields = [
  "year",
  "district",
  "area",
  "mode",
  "severity",
  "month",
  "day",
  "hour",
  "light",
];
const cols = {
  name: "Stadtteil",
  district: "Bezirk",
  n: "Unfälle",
  bike: "Rad",
  foot: "Fußverkehr",
  heavy: "Schwer / tödlich",
  fatal: "Tödlich",
  change: "Zum Vorjahr",
};
const areaById = new Map();
const areaName = (id) => areaById.get(id)?.name || "Ohne Zuordnung";
function options(id, values, label = "Alle") {
  const element = $(id);
  element.replaceChildren(new Option(label, ""));
  for (const item of values) {
    const [v, t] = Array.isArray(item) ? item : [item, item];
    element.add(new Option(t, v));
  }
}
function fillAreas() {
  options(
    "area",
    areas
      .filter((p) => !$("district").value || p.district === $("district").value)
      .map((p) => [p.id, p.name]),
  );
}
function selectArea(id) {
  if ($("district").value !== areaById.get(id)?.district) {
    $("district").value = "";
    fillAreas();
  }
  $("area").value = $("area").value === id ? "" : id;
  refresh();
  zoomToSelection();
}
function subset(year) {
  const f = Object.fromEntries(fields.map((k) => [k, $(k).value]));
  return events.filter(
    (r) =>
      (!year || r.y === +year) &&
      (!f.mode || r.b & +f.mode) &&
      (!f.district || areaById.get(r.s)?.district === f.district) &&
      (!f.severity || r.k === +f.severity) &&
      (!f.light || r.l === +f.light) &&
      (!f.month || r.m === +f.month) &&
      (!f.hour || r.h === +f.hour) &&
      (!f.day || r.d === +f.day) &&
      (!locationCenter ||
        distance(locationCenter.lat, locationCenter.lng, r) <=
          +$("radius").value),
  );
}
function groupByArea(rows) {
  const groups = {};
  for (const r of rows) (groups[r.s] ??= []).push(r);
  return groups;
}
const delta = (n, old) =>
  old ? (n > old ? "+" : "") + pct(n - old, old) : "–";
function refresh() {
  pageNo = eventPage = 0;
  const year = $("year").value,
    id = $("area").value,
    bez = $("district").value;
  const current = subset(year),
    prior = +year > 2022 ? subset(+year - 1) : [];
  focus = id ? current.filter((r) => r.s === id) : current;
  previous = id ? prior.filter((r) => r.s === id) : prior;
  const a = stats(focus),
    old = groupByArea(prior),
    by = groupByArea(current);
  summary = areas
    .filter((p) => !bez || p.district === bez)
    .map((p) => {
      const group = stats(by[p.id] || []),
        prev = old[p.id]?.length || 0;
      return { ...p, ...group, prev, change: prev ? group.n / prev - 1 : null };
    })
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, "de"));
  const labels = fields
    .filter((k) => $(k).value)
    .map((k) => $(k).selectedOptions[0].text);
  $("status").textContent =
    (!bez && !id ? "Hamburg · " : "") +
    (year ? "" : "2022–2025 · ") +
    labels.join(" · ") +
    (locationCenter ? " · " + $("radius").value + " m Umkreis" : "") +
    "  |  " +
    fmt(focus.filter((r) => !r.s).length) +
    " ohne Stadtteilzuordnung";
  const cards = [
    [
      "Unfälle",
      a.n,
      +year > 2022
        ? previous.length
          ? delta(a.n, previous.length) + " zum Vorjahr"
          : "Kein Vorjahreswert"
        : "Georeferenzierte Fälle",
    ],
    ["Mit Radbeteiligung", a.bike, pct(a.bike, a.n) + " der Auswahl"],
    ["Mit Fußverkehr", a.foot, pct(a.foot, a.n) + " der Auswahl"],
    ["Schwer oder tödlich", a.heavy, "Davon " + a.fatal + " mit Getöteten"],
  ];
  $("kpi").innerHTML = cards
    .map(
      ([l, n, sub]) =>
        "<div>" +
        l +
        "<strong>" +
        fmt(n) +
        "</strong><span>" +
        sub +
        "</span></div>",
    )
    .join("");
  const top = summary.filter((r) => r.n).slice(0, 7);
  $("rankTitle").textContent = "Stadtteile im Vergleich";
  $("ranking").innerHTML =
    top
      .map(
        (r) =>
          `<button data-id="${r.id}" class="rank ${id === r.id ? "on" : ""}"><span title="${r.name}">${r.name}</span><i><em style="width:${(100 * r.n) / top[0].n}%"></em></i><b>${fmt(r.n)}</b></button>`,
      )
      .join("") || "<p>Keine zugeordneten Treffer</p>";
  renderRows();
  renderEvents();
  drawChart();
  showHours();
  paint();
}
function drawChart() {
  const type = $("interval").selectedIndex;
  const labels = [
    months,
    Array.from({ length: 24 }, (_, i) => i + " Uhr"),
    ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
  ][type];
  function bins(rows) {
    const v = labels.map(() => 0);
    for (const r of rows) v[[r.m - 1, r.h, (r.d + 5) % 7][type]]++;
    return v;
  }
  const y = +$("year").value;
  const sets = [
    {
      label: String(y || "2022–2025"),
      data: bins(focus),
      backgroundColor: "#087c73",
      borderRadius: 3,
    },
  ];
  if (y > 2022)
    sets.push({
      label: String(y - 1),
      data: bins(previous),
      backgroundColor: "#b9cdd5",
      borderRadius: 3,
    });
  chart?.destroy();
  chart = new Chart($("chart"), {
    type: "bar",
    data: { labels, datasets: sets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0, maxTicksLimit: 5 } },
      },
      plugins: {
        legend: { display: sets.length > 1, labels: { boxWidth: 10 } },
      },
      onClick: (_, items) => {
        if (!items.length) return;
        const i = items[0].index,
          el = $(["month", "hour", "day"][type]),
          v = String([i + 1, i, ((i + 1) % 7) + 1][type]);
        el.value = el.value === v ? "" : v;
        refresh();
      },
    },
  });
  $("chartnote").textContent = "Balken anklicken, um den Zeitraum zu filtern.";
}
function renderRows() {
  const q = $("search").value.toLocaleLowerCase("de");
  const rows = summary
    .filter((r) => r.name.toLocaleLowerCase("de").includes(q))
    .sort((a, b) => {
      const x = a[sortBy],
        y = b[sortBy];
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
      return (
        direction * (typeof x === "string" ? x.localeCompare(y, "de") : x - y)
      );
    });
  $("head").innerHTML =
    "<tr>" +
    Object.entries(cols)
      .map(
        ([k, v]) =>
          '<th><button data-sort="' +
          k +
          '">' +
          v +
          (k === sortBy ? (direction === 1 ? " ↑" : " ↓") : "") +
          "</button></th>",
      )
      .join("") +
    "</tr>";
  $("rows").innerHTML =
    rows
      .slice(pageNo * 10, pageNo * 10 + 10)
      .map(
        (r) =>
          `<tr data-id="${r.id}" class="${r.id === $("area").value ? "on" : ""}"><td><button>${r.name}</button></td><td>${r.district}</td><td>${fmt(r.n)}</td><td>${r.bike}</td><td>${r.foot}</td><td>${r.heavy}</td><td>${r.fatal}</td><td>${delta(r.n, r.prev)}</td></tr>`,
      )
      .join("") || '<tr><td colspan="8">Kein Stadtteil gefunden.</td></tr>';
  pager(pageNo, rows.length, "prev", "next", "pages");
}
function pager(p, n, b, f, t) {
  $(b).disabled = p === 0;
  $(f).disabled = (p + 1) * 10 >= n;
  $(t).textContent = n
    ? p * 10 + 1 + "–" + Math.min((p + 1) * 10, n) + " von " + fmt(n)
    : "0 Treffer";
}
function renderEvents() {
  $("count").textContent = fmt(focus.length) + " Unfälle";
  $("events").innerHTML = focus
    .slice(eventPage * 10, eventPage * 10 + 10)
    .map(
      (r) =>
        "<tr>" +
        [
          r.y,
          months[r.m - 1],
          days[r.d - 1],
          r.h + " Uhr",
          areaName(r.s),
          kinds[r.k],
          participants(r),
        ]
          .map((v) => "<td>" + v + "</td>")
          .join("") +
        "</tr>",
    )
    .join("");
  pager(eventPage, focus.length, "before", "after", "pageInfo");
}
async function start() {
  const [geo, rows, quality] =
    window.snapshot ||
    (await Promise.all(
      ["/api/areas", "/api/events", "/api/quality"].map(async (path) => {
        const r = await fetch(path);
        if (!r.ok) throw Error(path);
        return r.json();
      }),
    ));
  city = geo;
  events = rows;
  areas = geo.features
    .map((f) => f.properties)
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
  areas.forEach((p) => areaById.set(p.id, p));
  $("quality").textContent =
    Object.entries(quality.years)
      .map(
        ([y, s]) =>
          y +
          " · " +
          fmt(s.total) +
          " Unfälle (" +
          (s.unassigned || 0) +
          " ohne Zuordnung)",
      )
      .join("  /  ") +
    ". Fälle ohne Zuordnung zählen nur in der Gesamtstadt. Für alle Jahre gilt derselbe Gebietsstand.";
  options("year", [2025, 2024, 2023, 2022], "2022–2025");
  $("year").value = "2025";
  options("district", [...new Set(areas.map((a) => a.district))].sort());
  fillAreas();
  options(
    "mode",
    modes.map((t, i) => [1 << i, t]),
  );
  options(
    "severity",
    kinds.slice(1).map((v, i) => [i + 1, v]),
  );
  options(
    "month",
    months.map((t, i) => [i + 1, t]),
  );
  options(
    "hour",
    Array.from({ length: 24 }, (_, i) => [i, i + " Uhr"]),
  );
  options(
    "light",
    lights.map((t, i) => [i, t]),
  );
  options(
    "day",
    days.map((t, i) => [i + 1, t]),
  );
  for (const k of fields)
    $(k).onchange = () => {
      if (k === "district") fillAreas();
      refresh();
      if (["district", "area"].includes(k)) zoomToSelection();
    };
  $("filters").onreset = (e) => {
    e.preventDefault();
    fields.forEach((k) => ($(k).value = ""));
    $("year").value = 2025;
    fillAreas();
    $("search").value = "";
    $("radius").value = 0;
    locationCenter = null;
    $("layer").value = "areas";
    $("interval").selectedIndex = 0;
    $("more").open = false;
    $("streets").checked = false;
    streets.remove();
    sortBy = "n";
    direction = -1;
    refresh();
    zoomToSelection();
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#more")) $("more").open = false;
    const row = e.target.closest("[data-id]");
    if (row) {
      selectArea(row.dataset.id);
      if (row.closest("#rows")) $("map").scrollIntoView({ block: "center" });
    }
    const key = e.target.dataset.sort;
    if (key) {
      direction =
        sortBy === key
          ? -direction
          : typeof summary[0][key] === "string"
            ? 1
            : -1;
      sortBy = key;
      pageNo = 0;
      renderRows();
    }
  });
  $("search").oninput = () => {
    pageNo = 0;
    renderRows();
  };
  $("prev").onclick = () => {
    pageNo--;
    renderRows();
  };
  $("next").onclick = () => {
    pageNo++;
    renderRows();
  };
  $("before").onclick = () => {
    eventPage--;
    renderEvents();
  };
  $("after").onclick = () => {
    eventPage++;
    renderEvents();
  };
  $("interval").onchange = drawChart;
  zoomToSelection();
  refresh();
}
start().catch((e) => {
  $("status").textContent =
    "Daten konnten nicht geladen werden. Bitte Start-Windows.cmd oder HanseGeo.html öffnen.";
  console.error(e);
});

function showHours() {
  const { counts, mean, median, sd, max } = hourly(focus);
  const decimal = (x) =>
    x.toLocaleString("de-DE", { maximumFractionDigits: 1 });
  $("hours").innerHTML = counts
    .map(
      (n, h) =>
        `<button title="${h} Uhr · ${n} Unfälle" aria-label="${h} Uhr, ${n} Unfälle" data-hour="${h}"><i style="height:${max ? (100 * n) / max : 0}%;background:${n === max ? "#ec905b" : "#1a847b"}"></i><span>${h}</span></button>`,
    )
    .join("");
  const peaks = counts
    .map((n, i) => (n === max ? i : null))
    .filter((n) => n != null);
  $("peak").textContent = !max
    ? "Keine Treffer für diese Filter."
    : $("hour").value !== ""
      ? "Stundenfilter aktiv. Erneut auf den markierten Balken klicken, um alle Stunden zu vergleichen."
      : "Höchster Wert um " +
        peaks.join(", ") +
        " Uhr (" +
        fmt(max) +
        " Unfälle). Die 24 Stundensummen haben einen Mittelwert von " +
        decimal(mean) +
        ", einen Median von " +
        decimal(median) +
        " und eine Standardabweichung von " +
        decimal(sd) +
        ".";
}
$("hours").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  $("hour").value = $("hour").value === b.dataset.hour ? "" : b.dataset.hour;
  refresh();
};
