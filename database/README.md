# Datenbank und räumliche Datenanalyse – HanseGeo Analytics

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql&logoColor=white)
![PostGIS](https://img.shields.io/badge/PostGIS-3.5-43853D)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![SQL](https://img.shields.io/badge/SQL-Spatial%20Analytics-4479A1)
![CRS](https://img.shields.io/badge/CRS-EPSG%3A4326-orange)

## 1. Überblick

Die Datenbankkomponente von HanseGeo Analytics stellt eine optionale Analyseumgebung für georeferenzierte Verkehrsunfalldaten im Hamburger Stadtgebiet bereit.

PostgreSQL 17 und PostGIS 3.5 ermöglichen räumliche Abfragen, statistische Auswertungen und die unabhängige Kontrolle der geografischen Zuordnung von Unfallorten zu Hamburger Stadtteilen.

Das ASP.NET-Core-Dashboard arbeitet unabhängig von der Datenbank. Die Datenbankkomponente erweitert das Projekt um eine relationale und geografische Analyseebene.

### Zielsetzung

- Reproduzierbarer Import öffentlicher Geodaten
- Relationale Modellierung von Unfall- und Gebietsdaten
- Räumliche Validierung der Stadtteilzuordnung
- Effiziente geografische Abfragen mittels GiST-Indizes
- Zeitliche und geografische Aggregation
- Containerisierte und persistente Datenbankumgebung
- Nachvollziehbare Datenqualität und Herkunft

## 2. Verzeichnisstruktur

```text
database/
├── full.geojson     # Vollständige Stadtteilgeometrien
├── load.py          # Generierung des SQL-Snapshots
├── queries.sql      # Räumliche und statistische Kontrollabfragen
├── schema.sql       # Tabellen, Indizes und SQL-Sicht
├── snapshot.sql     # Generierter SQL-Snapshot
└── README.md        # Technische Dokumentation
```

Weitere relevante Projektdateien:

| Datei | Funktion |
|---|---|
| [docker-compose.yml](../docker-compose.yml) | Containerkonfiguration |
| [tools/import_data.py](../tools/import_data.py) | Verarbeitung der Quelldaten |
| [tools/requirements.txt](../tools/requirements.txt) | Python-Abhängigkeiten |
| [events.json](../src/wwwroot/data/events.json) | Aufbereitete Unfallpunkte |
| [areas.geojson](../src/wwwroot/data/areas.geojson) | Vereinfachte Anzeigegeometrien |
| [quality.json](../src/wwwroot/data/quality.json) | Qualitätsbericht und Quelleninformationen |

Die Datei `snapshot.sql` wird lokal durch das Ladeprogramm erzeugt.

## 3. Systemarchitektur

```mermaid
flowchart TD
    A["Unfallatlas 2022–2025"] --> C["Python / Shapely"]
    B["ALKIS-Verwaltungsgrenzen"] --> C
    C --> D["STRtree / Point-in-Polygon"]
    D --> E["events.json"]
    D --> F["full.geojson"]
    D --> G["areas.geojson"]
    D --> H["quality.json"]

    E --> I["database/load.py"]
    F --> I
    J["schema.sql"] --> I

    I --> K["snapshot.sql"]
    K --> L["PostgreSQL 17 / PostGIS 3.5"]
    L --> M["Räumliche SQL-Abfragen"]
    L --> N["Monatliche Aggregationen"]

    E --> O["ASP.NET Core Dashboard"]
    G --> O
    H --> O
```

Die Architektur trennt Datenaufbereitung, Datenbankanalyse und Visualisierung voneinander. Dadurch bleibt das Dashboard auch ohne laufenden Datenbankcontainer funktionsfähig.

## 4. Technische Konfiguration

| Parameter | Konfiguration |
|---|---|
| PostgreSQL | Version 17 |
| PostGIS | Version 3.5 |
| Container-Image | `postgis/postgis:17-3.5` |
| Datenbank | `hansegeo` |
| SQL-Schema | `hansegeo` |
| Datenbankbenutzer | `analyst` |
| Compose-Service | `db` |
| Compose-Profil | `analytics` |
| Persistentes Volume | `pgdata` |
| Koordinatenreferenzsystem | EPSG:4326 |
| Räumlicher Indextyp | GiST |
| Importblockgröße | 500 Unfalldatensätze |

Für den Datenbankdienst ist kein Host-Port veröffentlicht. Der Zugriff erfolgt standardmäßig innerhalb der Docker-Umgebung, beispielsweise über `docker compose exec`.

## 5. Datenquellen und Datenqualität

Die Analyse basiert auf öffentlichen Verkehrsunfalldaten und Hamburger Verwaltungsgrenzen.

- Unfallatlas der Statistischen Ämter des Bundes und der Länder
- ALKIS-Verwaltungsgrenzen der Freien und Hansestadt Hamburg
- Einheitlicher Gebietsstand: Mai 2026

### Aktueller Datenbestand

| Jahr | Unfallorte | Mit Radbeteiligung | Schwer oder tödlich | Ohne Zuordnung |
|---|---:|---:|---:|---:|
| 2022 | 7.174 | 2.883 | 747 | 2 |
| 2023 | 7.332 | 2.966 | 642 | 1 |
| 2024 | 7.031 | 2.854 | 633 | 0 |
| 2025 | 7.057 | 2.867 | 590 | 2 |
| **Gesamt** | **28.594** | **11.570** | **2.612** | **5** |

Der Datenbestand umfasst 104 Stadtteile in sieben Hamburger Bezirken.

Die fünf Unfallpunkte ohne eindeutige geografische Zuordnung bleiben erhalten und werden bei der Datenbankübernahme mit einer NULL-Gebietskennung gespeichert.

## 6. Reproduzierbarer Datenimport

### Voraussetzungen

- Python 3.12
- pip
- Internetverbindung für den erstmaligen Download
- Docker und Docker Compose V2 für die optionale Datenbank

Alle folgenden Befehle werden im Hauptverzeichnis des Repositorys ausgeführt.

### Python-Umgebung vorbereiten

```powershell
py -3.12 -m venv .venv

.\.venv\Scripts\python.exe -m pip install -r tools/requirements.txt
```

### Datenimport ausführen

```powershell
.\.venv\Scripts\python.exe tools/import_data.py
```

Das Importprogramm verarbeitet die Quelldaten für die Jahre 2022 bis 2025.

Die Verarbeitung umfasst:

1. Download und lokale Zwischenspeicherung der ZIP-Archive.
2. Erfassung der Archiv-URLs und SHA-256-Prüfsummen.
3. Auswahl der Hamburger Unfalldaten.
4. Überprüfung der Jahresangaben und eindeutigen Quellkennungen.
5. Validierung der Zeitangaben, Unfallkategorien und Beteiligungsmerkmale.
6. Räumliche Zuordnung anhand vollständiger Stadtteilgeometrien.
7. Erzeugung der aufbereiteten JSON- und GeoJSON-Dateien.

### Cache-Verwaltung

Standardmäßig werden die heruntergeladenen Archive unter `.cache/` gespeichert.

Bereits vorhandene Archive werden wiederverwendet.

Für einen erneuten Download kann ein alternatives Cache-Verzeichnis angegeben werden:

```powershell
.\.venv\Scripts\python.exe tools/import_data.py .cache-refresh
```

### Generierte Dateien

| Datei | Inhalt |
|---|---|
| `database/full.geojson` | Vollständige Gebietsgeometrien |
| `src/wwwroot/data/areas.geojson` | Vereinfachte Kartengeometrien |
| `src/wwwroot/data/events.json` | Aufbereitete Unfalldaten |
| `src/wwwroot/data/quality.json` | Qualitätskennzahlen und Quelleninformationen |

Nach einem Neuimport muss der Anwendungsserver neu gestartet werden. Eine vorhandene Offline-HTML-Datei muss ebenfalls neu erzeugt werden.

```powershell
py -3.12 tools/offline.py HanseGeo.html
```

## 7. Räumliche Datenverarbeitung

Für die geografische Zuordnung verwendet das Importprogramm einen STRtree aus der Python-Bibliothek Shapely.

Die Zuordnung erfolgt nach dem Point-in-Polygon-Prinzip. Ein Unfallpunkt erhält nur dann eine Stadtteilkennung, wenn er eindeutig innerhalb eines Gebietspolygons liegt.

Punkte ohne eindeutige Zuordnung bleiben Bestandteil des Gesamtdatenbestands.

### Analyse- und Anzeigegeometrien

Die vollständigen Geometrien werden für räumliche Berechnungen verwendet. Für die Webkarte werden separate, vereinfachte Geometrien erzeugt.

Dadurch werden die Datenmenge und der Darstellungsaufwand reduziert, ohne die ursprüngliche räumliche Zuordnung durch die Kartenvereinfachung zu verändern.

### Koordinatenreferenzsystem

Alle Datenbankgeometrien verwenden WGS 84 beziehungsweise EPSG:4326.

- X-Koordinate: geografische Länge
- Y-Koordinate: geografische Breite
- Unfallorte: Point
- Stadtteilgrenzen: MultiPolygon

## 8. Relationales Datenmodell

Das Datenbankschema wird in `schema.sql` definiert.

```mermaid
erDiagram
    GEBIETE o|--o{ UNFAELLE : "raeumliche Zuordnung"

    GEBIETE {
        text kennung PK
        text bezirk
        text stadtteil
        geometry geom "MultiPolygon, EPSG:4326"
    }

    UNFAELLE {
        int id PK
        int jahr
        int monat
        int wochentag
        int stunde
        int kategorie
        int licht
        int beteiligung
        text kennung FK
        geometry geom "Point, EPSG:4326"
    }
```

### Tabelle `hansegeo.gebiete`

Enthält die Verwaltungsgebiete mit vollständigen Stadtteilgeometrien.

| Spalte | Datentyp | Beschreibung |
|---|---|---|
| `kennung` | TEXT | Eindeutiger Stadtteilschlüssel, Primärschlüssel |
| `bezirk` | TEXT | Name des Bezirks |
| `stadtteil` | TEXT | Name des Stadtteils |
| `geom` | Geometry | MultiPolygon, EPSG:4326 |

Die Gültigkeit der Gebietsgeometrien wird über `ST_IsValid()` abgesichert.

### Tabelle `hansegeo.unfaelle`

Enthält die georeferenzierten Unfallereignisse.

| Spalte | Datentyp | Beschreibung |
|---|---|---|
| `id` | INTEGER | Importinterner Primärschlüssel |
| `jahr` | INTEGER | Unfalljahr |
| `monat` | INTEGER | Monat, 1–12 |
| `wochentag` | INTEGER | Wochentag, 1–7 |
| `stunde` | INTEGER | Stunde, 0–23 |
| `kategorie` | INTEGER | Unfallschwere, 1–3 |
| `licht` | INTEGER | Lichtverhältnisse |
| `beteiligung` | INTEGER | Bitmaske der Verkehrsbeteiligung |
| `kennung` | TEXT | Optionaler Fremdschlüssel zum Stadtteil |
| `geom` | Geometry | Point, EPSG:4326 |

Die interne ID wird beim Erzeugen des SQL-Snapshots vergeben. Sie ist nicht als dauerhaft stabiler Identifikator über mehrere Datenimporte hinweg vorgesehen.

## 9. Kodierung der Unfallmerkmale

### Unfallkategorie

| Wert | Bedeutung |
|---:|---|
| 1 | Unfall mit Getöteten |
| 2 | Unfall mit Schwerverletzten |
| 3 | Unfall mit Leichtverletzten |

### Lichtverhältnisse

| Wert | Bedeutung |
|---:|---|
| 0 | Tageslicht |
| 1 | Dämmerung |
| 2 | Dunkelheit |

### Verkehrsbeteiligung

Die Verkehrsbeteiligung wird als Bitmaske gespeichert. Dadurch können mehrere Beteiligungsarten innerhalb eines Unfallereignisses abgebildet werden.

| Verkehrsbeteiligung | Bitwert |
|---|---:|
| Fahrrad | 1 |
| Pkw | 2 |
| Fußgänger | 4 |
| Kraftrad | 8 |
| Güterkraftfahrzeug | 16 |
| Sonstige | 32 |

Beispiel: Der Wert `3` entspricht der Kombination aus Fahrrad und Pkw.

Eine Abfrage aller Unfälle mit Radbeteiligung:

```sql
SELECT COUNT(*) AS mit_rad
FROM hansegeo.unfaelle
WHERE (beteiligung & 1) > 0;
```

Da ein Unfall mehrere Beteiligungsarten besitzen kann, dürfen die einzelnen Beteiligungszahlen nicht ohne Weiteres zu einer Gesamtunfallzahl addiert werden.

## 10. Indizierung und Abfrageoptimierung

Das Datenbankschema enthält drei Indizes:

| Index | Typ | Spalten |
|---|---|---|
| `idx_gebiet` | GiST | `gebiete.geom` |
| `idx_unfall` | GiST | `unfaelle.geom` |
| `idx_zeit` | B-Tree | `jahr`, `kennung`, `monat` |

Die GiST-Indizes unterstützen räumliche Abfragen. Der zusammengesetzte B-Tree-Index unterstützt zeitliche und gebietsbezogene Filter.

```mermaid
flowchart LR
    A["SQL-Abfrage"] --> B["PostgreSQL Query Planner"]
    B --> C["GiST Index"]
    B --> D["B-Tree Index"]
    C --> E["Räumliche Kandidaten"]
    D --> F["Zeitliche Filter"]
    E --> G["Abfrageergebnis"]
    F --> G
```

Die tatsächliche Indexnutzung hängt von der jeweiligen Abfrage und dem PostgreSQL-Ausführungsplan ab.

## 11. SQL-Sicht für statistische Analysen

Die Sicht `hansegeo.monatswerte` stellt monatlich aggregierte Unfallkennzahlen bereit.

Die Gruppierung erfolgt nach:

- Jahr
- Monat
- Bezirk
- Stadtteil

Berechnete Kennzahlen:

| Kennzahl | Beschreibung |
|---|---|
| `anzahl` | Gesamtzahl der Unfälle |
| `schwer_oder_toedlich` | Unfälle der Kategorien 1 und 2 |
| `rad` | Unfälle mit Radbeteiligung |

Die Sicht verwendet einen LEFT JOIN zwischen Unfall- und Gebietsdaten. Dadurch bleiben auch Unfallpunkte ohne Gebietszuordnung in der Aggregation enthalten.

```sql
SELECT *
FROM hansegeo.monatswerte
WHERE jahr = 2025
ORDER BY monat, bezirk, stadtteil;
```

Die Sicht ist eine reguläre SQL-View und keine materialisierte Sicht.

## 12. SQL-Snapshot erzeugen

Das Ladeprogramm `database/load.py` erstellt einen SQL-Snapshot aus den vorbereiteten lokalen Daten.

```powershell
py -3.12 database/load.py database/snapshot.sql
```

Das Programm verwendet:

- `database/schema.sql`
- `database/full.geojson`
- `src/wwwroot/data/events.json`

Die Gebietsdaten werden zuerst eingefügt. Anschließend werden die Unfallereignisse in Blöcken von jeweils bis zu 500 Datensätzen übernommen.

Die SQL-Anweisungen werden innerhalb einer Transaktion zusammengefasst.

```mermaid
flowchart TD
    A["BEGIN"] --> B["PostGIS und Schema"]
    B --> C["Tabellen und Indizes"]
    C --> D["Gebietsdaten einfügen"]
    D --> E["Unfalldaten blockweise einfügen"]
    E --> F["COMMIT"]
```

Das Ladeprogramm ist für einen neuen beziehungsweise leeren Datenbestand vorgesehen. Es führt keine automatische Aktualisierung bereits vorhandener Datensätze durch.

## 13. PostgreSQL und PostGIS starten

### Docker überprüfen

```powershell
docker --version
docker compose version
```

### Datenbankpasswort erzeugen

```powershell
$env:DB_PASSWORD = [guid]::NewGuid().ToString("N")
```

Das erzeugte Passwort muss für die spätere Wiederverwendung des bestehenden Datenbank-Volumes sicher aufbewahrt werden.

### Datenbankcontainer starten

```powershell
docker compose --profile analytics up -d db
```

### Containerstatus überprüfen

```powershell
docker compose --profile analytics ps
```

### Initialisierungsprotokolle anzeigen

```powershell
docker compose logs -f db
```

Die Loganzeige kann nach erfolgreicher Initialisierung mit `Strg + C` beendet werden.

Der Container läuft weiterhin im Hintergrund.

### Verfügbarkeit prüfen

```powershell
docker compose exec db pg_isready -U analyst -d hansegeo
```

## 14. Datenbankzugriff

Eine interaktive PostgreSQL-Konsole öffnen:

```powershell
docker compose exec db psql -U analyst -d hansegeo
```

### PostgreSQL-Version

```sql
SELECT version();
```

### PostGIS-Version

```sql
SELECT PostGIS_Full_Version();
```

### Tabellen und Sichten

```sql
\dt hansegeo.*
\dv hansegeo.*
\di hansegeo.*
```

### Tabellenstruktur

```sql
\d hansegeo.gebiete
\d hansegeo.unfaelle
```

### PostgreSQL-Konsole verlassen

```sql
\q
```

## 15. Vorbereitete räumliche Kontrollabfragen

Die Datei `database/queries.sql` enthält drei vorbereitete Analyseabfragen.

```powershell
Get-Content -Raw database/queries.sql |
    docker compose exec -T db psql -U analyst -d hansegeo
```

### 15.1 Räumliche Validierung

```sql
SELECT COUNT(*) AS abweichende_zuordnungen
FROM hansegeo.unfaelle u
JOIN hansegeo.gebiete g USING (kennung)
WHERE NOT ST_Contains(g.geom, u.geom);
```

Die Abfrage kontrolliert, ob die zugewiesenen Unfallpunkte innerhalb ihrer jeweiligen Stadtteilgeometrie liegen.

Erwartetes Ergebnis für den vorbereiteten Datenbestand: `0`.

Datensätze ohne Gebietskennung werden durch den INNER JOIN nicht berücksichtigt.

### 15.2 Radbeteiligung im Bezirk Harburg

```sql
SELECT
    stadtteil,
    SUM(rad) AS mit_rad,
    SUM(anzahl) AS gesamt,
    ROUND(
        SUM(rad) * 100.0 /
        NULLIF(SUM(anzahl), 0), 1
    ) AS anteil
FROM hansegeo.monatswerte
WHERE bezirk = 'Harburg'
  AND jahr = 2025
GROUP BY stadtteil
ORDER BY mit_rad DESC;
```

Diese Abfrage vergleicht die absolute Zahl der Unfälle mit Radbeteiligung und deren prozentualen Anteil.

### 15.3 Umkreisanalyse

```sql
SELECT jahr, COUNT(*)
FROM hansegeo.unfaelle
WHERE ST_DWithin(
    geom::geography,
    ST_SetSRID(
        ST_Point(9.9937, 53.5511), 4326
    )::geography,
    500
)
GROUP BY jahr
ORDER BY jahr;
```

Die Abfrage ermittelt Unfallereignisse innerhalb eines Radius von 500 Metern um einen Referenzpunkt im Hamburger Zentrum.

Durch die Umwandlung in den Datentyp `geography` wird der Suchradius in Metern angegeben.

## 16. Zusätzliche Analysebeispiele

Die folgenden Abfragen erweitern die bereits vorhandenen Kontrollabfragen und können direkt in PostgreSQL ausgeführt werden.

### Unfallzahlen nach Jahr

```sql
SELECT jahr, COUNT(*) AS unfaelle
FROM hansegeo.unfaelle
GROUP BY jahr
ORDER BY jahr;
```

### Unfallzahlen nach Uhrzeit

```sql
SELECT stunde, COUNT(*) AS unfaelle
FROM hansegeo.unfaelle
GROUP BY stunde
ORDER BY stunde;
```

### Unfälle ohne Stadtteilzuordnung

```sql
SELECT id, jahr, ST_AsText(geom)
FROM hansegeo.unfaelle
WHERE kennung IS NULL
ORDER BY jahr, id;
```

### Schwere und tödliche Unfälle nach Bezirk

```sql
SELECT
    g.bezirk,
    COUNT(*) AS schwere_unfaelle
FROM hansegeo.unfaelle u
JOIN hansegeo.gebiete g USING (kennung)
WHERE u.kategorie IN (1, 2)
GROUP BY g.bezirk
ORDER BY schwere_unfaelle DESC;
```

### Datenbankgröße

```sql
SELECT pg_size_pretty(
    pg_database_size('hansegeo')
) AS datenbankgroesse;
```

### Ausführungsplan untersuchen

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM hansegeo.unfaelle
WHERE jahr = 2025
  AND monat = 6;
```

Mit `EXPLAIN ANALYZE` können Ausführungszeit, Scan-Verfahren und tatsächliche Indexnutzung untersucht werden.

## 17. Datenvalidierung

| Kontrollmerkmal | Erwarteter Wert |
|---|---:|
| Anzahl der Gebiete | 104 |
| Anzahl der Bezirke | 7 |
| Anzahl der Unfallpunkte | 28.594 |
| Unfallpunkte ohne Gebietskennung | 5 |
| Abweichende räumliche Zuordnungen | 0 |

### Anzahl der Gebiete und Bezirke

```sql
SELECT
    COUNT(*) AS stadtteile,
    COUNT(DISTINCT bezirk) AS bezirke
FROM hansegeo.gebiete;
```

### Anzahl der Unfallpunkte

```sql
SELECT
    COUNT(*) AS gesamt,
    COUNT(*) FILTER (
        WHERE kennung IS NULL
    ) AS ohne_zuordnung
FROM hansegeo.unfaelle;
```

### Geometriegültigkeit

```sql
SELECT COUNT(*) AS ungueltige_geometrien
FROM hansegeo.gebiete
WHERE NOT ST_IsValid(geom);
```

Die erwarteten Werte beziehen sich auf den aktuell im Repository bereitgestellten Datenbestand. Nach einem Neuimport müssen die Ergebnisse erneut überprüft werden.

## 18. Persistenz und Container-Lebenszyklus

Die PostgreSQL-Daten werden im Docker-Volume `pgdata` gespeichert.

Der SQL-Snapshot wird bei der erstmaligen Initialisierung eines leeren Datenverzeichnisses eingebunden.

### Datenbank stoppen

```powershell
docker compose --profile analytics stop db
```

### Datenbank erneut starten

Nach Bereitstellung des ursprünglich verwendeten Passworts:

```powershell
docker compose --profile analytics up -d db
```

### Datenbank vollständig neu initialisieren

**Warnung:** Der folgende Befehl entfernt die von diesem Compose-Projekt verwalteten, nicht externen Volumes und die darin gespeicherten Daten.

Vorher ein Backup erstellen.

```powershell
docker compose --profile analytics down -v
```

Anschließend:

```powershell
py -3.12 database/load.py database/snapshot.sql

docker compose --profile analytics up -d db
```

Das bloße Ersetzen der Datei `snapshot.sql` aktualisiert keine bereits initialisierte Datenbank.

## 19. Backup und Wiederherstellung

Die folgenden Befehle sind ergänzende administrative Beispiele für den lokalen Datenbankbetrieb.

### Backup erstellen

```powershell
docker compose exec -T db pg_dump `
    -U analyst `
    -d hansegeo `
    -Fc `
    -f /tmp/hansegeo.dump

docker compose cp db:/tmp/hansegeo.dump ./hansegeo.dump
```

### Backup wiederherstellen

Für eine Wiederherstellung kann eine separate, leere Zieldatenbank verwendet werden.

```powershell
docker compose exec db createdb -U analyst hansegeo_restore

docker compose cp ./hansegeo.dump db:/tmp/hansegeo.dump

docker compose exec -T db pg_restore `
    -U analyst `
    -d hansegeo_restore `
    --exit-on-error `
    /tmp/hansegeo.dump
```

Die Wiederherstellung setzt ausreichende Datenbankberechtigungen voraus.

Die ursprüngliche Datenbank bleibt bei Verwendung der separaten Zieldatenbank unverändert.

## 20. Sicherheit und Betriebsgrenzen

Die Datenbankumgebung ist für lokale Entwicklungs- und Analysezwecke vorgesehen.

Sicherheitsrelevante Eigenschaften:

- Keine Veröffentlichung des PostgreSQL-Ports auf dem Host durch die vorhandene Compose-Konfiguration.
- Übergabe des Datenbankpassworts über die Umgebungsvariable `DB_PASSWORD`.
- Schreibgeschützte Einbindung des SQL-Snapshots.
- Persistente Datenhaltung in einem Docker-Volume.
- Primärschlüssel, Fremdschlüssel und ausgewählte CHECK-Constraints.

Der Benutzer `analyst` wird über `POSTGRES_USER` als initialer PostgreSQL-Superuser eingerichtet. Trotz seiner Bezeichnung handelt es sich nicht um einen eingeschränkten Read-only-Benutzer.

Für einen produktiven Einsatz wären zusätzliche Maßnahmen erforderlich:

- Rollen- und Berechtigungskonzept nach dem Least-Privilege-Prinzip
- Sichere Verwaltung von Zugangsdaten
- Netzwerksegmentierung und Zugriffsbeschränkungen
- Verschlüsselte externe Datenbankverbindungen
- Backup- und Wiederherstellungskonzept
- Monitoring und regelmäßige Sicherheitsupdates

## 21. Fehlerbehebung

| Problem | Mögliche Ursache | Lösung |
|---|---|---|
| Python nicht gefunden | Python 3.12 fehlt | Python Launcher überprüfen |
| Shapely-Importfehler | Abhängigkeiten fehlen | `requirements.txt` installieren |
| Downloadfehler | Netzwerk- oder Quellenproblem | Verbindung und Cache überprüfen |
| Docker nicht erreichbar | Docker Engine läuft nicht | Docker starten |
| Initialisierung schlägt fehl | Passwort oder Snapshot fehlt | Konfiguration und Logs prüfen |
| Passwortfehler | Abweichendes Passwort | Ursprüngliches Passwort verwenden |
| Datenbestand bleibt unverändert | Volume bereits initialisiert | Backup und gezielte Neuinitialisierung |
| Duplicate-Key-Fehler | Snapshot erneut eingespielt | Leere Zieldatenbank verwenden |
| Räumliche Abweichungen | Geometrie- oder Zuordnungsproblem | Originalgeometrien und Import prüfen |

Hilfreiche Diagnosebefehle:

```powershell
docker compose --profile analytics ps
docker compose logs --tail 100 db
docker compose exec db pg_isready -U analyst -d hansegeo
docker volume ls
```

## 22. Fachliche Einschränkungen

Die Analyse basiert auf den veröffentlichten, georeferenzierten Daten des Unfallatlas.

Absolute Unfallzahlen sind nicht unmittelbar mit dem individuellen Unfallrisiko gleichzusetzen. Für eine belastbare Risikobewertung wären zusätzliche Bezugsgrößen wie Verkehrsaufkommen, Straßenlänge oder Verkehrsteilnehmerzahlen erforderlich.

Die Datenbank verwendet vollständige Gebietsgeometrien, während das Dashboard vereinfachte Kartengrenzen darstellt. Dadurch können bei starker Vergrößerung optische Abweichungen entstehen.

Die räumliche Datenbank dient der explorativen Analyse und technischen Validierung. Sie ersetzt keine amtliche Unfallstatistik.

## 23. Weiterführende Dokumentation

- [Projektübersicht](../README.md)
- [Datenbankschema](schema.sql)
- [SQL-Kontrollabfragen](queries.sql)
- [SQL-Snapshot-Generator](load.py)
- [Datenimport](../tools/import_data.py)
- [Docker-Konfiguration](../docker-compose.yml)
- [Power-BI-Integration](../powerbi/)

## 24. Quellen und Lizenz

- [Unfallatlas – Statistische Ämter des Bundes und der Länder](https://unfallatlas.statistikportal.de/)
- [Transparenzportal Hamburg](https://transparenz.hamburg.de/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/17/)
- [PostGIS Documentation](https://postgis.net/docs/)
- [Shapely Documentation](https://shapely.readthedocs.io/)
- [Docker Documentation](https://docs.docker.com/)
- [Datenlizenz Deutschland – Namensnennung 2.0](https://www.govdata.de/dl-de/by-2-0)

Die Herkunft der Quelldaten und die vorgenommenen Änderungen sind bei der Weitergabe entsprechend den geltenden Datenlizenzen anzugeben.

---

**HanseGeo Analytics**

Geospatial Analytics · Data Engineering · PostgreSQL · PostGIS · Docker

Entwickelt von Mohammadali Seraji

Unabhängiges Open-Data-Projekt