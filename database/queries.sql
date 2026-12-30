-- Compare the original spatial join with the original ALKIS geometries.
SELECT count(*) AS abweichende_zuordnungen
FROM hansegeo.unfaelle u JOIN hansegeo.gebiete g USING(kennung)
WHERE NOT ST_Contains(g.geom,u.geom);

-- Involvement of bicycles in Harburg, 2025
SELECT stadtteil, sum(rad) AS mit_rad, sum(anzahl) AS gesamt,
 round(sum(rad)*100.0/nullif(sum(anzahl),0),1) AS anteil
FROM hansegeo.monatswerte WHERE bezirk='Harburg' AND jahr=2025
GROUP BY stadtteil ORDER BY mit_rad DESC;

-- Example: incidents within 500 m of a point in central Hamburg.
SELECT jahr,count(*) FROM hansegeo.unfaelle
WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_Point(9.9937,53.5511),4326)::geography,500)
GROUP BY jahr ORDER BY jahr;
