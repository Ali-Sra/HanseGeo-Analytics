"""Rebuild the four-year snapshot from the original public ZIP archives."""
from pathlib import Path
import csv,io,json,zipfile,sys,urllib.request,collections,hashlib
import shapely as sh
from shapely.geometry import shape
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'src/wwwroot/data'
CACHE=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'.cache'
CACHE.mkdir(exist_ok=True,parents=True)
base='https://www.opengeodata.nrw.de/produkte/transport_verkehr/unfallatlas/'
sources={}
def archive(name,url):
    p=CACHE/name
    if not p.exists():
        tmp=p.with_suffix('.part')
        urllib.request.urlretrieve(url,tmp)
        if not zipfile.is_zipfile(tmp): raise ValueError(url)
        tmp.replace(p)
    sources[name]=dict(url=url,sha256=hashlib.sha256(p.read_bytes()).hexdigest())
    return zipfile.ZipFile(p)

def write(name,obj):
    (OUT/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf8')

def main():
    z=archive('hh.zip','https://archiv.transparenz.hamburg.de/hmbtgarchive/HMDK/verwaltungsgrenzen_json_255585_snap_14.zip')
    areas=json.loads(z.read('app_stadtteile_EPSG_4326.json'))['features']
    shapes=[];features=[]
    for f in areas:
        p=f['properties']
        geom=shape(f['geometry'])
        if not geom.is_valid:geom=sh.make_valid(geom)
        shapes.append(geom)
        features.append(dict(type='Feature',properties=dict(id=p['stadtteil_schluessel'],name=p['stadtteil_name'],district=p['bezirk_name'])))
    assert len(set(f['properties']['id'] for f in features))==len(shapes)==104
    full=dict(type='FeatureCollection',features=[dict(f,geometry=json.loads(sh.to_geojson(g))) for f,g in zip(features,shapes)])
    (ROOT/'database/full.geojson').write_text(json.dumps(full,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    tree=sh.STRtree(shapes)
    # Simplify shared borders only for the display layer, after building the full spatial index.
    simple=sh.coverage_simplify(shapes,0.00018) if sh.coverage_is_valid(shapes) else sh.simplify(shapes,0.00008)
    for f,g in zip(features,simple):
        f['geometry']=json.loads(sh.to_geojson(sh.set_precision(g,0.000001)))
    events=[];report={};seen=set()
    for year in range(2022,2026):
        z=archive(f'{year}.zip',base+f'Unfallorte{year}_EPSG25832_CSV.zip')
        path,=[n for n in z.namelist() if n.lower().endswith('.csv')]
        stream=io.TextIOWrapper(z.open(path),encoding='utf-8-sig',newline='')
        rows=csv.reader(stream,delimiter=';')
        names=next(rows);land=names.index('ULAND')
        count=collections.Counter()
        for row in rows:
            if not row or row[land].lstrip('0')!='2':continue
            r=dict(zip(names,row))
            assert int(r['UJAHR'])==year
            id_=(year,r['UIDENTSTLAE'])
            if id_ in seen: raise ValueError('Duplicate ID')
            seen.add(id_)
            x,y=[float(r[col].replace(',','.')) for col in ['XGCSWGS84','YGCSWGS84']]
            point=sh.Point(x,y)
            matches=tree.query(point,predicate='within')
            key=features[matches[0]]['properties']['id'] if len(matches)==1 else ''
            m,d,h,k,l=map(int,[r[c] for c in ['UMONAT','UWOCHENTAG','USTUNDE','UKATEGORIE','ULICHTVERH']])
            assert 1<=m<=12 and 1<=d<=7 and 0<=h<=23 and k in (1,2,3) and l in (0,1,2)
            flags=[int(r[c]) for c in ['IstRad','IstPKW','IstFuss','IstKrad','IstGkfz','IstSonstige']]
            assert set(flags)<={0,1}
            mask=sum(v<<i for i,v in enumerate(flags))
            events.append(dict(y=year,m=m,d=d,h=h,k=k,l=l,b=mask,s=key,x=round(x,7),a=round(y,7)))
            count['total']+=1
            if not key: count['unassigned']+=1
            count['bike']+=flags[0];count['fatal']+=int(k==1);count['severe']+=int(k==2)
        report[year]=dict(count)
        print(year,report[year],flush=True)
    OUT.mkdir(exist_ok=True,parents=True)
    write('areas.geojson',dict(type='FeatureCollection',features=features))
    write('events.json',events)
    write('quality.json',dict(sources=sources,years=report))
if __name__=='__main__': main()
