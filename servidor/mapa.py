# Dibuja el terreno desde cero: '+('mapa-dota-g.webp' if K>1 else 'mapa-dota.webp')+', 300 unidades de lado, norte arriba.
import numpy as np, cv2
import sys
S=int(sys.argv[1]) if len(sys.argv)>1 else 1600; K=S/1600; Q=S/300; rng=np.random.default_rng(7); f32=np.float32
def ruido(b,oct=6,g=.5,s=0):
    r=np.random.default_rng(100+s); o=np.zeros((S,S),f32); a=1;t=0
    for i in range(oct):
        n=max(2,int(b*2**i)); 
        if n>S: break
        o+=a*cv2.resize(r.random((n+3,n+3)).astype(f32),(S,S),interpolation=cv2.INTER_CUBIC); t+=a; a*=g
    return o/t-.5
P=lambda l:np.array([[x*Q,y*Q] for x,y in l],f32)
def curva(l,n=24):   # Catmull-Rom
    l=[l[0]]+l+[l[-1]]; o=[]
    for i in range(1,len(l)-2):
        a,b,c,d=map(np.array,l[i-1:i+3])
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[np.array(l[-2])]
def dist(lineas,cerr=False):  # distancia en unidades a una línea
    m=np.full((S,S),255,np.uint8)
    for l in lineas: cv2.polylines(m,[P(l).astype(np.int32)],cerr,0,1)
    return cv2.distanceTransform(m,cv2.DIST_L2,5)/Q
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Y,X=np.mgrid[0:S,0:S].astype(f32)/Q
w1=ruido(5,5,s=1)*16; w2=ruido(24,5,s=2)*5
# Terreno de verdad: por dónde se camina y a qué altura, sacado de repeticiones (servidor/repe). 512 casillas, norte arriba.
t=np.load('terreno.npz'); hh=t['h'][::-1].astype(f32); nn=t['n'][::-1]; cc=t['c'][::-1].astype(f32); el=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
an=((nn>0)&(hh<600)).astype(np.uint8); W5=cv2.morphologyEx(an,cv2.MORPH_CLOSE,el(2)); W5=cv2.morphologyEx(W5,cv2.MORPH_OPEN,el(1))
_,lab=cv2.distanceTransformWithLabels(1-an,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); tab=np.zeros(lab.max()+1,f32); tab[lab[an>0]]=hh[an>0]; lle=tab[lab]; lle=cv2.medianBlur(np.clip(lle,0,400).astype(np.uint8 if 0 else np.float32),5)
niv=np.where(lle<92,0,np.where(lle<195,1,np.where(lle<330,2,2.6))).astype(f32)
sube=lambda m,k=cv2.INTER_CUBIC:cv2.resize(m,(S,S),interpolation=k)
def dme(m):  # distancia (en unidades) desde fuera hasta una zona; dentro, negativa
    g=(cv2.GaussianBlur(sube(m.astype(f32)),(0,0),4*K)>.5).astype(np.uint8); return (cv2.distanceTransform(1-g,cv2.DIST_L2,5)-cv2.distanceTransform(g,cv2.DIST_L2,5))/Q
agua=((niv==0)&(cv2.dilate(W5,el(3))>0)).astype(np.uint8); agua=cv2.morphologyEx(agua,cv2.MORPH_CLOSE,el(5)); k_,la_,st_,_c=cv2.connectedComponentsWithStats(agua); agua=np.isin(la_,[i for i in range(1,k_) if st_[i,4]>300]).astype(np.uint8); dr=dme(agua)+w2*.25
cg=cv2.GaussianBlur(cc,(0,0),1.6); cl=cv2.dilate(cg,el(9)); lin=((cg>cl*.30)&(cl>6)).astype(np.uint8); k_,la_,st_,_c=cv2.connectedComponentsWithStats(lin); lin=np.isin(la_,[i for i in range(1,k_) if st_[i,4]>400]).astype(np.uint8); lin=cv2.morphologyEx(lin,cv2.MORPH_CLOSE,el(6)); dl=dme(lin)+3.4+w2*.3
alt=cv2.GaussianBlur(sube(niv,cv2.INTER_LINEAR),(0,0),2.4*K)/2.6+.04; libre=dme(W5)
B1=np.zeros((512,512),np.uint8); 
for x0,y0 in((35,475),(455,85)):
    m=((niv>=2)&(cv2.dilate(W5,el(4))>0)).astype(np.uint8); k,la=cv2.connectedComponents(m); q=la[y0,x0]; B1|=(la==q).astype(np.uint8) if q else 0
