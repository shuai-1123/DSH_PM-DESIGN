"""Fetch the Windows QA fixture from the same original-site release, without redirects."""
import pathlib,json,urllib.request,concurrent.futures,tempfile,hashlib,zipfile,shutil,sys,re,time
root=pathlib.Path(__file__).resolve().parent.parent;version=json.loads((root/'package.json').read_text(encoding='utf-8'))['version'];version=sys.argv[sys.argv.index('--version')+1] if '--version' in sys.argv else version;out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
opener=urllib.request.build_opener(NoRedirect())
assert re.fullmatch(r'\d+\.\d+\.\d+',version)
feed=f'https://pmhub.fun/dsh/install/{version}/site-update.json' if '--candidate' in sys.argv[2:] else 'https://pmhub.fun/dsh/updates/stable.json'
with opener.open(feed,timeout=45) as response:manifest=json.load(response)
assert manifest['version']==version
asset=next(a for a in manifest['assets'] if a['name']==f'pm-design-harness-{version}-win32-x64.zip');url=asset['url'];assert url==f'https://pmhub.fun/dsh/install/{version}/{asset["name"]}'
size=asset['size'];assert 0<size<350*1024*1024;work=pathlib.Path(tempfile.mkdtemp(prefix='site-download-',dir=out));block=(size+7)//8
try:
 def fetch(index):
  start=index*block;end=min(size,start+block)-1;file=work/str(index);expected=end-start+1;last_error=None
  for attempt in range(4):
   completed=file.stat().st_size if file.exists() else 0
   assert completed<=expected,'Oversized download part'
   if completed==expected:break
   offset=start+completed;request=urllib.request.Request(url,headers={'Range':f'bytes={offset}-{end}','Accept-Encoding':'identity'})
   try:
    with opener.open(request,timeout=180) as response:
     assert response.status==206 and response.headers['Content-Range']==f'bytes {offset}-{end}/{size}','Invalid range response'
     with file.open('ab') as dest:shutil.copyfileobj(response,dest,1024*1024)
   except AssertionError:raise
   except Exception as error:last_error=error
   completed=file.stat().st_size if file.exists() else 0
   assert completed<=expected,'Oversized download part'
   if completed==expected:break
   print(json.dumps({'part':index,'retry':attempt+1,'received':completed,'expected':expected,'errorType':type(last_error).__name__ if last_error else 'IncompletePart'}),flush=True)
   if attempt<3:time.sleep(min(2*(attempt+1),6))
  assert file.stat().st_size==expected,f'Incomplete part {index} after retries'
  print(json.dumps({'part':index,'bytes':file.stat().st_size}),flush=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(fetch,range(8)))
 archive=work/'package.zip';h=hashlib.sha256()
 with archive.open('wb') as dest:
  for i in range(8):
   with (work/str(i)).open('rb') as src:
    while data:=src.read(1024*1024):dest.write(data);h.update(data)
 assert archive.stat().st_size==size and h.hexdigest()==asset['sha256']
 shutil.copyfile(archive,out/'verified-package.zip')
 with zipfile.ZipFile(archive) as z:
  for e in z.infolist():assert not e.filename.startswith('/') and '..' not in pathlib.PurePosixPath(e.filename).parts
  z.extractall(out)
 print(json.dumps({'originalSiteFixtureVerified':True,'version':version,'sha256':h.hexdigest(),'githubRequests':0}),flush=True)
finally:shutil.rmtree(work,ignore_errors=True)
