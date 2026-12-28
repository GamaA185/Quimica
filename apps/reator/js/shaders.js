/* Shaders GLSL (WebGL 2): reator de vidro com camisa, líquido que muda de cor com a temperatura e luz de estúdio */
const SHADERS = {
// cena por campos de distância; o raio atravessa o vidro, refrata no líquido e sai do outro lado
cena: `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
out vec4 outC;
uniform vec2 uRes;uniform int uFrame;uniform float uAcc,uMix,uDark,uGiro,uJato,uFluxo,uAgua,uTime,uBolha,uVapor,uAlarme,uCorre,uVolante;
uniform vec3 uBg,uCor,uRo;uniform sampler2D uPrev;
const vec3 L=vec3(-.473,.788,.394);const float FY=-1.25,JT=.2,LV=.48,JX=-.34;
uint sd;float rnd(){sd=sd*747796405u+2891336453u;uint w=((sd>>((sd>>28u)+4u))^sd)*277803737u;return float((w>>22u)^w)*2.3283064e-10;}
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// cilindro de topo reto e fundo abaulado
float vaso(vec3 p,float R,float yb,float yt,float r){vec2 c=vec2(length(p.xz)-(R-r),yb+r-p.y);return max(length(max(c,0.))+min(max(c.x,c.y),0.)-r,p.y-yt);}
float cylY(vec3 p,float r,float a,float b){return max(length(p.xz)-r,max(a-p.y,p.y-b));}
float cano(vec3 p,vec3 a,vec3 b,float r){vec3 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.))-r;}
float dentro(vec3 p){return vaso(p,.585,-.605,9.,.325);}
float nivel(vec3 p){float r=length(p.xz);return LV-.045*exp(-r*r*14.)*uGiro+.006*sin(p.x*17.+uTime*5.)*sin(p.z*15.-uTime*4.)*uGiro;}
float corpo(vec3 p){float d=min(vaso(p,.80,-.80,JT,.48),vaso(p,.60,-.62,nivel(p),.34));
  if(uJato>0.)d=min(d,max(length(p.xz-vec2(JX,0))-uJato*(1.+.1*sin(p.y*36.+uTime*26.)),max(LV-.03-p.y,p.y-.9)));return d;}
// agitador: eixo e duas turbinas de quatro pás
float pas(vec3 p){float c=cos(uTime*uGiro*6.),s=sin(uTime*uGiro*6.);p.xz=mat2(c,-s,s,c)*p.xz;float d=max(length(p.xz)-.024,max(-.46-p.y,p.y-.95));
  p.y=p.y<-.13?p.y+.37:p.y-.1;d=min(d,cylY(p,.17,-.008,.008));vec3 q=abs(p);if(q.x<q.z)q.xz=q.zx;q-=vec3(.235,0,0);vec3 b=abs(q)-vec3(.09,.062,.006);return min(d,length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.)-.004);}
// peças de tubulação: curva de 90° entre as direções a e b, par de flanges com parafusos (eixo y) e válvula com volante
float cot(vec3 p,vec3 o,vec3 a,vec3 b,float R,float r){vec3 q=p-o-R*(a+b);float x=dot(q,a),y=dot(q,b);if(x>0.||y>0.)return 9.;return length(vec2(length(vec2(x,y))-R,dot(q,cross(a,b))))-r;}
float flg(vec3 q,float R){float r=length(q.xz),h=abs(q.y),d=max(max(r-R,h-.03),-max(h-.004,R*.62-r)),a=atan(q.z,q.x)*6./6.2832,c=(floor(a)+.5)*6.2832/6.;return min(d,max(length(q.xz-R*.79*vec2(cos(c),sin(c)))-.012,h-.043));}
vec3 eixo(vec3 q,vec3 d){vec3 n=cross(d,vec3(0,1,0));return vec3(q.y,dot(q,d),dot(q,n));}
vec2 valv(vec3 q,float g){float c=cos(g),s=sin(g),d=min(length(q*vec3(1.,1.15,1.))-.088,min(cylY(q,.045,.05,.13),cylY(q,.016,.1,.235)));vec3 w=q-vec3(0,.225,0);w.xz=mat2(c,-s,s,c)*w.xz;
  float v=length(vec2(length(w.xz)-.098,w.y))-.013;vec3 b=abs(w);v=min(v,max(max(min(b.x,b.z)-.009,b.y-.008),max(b.x,b.z)-.098));return d<v?vec2(d,1.):vec2(v,10.);}
float cx(vec3 p,vec3 a,vec3 b){vec3 q=abs(p-(a+b)*.5)-(b-a)*.5;return length(max(q,0.));}
void junta(inout vec2 h,float d,float m){if(d<h.x)h=vec2(d,m);}
// materiais dos trechos de vidro com líquido: 6 alimentação, 7 produto, 8 água fria, 9 água que volta
const vec3 NB=vec3(.936,0,-.351);
vec2 tubos(vec3 p){vec2 h=vec2(9.,1.);float d,c;vec3 q;
  // alimentação: sobe pela esquerda, passa pela válvula e desce na tampa
  c=min(cx(p,vec3(-1.53,FY,-.15),vec3(-1.23,1.55,.15)),cx(p,vec3(-1.4,.9,-.15),vec3(-.2,1.68,.15)));if(c>.12)h.x=min(h.x,c);else{
    junta(h,cano(p,vec3(-1.38,-1.12,0),vec3(-1.38,1.2,0),.046),6.);junta(h,cano(p,vec3(-1.2,1.4,0),vec3(-.52,1.4,0),.046),6.);
    d=min(cot(p,vec3(-1.38,1.4,0),vec3(0,-1,0),vec3(1,0,0),.16,.056),cot(p,vec3(JX,1.4,0),vec3(-1,0,0),vec3(0,-1,0),.16,.056));d=min(d,cano(p,vec3(JX,1.24,0),vec3(JX,.9,0),.056));d=max(d,-cylY(p-vec3(JX,0,0),.036,.8,1.));
    d=min(d,min(cylY(p-vec3(-1.38,0,0),.13,FY,FY+.035),cylY(p-vec3(-1.38,0,0),.06,FY,-1.08)));d=min(d,min(flg(p-vec3(-1.38,1.2,0),.105),flg(p-vec3(-1.38,-1.06,0),.105)));d=min(d,flg(p-vec3(JX,1.13,0),.105));
    q=p-vec3(-1.17,1.4,0);d=min(d,flg(q.yxz,.105));q=p-vec3(-.86,1.4,0);d=min(d,min(flg((q+vec3(.115,0,0)).yxz,.1),flg((q-vec3(.115,0,0)).yxz,.1)));junta(h,d,1.);vec2 v=valv(q,.4);junta(h,v.x,v.y);}
  // produto: sai pelo fundo, passa pela válvula e vai para a direita
  c=cx(p,vec3(-.13,FY,-.15),vec3(1.53,-.74,.15));if(c>.12)h.x=min(h.x,c);else{
    junta(h,cano(p,vec3(.2,-1.04,0),vec3(1.24,-1.04,0),.05),7.);
    d=min(cano(p,vec3(0,-.76,0),vec3(0,-.9,0),.06),cot(p,vec3(0,-1.04,0),vec3(0,1,0),vec3(1,0,0),.14,.06));d=min(d,cot(p,vec3(1.38,-1.04,0),vec3(-1,0,0),vec3(0,-1,0),.13,.06));d=min(d,min(cylY(p-vec3(1.38,0,0),.06,FY,-1.16),cylY(p-vec3(1.38,0,0),.13,FY,FY+.035)));
    d=min(d,flg(p-vec3(0,-.86,0),.11));q=p-vec3(.2,-1.04,0);d=min(d,flg(q.yxz,.11));q=p-vec3(1.22,-1.04,0);d=min(d,flg(q.yxz,.11));q=p-vec3(.72,-1.04,0);d=min(d,min(flg((q+vec3(.115,0,0)).yxz,.105),flg((q-vec3(.115,0,0)).yxz,.105)));junta(h,d,1.);vec2 v=valv(q,0.);junta(h,v.x,v.y);}
  // água fria: sobe na frente, à esquerda, e entra embaixo da camisa; o volante gira com a vazão
  c=cx(p,vec3(-1.36,FY,.2),vec3(-.7,-.28,.76));if(c>.12)h.x=min(h.x,c);else{
    vec3 o=vec3(-1.2,-.42,.45);q=p-vec3(-1.2,0,.45);junta(h,cano(p,vec3(-1.2,-1.12,.45),vec3(-1.2,-.58,.45),.043),8.);junta(h,cano(p,o+NB*.16,o+NB*.5,.043),8.);
    d=min(cot(p,o,vec3(0,-1,0),NB,.15,.052),min(cylY(q,.12,FY,FY+.035),cylY(q,.056,FY,-1.1)));d=min(d,flg(q-vec3(0,-.6,0),.095));d=min(d,flg(eixo(p-o-NB*.4,NB),.095));d=min(d,min(flg(q-vec3(0,-.96,0),.095),flg(q-vec3(0,-.75,0),.095)));junta(h,d,3.);vec3 k=q-vec3(0,-.855,0);vec2 v=valv(vec3(k.x,k.z,-k.y),uVolante);junta(h,v.x,v.y==1.?3.:v.y);}
  // água que volta: sai em cima da camisa, atrás, à direita
  c=cx(p,vec3(.7,FY,-.62),vec3(1.36,.2,-.1));if(c>.12)h.x=min(h.x,c);else{
    vec3 o=vec3(1.2,.05,-.45),b=-NB;q=p-vec3(1.2,0,-.45);junta(h,cano(p,vec3(1.2,-1.12,-.45),vec3(1.2,-.11,-.45),.043),9.);junta(h,cano(p,o+b*.16,o+b*.5,.043),9.);
    d=min(cot(p,o,vec3(0,-1,0),b,.15,.052),min(cylY(q,.12,FY,FY+.035),cylY(q,.056,FY,-1.1)));d=min(d,min(flg(q-vec3(0,-.13,0),.095),flg(q-vec3(0,-1.06,0),.095)));d=min(d,flg(eixo(p-o-b*.4,b),.095));junta(h,d,3.);}
  return h;}
// x: distância, y: material (1 aço, 2 motor, 3 cano de água, 4 disco, 5 lâmpada, 6 a 9 vidro com líquido, 10 volante)
vec2 solido(vec3 p){vec2 h;float r=length(p.xz),d;
  h=vec2(max(abs(r-.80)-.055,abs(p.y-JT)-.03)-.008,1.);
  d=min(cylY(p,.75,.92,.985),max(length(vec3(p.x,(p.y-.985)*2.6,p.z))-.62,.98-p.y)*.6);d=max(d,-(max(r-.585,p.y-.94)));h.x=min(h.x,d-.006);
  float a=atan(p.z,p.x)*8./6.2832,ca=(floor(a)+.5)*6.2832/8.;d=length(p-vec3(cos(ca)*.69,.99,sin(ca)*.69))-.03;h.x=min(h.x,d);
  vec3 q=p;q.x=abs(q.x);d=min(cano(q,vec3(.76,JT,.46),vec3(.86,FY,.52),.032),cano(p,vec3(0,JT,-.88),vec3(0,FY,-1.),.032));h.x=min(h.x,d);
  d=min(cylY(p,.09,1.1,1.36),cylY(p,.028,.5,1.2));h.x=min(h.x,d);
  vec2 tb=tubos(p);if(tb.x<h.x)h=tb;
  d=min(cylY(p,.17,1.36,1.70)-.012,cylY(p,.12,1.70,1.74));if(d<h.x)h=vec2(d,2.);
  q=p-vec3(.38,0,.1);d=min(cylY(q,.055,1.,1.42),cylY(q,.1,1.2,1.225));d=max(d,-cylY(q,.042,1.3,1.6));if(d<h.x)h=vec2(d,1.);
  d=min(cylY(q,.1,1.225,1.25),uVapor>0.?9.:cylY(q,.044,1.38,1.395));if(d<h.x)h=vec2(d,4.);
  d=length(p-vec3(0,1.78,0))-.058;if(d<h.x)h=vec2(d,5.);return h;}
float painel(vec3 d,vec3 c,vec3 u,vec3 v,vec2 s,float e){float k=dot(d,c);if(k<=0.)return 0.;vec3 q=d/k-c;vec2 p=abs(vec2(dot(q,u),dot(q,v)))-s;return 1.-smoothstep(-e,e,max(p.x,p.y));}
vec3 env(vec3 d){vec3 c=mix(uBg*.5,uBg,d.y*.5+.5),u=normalize(cross(vec3(0,1,0),L)),v=cross(L,u);c+=vec3(5.,4.9,4.7)*painel(d,L,u,v,vec2(.4,.3),.03);
  vec3 S=normalize(vec3(.93,.2,.28));u=normalize(cross(vec3(0,1,0),S));v=cross(S,u);c+=vec3(2.6,2.7,2.9)*painel(d,S,u,v,vec2(.1,.85),.03);
  vec3 T=normalize(vec3(-.9,.1,-.3));u=normalize(cross(vec3(0,1,0),T));v=cross(T,u);return c+vec3(1.5)*painel(d,T,u,v,vec2(.12,.8),.05);}
vec3 basis(vec3 n,float a,float b){float s=n.z<0.?-1.:1.,q=-1./(s+n.z),r=n.x*n.y*q;return vec3(1.+s*n.x*n.x*q,s*r,-s*n.x)*a+vec3(r,s+n.y*n.y*q,-n.y)*b+n*sqrt(max(0.,1.-a*a-b*b));}
vec3 absorve(){return (1.-uCor)*2.2;}
// luz até o ponto: o aço faz sombra, o líquido colore
vec3 luz(vec3 p){vec3 l=L;if(uAcc>.5){float a=6.2832*rnd(),r=.2*sqrt(rnd());l=basis(L,r*cos(a),r*sin(a));}float o=1.,len=0.,t=.03;
  for(int i=0;i<26;i++){vec3 q=p+l*t;float s=solido(q).x;o=min(o,clamp(.5+12.*s/(t+.25),0.,1.));if(dentro(q)<0.&&q.y<LV)len+=.1;t+=clamp(s,.05,.14);if(o<.01||q.y>1.9)break;}
  return o*exp(-absorve()*len*.9)*(1.-.18*min(len*2.,1.));}
vec3 fundo(vec3 rd){return uBg*mix(1.02,.62,smoothstep(-.05,.5,rd.y));}
vec3 nSolido(vec3 p){vec2 e=vec2(.001,-.001);return normalize(e.xyy*solido(p+e.xyy).x+e.yyx*solido(p+e.yyx).x+e.yxy*solido(p+e.yxy).x+e.xxx*solido(p+e.xxx).x);}
vec3 nCorpo(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*corpo(p+e.xyy)+e.yyx*corpo(p+e.yyx)+e.yxy*corpo(p+e.yxy)+e.xxx*corpo(p+e.xxx));}
vec3 piso(vec3 p){float r=length(p.xz),ao=1.-.45*exp(-max(0.,solido(p).x)*4.)-.25*exp(-r*r*1.6);vec3 T=luz(p+vec3(0,.01,0));float poca=mix(1.,1.+.9*exp(-r*r*.12),uDark);
  vec3 c=uBg*poca*(mix(.32,.22,uDark)*ao+mix(.74,.8,uDark)*T);c+=vec3(.9,.03,.02)*uAlarme*exp(-r*r*.7)*.1;return mix(c,uBg*1.01,smoothstep(3.5,10.,r));}
vec3 metal(vec3 p,vec3 rd,vec3 n,float m){vec3 alb=vec3(.21,.215,.225);float f0=.5;if(m==2.){alb=vec3(.05,.055,.065);f0=.06;}else if(m==3.){alb=vec3(.02,.13,.34);f0=.06;}else if(m==4.||m==10.){alb=vec3(.75,.40,.02);f0=.1;}
  else if(m>5.5){ // vidro com líquido: riscos claros correm no sentido do fluxo
    float s=m==6.?p.x+p.y:m==7.?p.x:m==8.?p.x+p.y:p.x-p.y,f=m<7.5?uCorre:uFluxo*1.4,cheio=m<7.5?1.:uAgua,nv=max(dot(n,-rd),0.);alb=m==6.?vec3(.36,.60,.66):m==7.?pow(uCor,vec3(1.3))*.8:m==8.?vec3(.05,.30,.62):vec3(.16,.42,.62);
    float b=smoothstep(.55,1.,sin(s*24.-f)*.6+.4*sin(s*41.-f*1.7+dot(n,vec3(2.,1.,3.))));alb=mix(vec3(.42,.44,.45),alb*(1.+.9*b),cheio)*mix(.5,1.08,smoothstep(0.,.7,nv));f0=.045;}
  else if(m==5.)return mix(vec3(.22,.02,.02),vec3(2.6,.10,.06),uAlarme)+env(reflect(rd,n))*.05;
  float ao=1.;for(int i=1;i<=3;i++){float h=float(i)*.07;ao-=max(0.,h-min(solido(p+n*h).x,p.y+n.y*h-FY))*(1.8/float(i));}ao=clamp(ao,.3,1.);
  vec3 T=dot(n,L)>0.?luz(p+n*.012):vec3(0),c=alb*(vec3(1.25)*max(dot(n,L),0.)*T+mix(uBg*.42,uBg*.8,n.y*.5+.5)*ao+.03),r=reflect(rd,n);float fr=f0+(1.-f0)*pow(1.-max(dot(n,-rd),0.),5.);
  vec3 e=env(r);if(r.y<0.)e=mix(e,uBg*.7,.8);c+=min(e,vec3(4.))*fr*ao*mix(vec3(1),vec3(.86,.88,.9),step(m,1.));return c+vec3(1.2,.05,.03)*uAlarme*exp(-distance(p,vec3(0,1.78,0))*5.);}
vec3 opaco(vec3 ro,vec3 rd){float t=0.;for(int i=0;i<44;i++){vec3 p=ro+rd*t;vec2 h=solido(p);if(h.x<.002)return metal(p,rd,nSolido(p),h.y);t+=h.x;if(t>8.)break;}
  return rd.y<-.001?piso(ro+rd*(FY-ro.y)/rd.y):fundo(rd);}
// bolhas em colunas que sobem; só existem dentro do líquido quente
float bolhas(vec3 q){if(uBolha<.01)return 9.;vec2 c=floor(q.xz/.15);float h=hash(vec3(c,3.)),y=q.y-uTime*(.35+.3*h)+h*3.7,k=floor(y/.19);float g=hash(vec3(c,k));if(g>uBolha*.85)return .06;
  vec3 o=vec3((c.x+.5+.4*(g-.5))*.15,(k+.5)*.19,(c.y+.5+.4*(h-.5))*.15);return length(vec3(q.x,y,q.z)-o)-(.012+.022*fract(g*7.)*(.4+.6*uBolha));}
vec3 miolo(inout vec3 ro,inout vec3 rd,vec3 p,inout vec3 T,out bool fim){vec3 col=vec3(0),n=nCorpo(p);fim=false;if(dot(n,rd)>0.)n=-n;float fr=.03+.97*pow(1.-max(dot(n,-rd),0.),5.);vec3 r=reflect(rd,n),e=env(r);if(r.y<0.)e=uBg*.6;col+=T*min(e,vec3(5.))*fr;T*=1.-fr;
  vec3 d=refract(rd,n,1./1.33),q=p+d*.006;float antes=dentro(q);vec3 ab=absorve();
  for(int b=0;b<2;b++){
    for(int i=0;i<46;i++){float l=-corpo(q),in_=dentro(q);
      if(in_*antes<0.){vec3 m=normalize(vec3(q.x,0,q.z));float f=pow(1.-abs(dot(m,d)),4.);T*=1.-.45*f;col+=T*uBg*.25*f;}antes=in_;
      float k=in_<0.?pas(q):9.;if(k<.003){vec3 m=normalize(vec3(pas(q+vec3(.002,0,0))-pas(q-vec3(.002,0,0)),pas(q+vec3(0,.002,0))-pas(q-vec3(0,.002,0)),pas(q+vec3(0,0,.002))-pas(q-vec3(0,0,.002))));
          vec3 v=min(env(reflect(d,m)),vec3(2.5));col+=T*(vec3(.42)*(.35+.75*max(dot(m,L),0.))+v*.3)*mix(vec3(1),uCor,.6);fim=true;return col;}
      if(l<.0012)break;float st=clamp(min(l,k),.005,.09);
      if(in_<0.&&q.y<LV+.01){float z=bolhas(q);if(z<.004){col+=T*(uBg*.55+.25)*.8;T*=.55;st=.05;}else if(uBolha>.01)st=min(st,max(z,.012));
        float s=1.-exp(-st*2.1);col+=T*pow(uCor,vec3(1.7))*s*(.26+.34*max(0.,dot(normalize(vec3(q.x,.25,q.z)),L))+.22*smoothstep(-.6,.5,q.y))*mix(1.,.62,uDark);T*=exp(-ab*st*1.25);}
      else if(in_<0.)T*=exp(-vec3(.5,.12,.08)*st);
      else{float a=atan(q.z,q.x),w=uAgua*smoothstep(.7,1.,sin(q.y*30.+a-uFluxo));T*=exp(-vec3(.95,.24,.10)*st*mix(.25,1.,uAgua));col+=T*vec3(.55,.8,.95)*w*st*.7*mix(1.,.4,uDark);}
      q+=d*st;}
    vec3 m=nCorpo(q);if(dot(m,d)>0.)m=-m;vec3 o=refract(d,m,1.33);if(dot(o,o)>.1){ro=q+o*.01;rd=o;return col;}d=reflect(d,m);q+=d*.012;}
  col+=T*uBg*.6;fim=true;return col;}
vec3 traca(vec3 ro,vec3 rd,out float tz){vec3 col=vec3(0),T=vec3(1);float t=0.;tz=1e5;bool g1=false;
  for(int ev=0;ev<4;ev++){float tf=rd.y<-.001?(FY-ro.y)/rd.y:1e5;int hit=0;vec2 s;bool eixo=false;float ant=1.;
    for(int i=0;i<84;i++){vec3 p=ro+rd*t;s=solido(p);float c=corpo(p),g=max(abs(length(p.xz)-.607)-.004,max(JT-p.y,p.y-.93)),x=p.y>LV&&length(p.xz)<.5?pas(p):9.,d=min(min(s.x,x),min(c,g));
      if(d<.0016){hit=d==s.x||d==x?1:d==c?3:2;eixo=d==x;break;}t+=d*.96;if(t>tf){hit=4;t=tf;break;}if(t>13.)break;}
    if(tz>1e4)tz=t;vec3 p=ro+rd*t;
    if(hit==0)return col+T*fundo(rd);if(hit==4)return col+T*piso(p);
    if(hit==1)return col+T*metal(p,rd,eixo?normalize(vec3(p.x,0,p.z)):nSolido(p),eixo?1.:s.y);
    if(hit==2){vec3 n=normalize(vec3(p.x,0,p.z));if(dot(n,rd)>0.)n=-n;float nv=max(dot(n,-rd),0.),fr=.04+.96*pow(1.-nv,5.);vec3 r=reflect(rd,n),e=env(r);if(r.y<0.)e=mix(e,uBg*.7,.7);
      col+=T*min(e,vec3(5.))*fr*.85;T*=mix(vec3(.34,.40,.40),vec3(.985,.99,.99),smoothstep(0.,.5,nv))*(1.-fr*.6);t+=min(.014/max(nv,.2),.06);continue;}
    bool fim;vec3 o=ro,q=rd;col+=miolo(o,q,p,T,fim);if(fim||max(T.r,max(T.g,T.b))<.02)return col;return col+T*opaco(o,q);}
  return col+T*opaco(ro+rd*t,rd);}
// jato de vapor quando o disco abre
vec4 vapor(vec3 ro,vec3 rd,float tz){vec3 b=vec3(.38,1.42,.1);float t0=max(0.,dot(b-ro,rd)-1.1),st=.11,a=0.;vec3 c=vec3(0);t0+=st*(uAcc>.5?rnd():.5);for(int i=0;i<20;i++){float t=t0+float(i)*st;if(t>tz)break;vec3 p=ro+rd*t-b;if(p.y<0.)continue;
  p.x-=p.y*p.y*.22;float w=.05+.34*p.y,r=length(p.xz);if(r>w*1.6)continue;float n=noise(vec3(p.x,p.y-uTime*2.6,p.z)*vec3(6.,4.,6.))*.65+noise(vec3(p.x,p.y-uTime*3.4,p.z)*13.)*.35;float g=(1.-a)*clamp(smoothstep(w*1.6,w*.2,r)*(n*1.9-.3)*st*(15./(1.+p.y*1.6)),0.,1.);a+=g;c+=g*mix(.34,1.5,clamp(.5-p.x*1.4/w*.5+(n-.5)*1.3,0.,1.))*vec3(1.,1.,1.02);}
  return vec4(c/max(a,1e-3)*mix(1.,.5,uDark),a*uVapor);}
void main(){vec2 px=gl_FragCoord.xy;sd=uint(px.x)*1973u+uint(px.y)*9277u+uint(uFrame)*26699u+1u;rnd();rnd();
  vec2 jt=uMix<.6?vec2(rnd(),rnd()):vec2(.5),uv=(floor(px)+jt)*2./uRes-1.;float as=uRes.x/uRes.y,k=max(1.,.86/as);uv*=vec2(as,1.)*k;
  vec3 ta=vec3(0,.23,0),f=normalize(ta-uRo),rt=normalize(cross(f,vec3(0,1,0))),up=cross(rt,f),rd=normalize(f+.272*(rt*uv.x+up*uv.y));float tz;
  vec3 col=traca(uRo,rd,tz);if(uVapor>0.){vec4 v=vapor(uRo,rd,tz);col=mix(col,v.rgb,v.a);}if(any(isnan(col))||any(isinf(col)))col=uBg;col=clamp(col,0.,8.);
  vec3 pv=uFrame>0?texelFetch(uPrev,ivec2(px),0).rgb:col;outC=vec4(mix(pv,col,uFrame>0?uMix:1.),1.);}`,
// tom, vinheta e granulado
tela: `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D uT;uniform vec2 uRes;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uT,u).rgb;vec2 q=u-.5;c*=1.-.2*dot(q,q);c=c*(1.+c*.06)/(1.+c*.16);c=pow(max(c,0.),vec3(1./2.2));
  float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(d-.5)/255.,1);}`,
};
