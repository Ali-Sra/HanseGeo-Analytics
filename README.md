# HanseGeo Analytics

**Wo in Hamburg häufen sich Unfälle mit Personenschaden?** Die Karte verknüpft 28.594 veröffentlichte Unfallorte aus den Jahren 2022 bis 2025 mit 104 Stadtteilen in sieben Bezirken. Die Tabelle zeigt, wie sich die Rangfolge je nach Verkehrsbeteiligung und Schwere der Unfälle verändert.

![Hamburger Stadtteile und Unfallzahlen 2025](docs/Dashboard.png)

## Beispiel aus dem Bezirk Harburg

Im Stadtteil Harburg erfasst der Unfallatlas für 2025 insgesamt 96 Unfälle, davon 29 mit Radbeteiligung. In Neugraben-Fischbek sind es 22 von 69. Damit liegt die absolute Zahl im Stadtteil Harburg höher, der Anteil in Neugraben-Fischbek mit 31,9 % dagegen leicht über den 30,2 % in Harburg. Für einen Vergleich des Unfallrisikos fehlt das Verkehrsaufkommen.

1. Jahr **2025** und Bezirk **Harburg** wählen. Die Spalte **Rad** enthält die Zahl der Unfälle mit mindestens einem beteiligten Fahrrad.
2. In der Tabelle **Neugraben-Fischbek** anklicken. Die Karte wechselt zum Stadtteil. Die Rangliste zeigt weiterhin die Vergleichswerte des Bezirks.
3. Unter **Beteiligung** den Eintrag **Rad** wählen. Im Ergebnis verbleiben 22 Unfälle. Fünf davon hatten Schwerverletzte oder Getötete zur Folge.
4. Über **Einzelpunkte** die Verteilung ansehen. Für eine lokale Abfrage einen Umkreis wählen und den Mittelpunkt auf der Karte anklicken. Die übrigen Filter bleiben wirksam.

## Start

Das Projekt enthält die Kartendaten und alle Bibliotheken für das Dashboard. Für den Standardbetrieb sind weder ein Datenbankserver noch ein Kartenschlüssel erforderlich. Nur die optionale Straßenkarte lädt externe Kacheln von OpenStreetMap.

### ASP.NET Core mit dem .NET 10 SDK

```powershell
dotnet run --project src --urls http://127.0.0.1:5188
```

[Dashboard öffnen](http://127.0.0.1:5188) und das Terminal geöffnet lassen. Strg + C beendet den Prozess. In VS Code startet Strg + Umschalt + B denselben Befehl.

### Ohne .NET mit Python 3

```powershell
py -3 tools/offline.py HanseGeo.html
Start-Process .\HanseGeo.html
```

Der Offline-Build bettet die Daten in eine HTML-Datei ein. Alle Filter, Diagramme, Kartenebenen und Dateiexporte funktionieren lokal. Die REST-API steht im Serverbetrieb zur Verfügung.

### Docker

```powershell
docker compose up --build dashboard
```

## Aufbau

```mermaid
flowchart TD
    A["Unfallatlas · CSV"] --> B["Python und Shapely"]
    C["ALKIS · GeoJSON"] --> B
    B --> D["Räumliche Zuordnung mit STRtree"]
    D --> E["Jahresdaten und Qualitätsbericht"]
    D --> F["Vollständige Gebietsgrenzen"]
    F --> G["Optional · PostGIS"]
    E --> G
    E --> H["ASP.NET Core"]
    E --> I["Offline-HTML"]
    H --> J["Leaflet und Chart.js"]
    I --> J
    H --> K["Power Query und DAX"]
```

| Verzeichnis | Inhalt |
| --- | --- |
| [src](src) | ASP.NET Core, Filter, Statistik-API und CSV-Export |
| [src/wwwroot](src/wwwroot) | Leaflet, Heatmap, DBSCAN, Tabellen, Diagramme und Excel-Export |
| [tools](tools) | Reproduzierbarer Datenimport und Offline-Build |
| [database](database) | PostGIS-Schema, Ladeprogramm, räumliche Prüfungen und SQL-Sicht |
| [powerbi](powerbi/README.md) | Power-Query-Import und acht DAX-Measures |
| [tests](tests) | API-Prüfungen und Tests für die räumliche Analyse |

## Kennzahlen und Datenqualität

| Jahr | Georeferenzierte Unfälle | Mit Rad | Schwer oder tödlich | Ohne Zuordnung |
| --- | ---: | ---: | ---: | ---: |
| 2022 | 7.174 | 2.883 | 747 | 2 |
| 2023 | 7.332 | 2.966 | 642 | 1 |
| 2024 | 7.031 | 2.854 | 633 | 0 |
| 2025 | 7.057 | 2.867 | 590 | 2 |

Die Auswertung zählt Unfälle. Ein Unfall kann mehrere Beteiligungsarten haben, aber nur eine Schwerekategorie. Für alle Jahre gilt der Gebietsstand Mai 2026. Die fünf Punkte ohne eindeutige Zuordnung bleiben im Hamburger Gesamtwert enthalten.

Für 2025 veröffentlicht [Statistik Nord](https://www.statistik-nord.de/presse-veroeffentlichungen/presseinformationen/dokumentenansicht/verkehrsunfaelle-in-hamburg-2025-67850) insgesamt 7.635 Unfälle mit Personenschaden. Der verwendete Unfallatlas enthält für Hamburg 7.057 Punkte. Die Differenz von 578 Fällen ist ungeklärt. Auch die Veränderung zum Vorjahr gilt ausschließlich für diesen Kartendatensatz.

Die endgültige Zuordnung erfolgt mit den vollständigen Polygonen. Die Webkarte nutzt vereinfachte Grenzen. Beim starken Vergrößern kann ein Punkt deshalb optisch im Nachbargebiet liegen.

[Methodik, Export und REST-API](docs/Methodik.md) · [Datenimport und PostGIS](database/README.md)

## Tests

Bei laufendem Server auf Port 5188 im Projektverzeichnis ausführen.

```powershell
py -3 tests/api.py
node tests/analysis.cjs
```

## Quellen und Nutzung

- [Unfallatlas](https://www.opengeodata.nrw.de/produkte/transport_verkehr/unfallatlas/) der Statistischen Ämter des Bundes und der Länder, 2022–2025. Auswahl Hamburg, Spalten reduziert, Beteiligungen kombiniert und Gebiete ergänzt. [Datensatzbeschreibung](https://www.opengeodata.nrw.de/produkte/transport_verkehr/unfallatlas/DSB_Unfallatlas.pdf)
- [ALKIS – Verwaltungsgrenzen Hamburg](https://suche.transparenz.hamburg.de/dataset/alkis-verwaltungsgrenzen-hamburg31), Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung (LGV). Stadtteilgrenzen aus dem Archiv vom Mai 2026, für die Anzeige vereinfacht.
- Beide Datensätze stehen unter der [Datenlizenz Deutschland – Namensnennung 2.0](https://www.govdata.de/dl-de/by-2-0). Bei der Weitergabe von Exporten diese Quellen und die vorgenommenen Änderungen mit angeben. [Archiv-URLs und SHA-256-Prüfsummen](src/wwwroot/data/quality.json)
- Optionale Hintergrundkarte © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright). Lokale Bibliotheken und Lizenztexte liegen unter [vendor](src/wwwroot/vendor).

Mohammadali Seraji · Unabhängiges Open-Data-Projekt
