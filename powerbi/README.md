# Power BI Desktop – HanseGeo Analytics

![Power BI](https://img.shields.io/badge/Power%20BI-Desktop-F2C811?logo=powerbi&logoColor=black)
![DAX](https://img.shields.io/badge/DAX-Analytics-0078D4)
![Power Query](https://img.shields.io/badge/Power%20Query-M-217346)
![API](https://img.shields.io/badge/API-CSV%20Export-512BD4)
![Data](https://img.shields.io/badge/Data-2022--2025-blue)

## 1. Überblick

Die Power-BI-Integration erweitert HanseGeo Analytics um eine Business-Intelligence-Komponente zur interaktiven Analyse georeferenzierter Verkehrsunfalldaten im Hamburger Stadtgebiet.

Über die lokale HTTP-Schnittstelle der ASP.NET-Core-Anwendung werden aufbereitete Unfalldaten in Power BI Desktop importiert. Power Query übernimmt die Datenaufbereitung und Typisierung, während DAX zur Berechnung statistischer Kennzahlen eingesetzt wird.

Die Integration ermöglicht:

- Interaktive Verkehrsunfallanalysen
- Geografische Auswertungen nach Bezirken und Stadtteilen
- Zeitreihenanalysen
- Vorjahresvergleiche
- Analyse unterschiedlicher Verkehrsbeteiligungen
- Auswertung der Unfallschwere
- Erstellung individueller BI-Berichte
- Überprüfung der Datenkonsistenz

Die optionale PostgreSQL-/PostGIS-Datenbank ist für diese Integration nicht erforderlich.

## 2. Verzeichnisstruktur

```text
powerbi/
├── HanseGeo.pq       # Power Query M – Datenimport
├── Measures.dax      # DAX-Kennzahlen
└── README.md         # Technische Dokumentation
```

| Datei | Beschreibung |
|---|---|
| [HanseGeo.pq](HanseGeo.pq) | Datenverbindung, Datentypen und Transformation |
| [Measures.dax](Measures.dax) | Acht analytische DAX-Measures |
| README.md | Installation, Konfiguration und Validierung |

Das Verzeichnis enthält die Power-Query- und DAX-Definitionen als Quelltext. Ein fertiger Power-BI-Bericht im PBIX-Format ist nicht enthalten.

## 3. Technologiestack

| Technologie | Einsatzbereich |
|---|---|
| Microsoft Power BI Desktop | Business Intelligence und Visualisierung |
| Power Query M | Datenimport und Transformation |
| DAX | Berechnung analytischer Kennzahlen |
| ASP.NET Core | Bereitstellung der Export-Schnittstelle |
| HTTP | Kommunikation mit der lokalen Anwendung |
| CSV | Austauschformat |
| UTF-8 | Zeichenkodierung |
| WGS 84 | Geografische Koordinaten |

## 4. Integrationsarchitektur

```mermaid
flowchart TD
    A["Unfallatlas 2022–2025"] --> B["Python Data Import"]
    B --> C["Aufbereitete Unfalldaten"]
    C --> D["ASP.NET Core"]
    D --> E["HTTP CSV Export"]
    E --> F["Power Query M"]
    F --> G["Datentransformation"]
    G --> H["Power BI Datenmodell"]
    H --> I["DAX Measures"]
    I --> J["Interaktive Berichte"]
    J --> K["KPI Cards"]
    J --> L["Zeitreihen"]
    J --> M["Geografische Karten"]
    J --> N["Vorjahresvergleiche"]
```

Power BI greift nicht direkt auf die ursprünglichen ZIP-Archive oder die optionale PostGIS-Datenbank zu. Stattdessen werden die bereits aufbereiteten Daten über die Export-Schnittstelle der Anwendung übernommen.

## 5. Systemvoraussetzungen

- Windows mit Microsoft Power BI Desktop
- Funktionsfähige lokale HanseGeo-Anwendung
- Erreichbare HTTP-Schnittstelle auf Port 5188
- Vorbereitete Unfalldaten im Projektverzeichnis

Power BI Desktop kann über die offizielle Microsoft-Webseite bezogen werden:

[Microsoft Power BI Desktop](https://powerbi.microsoft.com/desktop/)

## 6. Datenquelle und API-Endpunkt

Die Datenquelle ist der lokale CSV-Export:

```text
http://127.0.0.1:5188/api/export.csv
```

| Eigenschaft | Wert |
|---|---|
| Protokoll | HTTP |
| Host | 127.0.0.1 |
| Port | 5188 |
| Endpunkt | `/api/export.csv` |
| Datenformat | CSV |
| Trennzeichen | Semikolon |
| Zeichenkodierung | UTF-8 |
| Dezimaltrennzeichen | Punkt |
| Power-Query-Gebietsschema | en-US |
| Verbindungsmodus | Import |

Die Anwendung muss während des Datenimports und bei einer späteren Aktualisierung erreichbar sein.

### Schnittstelle überprüfen

```powershell
$response = Invoke-WebRequest `
    -Uri "http://127.0.0.1:5188/api/export.csv"

$response.StatusCode
```

Erwarteter HTTP-Statuscode:

```text
200
```

Alternativ kann die CSV-Datei direkt heruntergeladen werden:

```powershell
Invoke-WebRequest `
    -Uri "http://127.0.0.1:5188/api/export.csv" `
    -OutFile "HanseGeo.csv"
```

## 7. Power BI Desktop konfigurieren

### Schritt 1 – Anwendung starten

Die lokale HanseGeo-Anwendung auf Port 5188 starten.

Anschließend den API-Endpunkt im Browser überprüfen:

```text
http://127.0.0.1:5188/api/export.csv
```

### Schritt 2 – Power Query öffnen

In Power BI Desktop:

1. Start öffnen.
2. Daten abrufen auswählen.
3. Leere Abfrage erstellen.
4. Power Query Editor öffnen.
5. Erweiterten Editor auswählen.
6. Den Inhalt von `HanseGeo.pq` einfügen.
7. Die Abfrage in `HanseGeo` umbenennen.
8. Schließen und übernehmen auswählen.

Der Abfragename `HanseGeo` ist erforderlich, da die bereitgestellten DAX-Measures auf diesen Tabellennamen verweisen.

Falls Power BI nach Anmeldeinformationen fragt, kann für den lokalen, nicht authentifizierten Endpunkt die anonyme Verbindung verwendet werden.

## 8. Power Query – Datenimport und Transformation

Die Datei `HanseGeo.pq` enthält folgenden M-Code:

```powerquery
let
    Source = Csv.Document(
        Web.Contents(
            "http://127.0.0.1:5188/api/export.csv"
        ),
        [
            Delimiter=";",
            Encoding=65001,
            QuoteStyle=QuoteStyle.Csv
        ]
    ),

    Headers = Table.PromoteHeaders(
        Source,
        [PromoteAllScalars=true]
    ),

    Types = Table.TransformColumnTypes(
        Headers,
        {
            {"Jahr", Int64.Type},
            {"Monat", Int64.Type},
            {"Wochentag", Int64.Type},
            {"Stunde", Int64.Type},
            {"Bezirk", type text},
            {"Stadtteil", type text},
            {"Kennung", type text},
            {"Kategorie", Int64.Type},
            {"Licht", Int64.Type},
            {"Rad", Int64.Type},
            {"Pkw", Int64.Type},
            {"Fuss", Int64.Type},
            {"Krad", Int64.Type},
            {"Gkfz", Int64.Type},
            {"Sonstige", Int64.Type},
            {"Lon", type number},
            {"Lat", type number}
        },
        "en-US"
    ),

    MonthStart = Table.AddColumn(
        Types,
        "Monatsbeginn",
        each #date([Jahr], [Monat], 1),
        type date
    )
in
    MonthStart
```

### Transformationsschritte

| Schritt | Funktion |
|---|---|
| Source | Abruf und Interpretation der CSV-Daten |
| Headers | Übernahme der ersten Zeile als Spaltenüberschriften |
| Types | Explizite Zuweisung der Datentypen |
| MonthStart | Erzeugung einer zusätzlichen Datumsspalte |

Die Einstellung `en-US` stellt sicher, dass geografische Koordinaten mit einem Dezimalpunkt korrekt interpretiert werden.

Die Spalte `Kennung` bleibt vom Typ Text, damit Gebietskennungen nicht durch numerische Konvertierung verändert werden.

## 9. Datenmodell

Das Power-BI-Modell verwendet eine zentrale Tabelle namens `HanseGeo`.

Eine Tabellenzeile repräsentiert ein Unfallereignis.

```mermaid
flowchart LR
    A["HanseGeo"] --> B["Zeit"]
    A --> C["Geografie"]
    A --> D["Unfallmerkmale"]
    A --> E["Verkehrsbeteiligung"]
    A --> F["Koordinaten"]
    B --> G["DAX Measures"]
    C --> G
    D --> G
    E --> G
    F --> H["Kartenvisualisierung"]
    G --> I["Bericht"]
```

### Datenwörterbuch

| Spalte | Datentyp | Beschreibung |
|---|---|---|
| Jahr | Ganzzahl | Unfalljahr |
| Monat | Ganzzahl | Unfallmonat |
| Wochentag | Ganzzahl | Kodierter Wochentag |
| Stunde | Ganzzahl | Unfallstunde |
| Bezirk | Text | Hamburger Bezirk |
| Stadtteil | Text | Hamburger Stadtteil |
| Kennung | Text | Gebietskennung |
| Kategorie | Ganzzahl | Unfallschwere |
| Licht | Ganzzahl | Lichtverhältnisse |
| Rad | Ganzzahl | Fahrradbeteiligung |
| Pkw | Ganzzahl | Pkw-Beteiligung |
| Fuss | Ganzzahl | Fußverkehrsbeteiligung |
| Krad | Ganzzahl | Kraftradbeteiligung |
| Gkfz | Ganzzahl | Güterkraftfahrzeugbeteiligung |
| Sonstige | Ganzzahl | Sonstige Verkehrsbeteiligung |
| Lon | Dezimalzahl | Geografische Länge |
| Lat | Dezimalzahl | Geografische Breite |
| Monatsbeginn | Datum | Erster Tag des Unfallmonats |

Das Modell umfasst 17 importierte Spalten und eine zusätzlich berechnete Datumsspalte.

## 10. DAX – Data Analysis Expressions

Die Datei `Measures.dax` enthält acht analytische Kennzahlen.

Jede Formel muss in Power BI als separates Measure angelegt werden.

Dazu im Menü Modellierung die Funktion Neues Measure auswählen.

### 10.1 Gesamtzahl der Unfälle

```dax
Unfälle =
COUNTROWS(HanseGeo)
```

Berechnet die Anzahl der Unfallereignisse im aktuellen Filterkontext.

### 10.2 Unfälle mit Radbeteiligung

```dax
Mit Rad =
SUM(HanseGeo[Rad])
```

Berechnet die Anzahl der Unfälle mit Fahrradbeteiligung.

### 10.3 Unfälle mit Fußverkehrsbeteiligung

```dax
Mit Fußverkehr =
SUM(HanseGeo[Fuss])
```

Berechnet die Anzahl der Unfälle mit Fußverkehrsbeteiligung.

### 10.4 Anteil der Unfälle mit Radbeteiligung

```dax
Anteil Rad =
DIVIDE([Mit Rad], [Unfälle])
```

Berechnet den relativen Anteil der Unfälle mit Radbeteiligung.

Format: Prozent.

### 10.5 Schwere oder tödliche Unfälle

```dax
Schwer oder tödlich =
CALCULATE(
    [Unfälle],
    KEEPFILTERS(
        HanseGeo[Kategorie] IN {1, 2}
    )
)
```

Berücksichtigt Unfallereignisse der Kategorien 1 und 2.

`KEEPFILTERS` erhält bereits vorhandene Filter auf der Unfallkategorie und schränkt diese zusätzlich auf die relevanten Kategorien ein.

### 10.6 Anteil schwerer oder tödlicher Unfälle

```dax
Anteil schwer oder tödlich =
DIVIDE(
    [Schwer oder tödlich],
    [Unfälle]
)
```

Berechnet den Anteil schwerer oder tödlicher Unfallereignisse.

Format: Prozent.

### 10.7 Vorjahreswert

```dax
Vorjahr =
VAR Y = SELECTEDVALUE(HanseGeo[Jahr])
RETURN
    IF(
        NOT ISBLANK(Y),
        CALCULATE(
            [Unfälle],
            REMOVEFILTERS(HanseGeo[Jahr]),
            HanseGeo[Jahr] = Y - 1
        )
    )
```

Das Measure ermittelt das ausgewählte Jahr und berechnet die Unfallzahl des vorherigen Jahres.

Andere Filter, beispielsweise Bezirk, Stadtteil oder Monat, bleiben grundsätzlich erhalten.

Für die Berechnung muss genau ein Jahr ausgewählt sein.

### 10.8 Veränderung zum Vorjahr

```dax
Veränderung zum Vorjahr =
DIVIDE(
    [Unfälle] - [Vorjahr],
    [Vorjahr]
)
```

Berechnet die relative Veränderung gegenüber dem Vorjahr.

Format: Prozent.

Wenn kein gültiger Vorjahreswert vorhanden ist, liefert `DIVIDE` standardmäßig einen leeren Wert.

## 11. Formatierung der Measures

| Measure | Format |
|---|---|
| Unfälle | Ganzzahl |
| Mit Rad | Ganzzahl |
| Mit Fußverkehr | Ganzzahl |
| Anteil Rad | Prozent |
| Schwer oder tödlich | Ganzzahl |
| Anteil schwer oder tödlich | Prozent |
| Vorjahr | Ganzzahl |
| Veränderung zum Vorjahr | Prozent |

Für Prozentwerte werden ein bis zwei Dezimalstellen empfohlen.

## 12. Filterkontext und Zeitreihenanalyse

Die DAX-Measures reagieren dynamisch auf die Filter des Berichts.

Empfohlene Filter:

- Jahr
- Bezirk
- Stadtteil
- Monat
- Unfallkategorie
- Lichtverhältnisse

Für den Vorjahresvergleich muss im Berichtsfilter genau ein Jahr über die Spalte `Jahr` ausgewählt werden.

### Monat und Monatsbeginn

| Feld | Empfohlener Einsatz |
|---|---|
| Monat | Vergleich gleicher Monate unterschiedlicher Jahre |
| Monatsbeginn | Chronologische Zeitreihen über mehrere Jahre |
| Jahr | Jahresfilter und Vorjahresvergleich |

Für einen monatlichen Vorjahresvergleich ist die Spalte `Monat` anstelle von `Monatsbeginn` zu verwenden.

Der Grund ist, dass `Monatsbeginn` sowohl den Monat als auch das Jahr enthält. Ein zusätzlicher Filter auf dieses Datum kann die Berechnung des Vorjahreswerts verhindern.

## 13. Empfohlenes Berichtslayout

Die folgenden Visualisierungen sind Vorschläge für die Erstellung eines eigenen PBIX-Berichts.

### Berichtsseite 1 – Management Dashboard

| Visualisierung | Kennzahl |
|---|---|
| KPI Card | Unfälle |
| KPI Card | Mit Rad |
| KPI Card | Mit Fußverkehr |
| KPI Card | Schwer oder tödlich |
| KPI Card | Veränderung zum Vorjahr |
| Balkendiagramm | Unfälle nach Bezirk |
| Liniendiagramm | Monatlicher Unfallverlauf |
| Tabelle | Stadtteilbezogene Kennzahlen |
| Slicer | Jahr und Bezirk |

### Berichtsseite 2 – Geografische Analyse

- Unfallorte auf einer geografischen Karte
- Vergleich der Hamburger Bezirke
- Unfallzahlen nach Stadtteil
- Filterung nach Unfallkategorie
- Analyse der Verkehrsbeteiligung

### Berichtsseite 3 – Zeitliche Analyse

- Unfallzahlen nach Monat
- Unfallzahlen nach Wochentag
- Unfallzahlen nach Stunde
- Vergleich mit dem Vorjahr
- Prozentuale Veränderung

### Berichtsseite 4 – Verkehrsbeteiligung

- Fahrradbeteiligung
- Fußverkehrsbeteiligung
- Pkw-Beteiligung
- Kraftradbeteiligung
- Güterkraftfahrzeugbeteiligung
- Sonstige Verkehrsbeteiligung

Für weitere Beteiligungsarten können zusätzliche DAX-Measures nach dem Muster der vorhandenen Kennzahlen erstellt werden.

## 14. Geografische Visualisierung

Für Kartenvisualisierungen müssen die geografischen Spalten korrekt kategorisiert werden.

| Spalte | Power-BI-Datenkategorie |
|---|---|
| Lon | Längengrad |
| Lat | Breitengrad |
| Bezirk | Ort |
| Stadtteil | Ort |

Für `Lon` und `Lat` sollte die Standardaggregation auf Nicht zusammenfassen eingestellt werden.

Die Verwendung der geografischen Koordinaten ist gegenüber einer ausschließlich namensbasierten Geokodierung vorzuziehen.

Die Verfügbarkeit einzelner Kartenvisualisierungen hängt von der installierten Power-BI-Version und den jeweiligen Sicherheitseinstellungen ab.

Bei cloudgestützten Kartenvisualisierungen ist zu beachten, dass Standortdaten gegebenenfalls an externe Kartendienste übertragen werden.

## 15. Datenvalidierung

Für das Jahr 2025 ohne weitere Filter werden folgende Ergebnisse erwartet:

| Kennzahl | Erwartetes Ergebnis |
|---|---:|
| Unfälle | 7.057 |
| Mit Rad | 2.867 |
| Mit Fußverkehr | 881 |
| Schwer oder tödlich | 590 |
| Anteil Rad | 40,63 % |
| Anteil schwer oder tödlich | 8,36 % |

### Validierungsverfahren

1. Alle bestehenden Berichtsfilter zurücksetzen.
2. Ausschließlich das Jahr 2025 auswählen.
3. Die vier absoluten Kennzahlen mit den Referenzwerten vergleichen.
4. Die berechneten Prozentwerte überprüfen.
5. Abweichungen anhand der CSV-Daten und des Datenimports untersuchen.

Die Prozentwerte wurden aus den dokumentierten absoluten Referenzwerten berechnet.

## 16. Alternativer CSV-Import

Falls keine direkte HTTP-Verbindung verwendet werden soll, kann die exportierte CSV-Datei lokal gespeichert und anschließend in Power BI importiert werden.

In Power BI Desktop:

```text
Start
  → Daten abrufen
    → Text/CSV
      → HanseGeo.csv
        → Daten transformieren
```

Folgende Einstellungen sind zu beachten:

| Einstellung | Wert |
|---|---|
| Dateiursprung | UTF-8 |
| Trennzeichen | Semikolon |
| Lon und Lat | Dezimalzahl mit Gebietsschema en-US |
| Kennung | Text |
| Tabellenname | HanseGeo |

Die Spalte `Monatsbeginn` muss bei einem manuellen CSV-Import zusätzlich erstellt werden, sofern sie nicht bereits enthalten ist.

Power-Query-Ausdruck für eine benutzerdefinierte Spalte:

```powerquery
#date([Jahr], [Monat], 1)
```

Anschließend den Datentyp Datum zuweisen.

## 17. Datenaktualisierung

Die vorhandene Power-Query-Abfrage verwendet einen HTTP-basierten Datenimport.

Eine Aktualisierung in Power BI Desktop erfolgt über:

```text
Start → Aktualisieren
```

Voraussetzung ist, dass die lokale HanseGeo-Anwendung erreichbar ist.

```mermaid
sequenceDiagram
    participant P as Power BI Desktop
    participant Q as Power Query
    participant A as HanseGeo API

    P->>Q: Aktualisierung starten
    Q->>A: GET /api/export.csv
    A-->>Q: CSV-Daten
    Q->>Q: Datentypen und Transformation
    Q-->>P: Aktualisierte Tabelle
    P->>P: DAX Measures neu auswerten
```

Eine automatische Aktualisierung im Power BI Service ist in diesem Projekt nicht eingerichtet.

Da der Endpunkt auf `127.0.0.1` verweist, ist er aus dem Power BI Service nicht unmittelbar erreichbar. Eine Cloud-Integration würde zusätzliche Infrastruktur, beispielsweise ein geeignetes On-Premises Data Gateway oder eine erreichbare API, erfordern.

## 18. Fehlerbehebung

| Problem | Mögliche Ursache | Lösungsansatz |
|---|---|---|
| Verbindung fehlgeschlagen | Anwendung nicht gestartet | HanseGeo starten |
| HTTP-Fehler | API-Endpunkt nicht erreichbar | Port und URL überprüfen |
| Fehlerhafte Spalten | Falsches Trennzeichen | Semikolon auswählen |
| Fehlerhafte Umlaute | Falsche Zeichenkodierung | UTF-8 verwenden |
| Ungültige Koordinaten | Falsches Gebietsschema | en-US verwenden |
| DAX-Tabelle nicht gefunden | Abweichender Tabellenname | Tabelle HanseGeo nennen |
| Vorjahreswert leer | Mehrere Jahre ausgewählt | Genau ein Jahr auswählen |
| Vorjahreswert trotz Jahresfilter leer | Datumsfilter oder fehlende Vorjahresdaten | Filterkontext überprüfen |
| Fehlerhafte Kartenposition | Falsche Datenkategorie | Lon und Lat korrekt zuweisen |
| Abweichende Unfallzahlen | Zusätzliche Filter | Filter zurücksetzen |
| Veraltete Daten | Import nicht aktualisiert | Datenaktualisierung ausführen |

## 19. Sicherheit und Datenschutz

Die Integration verwendet öffentlich bereitgestellte Verkehrsunfalldaten.

Die lokale Verbindung erfolgt über HTTP auf der Loopback-Adresse `127.0.0.1`.

Für einen produktiven oder extern erreichbaren Betrieb wären zusätzliche Maßnahmen erforderlich:

- HTTPS
- Authentifizierung und Autorisierung
- Zugriffsbeschränkungen
- Sichere Verwaltung von Zugangsdaten
- Kontrollierte Datenfreigabe
- Monitoring und Aktualisierungskonzepte

Die Veröffentlichung eines Power-BI-Berichts im Internet ist nicht Bestandteil der vorhandenen Integration.

## 20. Fachliche Einschränkungen

Die Kennzahlen beziehen sich auf Unfallereignisse und nicht auf die Anzahl verletzter oder getöteter Personen.

Ein Unfall kann mehrere Verkehrsbeteiligungen aufweisen. Deshalb können sich Beteiligungskategorien überschneiden.

Die Summe einzelner Beteiligungskategorien entspricht nicht zwangsläufig der Gesamtzahl der Unfälle.

Absolute Unfallzahlen erlauben ohne zusätzliche Bezugsgrößen keine unmittelbare Aussage über das individuelle Unfallrisiko.

Die Auswertungen dienen der explorativen Datenanalyse und der nachvollziehbaren Visualisierung veröffentlichter Unfalldaten.

## 21. Erweiterungsmöglichkeiten

Mögliche zukünftige Erweiterungen:

- Vollständiger PBIX-Musterbericht
- Separate Kalenderdimension
- Sternschema mit Fakten- und Dimensionstabellen
- Erweiterte Time-Intelligence-Measures
- Drillthrough-Berichte für Stadtteile
- Dynamische Report-Tooltips
- Vergleich mehrerer Unfalljahre
- Anbindung an PostgreSQL/PostGIS
- Automatisierte Datenqualitätsprüfungen
- Power BI Service und Data Gateway

Diese Erweiterungen sind nicht Bestandteil der aktuellen Implementierung.

## 22. Weiterführende Dokumentation

- [HanseGeo Analytics – Projektübersicht](../README.md)
- [PostgreSQL und PostGIS](../database/README.md)
- [Power Query M](HanseGeo.pq)
- [DAX Measures](Measures.dax)
- [Microsoft Power BI Documentation](https://learn.microsoft.com/power-bi/)
- [Power Query M Reference](https://learn.microsoft.com/powerquery-m/)
- [DAX Reference](https://learn.microsoft.com/dax/)

---

**HanseGeo Analytics**

Business Intelligence · Geospatial Analytics · Data Engineering · Power Query · DAX

Entwickelt von Mohammadali Seraji

Unabhängiges Open-Data-Projekt