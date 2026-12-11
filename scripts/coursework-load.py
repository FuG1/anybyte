"""Read-only HTTP load test of a local Anybyte instance. No external traffic."""
import urllib.request, urllib.error, concurrent.futures, time, json, statistics, platform
from pathlib import Path
base='http://localhost:5080'
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
with opener.open(base+'/api/projects?size=12') as r: count=json.load(r).get('total')
def request(i):
    route=['/api/projects?size=12','/api/projects?q=React&size=12','/api/projects?sort=price-asc&size=12'][i%3]
    start=time.perf_counter()
    try:
        op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with op.open(base+route,timeout=20) as r:r.read();status=r.status
    except urllib.error.HTTPError as e:status=e.code
    except Exception:status=0
    return {'request':i,'route':route,'status':status,'ms':round((time.perf_counter()-start)*1000,3)}
result={'date':'2026-12-11','platform':platform.platform(),'catalogRecords':count,'database':'local configured instance; not a production capacity estimate','criteria':{'p95_ms':500,'unexpectedErrorRateMax':0.01},'runs':[]}
for clients in [1,10]:
    start=time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=clients) as ex: rows=list(ex.map(request,range(100)))
    elapsed=time.perf_counter()-start
    ok=sorted(r['ms'] for r in rows if r['status']==200)
    errors=sum(r['status']!=200 for r in rows)
    result['runs'].append({'clients':clients,'requests':100,'seconds':elapsed,'requestsPerSecond':100/elapsed,'p50_ms':statistics.median(ok) if ok else None,'p95_ms':ok[max(0,__import__('math').ceil(len(ok)*.95)-1)] if ok else None,'statuses':{str(k):sum(r['status']==k for r in rows) for k in set(r['status']for r in rows)},'errorRate':errors/100,'raw':rows})
out=Path('artifacts/coursework/dec11/load.json');out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({**result,'runs':[{k:v for k,v in run.items()if k!='raw'}for run in result['runs']]},ensure_ascii=False))
