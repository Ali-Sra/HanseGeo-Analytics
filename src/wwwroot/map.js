const map = L.map("map", {
  preferCanvas: true,
  zoomSnap: 0.25,
  zoomAnimation: false,
  scrollWheelZoom: false,
  attributionControl: true,
  minZoom: 7,
  maxZoom: 18,
});
map.attributionControl.setPrefix("Leaflet");
const streets = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
});
$("streets").onchange = () => {
  if ($("streets").checked) streets.addTo(map);
  else streets.remove();
  paint();
};
const layers = L.layerGroup().addTo(map);
const shades = [
  "#dce7ea",
  "#c2e9db",
  "#79cbbc",
  "#369f96",
  "#10746f",
  "#084453",
];
let locationCenter = null,
  city;
function zoomToSelection() {
  const area = $("area").value,
    bez = $("district").value;
  const shapes = city.features.filter((f) =>
    area
      ? f.properties.id === area
      : (!bez || f.properties.district === bez) &&
        f.properties.name !== "Neuwerk",
  );
  if (shapes.length)
    map.fitBounds(L.geoJSON(shapes).getBounds(), {
      padding: [12, 12],
      maxZoom: 14,
      animate: false,
    });
}
function paint() {
  layers.clearLayers();
  const data = Object.fromEntries(summary.map((t) => [t.id, t]));
  const max = Math.max(1, ...summary.map((t) => t.n)),
    step = Math.ceil(max / 5);
  const layer = $("layer").value,
    selected = $("area").value;
  const choropleth = layer === "areas",
    online = map.hasLayer(streets);
  L.geoJSON(city, {
    style(f) {
      const id = f.properties.id,
        n = data[id]?.n || 0;
      return {
        fill: true,
        fillColor: shades[Math.ceil(n / step)],
        fillOpacity: !data[id]
          ? 0.03
          : choropleth
            ? online
              ? 0.57
              : 0.94
            : 0.055,
        color:
          id === selected
            ? "#ea6327"
            : online || !choropleth
              ? "#528084"
              : "#ffffff",
        weight: id === selected ? 3 : 1,
        opacity: 0.9,
      };
    },
    onEachFeature(f, path) {
      const p = f.properties;
      if (data[p.id])
        path.bindTooltip(
          "<b>" + p.name + "</b><br>" + fmt(data[p.id].n) + " Unfälle",
        );
      path.on("click", (e) => {
        L.DomEvent.stopPropagation(e.originalEvent);
        if ($("radius").value !== "0") setCenter(e.latlng);
        else selectArea(p.id);
      });
    },
  }).addTo(layers);
  let legend = "";
  if (choropleth) {
    legend =
      shades
        .map((c, i) =>
          i === 0 || step * (i - 1) < max
            ? '<span><i style="background:' +
              c +
              '"></i>' +
              (i ? (i - 1) * step + 1 + "–" + Math.min(i * step, max) : "0") +
              "</span>"
            : "",
        )
        .join("") + " Unfälle je Stadtteil";
  } else if (layer === "dots") {
    const colors = ["", "#702042", "#d36a30", "#00796d"];
    for (const r of focus) {
      const dot = L.circleMarker([r.a, r.x], {
        radius: 4,
        color: colors[r.k],
        weight: 1,
        fillOpacity: 0.66,
        interactive: !+$("radius").value,
      });
      dot.bindPopup(
        "<b>" +
          areaName(r.s) +
          "</b><br>" +
          months[r.m - 1] +
          " " +
          r.y +
          " · " +
          days[r.d - 1] +
          ", " +
          r.h +
          " Uhr<br>" +
          kinds[r.k] +
          "<br>" +
          participants(r),
      );
      dot.addTo(layers);
    }
    legend = colors
      .slice(1)
      .map(
        (c, i) =>
          '<span><i style="background:' +
          c +
          '"></i>' +
          kinds[i + 1] +
          "</span>",
      )
      .join("");
  } else if (layer === "heat") {
    if (focus.length)
      L.heatLayer(
        focus.map((r) => [r.a, r.x, 1]),
        { radius: 16, blur: 14, maxZoom: 15, minOpacity: 0.32 },
      ).addTo(layers);
    legend =
      "Relative Punktdichte · Blau bis Rot · Intensität hängt vom Zoom ab";
  } else {
    const groups = cluster(focus);
    for (const group of groups) {
      const avg = (k) => group.reduce((sum, r) => sum + r[k], 0) / group.length;
      const point = [avg("a"), avg("x")];
      L.marker(point, {
        interactive: !+$("radius").value,
        icon: L.divIcon({
          className: "cluster",
          html: String(group.length),
          iconSize: [38, 38],
        }),
      })
        .bindPopup(
          "<b>" +
            group.length +
            " Unfälle</b><br>Davon " +
            stats(group).heavy +
            " mit Schwerverletzten oder Getöteten",
        )
        .addTo(layers);
    }
    legend =
      groups.length +
      " Cluster · 100 m Nachbarschaft · mindestens 5 Punkte · " +
      (focus.length - groups.flat().length) +
      " außerhalb";
  }
  if (locationCenter)
    L.circle(locationCenter, {
      radius: +$("radius").value,
      color: "#d45923",
      weight: 2,
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(layers);
  $("legend").innerHTML = legend;
  $("hint").textContent = +$("radius").value
    ? locationCenter
      ? "Umkreis aktiv. Neuer Mittelpunkt per Kartenklick."
      : "Auf die Karte klicken, um den Mittelpunkt festzulegen."
    : "Stadtteil anklicken oder in der Tabelle auswählen. Neuwerk ist über die Auswahl erreichbar.";
}
function setCenter(ll) {
  locationCenter = ll;
  refresh();
  map.fitBounds(
    L.circle(ll, { radius: +$("radius").value })
      .addTo(layers)
      .getBounds(),
    { padding: [18, 18] },
  );
  paint();
}
map.on("click", (e) => {
  if (+$("radius").value) setCenter(e.latlng);
});
$("radius").onchange = () => {
  if (!+$("radius").value) locationCenter = null;
  refresh();
  if (locationCenter) setCenter(locationCenter);
  else zoomToSelection();
};
$("home").onclick = () => {
  $("district").value = "";
  fillAreas();
  locationCenter = null;
  $("radius").value = 0;
  refresh();
  zoomToSelection();
};
$("layer").onchange = paint;
