"""Gently upload every manifest clip that is not yet public in R2. Retries on 429; exits 1 if any is still missing."""
import json,os,time,urllib.request,urllib.error,sys
from concurrent.futures import ThreadPoolExecutor
m=json.load(open('public/manifest.json')); pub='https://pub-9a4845be63e04f32b9b11b62f9aa2075.r2.dev/'
api='https://api.cloudflare.com/client/v4/accounts/a67eceeb4b89d2d4171ed209e87c9456/r2/buckets/linguaguessr-clips/objects/'
tok=os.environ['LEVELBROOK_CF_DEPLOY_TOKEN']
def req(u,method,data=None,h={}):
    for k in range(9):
        try: return urllib.request.urlopen(urllib.request.Request(u,data=data,method=method,headers={'User-Agent':'Mozilla/5.0',**h}),timeout=60).status
        except urllib.error.HTTPError as e:
            if e.code in(429,500,502,503): time.sleep(20+10*k); continue
            return e.code
        except Exception: time.sleep(5)
    return 0
def one(f):
    s=req(pub+f,'HEAD')
    if s==200: return 'ok'
    if s!=404: return f'?{s}'
    r=req(api+f,'PUT',open('public/sentence-clips/'+f,'rb').read(),{'Authorization':'Bearer '+tok,'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=31536000, immutable'})
    return 'up' if r==200 else f'fail{r}'
from collections import Counter
fs=[c['url'].split('/')[-1] for c in m['clips']]; c=Counter()
with ThreadPoolExecutor(4) as ex:
    for i,(f,r) in enumerate(zip(fs,ex.map(one,fs))):
        c[r]+=1
        if r[0] in '?f': print(f,r,flush=True)
print(dict(c)); sys.exit(any(k[0] in '?f' for k in c))
