"""Pack the current German dashboard into a single, self-contained HTML file."""
import re,sys
from pathlib import Path
src=Path(__file__).resolve().parents[1]/'src/wwwroot'
read=lambda f:(src/f).read_text(encoding='utf8')
html=read('index.html')
for file in re.findall(r'<link rel="stylesheet" href="([^"]+)">',html):
    css=read(file)
    html=html.replace('<link rel="stylesheet" href="'+file+'">','<style>'+css+'</style>')
snapshot=','.join(read('data/'+p) for p in ['areas.geojson','events.json','quality.json'])
html=html.replace('<script src="analysis.js">','<script>window.snapshot=['+snapshot+'];</script><script src="analysis.js">')
for file in re.findall(r'<script src="([^"]+)"></script>',html):
    html=html.replace('<script src="'+file+'"></script>','<script>\n'+read(file).replace('</script>','<\\/script>')+'\n</script>')
licenses='\n'.join(read(p.relative_to(src)) for p in (src/'vendor').glob('*LICENSE*'))
html=html.replace('</body>','<!-- '+licenses.replace('--','—')+' -->\n</body>')
Path(sys.argv[1]).write_text(html,encoding='utf8')
