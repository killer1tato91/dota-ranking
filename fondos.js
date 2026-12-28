// Lo de los suscriptores: fondos pintados por la tarjeta gráfica en tiempo real y marcos con metal, gemas y luz que corre. Lo usa adorno.js y el mazo.
(() => {
  "use strict";
  const quieta = () => /quieto|pausa/.test(document.documentElement.className);
  const PRE = `precision highp float;uniform vec2 R;uniform float T,K;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){s+=a*n(p);p=m*p;a*=.5;}return s;}
float f3(vec2 p){return .5*n(p)+.25*n(p*2.1+3.)+.125*n(p*4.3+7.);}
vec3 est(vec2 u,float k){vec3 o=vec3(0.);for(int j=0;j<2;j++){float s=k*(1.+float(j)*.9);vec2 g=u*s,i=floor(g),f=fract(g)-.5;float r=h(i+float(j)*17.);if(r>.86){vec2 q=f-(vec2(h(i+3.),h(i+5.))-.5)*.7;float d=length(q),tw=.55+.45*sin(T*(1.+r*3.)+r*90.);o+=mix(vec3(1.,.85,.7),vec3(.75,.88,1.),h(i+9.))*tw*(.0016/(d*d+.0012))*(r-.86)*4.;}}return o;}
float cre(float x,float s,float k){return f3(vec2(x*k+s,s))+.35*abs(fract(x*k*.7+s)-.5)+.07*n(vec2(x*k*9.,s));}
vec3 tono(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.86));}
`;
  // u: x de 0 a ancho/alto, y de 0 (abajo) a 1
  const S = {
    aurora: `vec3 cielo(vec2 u){vec3 c=mix(vec3(.01,.045,.09),vec3(.004,.01,.04),smoothstep(.25,1.,u.y));c+=est(u,17.);
 for(int i=0;i<3;i++){float k=float(i),b=.42+.1*k+.13*sin(u.x*1.25+T*.13+k*1.9)+.1*(fbm(vec2(u.x*1.1+T*.05,k*4.))-.5),y=u.y-b;float r=.35+.65*pow(f3(vec2(u.x*15.+k*9.+T*.35,u.y*.5+T*.05)),1.4)*1.7;float e=smoothstep(-.012,.035,y)*exp(-max(y,0.)*(5.2-k))*r*(.55+.45*sin(u.x*2.2-T*.3+k*2.));vec3 q=mix(vec3(.12,1.,.52),vec3(.42,.2,1.),smoothstep(0.,.42,y));if(i==2)q=mix(vec3(.1,.85,.95),vec3(1.,.25,.75),smoothstep(0.,.36,y));c+=q*e*1.05;}return c;}
void main(){vec2 u=gl_FragCoord.xy/R.y;float la=.2;vec2 v=u;bool ag=u.y<la;if(ag){v.y=2.*la-u.y;v.x+=.014*sin(u.y*130.-T*1.5)*(la-u.y)*4.+.01*(n(vec2(u.x*30.,u.y*150.-T))-.5);}
 vec3 c=cielo(v);float m1=la+.03+.3*cre(v.x,3.,1.3)-.02,m2=la-.03+.17*cre(v.x,8.,2.1);
 float s1=smoothstep(.003,-.003,v.y-m1);float ni=smoothstep(.35,.62,fbm(vec2(v.x*9.,v.y*22.)))*smoothstep(-.17,-.01,v.y-m1);vec3 g=cielo(vec2(v.x,.62));c=mix(c,vec3(.015,.05,.09)+ni*(vec3(.14,.3,.36)+g*.35),s1);
 c=mix(c,vec3(.006,.02,.04)+vec3(.02,.09,.09)*smoothstep(-.06,0.,v.y-m2),smoothstep(.003,-.003,v.y-m2));if(ag){c*=.62;c+=vec3(.02,.1,.1)*smoothstep(.0,la,u.y);}c+=vec3(.08,.25,.2)*exp(-abs(u.y-la)*50.)*.5;gl_FragColor=vec4(tono(c),1.);}`,
    tormenta: `float bolt(vec2 u,float x,float s,out float hz){float y=u.y,o=0.,a=.17,f=3.;for(int i=0;i<5;i++){o+=a*(n(vec2(y*f,s+float(i)*7.))-.5);a*=.55;f*=2.2;}float d=abs(u.x-x-o);hz=d;return .0022/(d+.0008);}
void main(){vec2 u=gl_FragCoord.xy/R.y;float A=R.x/R.y,k=floor(T*.42),e=fract(T*.42),x=(.12+.76*h(vec2(k,3.)))*A,fl=step(.25,h(vec2(k,8.)))*(exp(-e*9.)+.75*exp(-abs(e-.16)*34.));
 vec2 q=u*vec2(1.2,2.)+vec2(T*.05,0.);float w=fbm(q),d=fbm(q*1.4+w*2.1+vec2(-T*.04,T*.02)),l=fbm(q*2.6+d*1.6);
 float te=smoothstep(.2,.95,u.y+.34*(d-.5));vec3 c=mix(vec3(.10,.14,.26),vec3(.02,.028,.07),te);c+=vec3(.16,.2,.36)*pow(l,1.8)*1.5*te;c-=.05*smoothstep(.55,.3,d);
 float cer=exp(-pow((u.x-x)*1.1,2.))*(.25+u.y);c+=vec3(.45,.55,1.)*fl*cer*(.3+1.7*l*d);
 float hz,b=bolt(u,x,k*3.1,hz);float su=.2;c+=vec3(.75,.85,1.)*b*fl*smoothstep(su,su+.02,u.y)*1.6+vec3(.3,.42,1.)*fl*exp(-hz*17.)*.55;float hz2,b2=bolt(u+vec2(.0,.0),x+.22*(u.y-.75)*sign(h(vec2(k,1.))-.5)*step(u.y,.75),k*5.7+2.,hz2);c+=vec3(.6,.72,1.)*b2*fl*.45*smoothstep(.3,.36,u.y)*step(u.y,.75);
 float m1=.17+.3*cre(u.x,5.,1.5),m2=.02+.2*cre(u.x,12.,2.3);c=mix(c,vec3(.03,.042,.09)+vec3(.24,.3,.5)*fl*cer*.6*smoothstep(-.1,0.,u.y-m1),smoothstep(.003,-.003,u.y-m1));c+=vec3(.08,.11,.2)*exp(-abs(u.y-.24)*9.)*.6;c=mix(c,vec3(.008,.011,.028),smoothstep(.003,-.003,u.y-m2));
 for(int i=0;i<2;i++){float z=1.+float(i)*.8;vec2 p=vec2(u.x*62.*z+u.y*13.*z,u.y*3.*z+T*(5.5+z));float r=h(floor(p)+float(i)*9.);c+=vec3(.5,.62,.85)*step(.9,r)*smoothstep(.5,.0,abs(fract(p.x)-.5)*2.4)*fract(p.y)*(.12+.4*fl);}
 gl_FragColor=vec4(tono(c*1.15),1.);}`,
    oro: `void main(){vec2 u=gl_FragCoord.xy/R.y;float A=R.x/R.y;vec2 s=vec2(A*.6,.63),d=u-s;float r=length(d),a=atan(d.y,d.x);
 vec2 di2=d/max(r,.001);float ra=pow(f3(di2*4.+vec2(T*.05,9.)),2.)*3.2+pow(f3(di2*10.+vec2(3.,-T*.08)),3.)*3.;vec3 c=mix(vec3(.62,.24,.05),vec3(.14,.035,.05),smoothstep(0.,1.15,r));c+=vec3(1.,.66,.2)*ra*exp(-r*1.7)*.62+vec3(1.,.85,.5)*.03/(r*r+.012)*.6;
 float di=smoothstep(.124,.117,r);c=mix(c,vec3(2.2,1.7,.8),di*.85);float ar=smoothstep(.006,.0,abs(r-.19))+.5*smoothstep(.004,.0,abs(r-.215));ar*=.6+.4*sin(a*24.+T*.6);c+=vec3(1.,.75,.3)*ar*.8;
 for(int i=0;i<4;i++){float k=float(i),y=.52-k*.115,f=fbm(vec2(u.x*(1.5+k*.35)+T*(.02+.013*k)+k*7.,k*3.+T*.02)),b=y+.24*(f-.5),e=smoothstep(.035,-.05,u.y-b),lu=smoothstep(-.16,0.,u.y-b)*(.35+.9*fbm(vec2(u.x*4.+k*5.+T*.03,u.y*7.)));vec3 q=mix(vec3(.24,.075,.045),vec3(1.05,.55,.14),lu*exp(-abs(d.x)*(.55+.25*k)));q*=1.-.17*k;c=mix(c,q,e*.93);}
 c+=est(vec2(u.x,u.y-T*.02),15.)*vec3(1.,.7,.3)*.7;gl_FragColor=vec4(tono(c),1.);}`,
    abismo: `void main(){vec2 u=gl_FragCoord.xy/R.y;float A=R.x/R.y;vec2 s=vec2(A*.62,.55),d=u-s;float r=length(d),lens=.02/(r+.02);vec2 w=u-d*lens*2.2;
 float f=fbm(w*2.+T*.02),g=fbm(w*3.4+f*1.7-T*.03);vec3 c=vec3(.018,.004,.04)+vec3(.42,.08,.75)*pow(g,2.6)*1.7+vec3(.85,.12,.5)*pow(f*g,2.4)*2.4;c+=est(w,16.);
 vec2 p=mat2(.96,.28,-.28,.96)*d;p.y*=3.3;float q=length(p),an=atan(p.y,p.x),es=f3(vec2(an*2.+9./(q+.12)-T*.9,q*17.))*1.5;es=mix(es,f3(vec2(-an*2.+9./(q+.12)-T*.9+4.,q*17.))*1.5,smoothstep(2.6,3.14,abs(an)));
 float di=smoothstep(.15,.24,q)*smoothstep(.66,.25,q)*(.25+1.5*pow(es,1.6));float dop=1.+.75*cos(an+.3);vec3 co=mix(vec3(1.5,1.05,.7),vec3(.75,.16,1.25),smoothstep(.2,.52,q));float del=step(p.y,0.);
 float ho=smoothstep(.108,.101,r);vec3 de=co*di*dop*1.6;c+=de*(1.-del);c*=1.-ho;float an2=.0035/(abs(r-.112)+.0022);c+=vec3(1.2,.75,1.)*an2*.55*(1.-ho)+vec3(.55,.2,1.)*exp(-abs(r-.13)*20.)*.5*(1.-ho);
 float arc=smoothstep(.05,.0,abs(r-.15))*smoothstep(-.02,.09,d.y);c+=co*arc*.7*(.5+es*.7)*(1.-ho);c+=de*del;
 float m=.03+.2*cre(u.x,21.,2.);c=mix(c,vec3(.012,.002,.03)+vec3(.35,.08,.6)*smoothstep(-.03,0.,u.y-m)*.35,smoothstep(.003,-.003,u.y-m));gl_FragColor=vec4(tono(c),1.);}`,
    infierno: `vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h(i+g),h(i+g+31.));o=.5+.38*sin(T*.25+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
void main(){vec2 u=gl_FragCoord.xy/R.y;float A=R.x/R.y,hz=.4;vec2 vo=vec2(A*.63,.7);vec3 c;float hu=fbm(vec2(u.x*1.5+T*.03,u.y*2.4-T*.09)),h2=fbm(vec2(u.x*2.6-T*.02,u.y*3.4-T*.13)+hu*1.8);
 c=mix(vec3(.75,.16,.03),vec3(.07,.012,.022),smoothstep(hz-.04,.95,u.y+.3*(h2-.5)));c+=vec3(1.,.32,.06)*pow(h2,3.)*1.3;vec2 dv=u-vo;float pl=exp(-pow(dv.x-(hu-.5)*.4*max(dv.y+.15,0.),2.)*(60.-60.*clamp(dv.y,0.,.7)))*smoothstep(-.04,.02,dv.y);c+=vec3(1.4,.5,.1)*pl*(.35+h2)*1.1*exp(-dv.y*3.);c+=vec3(1.3,.35,.06)*.012/(dot(dv,dv)+.014);
 float co=.7-1.05*pow(abs(dv.x),.78)+.05*(fbm(vec2(u.x*9.,2.))-.5);co=min(co,.695);float ce=hz-.04+.3*cre(u.x,2.,1.8),mo=max(co,ce);float sm=smoothstep(.003,-.003,u.y-mo);vec3 ro=vec3(.045,.012,.016)+vec3(.35,.07,.02)*smoothstep(-.07,0.,u.y-mo);float ri=abs(dv.x-.07*(n(vec2(u.y*11.,3.))-.5)-.1*(vo.y-u.y)*(n(vec2(u.y*4.,9.))*2.-1.));ro+=vec3(2.,.55,.08)*smoothstep(.02,.0,ri)*step(ce-.05,u.y)*(.6+.4*sin(u.y*40.+T*3.));c=mix(c,ro,sm);
 if(u.y<hz){float z=1./(hz-u.y+.035);vec2 p=vec2((u.x-A*.5)*z*.72,z*1.15+T*.07);vec2 v=vor(p*1.15+.35*fbm(p));float gr=smoothstep(.16,.0,v.y-v.x),br=.5+.5*fbm(p*2.+T*.1);vec3 la=mix(vec3(.05,.013,.014)*(1.+1.6*fbm(p*5.)),vec3(2.2,.62,.09),gr*br*1.35);la+=vec3(.85,.16,.03)*exp(-(v.y-v.x)*4.2)*.55;la=mix(la,vec3(.95,.24,.05),smoothstep(5.,24.,z)*.75);c=la;}
 c+=vec3(1.,.4,.1)*est(vec2(u.x+.05*sin(T+u.y*6.),u.y-T*.13),14.).x*1.4;gl_FragColor=vec4(tono(c),1.);}`,
    galaxia: `void main(){vec2 u=gl_FragCoord.xy/R.y;float A=R.x/R.y;vec2 d=u-vec2(A*.62,.55);d=mat2(.9,-.43,.43,.9)*d;d.y*=1.9;float r=length(d),a=atan(d.y,d.x);
 float f=fbm(u*1.7+vec2(T*.015,2.)),g=fbm(u*3.1+f*2.-T*.02);vec3 c=vec3(.006,.012,.04)+vec3(.03,.32,.5)*pow(f,2.2)*1.3+vec3(.55,.08,.42)*pow(g,3.)*1.9;c+=est(u,17.)+est(u*1.3+4.,30.)*.5;
 float w=a*2.+7.5*log(r+.05)+T*.22,br=pow(.5+.5*cos(w),2.4),br2=pow(.5+.5*cos(w+.9),7.);vec2 p=d*mat2(cos(T*.08),-sin(T*.08),sin(T*.08),cos(T*.08));float po=.4+1.1*fbm(p*8.);float ca=exp(-r*3.1);
 c+=mix(vec3(1.,.72,.5),vec3(.28,.52,1.3),smoothstep(.03,.38,r))*br*po*ca*1.75;c+=vec3(1.2,.25,.6)*br2*ca*.7*step(.62,n(p*34.));c-=.35*ca*pow(.5+.5*cos(w-1.),6.)*po*vec3(.6,.8,1.);c+=vec3(1.5,1.12,.75)*(.011/(r*r+.009))*.75;c=max(c,0.);
 float k=fract(T*.11),q=floor(T*.11);vec2 s=vec2(A*(1.05-k*2.4*.7),.98-k*1.1*h(vec2(q,2.))-.0),e=u-s;float al=dot(e,normalize(vec2(1.68,.6))),tr=length(e-normalize(vec2(1.68,.6))*clamp(al,0.,.3));c+=vec3(.8,.95,1.)*step(k,.5)*.0016/(tr+.0012)*smoothstep(.32,0.,al);
 float m=.02+.2*cre(u.x,31.,1.9);c=mix(c,vec3(.004,.01,.028)+vec3(.05,.3,.45)*smoothstep(-.035,0.,u.y-m)*.5,smoothstep(.003,-.003,u.y-m));gl_FragColor=vec4(tono(c),1.);}`,
    // Fuego de las rachas. K: de 0 a 1 lo alto; desde 2, azul.
    llamas: `void main(){vec2 u=gl_FragCoord.xy/R.y;float az=step(1.5,K),k=K-2.*az,z=R.y/86.;vec2 p=u*z;float y=u.y;
 vec2 q=vec2(p.x*2.6,p.y*1.5-T*1.75);vec2 wa=vec2(fbm(q*.8+vec2(3.,-T*.35)),fbm(q*.8+vec2(9.,T*.2)))-.5;float f=fbm(q+wa*1.9),g=fbm(q*2.1+wa*2.6+vec2(0.,-T*.9));
 float al=k*(.42+.95*f3(vec2(p.x*1.5-T*.1,T*.8))+.5*pow(f3(vec2(p.x*3.4+T*.2,T*1.3+5.)),2.)),bo=1.-y/max(al,.04);
 float v=bo*1.05+(f-.5)*2.5+(g-.5)*.7;float s=smoothstep(.12,.95,v)*smoothstep(-.35,.12,bo+(f-.5)*.8);float fi=pow(1.-abs(2.*g-1.),3.);float ca=smoothstep(.62,1.35,v)*(.45+.75*fi);
 vec3 c=vec3(.75,.085,.012)*s+vec3(.75,.34,.03)*pow(s,2.2)*(.55+.6*fi)+vec3(.75,.62,.28)*ca*.8;vec3 b=vec3(.1,.13,.85)*s+vec3(.22,.3,.85)*pow(s,2.2)*(.5+.7*fi)+vec3(.75,.6,.8)*ca*.75;c=mix(c,b,az);
 c*=mix(.62,1.,smoothstep(.0,.4,y/max(al,.05)));c+=mix(vec3(.9,.2,.03),vec3(.2,.2,.9),az)*exp(-y*2.6)*.12*k;
 for(int i=0;i<2;i++){float e=float(i),t=T*(.75+e*.35);vec2 w=vec2(p.x*7.+e*3.7+.35*sin(p.y*5.+T*2.),p.y*3.-t*1.7),ii=floor(w),ff=fract(w)-.5;float r=h(ii+e*19.);if(r>.86){vec2 o=ff-(vec2(h(ii+4.),h(ii+7.))-.5)*.6;o.y*=.5;float d=length(o);c+=mix(vec3(1.,.5,.12),vec3(.65,.72,1.),az)*.0019/(d*d+.0009)*smoothstep(1.,.5,y)*k*(.5+.5*sin(T*9.+r*70.));}}
 c*=smoothstep(1.,.8,y);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
    helada: `vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h(i+g),h(i+g+31.));o=.5+.38*sin(T*.0+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
 void main(){vec2 u=gl_FragCoord.xy/R.y;float A=R.x/R.y,z=R.y/86.;vec2 p=u*z;float ar=(1.-u.y)*z,e=min(min(ar,u.y*z*1.5+.05),min(u.x,A-u.x)*z*.7);float g=fbm(p*5.),cr=K*(.4+.03*sin(T*.7))*(.55+.9*f3(vec2(p.x*1.7,3.)));float m=smoothstep(cr,-.06,e+(g-.5)*.4);
 vec2 v=vor(p*5.+g*1.1),v2=vor(p*13.+g*2.);float li=smoothstep(.07,.0,v.y-v.x),l2=smoothstep(.12,.0,v2.y-v2.x);float ag=pow(1.-abs(2.*fbm(vec2(p.x*7.+p.y*5.,p.y*9.-p.x*4.))-1.),9.);
 vec3 c=vec3(.10,.27,.42)*m*(.3+.8*g)+vec3(.42,.68,.85)*m*m*(li*.75+l2*.2+ag*.5);float br=pow(max(0.,sin(p.x*1.6-p.y*2.-T*.9)),18.);c+=vec3(.6,.8,.95)*br*m*(.12+li);
 float ca=.25+.75*h(vec2(floor(p.x*3.2),7.)),la=ca*K*.62*step(.35,h(vec2(floor(p.x*3.2),2.))),cx=abs(fract(p.x*3.2)-.5)*2.,pu=smoothstep(.0,.09,(la*(1.-pow(cx*1.35,1.3)))-ar);c+=vec3(.2,.42,.6)*pu*(.35+.65*pow(1.-cx,2.))+vec3(.4,.5,.55)*pu*smoothstep(.25,.0,abs(fract(p.x*3.2)-.36)*2.);
 float ne=fbm(vec2(p.x*1.3-T*.16,p.y*2.+T*.03));c+=vec3(.16,.28,.4)*pow(ne,2.6)*.7*K;
 for(int i=0;i<2;i++){float q=float(i);vec2 w=vec2(p.x*5.+q*3.+.3*sin(T+p.y*3.),p.y*5.+T*(.7+q*.4)),ii=floor(w);float r=h(ii+q*13.);if(r>.8){float d=length(fract(w)-.5-(vec2(h(ii+1.),h(ii+2.))-.5)*.6);c+=vec3(.8,.92,1.)*smoothstep(.09,.02,d)*.75;}}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
  };
  let gl = null, cv = null, no = false, caidas = 0, vuelve = 0; let P = {}; const vivos = new Map();
  function motor() {
    if (gl || no || Date.now() < vuelve) return gl; P = {}; cv = document.createElement("canvas"); gl = cv.getContext("webgl", {alpha: false, antialias: false, preserveDrawingBuffer: true}); if (!gl) { if (++caidas > 8) no = true; vuelve = Date.now() + 3000 * caidas; return null; }
    // Windows le quita la gráfica a la página al dormir la PC, al abrir un juego o al cambiar el controlador: se pide otra vez en vez de dejar el fuego apagado.
    cv.addEventListener("webglcontextlost", () => { gl = null; caidas++; vuelve = Date.now() + Math.min(6e4, 1500 * caidas); }); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); return gl;
  }
  function prog(k) {
    if (k in P) return P[k]; const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, PRE + S[k]]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { if (gl.isContextLost()) return null; console.error(k, gl.getShaderInfoLog(x)); return P[k] = null; } gl.attachShader(p, x); }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); return P[k] = {p, R: gl.getUniformLocation(p, "R"), T: gl.getUniformLocation(p, "T"), K: gl.getUniformLocation(p, "K")};
  }
  function pinta(k, c, w, h, t, K = 1) {
    if (!motor()) return false; const q = prog(k); if (!q) return false; if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.viewport(0, 0, w, h); gl.useProgram(q.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(q.R, w, h); gl.uniform1f(q.T, t); gl.uniform1f(q.K, K); gl.drawArrays(gl.TRIANGLES, 0, 3); c.getContext("2d").drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); return true;
  }
  const ojo = new IntersectionObserver(l => l.forEach(x => { const m = vivos.get(x.target); if (m) m.ve = x.isIntersecting; }));
  // En la página van como <canvas data-fdo="aurora">. Los pequeños se pintan menos veces.
  function mira() { document.querySelectorAll("canvas[data-fdo]").forEach(c => { if (vivos.has(c)) return; vivos.set(c, {k: c.dataset.fdo, ve: false, u: -1e4, peq: !c.dataset.vi && c.clientHeight < 120, K: +c.dataset.vi || 1, d: c.dataset.vi ? (+(c.closest("[data-id]")?.dataset.id || c.closest(".c")?.querySelector("[data-card]")?.dataset.card) || 0) % 97 : 0}); ojo.observe(c); }); document.querySelectorAll("[data-chi]").forEach(e => window.chispas?.pon(e, e.dataset.chi, +e.dataset.chn || .6)); }
  let pide = 0; new MutationObserver(l => { if (l.some(m => m.addedNodes.length)) { clearTimeout(pide); pide = setTimeout(mira, 30); } }).observe(document.documentElement, {childList: true, subtree: true});
  let esc_ = .8, mal = 0, bajo = 0, antes = 0; const T0 = performance.now() - 7000;
  (function ciclo(a) {
    requestAnimationFrame(ciclo); if (document.hidden || no || a - antes < 32) return; const dt = a - antes; antes = a; let n = 0;
    for (const [c, m] of vivos) { if (!c.isConnected) { if ((m.f = (m.f || 0) + 1) > 60) { ojo.unobserve(c); vivos.delete(c); } continue; } m.f = 0; if (!m.ve || !c.clientWidth || quieta() && m.ya || m.peq && (a - m.u < 110 || n > 2)) continue; m.u = a; if (m.peq) n++; const e = m.peq ? 1 : m.K && c.dataset.vi ? Math.max(.6, esc_ * 1.25) : esc_; if (pinta(m.k, c, Math.max(2, Math.round(c.clientWidth * e)), Math.max(2, Math.round(c.clientHeight * e)), (a - T0) / 1000 + m.d, m.K)) { m.ya = 1; c.classList.add("ya"); caidas && gl && a - (m.b ||= a) > 6e4 && (caidas = 0); } }
    // Si el equipo no da abasto, menos resolución.
    if (vivos.size) { mal = dt > 70 && dt < 1000 ? mal + 1 : Math.max(0, mal - .3); if (mal > 14 && esc_ > .3) { esc_ *= .72; mal = 0; bajo = a; } else if (esc_ < .8 && !mal && a - bajo > 2e4) { esc_ = Math.min(.8, esc_ / .72); bajo = a; } }   // cuando el equipo se desahoga, vuelve la calidad
  })(0);

  // ---------- marcos ----------
  const M = {
    real: ["#7a4a10,#ffe9a8,#c98a1e,#fff6d6,#8a5512,#ffd569", "#ffd569", "#ff4a5c", "oro", '<path d="M2 98V34C2 12 12 2 34 2H98L80 11H42C22 11 11 22 11 42V80Z"/><path d="M15 88C12 62 20 48 34 42C28 54 30 60 36 66C26 66 18 74 15 88Z"/><path d="M88 15C62 12 48 20 42 34C54 28 60 30 66 36C66 26 74 18 88 15Z"/><path d="M46 46C44 34 52 26 62 24C56 32 58 38 64 42C56 42 50 42 46 46ZM46 46C34 44 26 52 24 62C32 56 38 58 42 64C42 56 42 50 46 46Z"/>'],
    dragon: ["#3a0b08,#ff9a5c,#8a1c10,#ffd0a0,#5a100a,#ff6a3c", "#ff6a3c", "#ffc23c", "fuego", '<path d="M1 99C7 64 9 38 1 1C38 9 64 7 99 1C74 15 57 18 45 20C50 27 58 30 70 27C60 38 45 39 35 31C39 45 38 60 27 70C30 58 27 50 20 45C18 57 15 74 1 99Z"/><path d="M42 42C52 44 62 42 74 34C68 48 58 55 47 54C55 60 57 66 54 76C48 64 44 56 42 42Z"/><path d="M70 9L78 -2L82 8ZM9 70L-2 78L8 82Z"/>'],
    vacio: ["#1c0838,#d9a8ff,#5a1ea0,#ffd6ff,#2a0d52,#a45cff", "#b06cff", "#ff5ad0", "vacio", '<path d="M2 98V2H98L76 13H46L36 24L50 38L38 50L24 36L13 46V76Z"/><path d="M58 20L82 18L66 34ZM20 58L18 82L34 66Z"/><path d="M52 52L72 46L62 62L46 72Z"/>'],
    rayo: ["#10244e,#bfe0ff,#2f62c8,#ffffff,#173a7a,#6fb0ff", "#6fb0ff", "#8ff4ff", "rayo", '<path d="M2 98L8 62L1 58L9 9L58 1L62 8L98 2L68 15L60 13L58 24L34 20L38 32L30 38L20 34L24 58L13 60L15 68Z"/><path d="M44 30L78 24L64 34L74 38L44 48L52 40L42 38ZM30 44L24 78L34 64L38 74L48 44L40 52L38 42Z"/>']
  };
  let gi = 0; const met = (c, i) => `<linearGradient id="${i}" x1="0" y1="0" x2="1" y2="1">${c.split(",").map((x, j) => `<stop offset="${j * 20}%" stop-color="${x}"/>`).join("")}</linearGradient>`;
  const esq = (m, i) => `<svg viewBox="-4 -4 104 104" class="eq e${i}" aria-hidden="true">${met(m[0], "mq" + ++gi)}<g fill="url(#mq${gi})" stroke="#12060a" stroke-width="1.4" stroke-linejoin="round">${m[4]}</g><g class="gem">${m[6] || `<path d="M24 11L35 24L24 37L13 24Z" fill="${m[2]}" stroke="#fff8" stroke-width="1"/><path d="M24 11L35 24H13Z" fill="#fff" opacity=".45"/><circle cx="24" cy="24" r="17" fill="${m[2]}" opacity=".28"/>`}</g></svg>`;
  const crest = m => `<svg viewBox="${m[5] ? "-2 -13 164 60" : "0 0 160 40"}" class="cst ${m[5] ? "gr" : ""}" aria-hidden="true">${met(m[0], "mq" + ++gi)}<g fill="url(#mq${gi})" stroke="#12060a" stroke-width="1.2" stroke-linejoin="round">${m[5] || `<path d="M80 38C70 26 44 20 4 6C36 6 56 6 68 2H92C104 6 124 6 156 6C116 20 90 26 80 38Z"/>`}</g>${m[5] ? "" : `<path class="gem" d="M80 5L91 17L80 32L69 17Z" fill="${m[2]}" stroke="#fff9" stroke-width="1"/><path d="M80 5L91 17H69Z" fill="#fff" opacity=".45"/>`}</svg>`;
  const marco = (k, peq) => { const m = M[k] || M.real; return `<div class="mpr ${peq ? "peq" : ""} k-${M[k] ? k : "real"}" style="--m:${m[0]};--l:${m[1]}" ${peq ? "" : `data-chi="${m[3]}" data-chn=".55"`}><i class="ar"></i><i class="lz"></i>${peq === 2 ? "" : [0, 1, 2, 3].map(i => esq(m, i)).join("")}${peq ? "" : crest(m)}</div>`; };
  document.head.insertAdjacentHTML("beforeend", `<style>
@property --gi{syntax:"<angle>";inherits:false;initial-value:0deg}
canvas[data-fdo]{position:absolute;inset:0;width:100%;height:100%;z-index:-1;opacity:0;transition:opacity .4s}canvas[data-fdo].ya{opacity:1}
.mpr{position:absolute!important;inset:0;z-index:4!important;pointer-events:none;border-radius:inherit;filter:drop-shadow(0 0 7px color-mix(in srgb,var(--l) 55%,transparent))}
.mpr .ar,.mpr .lz{position:absolute;inset:0;border-radius:inherit;padding:9px;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);-webkit-mask:linear-gradient(#000 0 0) content-box xor,linear-gradient(#000 0 0)}
.mpr .ar{background:linear-gradient(135deg,var(--m));box-shadow:inset 0 0 0 1.5px #12060a}.mpr .ar::after{content:"";position:absolute;inset:3px;border-radius:inherit;border:1px solid #0007}
.mpr .lz{background:conic-gradient(from var(--gi),transparent 0 62%,var(--l) 78%,#fff 84%,transparent 86%);animation:corre 5s linear infinite;mix-blend-mode:screen}@keyframes corre{to{--gi:360deg}}
.mpr .eq{position:absolute;width:clamp(62px,9vw,104px);height:auto;left:-3px;top:-3px;overflow:visible}.mpr .e1{left:auto;right:-3px;transform:scaleX(-1)}.mpr .e2{top:auto;bottom:-3px;transform:scaleY(-1)}.mpr .e3{left:auto;top:auto;right:-3px;bottom:-3px;transform:scale(-1)}
.mpr .cst{position:absolute;left:50%;top:-2px;width:clamp(120px,20vw,190px);transform:translateX(-50%)}.mpr .cst.gr{width:clamp(130px,23vw,214px);top:0}.mpr .gem{animation:late2 2.6s ease-in-out infinite;transform-box:fill-box}@keyframes late2{50%{filter:brightness(1.9) drop-shadow(0 0 5px var(--l))}}
.mpr.peq .ar,.mpr.peq .lz{padding:5px}.mpr.peq .eq{width:44px}.mpr.peq .e2,.mpr.peq .e3{width:34px}
html.quieto .mpr *{animation:none}
</style>`);
  window.fondos = {S, hay: k => !!S[k], lienzo: k => S[k] ? `<canvas data-fdo="${k}" aria-hidden="true"></canvas>` : "", marco, M, _p: pinta, get estado() { return {si: !!gl, no, caidas, esc: esc_}; }, _pierde: () => gl?.getExtension("WEBGL_lose_context")?.loseContext()}; mira();
})();
