/* Shaders GLSL (WebGL 2): pastilha porosa cortada, colorida pela concentração calculada */
const SHADERS = {
cena: `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
out vec4 outC;
uniform vec2 uRes;uniform int uFrame,uForma,uCorte;uniform float uAcc,uDark,uCasca,uVer,uDist,uTan;uniform vec3 uBg;uniform mat3 uR;uniform sampler2D uPrev,uPerfil;
const vec3 L=vec3(-.473,.788,.394),AGUA=vec3(.0,.30,.42);const float FY=-1.34;
uint sd;float rnd(){sd=sd*747796405u+2891336453u;uint w=((sd>>((sd>>28u)+4u))^sd)*277803737u;return float((w>>22u)^w)*2.3283064e-10;}
vec3 h3(vec3 p){uvec3 q=uvec3(ivec3(floor(p))+ivec3(4096));q=q*1664525u+1013904223u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;return vec3(q)*2.3283064e-10;}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float r=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,o);r+=h3(i+o).x*w.x*w.y*w.z;}return r;}
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float forma(vec3 p){if(uForma==0)return length(p)-1.;
  if(uForma==1){vec2 d=vec2(length(p.xz)-.72,abs(p.y)-1.05)+.035;return length(max(d,0.))+min(max(d.x,d.y),0.)-.035;}
  return rbox(p,vec3(1.05,.42,.8),.035);}
// posição de 0 (centro) a 1 (superfície)
float pos(vec3 p){return uForma==0?length(p):uForma==1?length(p.xz)/.72:abs(p.y)/.42;}
float corte(vec3 p){return uCorte==0?min(p.x,p.z):p.z;}
float mapa(vec3 p){return max(forma(p),corte(p));}
float conc(float s){float x=clamp(s,0.,1.)*255.;int i=int(x);return mix(texelFetch(uPerfil,ivec2(i,0),0).r,texelFetch(uPerfil,ivec2(min(i+1,255),0),0).r,fract(x));}
bool limite(vec3 o,vec3 d,out float a,out float b){float q=dot(o,d),h=q*q-dot(o,o)+1.8;a=b=0.;if(h<0.)return false;h=sqrt(h);a=max(0.,-q-h);b=-q+h;return b>0.;}
float traca(vec3 o,vec3 d,int n){float a,b;if(!limite(o,d,a,b))return -1.;float t=a;for(int i=0;i<n;i++){float h=mapa(o+d*t);if(h<.0012)return t;t+=h;if(t>b)break;}return -1.;}
float box(vec3 d,vec3 c,vec3 u,vec3 v,vec2 s,float e){float k=dot(d,c);if(k<=0.)return 0.;vec3 q=d/k-c;vec2 p=abs(vec2(dot(q,u),dot(q,v)))-s;return 1.-smoothstep(-e,e,max(p.x,p.y));}
vec3 env(vec3 d){float up=d.y*.5+.5;vec3 c=mix(uBg*.5,uBg,up);vec3 u=normalize(cross(vec3(0,1,0),L)),v=cross(L,u);c+=vec3(4.2,4.1,3.9)*box(d,L,u,v,vec2(.42,.3),.04);
  vec3 S=normalize(vec3(.93,.25,.28));u=normalize(cross(vec3(0,1,0),S));v=cross(S,u);return c+vec3(1.8,1.9,2.1)*box(d,S,u,v,vec2(.12,.75),.05);}
vec3 basis(vec3 n,float a,float b){float s=n.z<0.?-1.:1.,q=-1./(s+n.z),r=n.x*n.y*q;return vec3(1.+s*n.x*n.x*q,s*r,-s*n.x)*a+vec3(r,s+n.y*n.y*q,-n.y)*b+n*sqrt(max(0.,1.-a*a-b*b));}
vec3 luz(){if(uAcc<.5)return L;float a=6.2832*rnd(),r=.24*sqrt(rnd());return basis(L,r*cos(a),r*sin(a));}
float sombra(vec3 o,vec3 d){float a,b;if(!limite(o,d,a,b))return 1.;float t=a+.01,s=1.;for(int i=0;i<30;i++){float h=mapa(o+d*t);s=min(s,.5+h*9./(t-a+.15));if(s<.02||t>b)break;t+=clamp(h,.03,.2);}return clamp(s,0.,1.);}
vec3 ceramica(vec3 p,float s,bool face){
  float n=noise(p*9.)*.5+noise(p*23.)*.3+noise(p*61.)*.2;vec3 c=vec3(.47,.44,.395)*(.80+.40*n);
  if(face){float C=uVer>.5?conc(s):0.;vec3 q=mix(AGUA*1.05,AGUA*.30,C);c=mix(c,q*(.85+.3*n),(1.-pow(1.-C,1.6))*.97);
    float po=noise(p*38.);c*=mix(1.,.86,smoothstep(.66,.80,po));}
  // grãos de metal, só na parte ativa
  if(s>=1.-uCasca){vec3 g=p*21.+.5,id=floor(g),r=h3(id);if(r.x<.62){vec3 o=vec3(.3)+.4*h3(id+37.);float d=length(fract(g)-o),R=.13+.13*r.y;c=mix(c,vec3(.018,.02,.026),smoothstep(R,R*.72,d));}}
  if(face&&uCasca<.995){float b=abs(s-(1.-uCasca))*(uForma==0?1.:uForma==1?.72:.42);c*=mix(.35,1.,smoothstep(.003,.009,b));}
  return c;}
vec3 chao(vec3 w){vec3 l=luz();float s=sombra(uR*w,uR*l);float r=length(w.xz),o=1.-.42*exp(-max(0.,length(w)-1.)*2.2);float pool=mix(1.,1.+.9*exp(-r*r*.16),uDark);
  return mix(uBg*pool*(mix(.32,.22,uDark)*o+mix(.74,.8,uDark)*s),uBg*1.01,smoothstep(3.5,10.,r));}
vec3 fundo(vec3 ro,vec3 rd){vec3 c=uBg*mix(1.02,.62,smoothstep(-.05,.5,rd.y));if(rd.y<-.001)c=chao(ro+rd*(FY-ro.y)/rd.y);return c;}
void main(){vec2 px=gl_FragCoord.xy;sd=uint(px.x)*1973u+uint(px.y)*9277u+uint(uFrame)*26699u+1u;rnd();rnd();
  vec2 jt=uAcc>.5?vec2(rnd(),rnd()):vec2(.5),uv=(floor(px)+jt)*2./uRes-1.;float as=uRes.x/uRes.y;uv*=as>1.?vec2(as,1.):vec2(1.,1./as);
  float el=.13;vec3 ro=vec3(0,sin(el),cos(el))*uDist,f=normalize(-ro+vec3(0,-.05,0)),rt=vec3(1,0,0),up=cross(rt,f);vec3 rd=normalize(f+uTan*(rt*uv.x+up*uv.y));
  vec3 O=uR*ro,D=uR*rd,col;float t=traca(O,D,110);
  if(t>0.){vec3 p=O+D*t;float d0=forma(p),c0=corte(p),s=pos(p);bool face=c0>d0;vec3 n;
    if(face)n=uCorte==0?(p.x<p.z?vec3(1,0,0):vec3(0,0,1)):vec3(0,0,1);
    else{vec2 e=vec2(.002,-.002);n=normalize(e.xyy*forma(p+e.xyy)+e.yyx*forma(p+e.yyx)+e.yxy*forma(p+e.yxy)+e.xxx*forma(p+e.xxx));}
    vec2 e=vec2(.012,0);float b=noise(p*26.);vec3 g=vec3(noise((p+e.xyy)*26.)-b,noise((p+e.yxy)*26.)-b,noise((p+e.yyx)*26.)-b);n=normalize(n-(face?.35:1.3)*(g-n*dot(g,n)));
    vec3 alb=ceramica(p,s,face),N=n*uR,l=luz();float nl=max(dot(N,l),0.);float sh=nl>0.?sombra(p+n*.015,uR*l):0.;
    float ao=1.;for(int i=1;i<=4;i++){float h=float(i)*.07;ao-=max(0.,h-mapa(p+n*h))*(1.5/float(i));}ao=clamp(ao,.2,1.);
    vec3 ind;if(uAcc>.5){float a=6.2832*rnd(),r=sqrt(rnd());vec3 w=basis(N,r*cos(a),r*sin(a));vec3 q=p+n*.012;float h=traca(q,uR*w,26);
        if(h>0.){vec3 z=q+uR*w*h;ind=ceramica(z,pos(z),corte(z)>forma(z))*.6;}else{ind=min(env(w),vec3(1.4));if(w.y<0.)ind=uBg*.75;}}
      else ind=mix(uBg*.55,uBg*1.0,N.y*.5+.5)*ao+.04;
    col=alb*(vec3(1.95)*nl*sh+ind*.95);
    float nv=max(0.,1.-max(dot(N,-rd),0.));vec3 rr=reflect(rd,N);if(uAcc>.5)rr=normalize(rr+.35*(vec3(rnd(),rnd(),rnd())-.5));vec3 en=min(env(rr),vec3(3.));if(rr.y<0.)en=uBg*.7;col+=en*(.022+.25*pow(nv,5.))*ao;
  }else col=fundo(ro,rd);
  if(any(isnan(col))||any(isinf(col)))col=uBg;col=clamp(col,0.,8.);
  vec3 pv=uFrame>0&&uAcc>.5?texelFetch(uPrev,ivec2(px),0).rgb:vec3(0);float k=uAcc>.5?float(uFrame):0.;outC=vec4((pv*k+col)/(k+1.),1.);}`,
tela: `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D uT;uniform vec2 uRes;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uT,u).rgb;vec2 q=u-.5;c*=1.-.2*dot(q,q);c=c*(1.+c*.06)/(1.+c*.16);c=pow(max(c,0.),vec3(1./2.2));
  float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(d-.5)/255.,1);}`,
// moléculas numa fatia fina junto ao corte
pontosV: `#version 300 es
in vec4 a;uniform mat3 uR;uniform float uDist,uTan,uPt,uFrente;uniform vec2 uRes;out float vT;
void main(){vT=a.w;vec3 w=vec3(a.xy,max(a.z,0.)+.004)*uR;float el=.13;vec3 ro=vec3(0,sin(el),cos(el))*uDist,f=normalize(-ro+vec3(0,-.05,0)),rt=vec3(1,0,0),up=cross(rt,f),e=w-ro;float z=dot(e,f);
  vec2 p=vec2(dot(e,rt),dot(e,up))/(z*uTan);float as=uRes.x/uRes.y;p/=as>1.?vec2(as,1.):vec2(1.,1./as);gl_Position=vec4(p,0.,1.);gl_PointSize=uPt*uDist/z;if(uFrente<.5||a.z>0.||a.z<-.16)gl_Position=vec4(9,9,9,1);}`,
pontosF: `#version 300 es
precision highp float;in float vT;uniform float uDark;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float l=.75+.45*dot(normalize(vec3(q.x,-q.y,sqrt(1.-r)+.2)),vec3(-.47,.6,.64));
  vec3 c=vT<.5?mix(vec3(.0,.46,.58),vec3(.12,.74,.86),uDark):mix(vec3(.80,.06,.16),vec3(1.,.30,.36),uDark);o=vec4(c*l,1.-smoothstep(.7,1.,r));}`,
};
