"""Generate SQL for an empty database from the dashboard's trusted local JSON snapshot."""
import json,sys
from pathlib import Path
here=Path(__file__).resolve().parent
data=here.parent/'src/wwwroot/data'
def sqlstr(s):return "'"+s.replace("'","''")+"'"
def output():
    yield "BEGIN;"
    yield (here/'schema.sql').read_text(encoding='utf-8')
    areas=json.loads((here/'full.geojson').read_text(encoding='utf-8'))['features']
    for f in areas:
        p=f['properties']
        yield 'INSERT INTO hansegeo.gebiete VALUES ('+','.join(sqlstr(p[k]) for k in ('id','district','name'))+', ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON('+sqlstr(json.dumps(f['geometry']))+'),4326)));'
    rows=json.loads((data/'events.json').read_text(encoding='utf-8'))
    for i in range(0,len(rows),500):
        block=[]
        for j,r in enumerate(rows[i:i+500],i+1):
            values=','.join(str(int(r[k])) for k in 'ymdhklb')
            key=sqlstr(r['s']) if r['s'] else 'NULL'
            block.append(f"({j},{values},{key},ST_SetSRID(ST_Point({float(r['x'])},{float(r['a'])}),4326))")
        yield 'INSERT INTO hansegeo.unfaelle VALUES '+',\n'.join(block)+';'
    yield 'COMMIT;'
if __name__=='__main__':
    Path(sys.argv[1]).write_text('\n'.join(output()),encoding='utf-8')
