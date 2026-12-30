const headers =
  "Jahr;Monat;Wochentag;Stunde;Bezirk;Stadtteil;Kennung;Kategorie;Licht;Rad;Pkw;Fuss;Krad;Gkfz;Sonstige;Lon;Lat".split(
    ";",
  );
const rowOf = (r) => [
  r.y,
  r.m,
  r.d,
  r.h,
  areaById.get(r.s)?.district || "",
  areaName(r.s),
  r.s,
  r.k,
  r.l,
  ...modes.map((_, i) => (r.b >> i) & 1),
  r.x,
  r.a,
];
function download(bytes, type, ext) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes], { type }));
  a.download = "HanseGeo-" + ($("year").value || "2022-2025") + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$("csv").onclick = () =>
  download(
    "\uFEFF" +
      [headers, ...focus.map(rowOf)].map((row) => row.join(";")).join("\r\n"),
    "text/csv",
    "csv",
  );
$("geo").onclick = () =>
  download(
    JSON.stringify({
      type: "FeatureCollection",
      features: focus.map((r) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [r.x, r.a] },
        properties: Object.fromEntries(
          headers.slice(0, -2).map((k, i) => [k, rowOf(r)[i]]),
        ),
      })),
    }),
    "application/geo+json",
    "geojson",
  );
$("xlsx").onclick = async () => {
  const b = $("xlsx");
  b.disabled = true;
  b.textContent = "Export …";
  try {
    const book = new ExcelJS.Workbook();
    function sheet(title, names, rows) {
      const tab = book.addWorksheet(title, {
        views: [{ state: "frozen", ySplit: 1 }],
      });
      tab.addRows([names, ...rows]);
      tab.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: names.length },
      };
      const head = tab.getRow(1);
      head.height = 24;
      head.eachCell((cell) => {
        cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF115953" },
        };
      });
      tab.columns.forEach(
        (c, i) =>
          (c.width = Math.max(
            names[i].length + 5,
            i === 4 || i === 5 || i === 0 || i === 1 ? 26 : 14,
          )),
      );
      return tab;
    }
    sheet("Auswahl", headers, focus.map(rowOf));
    sheet(
      "Vergleich",
      Object.values(cols),
      summary.map((r) => [
        r.name,
        r.district,
        r.n,
        r.bike,
        r.foot,
        r.heavy,
        r.fatal,
        r.change,
      ]),
    ).getColumn(8).numFmt = "0.0%";
    const src = sheet(
      "Hinweise",
      ["Thema", "Details"],
      [
        ["Filter", $("status").textContent],
        [
          "Vergleich",
          "Alle Stadtteile im gewählten Bezirk, unabhängig vom Stadtteilfilter.",
        ],
        ["Definition", "Unfälle mit Personenschaden, keine Personenzahlen."],
        ["Kategorie", "1 = tödlich, 2 = schwer, 3 = leicht"],
        ["Wochentag", "1 = Sonntag bis 7 = Samstag"],
        ["Licht", "0 = Tageslicht, 1 = Dämmerung, 2 = Dunkelheit"],
        [
          "Unfallatlas",
          "Statistische Ämter des Bundes und der Länder, Hamburg-Auszug 2022–2025",
        ],
        [
          "ALKIS",
          "Freie und Hansestadt Hamburg, LGV, räumliche Zuordnung 2026",
        ],
        ["Lizenz", "https://www.govdata.de/dl-de/by-2-0"],
      ],
    );
    src.getColumn(2).width = 110;
    download(
      await book.xlsx.writeBuffer(),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "xlsx",
    );
  } finally {
    b.disabled = false;
    b.textContent = "Excel ↓";
  }
};
$("print").onclick = () => window.print();
