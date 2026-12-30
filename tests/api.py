"""Start the app on port 5188 before running this test suite."""
from urllib.request import urlopen
from urllib.error import HTTPError
import json,csv
def read(path):
    with urlopen('http://127.0.0.1:5188/'+path,timeout=10) as r:
        return r.read().decode('utf-8-sig')
def get(path):return json.loads(read(path))
assert get('health')['records']==28594
assert len(get('api/areas')['features'])==104
assert sum(a['count'] for a in get('api/summary')['areas'])==28594
for year,n in [(2022,7174),(2023,7332),(2024,7031),(2025,7057)]:
    s=get('api/summary?year='+str(year))
    assert s['total']==sum(s['monthly'])==n
    assert s['total']==get('api/quality')['years'][str(year)]['total']
q='?year=2025&area=02714&mode=1'
s=get('api/summary'+q)
assert s['total']==22 and s['severeOrFatal']==5
rows=list(csv.DictReader(read('api/export.csv'+q).splitlines(),delimiter=';'))
assert len(rows)==22 and all(r['Rad']=='1' and r['Stadtteil']=='Neugraben-Fischbek' for r in rows)
for invalid in ['year=2021','mode=3','month=0','day=8','hour=24','severity=0','area=unknown']:
    try: read('api/summary?'+invalid)
    except HTTPError as e: assert e.code==400
    else: raise AssertionError(invalid)
print('OK · API, Jahreswerte, Stadtteil, Beteiligung, CSV und ungültige Filter')
