"""Bounded local HTTP load test. Uses only the disposable PostgreSQL fixture on 5094."""
import http.client,json,time,threading,concurrent.futures,statistics,math,platform,os
from pathlib import Path
import ctypes
from ctypes import wintypes
class Memory(ctypes.Structure):
 _fields_=[('cb',wintypes.DWORD),('PageFaultCount',wintypes.DWORD)]+[(n,ctypes.c_size_t) for n in ['PeakWorkingSetSize','WorkingSetSize','QuotaPeakPagedPoolUsage','QuotaPagedPoolUsage','QuotaPeakNonPagedPoolUsage','QuotaNonPagedPoolUsage','PagefileUsage','PeakPagefileUsage','PrivateUsage']]
class Ram(ctypes.Structure):
 _fields_=[('length',wintypes.DWORD),('load',wintypes.DWORD)]+[(n,ctypes.c_ulonglong) for n in ['total','avail','totalPage','availPage','totalVirtual','availVirtual','extended']]
root=Path('artifacts/coursework/extended');fixture=json.loads((root/'load-host/fixture.json').read_text())
raw=open(root/'load-requests.jsonl','w',encoding='utf-8');lock=threading.Lock();stop=threading.Event();resources=[]
ctypes.windll.kernel32.OpenProcess.restype=wintypes.HANDLE
handle=ctypes.windll.kernel32.OpenProcess(0x410,False,fixture['processId'])
ram=Ram();ram.length=ctypes.sizeof(ram);ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(ram))
def monitor():
 while not stop.wait(2):
  mem=Memory();mem.cb=ctypes.sizeof(mem);times=[wintypes.FILETIME() for _ in range(4)]
  if ctypes.windll.psapi.GetProcessMemoryInfo(handle,ctypes.byref(mem),mem.cb):
   ctypes.windll.kernel32.GetProcessTimes(handle,*[ctypes.byref(t) for t in times])
   cpu=sum((t.dwHighDateTime<<32)+t.dwLowDateTime for t in times[2:])/1e7
   resources.append({'time':time.time(),'rss':mem.WorkingSetSize,'privateBytes':mem.PrivateUsage,'cpuSeconds':cpu})
threading.Thread(target=monitor,daemon=True).start()
def connection(ip):return http.client.HTTPConnection('127.0.0.1',5094,timeout=10,source_address=(ip,0))
def route(i):
 if i%10<4:return '/api/projects?size=12&page='+str(1+i%50)
 if i%10<6:return '/api/projects?q=React&size=12'
 if i%10<8:return '/api/projects?sort=price-asc&min=30000&max=60000&size=12'
 if i%10==8:return '/api/projects/'+fixture['ids'][i%100]
 return '/api/session'
def request(c,path):
 start=time.perf_counter();status=0;valid=False
 try:
  c.request('GET',path);r=c.getresponse();data=r.read();status=r.status
  if status==200:
   body=json.loads(data);valid=isinstance(body,dict) and (('items' in body and 'total' in body) if '?' in path else ('csrf' in body if path=='/api/session' else 'id' in body))
 except Exception:c.close()
 return status,valid,(time.perf_counter()-start)*1000
phases=[('warmup',5,30),('baseline',1,30),('normal',10,60),('peak',25,60),('stress',50,60),('soak',10,600),('recovery',10,30)]
result={'date':'2026-12-11','fixture':{k:v for k,v in fixture.items() if k not in ['database','ids','processId']},'host':{'os':platform.system(),'logicalCpu':os.cpu_count(),'ramBytes':ram.total},'criteria':{'normalP95Ms':500,'unexpectedErrorRateMax':0.01,'soakMinutes':10,'ratePerClient':3,'description':'p95 end-to-end including scheduling delay; 429 reported separately; stress is diagnostic'},'phases':[]}
(root/'load-plan.json').write_text(json.dumps({**result,'plannedPhases':phases},indent=2))
def runphase(name,clients,duration,index):
 start=time.perf_counter();end=start+duration;rows=[]
 def worker(n):
  c=connection(f'127.0.{index+1}.{n+2}');seq=0;local=[]
  while True:
   due=start+seq/3
   if due>=end:break
   time.sleep(max(0,due-time.perf_counter()));lag=max(0,(time.perf_counter()-due)*1000)
   if lag>1000:local.append({'phase':name,'client':n,'seq':seq,'status':0,'valid':False,'ms':0,'lagMs':lag,'dropped':True});seq+=1;continue
   path=route(seq+n);status,valid,ms=request(c,path)
   local.append({'phase':name,'client':n,'seq':seq,'route':path,'status':status,'valid':valid,'ms':round(ms,3),'lagMs':round(lag,3),'dropped':False});seq+=1
  c.close();return local
 with concurrent.futures.ThreadPoolExecutor(max_workers=clients) as ex:
  for local in ex.map(worker,range(clients)):rows.extend(local)
 for r in rows:raw.write(json.dumps(r)+'\n')
 raw.flush();elapsed=time.perf_counter()-start
 lat=sorted(r['ms']+r['lagMs'] for r in rows if r['status']==200)
 def pct(q):return round(lat[max(0,math.ceil(len(lat)*q)-1)],2) if lat else None
 unexpected=sum(r['status']!=429 and (r['status']!=200 or not r['valid']) for r in rows)
 summary={'phase':name,'clients':clients,'durationSeconds':duration,'elapsedSeconds':elapsed,'plannedRps':clients*3,'requests':len(rows),'achievedRps':sum(not r['dropped'] for r in rows)/elapsed,'p50Ms':pct(.5),'p95Ms':pct(.95),'p99Ms':pct(.99),'unexpectedErrors':unexpected,'unexpectedErrorRate':unexpected/len(rows),'statuses':{str(k):sum(r['status']==k for r in rows) for k in set(r['status'] for r in rows)},'dropped':sum(r['dropped'] for r in rows),'maxSchedulingLagMs':max(r['lagMs'] for r in rows)}
 result['phases'].append(summary);(root/'load-summary.json').write_text(json.dumps(result,indent=2));print(json.dumps(summary),flush=True)
for index,phase in enumerate(phases):runphase(*phase,index)
# Verify normal per-IP protection without changing limiter or trusted proxy settings.
c=connection('127.0.99.99');codes=[]
for i in range(260):codes.append(request(c,'/api/session')[0])
c.close();result['rateLimitCheck']={'requests':260,'statuses':{str(k):codes.count(k) for k in set(codes)},'expected':'at least one 429 for >240 requests from one IP in a minute'}
stop.set();raw.close();(root/'load-resources.json').write_text(json.dumps(resources,indent=2));(root/'load-summary.json').write_text(json.dumps(result,indent=2));print('LOAD_COMPLETE',flush=True)