B1=cv2.morphologyEx(B1,cv2.MORPH_CLOSE,el(8)); db0=dme(B1)
ds=np.full((S,S),99,f32)
rp=np.array([(-20,50),(50,95),(110,125),(150,152),(190,178),(245,210),(320,250)],f32); yr=np.interp(X[0],rp[:,0],rp[:,1]).astype(f32); sd=yr[None,:]-Y+w1*.5; D=sm(-7,7,sd)[...,None]
fino=ruido(60,5,.6,s=4)
# colores
def mez(a,b,t): return a+(b-a)*t[...,None] if t.ndim==2 else a+(b-a)*t
C=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],f32)/255
n1=np.clip(ruido(14,6,.6,s=5)*2+.5,0,1); n2=np.clip(ruido(90,5,.65,s=6)*2.2+.5,0,1)
rad=mez(mez(C('#2c4f2a'),C('#54783a'),n1),C('#7a9149'),n2*.35); dire=mez(mez(C('#3a2a2c'),C('#6b4638'),n1),C('#8d5a40'),n2*.35)
col=rad*(1-D)+dire*D
tier=mez(C('#8c7a52')*np.ones((S,S,1),f32),C('#b39c6c'),n2); tierD=mez(C('#6d5248')*np.ones((S,S,1),f32),C('#94705c'),n2); T=tier*(1-D)+tierD*D
kl=1-sm(4.2,6.6,dl+fino*5); ks=(1-sm(1.6,3.4,ds+fino*5))*.75; col=mez(col,T,np.maximum(kl,ks)*(1-sm(2,-2,db0)*.0))
col*=(1+.16*(sube(cv2.GaussianBlur((niv>=2).astype(f32),(0,0),1.5),cv2.INTER_LINEAR)-.3))[...,None]
# roca en los desniveles
gx=cv2.Sobel(alt,cv2.CV_32F,1,0,ksize=5)/128*S/300; gy=cv2.Sobel(alt,cv2.CV_32F,0,1,ksize=5)/128*S/300; pen=np.hypot(gx,gy)
roc=mez(C('#6c675c')*np.ones((S,S,1),f32),C('#a39c8a'),n2); rocD=mez(C('#4b3f42')*np.ones((S,S,1),f32),C('#85686a'),n2); R=roc*(1-D)+rocD*D; col=mez(col,R,sm(.05,.13,pen))
# plataformas de las bases: losas
los=(np.minimum(np.abs(((X+Y)/4.6)%1-.5),np.abs(((X-Y)/4.6)%1-.5))<.035)|False
pl=(1-sm(-.6,.6,db0+w2*.15))*(1-.55*(1-sm(3.6,5.4,dl))); pied=mez(C('#7d8471')*np.ones((S,S,1),f32),C('#a9ad93'),n2)*(1-D)+mez(C('#5a4a50')*np.ones((S,S,1),f32),C('#836a69'),n2)*D
pied=pied*(1-.35*cv2.GaussianBlur(los.astype(f32),(0,0),1.1*K))[...,None]; col=mez(col,pied,pl)
# luz desde arriba a la izquierda, con grano
h=alt*46+fino*1.6*(1-pl*.7); gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*Q; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*Q; nz=1/np.sqrt(1+gx*gx+gy*gy); luz=np.clip((gx*.52+gy*.62+.62)*nz/.62,.25,1.75)
col*=(.42+.58*luz)[...,None]
# agua
ka=1-sm(-.7,.5,dr); prof=1-sm(-7,-1,dr); ag=mez(C('#3f8f93')*np.ones((S,S,1),f32),C('#12495f'),prof); on=ruido(40,4,.6,s=8); ang=X*.62-Y*.78; ol=np.sin(ang*1.9+on*16)*.5+.5; ag=ag*(1+.10*(ol-.5))[...,None]+(np.clip(ol+on*1.4-1.02,0,1)*.9)[...,None]*C('#bfeeea')*.55
esp=np.exp(-((dr+.1)/.5)**2)*(.55+.9*np.clip(n2,0,1)); col=mez(col*(1-.35*(1-sm(.5,4.5,dr)))[...,None],ag,ka); col=mez(col,C('#d8efe6'),np.clip(esp*.5,0,.6))
# vados donde cruzan las líneas
cr=(1-sm(3,6,dl+fino*4))*(1-sm(0,2,dr)); col=mez(col,T*.8+ag*.15,cr*.5)
# sombra del terreno alto
som=np.zeros((S,S),f32)
for k in range(1,9): d=k*2.0; M=np.float32([[1,0,d],[0,1,d*1.15]]); som=np.maximum(som,sm(.05,.16,cv2.warpAffine(alt,M,(S,S),borderMode=cv2.BORDER_REPLICATE)-alt-k*.012))
col*=(1-.45*cv2.GaussianBlur(som,(0,0),1.6*K))[...,None]
# árboles, de norte a sur
ok=(libre>.35)&(dr>.8)&(db0>.2)
pts=[]; g=1.95
for gy_ in np.arange(0,300,g):
    for gx_ in np.arange(0,300,g):
        x=gx_+rng.uniform(0,g*1.1); y=gy_+rng.uniform(0,g*1.1); i,j=int(y*Q),int(x*Q)
        if 0<=i<S and 0<=j<S and ok[i,j]: pts.append((y,x,rng.uniform(1.15,2.1),sd[i,j]>0,rng.random()))
