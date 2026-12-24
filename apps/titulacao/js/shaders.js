/* Shaders GLSL (WebGL 2): bancada com vidro, líquido que refrata e absorve, e luz de estúdio */
const SHADERS = {
// cena por campos de distância; cada raio atravessa vidro e líquido em camadas
cena: `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
out vec4 outC;
uniform vec2 uRes;uniform int uFrame;uniform float uAcc,uDark,uLev,uValve,uDrop,uStream,uPlume,uSpin,uTime;
uniform vec3 uBg,uAbs,uAbsP;uniform sampler2D uPrev;
const vec3 L=vec3(-.473,.788,.394);const float FY=-.44,TIP=1.47;
uint sd;float rnd(){sd=sd*747796405u+2891336453u;uint w=((sd>>((sd>>28u)+4u))^sd)*277803737u;return float((w>>22u)^w)*2.3283064e-10;}
const vec2 PF[5]=vec2[5](vec2(-.3,0.),vec2(.58,0.),vec2(.16,.95),vec2(.16,1.4),vec2(-.3,1.4));
float flask(vec3 p){vec2 q=vec2(length(p.xz),p.y-.035);float d=dot(q-PF[0],q-PF[0]),s=1.;
  for(int i=0,j=4;i<5;j=i,i++){vec2 e=PF[j]-PF[i],w=q-PF[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(q.y>=PF[i].y,q.y<PF[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;}
  return s*sqrt(d)-.035;}
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cylY(vec3 p,float r,float a,float b){return max(length(p.xz)-r,max(a-p.y,p.y-b));}
float liquid(vec3 p){float d=max(flask(p)+.03,p.y-uLev);
  if(uStream>0.)d=min(d,max(length(p.xz)-uStream*(1.+.12*sin(p.y*40.+uTime*30.)),max(uLev-.02-p.y,p.y-TIP)));
  if(uDrop>-1.){vec3 q=p-vec3(0,uDrop,0);q.y*=.8;d=min(d,length(q)-.03);}
  return d;}
float glass(vec3 p){float f=max(abs(flask(p))-.004,p.y-1.34);
  vec2 lip=vec2(length(p.xz)-.2,p.y-1.34);f=min(f,length(lip)-.018);
  float r=length(p.xz),t=max(abs(r-.092)-.004,1.93-p.y);
  float c=max(abs(r-mix(.03,.092,clamp((p.y-1.82)/.11,0.,1.)))*.8-.004,max(1.82-p.y,p.y-1.93));
  float b=max(abs(r-mix(.014,.03,clamp((p.y-TIP)/.14,0.,1.)))-.004,max(TIP-p.y,p.y-1.82));
  return min(f,min(t,min(c,b)));}
// x: distância, y: material (2 base, 3 metal, 4 torneira, 5 teflon, 6 botão)
vec2 solid(vec3 p){vec2 h=vec2(rbox(p-vec3(0,-.235,.02),vec3(.8,.195,.66),.07),2.);float d;
  d=rbox(p-vec3(0,-.022,.02),vec3(.64,.022,.6),.02);if(d<h.x)h=vec2(d,5.);
  vec3 k=p-vec3(.46,-.25,.68);d=max(length(k.xy)-.075,abs(k.z)-.045)-.012;if(d<h.x)h=vec2(d,6.);
  d=length(p.xz-vec2(.98,-.62))-.032;if(d<h.x)h=vec2(d,3.);
  vec3 c=p-vec3(.0,2.28,0);vec3 e=vec3(.98,0,-.62);float u=clamp(dot(c,e)/dot(e,e),.1,1.);d=length(c-e*u)-.026;if(d<h.x)h=vec2(d,3.);
  d=max(abs(length(c.xz)-.115)-.018,abs(c.y)-.05);if(d<h.x)h=vec2(d,3.);
  vec3 s=p-vec3(0,1.72,0);d=max(length(s.yz)-.05,abs(s.x)-.13)-.006;if(d<h.x)h=vec2(d,5.);
  s.x-=.17;float a=uValve*1.5708,ca=cos(a),sa=sin(a);s.yz=mat2(ca,-sa,sa,ca)*s.yz;d=rbox(s,vec3(.024,.038,.17),.02);if(d<h.x)h=vec2(d,4.);
  return h;}
float bar(vec3 p){p.y-=.085;float c=cos(uSpin),s=sin(uSpin);p.xz=mat2(c,-s,s,c)*p.xz;p.x-=clamp(p.x,-.13,.13);return length(p)-.034;}
float box(vec3 d,vec3 c,vec3 u,vec3 v,vec2 s,float e){float k=dot(d,c);if(k<=0.)return 0.;vec3 q=d/k-c;vec2 p=abs(vec2(dot(q,u),dot(q,v)))-s;return 1.-smoothstep(-e,e,max(p.x,p.y));}
vec3 env(vec3 d){float up=d.y*.5+.5;vec3 c=mix(uBg*.5,uBg,up);vec3 u=normalize(cross(vec3(0,1,0),L)),v=cross(L,u);
  c+=vec3(5.,4.9,4.7)*box(d,L,u,v,vec2(.4,.3),.03);
  vec3 S=normalize(vec3(.93,.2,.28));u=normalize(cross(vec3(0,1,0),S));v=cross(S,u);c+=vec3(2.6,2.7,2.9)*box(d,S,u,v,vec2(.1,.85),.03);
  vec3 T=normalize(vec3(-.9,.1,-.3));u=normalize(cross(vec3(0,1,0),T));v=cross(T,u);c+=vec3(1.5)*box(d,T,u,v,vec2(.12,.8),.05);return c;}
vec3 basis(vec3 n,float a,float b){float s=n.z<0.?-1.:1.,q=-1./(s+n.z),r=n.x*n.y*q;return vec3(1.+s*n.x*n.x*q,s*r,-s*n.x)*a+vec3(r,s+n.y*n.y*q,-n.y)*b+n*sqrt(max(0.,1.-a*a-b*b));}
vec3 lightDir(){if(uAcc<.5)return L;float a=6.2832*rnd(),r=.2*sqrt(rnd());return basis(L,r*cos(a),r*sin(a));}
// luz até o ponto: opacos fazem sombra, o líquido colore
vec3 toLight(vec3 p){vec3 l=lightDir();float o=1.,len=0.,g=0.,t=.03;for(int i=0;i<34;i++){vec3 q=p+l*t;float s=solid(q).x;o=min(o,clamp(.5+14.*s/(t+.2),0.,1.));float d=liquid(q);if(d<0.)len+=.075;if(abs(flask(q))<.04&&q.y<1.33)g+=1.;t+=.075;if(o<.01)break;}
  return o*exp(-uAbs*len*1.7)*(1.+.5*min(len,.5))*max(.72,1.-.035*g);}
vec3 back(vec3 rd){return uBg*mix(1.02,.62,smoothstep(-.05,.5,rd.y));}
vec3 solidN(vec3 p){vec2 e=vec2(.001,-.001);return normalize(e.xyy*solid(p+e.xyy).x+e.yyx*solid(p+e.yyx).x+e.yxy*solid(p+e.yxy).x+e.xxx*solid(p+e.xxx).x);}
vec3 glassN(vec3 p){vec2 e=vec2(.001,-.001);return normalize(e.xyy*glass(p+e.xyy)+e.yyx*glass(p+e.yyx)+e.yxy*glass(p+e.yxy)+e.xxx*glass(p+e.xxx));}
vec3 liqN(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*liquid(p+e.xyy)+e.yyx*liquid(p+e.yyx)+e.yxy*liquid(p+e.yxy)+e.xxx*liquid(p+e.xxx));}
vec3 floorCol(vec3 p){vec3 T=toLight(p+vec3(0,.01,0));float ao=1.-.5*exp(-max(0.,solid(p).x)*5.);float r=length(p.xz);float pool=mix(1.,1.+.9*exp(-r*r*.12),uDark);
  return mix(uBg*pool*(mix(.32,.22,uDark)*ao+mix(.74,.8,uDark)*T),uBg*1.01,smoothstep(3.5,10.,r));}
vec3 shadeSolid(vec3 p,vec3 rd,float m){vec3 n=solidN(p),alb=vec3(.50,.505,.51);float f0=.045,ro=0.;
  if(m==3.){alb=vec3(.34,.35,.37);f0=.55;}else if(m==4.)alb=vec3(.62,.03,.045);else if(m==5.)alb=vec3(.66);else if(m==6.)alb=vec3(.035);
  if(m==2.&&n.z>.8){vec2 q=p.xy-vec2(.46,-.25);float r=length(q),a=atan(q.y,q.x);if(r>.115&&r<.14&&a>-.9||r>.115&&r<.14&&a<-2.25)alb*=mix(1.,.35,step(.55,fract(a*3.2)));}
  float ao=1.;for(int i=1;i<=4;i++){float h=float(i)*.05;ao-=max(0.,h-min(solid(p+n*h).x,p.y+n.y*h-FY))*(2.2/float(i));}ao=clamp(ao,.25,1.);
  vec3 T=dot(n,L)>0.?toLight(p+n*.012):vec3(0);vec3 c=alb*(vec3(1.25)*max(dot(n,L),0.)*T+mix(uBg*.42,uBg*.8,n.y*.5+.5)*ao+.03);
  vec3 r=reflect(rd,n);float fr=f0+(1.-f0)*pow(max(0.,1.-max(dot(n,-rd),0.)),5.);vec3 e=env(r);if(r.y<0.)e=mix(e,uBg*.8,.8);return c+min(e,vec3(4.))*fr*ao;}
vec3 opaque(vec3 ro,vec3 rd){float t=0.;for(int i=0;i<70;i++){vec3 p=ro+rd*t;vec2 h=solid(p);if(h.x<.002)return shadeSolid(p,rd,h.y);t+=h.x;if(t>9.)break;}
  if(rd.y<-.001){vec3 p=ro+rd*(FY-ro.y)/rd.y;return floorCol(p);}return back(rd);}
vec3 trace(vec3 ro,vec3 rd){vec3 col=vec3(0),T=vec3(1);
  for(int ev=0;ev<9;ev++){float t=0.;int hit=0;float m=0.;float tf=rd.y<-.001?(FY-ro.y)/rd.y:1e5;
    for(int i=0;i<90;i++){vec3 p=ro+rd*t;vec2 s=solid(p);float g=glass(p),l=liquid(p);float d=min(s.x,min(g,l));
      if(d<.0015){if(s.x<=d){hit=1;m=s.y;}else if(l<=d)hit=3;else hit=2;break;}
      t+=d*.95;if(t>tf){hit=4;break;}if(t>12.)break;}
    if(hit==0){col+=T*back(rd);return col;}
    if(hit==4){col+=T*floorCol(ro+rd*tf);return col;}
    vec3 p=ro+rd*t;
    if(hit==1){col+=T*shadeSolid(p,rd,m);return col;}
    if(hit==2){vec3 n=glassN(p);if(dot(n,rd)>0.)n=-n;float nv=max(dot(n,-rd),0.),fr=.04+.96*pow(max(0.,1.-nv),5.);
      vec3 e=env(reflect(rd,n));if(reflect(rd,n).y<0.)e=mix(e,uBg*.7,.7);col+=T*min(e,vec3(5.))*fr*.85;T*=mix(vec3(.30,.36,.36),vec3(.985,.99,.99),smoothstep(0.,.5,nv))*(1.-fr*.6);
      if(p.y>1.95&&length(p.xz)<.11&&rd.z*0.+p.z>0.){float y=p.y*22.,f=abs(fract(y)-.5)/22.;float M=mod(floor(y),5.);float w=M<.5?1.1:.55;float a=atan(p.x,p.z);if(a>-.25&&a<-.25+w&&f<.004)T*=.12;}
      ro=p+rd*min(.013/max(nv,.2),.05);continue;}
    // dentro do líquido
    vec3 n=liqN(p);if(dot(n,rd)>0.)n=-n;float nv=max(dot(n,-rd),0.),fr=.02+.98*pow(max(0.,1.-nv),5.);vec3 r=reflect(rd,n);vec3 e=env(r);if(r.y<0.)e=uBg*.6;col+=T*min(e,vec3(5.))*fr;T*=1.-fr;
    vec3 d=refract(rd,n,1./1.33);vec3 q=p+d*.006;float len=0.;vec3 tau=vec3(0);bool stop=false;
    for(int b=0;b<3;b++){bool out_=false;
      for(int i=0;i<44;i++){float l=-liquid(q),k=bar(q);if(k<.003){vec3 en=vec2(.001,-.001).xyy;vec3 bn=normalize(vec3(bar(q+vec3(.002,0,0))-bar(q-vec3(.002,0,0)),bar(q+vec3(0,.002,0))-bar(q-vec3(0,.002,0)),bar(q+vec3(0,0,.002))-bar(q-vec3(0,0,.002))));
          col+=T*exp(-tau)*vec3(.88)*(.45+.65*max(dot(bn,L),0.))*exp(-uAbs*max(0.,uLev-q.y)*1.);return col;}
        if(l<.0012){out_=true;break;}float st=clamp(min(l,k),.004,uPlume>.01?.05:.3);vec3 h=q+d*st*.5;float pd=0.;
        if(uPlume>.01){vec3 z=h-vec3(0,uLev-.07,0);float w=(1.-z.y*4.)*2.4+uTime*2.;z.x+=.05*sin(w+z.y*22.);z.z+=.05*cos(w*1.1+z.y*17.);pd=uPlume*exp(-dot(z.xz,z.xz)/(.004+.03*max(0.,-z.y)))*smoothstep(-.42,-.05,z.y);}
        tau+=mix(uAbs,uAbsP,clamp(pd,0.,1.))*st;len+=st;q+=d*st;}
      vec3 m2=liqN(q);if(dot(m2,d)>0.)m2=-m2;vec3 o=refract(d,m2,1.33);
      if(dot(o,o)>.1){ro=q+o*.008;rd=o;stop=true;break;}
      d=reflect(d,m2);q+=d*.01;}
    col+=T*exp(-uAbs*.75)*mix(.03,.34,uDark)*(1.-exp(-len*3.5))*min(1.,max(uAbs.r,max(uAbs.g,uAbs.b))*.35);T*=exp(-tau);if(!stop){col+=T*uBg*.75;return col;}
    if(max(T.r,max(T.g,T.b))<.02)return col;}
  return col+T*opaque(ro,rd);}
void main(){vec2 px=gl_FragCoord.xy;sd=uint(px.x)*1973u+uint(px.y)*9277u+uint(uFrame)*26699u+1u;rnd();rnd();
  vec2 jt=uAcc>.5?vec2(rnd(),rnd()):vec2(.5),uv=(floor(px)+jt)*2./uRes-1.;float as=uRes.x/uRes.y;float k=max(1.,.62/as);uv*=vec2(as,1.)*k;
  vec3 ro=vec3(-.9,2.05,6.4),ta=vec3(.02,.70,0),f=normalize(ta-ro),rt=normalize(cross(f,vec3(0,1,0))),up=cross(rt,f);vec3 rd=normalize(f+.238*(rt*uv.x+up*uv.y));
  vec3 col=trace(ro,rd);if(any(isnan(col))||any(isinf(col)))col=uBg;col=max(col,0.);
  vec3 pv=uFrame>0&&uAcc>.5?texelFetch(uPrev,ivec2(px),0).rgb:vec3(0);float n=uAcc>.5?float(uFrame):0.;outC=vec4((pv*n+min(col,vec3(8.)))/(n+1.),1.);}`,
// tom, vinheta e granulado
tela: `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D uT;uniform vec2 uRes;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uT,u).rgb;vec2 q=u-.5;c*=1.-.2*dot(q,q);c=c*(1.+c*.06)/(1.+c*.16);c=pow(max(c,0.),vec3(1./2.2));
  float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(d-.5)/255.,1);}`,
};
