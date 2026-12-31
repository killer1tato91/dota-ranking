import urllib.request,bz2,struct,base64
def var(b,i):
    r=s=0
    while 1:
        c=b[i];i+=1;r|=(c&127)<<s;s+=7
        if c<128:return r,i
def campos(b):
    i=0;o=[]
    while i<len(b):
        t,i=var(b,i);n,w=t>>3,t&7
        if w==0:v,i=var(b,i)
        elif w==1:v=b[i:i+8];i+=8
        elif w==2:l,i=var(b,i);v=b[i:i+l];i+=l
        elif w==5:v=struct.unpack('<f',b[i:i+4])[0];i+=4
        else:raise ValueError(w)
        o.append((n,v))
    return o
g=lambda b,n:[v for k,v in campos(b) if k==n]
for cl,m,s in [(123,9183326032,157650165),(123,9182024777,948656357),(117,9181550759,775565717),(410,9176889016,1545881893),(122,9162043226,202745631),(251,9152204433,1319987227),(129,9139633975,1712121284),(410,9120240821,460471662),(406,9098180007,733143070),(381,9058222149,1430081107)]:
    try:
        r=urllib.request.urlopen(f"http://replay{cl}.valve.net/570/{m}_{s}.meta.bz2",timeout=20);z=r.read();b=bz2.decompress(z) if z[:3]==b'BZh' else z
        if m in(9183326032,9181550759,9058222149): print('B64',m,base64.b64encode(z).decode())
        md=g(b,3)[0];mv=g(md,9)
        f=[[(g(d,1) or [0])[0],[((g(a,1) or [1])[0],(g(a,2) or [0])[0]) for a in g(d,2)]] for d in (g(mv[0],1) if mv else [])]
        print(m,len(z),len(b),z[:4],sorted({k for k,_ in campos(md)}),f, 'ev',len(g(mv[0],2)) if mv else None)
    except Exception as e: print(m,type(e).__name__,str(e)[:100])
