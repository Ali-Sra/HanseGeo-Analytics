CREATE EXTENSION IF NOT EXISTS postgis;
CREATE SCHEMA IF NOT EXISTS hansegeo;
CREATE TABLE IF NOT EXISTS hansegeo.gebiete (
    kennung text PRIMARY KEY, bezirk text NOT NULL, stadtteil text NOT NULL,
    geom geometry(MultiPolygon,4326) NOT NULL CHECK (ST_IsValid(geom))
);
CREATE TABLE IF NOT EXISTS hansegeo.unfaelle (
    id int PRIMARY KEY, jahr int NOT NULL, monat int NOT NULL CHECK (monat BETWEEN 1 AND 12),
    wochentag int NOT NULL CHECK (wochentag BETWEEN 1 AND 7),
    stunde int NOT NULL CHECK (stunde BETWEEN 0 AND 23),
    kategorie int NOT NULL CHECK (kategorie BETWEEN 1 AND 3),
    licht int NOT NULL, beteiligung int NOT NULL,
    kennung text REFERENCES hansegeo.gebiete, geom geometry(Point,4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gebiet ON hansegeo.gebiete USING gist(geom);
CREATE INDEX IF NOT EXISTS idx_unfall ON hansegeo.unfaelle USING gist(geom);
CREATE INDEX IF NOT EXISTS idx_zeit ON hansegeo.unfaelle(jahr,kennung,monat);
CREATE OR REPLACE VIEW hansegeo.monatswerte AS
SELECT jahr,monat,bezirk,stadtteil,count(*) AS anzahl,
 count(*) FILTER(WHERE kategorie<=2) AS schwer_oder_toedlich,
 count(*) FILTER(WHERE (beteiligung & 1)>0) AS rad
FROM hansegeo.unfaelle LEFT JOIN hansegeo.gebiete USING(kennung)
GROUP BY jahr,monat,bezirk,stadtteil;
