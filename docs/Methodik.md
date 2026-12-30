# Methodik und Schnittstellen

## Bezug der Auswertungen

Die vier Kennzahlen, die Zeitreihe, die Einzeldaten und die Exporte beachten alle Filter. Karte im Modus Stadtteile, Rangliste und Vergleichstabelle ignorieren den Stadtteilfilter, damit der Vergleich erhalten bleibt. Das Suchfeld in der Tabelle wirkt ausschließlich auf die sichtbaren Zeilen. Die Farbstufen passen sich dem größten Vergleichswert an. Für Zeitvergleiche die Zahlen verwenden. Bei einer leeren Vorjahresbasis erscheint ein Strich.

Der Wert „Schwer oder tödlich“ zählt Unfälle der Kategorien 1 und 2. Die Spalte „Tödlich“ ist darin enthalten. Eine Rate pro Verkehrsteilnehmer lässt sich aus dieser Datenbasis nicht ermitteln. Die Jahre 2022 bis 2025 sind gemeinsam oder einzeln auswählbar. Es gibt keine erfundenen Zeitpunkte auf Tagesebene.

## Kartenebenen

- Einzelpunkte zeigen den veröffentlichten Ort. Beim Anklicken erscheinen Monat, Wochentag, Uhrzeit und Beteiligungsarten.
- Die Heatmap zeigt relative Dichte im aktuellen Zoom. Sie dient der Orientierung.
- DBSCAN verwendet 100 Meter Nachbarschaft und mindestens fünf Punkte einschließlich des Ausgangspunkts. Ein Gitter begrenzt die Kandidaten, die Haversine-Formel prüft die Entfernung. Die Zahl im Symbol gibt die Gruppengröße an. Die Markierung liegt im arithmetischen Mittel der Koordinaten. Verbundene Punkte können sich über mehr als 100 Meter erstrecken. Die Gruppen sind keine amtlich festgestellten Unfallhäufungsstellen.
- Der Radiusfilter misst Luftlinie. Eine aktive Auswahl des Stadtteils gilt weiterhin für Einzeldaten. Neuwerk liegt außerhalb des ersten Kartenausschnitts und ist über den Stadtteilfilter erreichbar.

## API

| GET | Zweck |
| --- | --- |
| /health | Status und Gesamtzahl |
| /api/events | Gesamter kompakter Datensatz |
| /api/areas | Vereinfachte GeoJSON-Polygone |
| /api/quality | Archivquellen, Prüfsummen und Jahressummen |
| /api/summary?year=2025&area=02714&mode=1 | Radbeteiligung in Neugraben-Fischbek |
| /api/export.csv | CSV für Power Query, UTF-8, Semikolon, Dezimalpunkt |

Summary und CSV akzeptieren year (2022–2025), month (1–12), day (1 Sonntag bis 7 Samstag), hour (0–23), severity (1 bis 3), area (fünfstelliger Stadtteilschlüssel) und mode (ein einzelnes Bit). Licht, Bezirk, Radius und kombinierte Kartenansichten wertet der Browser aus.

Die Felder y, m, d und h stehen für Jahr, Monat, Wochentag und Stunde. k ist die schwerste Folge (1 tödlich, 2 schwer, 3 leicht), l das Licht (0 Tag, 1 Dämmerung, 2 Dunkelheit). b ist eine Bitmaske mit Rad 1, Pkw 2, Fußverkehr 4, Kraftrad 8, Güterkraftfahrzeug 16 und sonstigen 32. s enthält den Schlüssel, x die Länge und a die Breite in WGS 84.

## Export

CSV und GeoJSON exportieren die gefilterten Einzelfälle. Die XLSX-Datei enthält zusätzlich den Stadtteilvergleich und ein Blatt zu Quellen und Filtern. Drucken / PDF öffnet den Druckdialog des Browsers mit der aktuellen Ansicht und der sichtbaren Seite der Vergleichstabelle. Für ArcGIS Pro oder QGIS den GeoJSON-Export als Punktdaten verwenden.
