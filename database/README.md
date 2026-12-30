# Datenimport und PostGIS

Die vorbereiteten Daten liegen im Repository. Das Dashboard arbeitet unabhängig von PostgreSQL. Die optionale SQL-Datenbank dient zur räumlichen Kontrolle und für eigene Abfragen.

## Neuimport

Im Projektverzeichnis mit Python 3.12 ausführen.

```powershell
py -3 -m pip install -r tools/requirements.txt
py -3 tools/import_data.py
```

Der Import lädt die bundesweiten ZIP-Dateien und das Hamburger Grenzarchiv in .cache. Bereits vorhandene Archive werden wiederverwendet. Für einen frischen Abruf einen neuen Ordner als Argument angeben. Die Felder ULAND und UJAHR begrenzen die Daten. Eine STRtree-Suche prüft die Lage jedes Punktes in den Originalpolygonen. Die ungekürzten Geometrien liegen in full.geojson, der vereinfachte Anzeigelayer in src/wwwroot/data/areas.geojson. Nach einem Neuimport Server neu starten und die HTML-Datei neu erzeugen.

## Lokale Analyse mit Docker Compose

Für einen neuen Datenbestand mit leerem Volume in PowerShell ausführen.

```powershell
py -3 database/load.py database/snapshot.sql
$env:DB_PASSWORD = [guid]::NewGuid().ToString("N")
docker compose --profile analytics up -d db
docker compose logs -f db
```

Das Passwort für die Wiederverwendung des Volumes aufbewahren. Sobald die Datenbank bereit ist, die Loganzeige mit Strg + C verlassen.

```powershell
Get-Content -Raw database/queries.sql | docker compose exec -T db psql -U analyst -d hansegeo
```

Die Initialisierung läuft nur beim ersten Start mit leerem Volume. Das Skript befüllt Tabellen innerhalb einer Transaktion und löscht keine vorhandenen Tabellen. Die erste Kontrollabfrage erwartet null abweichende Zuordnungen für die zugewiesenen Punkte. Die fünf Datensätze ohne Kennung bleiben erhalten. Die interne ID gilt nur innerhalb des aktuellen Imports.