pts.sort(); sh=np.zeros((S,S),f32)
for y,x,r,d,u in pts: cv2.ellipse(sh,(int((x+1.5)*Q*8),int((y+1.7)*Q*8)),(int(r*1.1*Q*8),int(r*.95*Q*8)),0,0,360,1,-1,cv2.LINE_AA,3)
col*=(1-.55*cv2.GaussianBlur(sh,(0,0),2.5*K))[...,None]
im=np.clip(col,0,1); L=np.ascontiguousarray((im*255).astype(np.uint8)); L=np.ascontiguousarray(L)
def bola(x,y,r,c): cv2.circle(L,(int(x*Q*8),int(y*Q*8)),int(r*Q*8),tuple(int(v) for v in np.clip(c,0,255)),-1,cv2.LINE_AA,3)
G=[C(h)*255 for h in('#1a3020','#233f27','#2f522c','#446833','#688444')]; Gd=[C(h)*255 for h in('#22181d','#332125','#4a2a2a','#643a32','#875240')]
for y,x,r,d,u in pts:
    c=Gd if d else G; m=.86+.3*u; n=5; R0=np.random.default_rng(int(u*1e9)); bola(x,y,r,c[0]*m)
    for k,(q,ox,oy) in enumerate([(.86,-.10,-.13),(.64,-.2,-.24),(.42,-.28,-.34),(.2,-.36,-.44)]):
        for _ in range(3 if k<3 else 1): a=R0.uniform(0,6.28); s=r*.24*(k<3); bola(x+ox*r+np.cos(a)*s,y+oy*r+np.sin(a)*s,r*q*.8,c[k+1]*m*R0.uniform(.93,1.07))
# claros de los campamentos
im=L.astype(f32)/255; ho=np.clip(cv2.GaussianBlur(sh,(0,0),1*K),0,1); im=mez(im,cv2.GaussianBlur(im,(0,0),1.3*K),ho*.8)*(1+ho*(ruido(170,4,.75,s=12)*1.15))[...,None]
mu=np.exp(-((db0-.2)/.75)**4)*(sm(3.5,5,dl)); im=mez(im,C('#c4bfa6')*(1-D)+C('#967472')*D,mu*(.75+.25*np.sign(np.sin((X+Y)*2.4)))*.8)
# las dos fuentes: luz de cada lado
for cx,cy,c in((41.6,248,C('#7ff0b0')),(251.2,58.4,C('#ff6a4a')),(13.5,277,C('#7ff0b0')),(281,29.3,C('#ff6a4a'))):
    d=np.hypot(X-cx,Y-cy); an=np.exp(-((d-7)/.5)**2)*.4; im=1-(1-im)*(1-(np.exp(-(d/7)**2)*.7+an+np.exp(-(d/30)**2)*.2)[...,None]*c)
# luz general y tono de noche
gr=im.mean(2,keepdims=True); im=(gr+(im-gr)*.86)*.93
im=im*(1+.18*ruido(3,2,s=11))[...,None]; b=cv2.GaussianBlur(cv2.resize(im,(400,400),interpolation=cv2.INTER_AREA),(0,0),6*K); im=im+.12*cv2.resize(b,(S,S)); im=np.clip(im,0,1); im=im*im*(3-2*im)*.35+im*.65
v=np.hypot(X-150,Y-150)/212; im*=(1-.42*sm(.55,1.05,v))[...,None]
cv2.imwrite('/tmp/mapa.png',(np.clip(im,0,1)*255).astype(np.uint8)[...,::-1]); cv2.imwrite(''+('mapa-dota-g.webp' if K>1 else 'mapa-dota.webp')+'',(np.clip(im,0,1)*255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,74]); cv2.imwrite('/tmp/mapa8.jpg',cv2.resize((np.clip(im,0,1)*255).astype(np.uint8)[...,::-1],(1000,1000),interpolation=cv2.INTER_AREA))
