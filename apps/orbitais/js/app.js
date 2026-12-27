{
const $=i=>document.getElementById(i),fmt=(x,d=1)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}).replace('-','−'),num=x=>x.toLocaleString('pt-BR',{maximumFractionDigits:2});
const src=i=>SHADERS[i],cv=$('gl'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const nice=s=>s.replace(/[²³⁴]/g,c=>c),label=o=>o.lig?`${PARES[o.par].tipo}${o.s<0?'*':''}<sub>${PARES[o.par].sub}</sub>`:`${o.n}${LET[o.l]}${o.l?`<sub>${nice(SUBS[o.l][o.m])}</sub>`:''}`;
const msOf=l=>{const a=[0];for(let i=1;i<=l;i++)a.push(i,-i);return a};

/* ---------- Estado ---------- */
const S={tab:'explorar',o:[4,3,-2],n:4,mode:0,p:50,cut:false,cd:0,nodes:false,fix:false,step:0,lig:{par:'1s',s:1,R:PARES['1s'].R0}};
let cur,prev=null,mix=0,sc=1,scT=1,B=1,zoom=1,quat=[0,0,0,1],qT=null,vel=[0,0],spin=!still,drag=null,k=0,dark=0,paused=false,job=null;

/* ---------- Quaternions ---------- */
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qa=(x,y,z,t)=>{const s=Math.sin(t/2);return[x*s,y*s,z*s,Math.cos(t/2)]},qn=q=>{const l=Math.hypot(...q);return q.map(v=>v/l)};
const view=(yaw,pitch)=>qm(qa(1,0,0,pitch),qa(0,1,0,yaw));
function rows(q){const[x,y,z,w]=q;return[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]}
// mundo -> objeto (z do átomo aponta para cima): linhas objeto x,y,z = colunas z,x,y de R
function mat(q){const r=rows(q),c=j=>[r[0][j],r[1][j],r[2][j]],X=c(2),Y=c(0),Z=c(1);return[X[0],Y[0],Z[0],X[1],Y[1],Z[1],X[2],Y[2],Z[2]]}

// ligação: eixo z da molécula deitado na tela
const deLado=(a,b)=>qm(view(a,b),qa(0,0,1,Math.PI/2));

/* ---------- WebGL ---------- */
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
let P,Dp,Pp,flo,temLin,ta=[],fb=[],W=0,H=0,ping=0,buf,ptN=0;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);p['s'+t]=h}
  gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error((gl.getShaderInfoLog(p['s'+gl.FRAGMENT_SHADER])||'')+(gl.getShaderInfoLog(p['s'+gl.VERTEX_SHADER])||'')+gl.getProgramInfoLog(p));
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}}
const QUAD='#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}';
function tex(w,h,f){const t=gl.createTexture(),lin=temLin&&f!==2;gl.bindTexture(gl.TEXTURE_2D,t);f===1?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null):gl.texImage2D(gl.TEXTURE_2D,0,flo?(lin?gl.RGBA32F:gl.RGBA16F):gl.RGBA8,w,h,0,gl.RGBA,flo?(lin?gl.FLOAT:gl.HALF_FLOAT):gl.UNSIGNED_BYTE,null);
  for(const q of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,q,gl.LINEAR);for(const q of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE);
  const b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,b,w,h,free(){gl.deleteTexture(t);gl.deleteFramebuffer(b)}}}
function targets(w,h){if(w===W&&h===H)return;ta.forEach(t=>t.free());ta=[tex(w,h),tex(w,h)];W=w;H=h;k=0}

// dobra escala S e nível c nos coeficientes: campo = ψ(S·p)/√c, superfície em |campo|=1
function pack(o,s,d){if(o.lig){const p=pack(o.atomo,s,d/(o.c*o.c));p.L=o.s;p.H=o.h/s;if(o.a)p.Z=[o.P*s,o.Q*s,o.c/Math.sqrt(d)];return p}const c=1/Math.sqrt(d),a=new Float32Array(5),E=new Float32Array(3),G=new Float32Array(3),M=new Float32Array(8),q=o.l-Math.abs(o.m);
  o.a.forEach((v,i)=>a[i]=v*s**(i+o.l)*c);const b=o.b;if(q<2)E[0]=b[0];else if(q<4){E[1]=b[0];E[2]=b[1]}else G.set(b);
  const m=Math.abs(o.m);if(m)M[(m-1)*2+(o.m<0?1:0)]=1;return{a,E,G,M,odd:q%2,K:s/o.n,m0:m?0:1,L:0,H:0,Z:[0,0,0]}}
function field(u,x,y){const two=(f)=>{const p=f(x),q=f(y||x);const r=new Float32Array(p.length*2);r.set(p);r.set(q,p.length);return r};
  gl.uniform1fv(u.uA,two(v=>v.a));gl.uniform3fv(u.uE,two(v=>v.E));gl.uniform3fv(u.uG,two(v=>v.G));gl.uniform2fv(u.uM,two(v=>v.M));
  gl.uniform1fv(u.uOdd,[x.odd,(y||x).odd]);gl.uniform1fv(u.uK,[x.K,(y||x).K]);gl.uniform1fv(u.uM0,[x.m0,(y||x).m0]);gl.uniform1fv(u.uL,[x.L,(y||x).L]);gl.uniform1fv(u.uH,[x.H,(y||x).H]);gl.uniform3fv(u.uZ,two(p=>p.Z))}
const cutN=o=>{if(o.lig)return[1,0,0];const M=Math.abs(o.m),f=o.m<0?Math.PI/2/M:0;return[-Math.sin(f),Math.cos(f),0]};
const BG=()=>dark?[.030,.031,.037]:[.80,.80,.785];
const TAN=.262,dist=()=>4.7/zoom;
const lev=o=>S.mode===0?o.level(S.p/100):o.level(.5);
const FIX=46;
// na ligação o tamanho da cena muda menos que a distância, para a aproximação aparecer
const fit=o=>{if(o.lig){const a=o.atomo.level(S.mode?.9:Math.max(S.p/100,.5)).reach;return Math.sqrt((PARES[o.par].R[1]/2+a)*(o.h+a))*.94}if(S.fix)return FIX;if(S.mode===2)return o.level(.96).reach;if(S.mode===1)return o.level(.93).reach*1.06;const a=o.level(S.p/100).reach,b=o.level(.9).reach;return a**.62*b**.38};
const bound=(o,s)=>S.mode===0?Math.min(o.level(S.p/100).reach*1.03/s+.01,2.2):Math.min(o.level(.985).reach/s,2.2);
function scene(u,w,h,off,frame,acc,q){gl.uniform2f(u.uRes,w,h);gl.uniform2f(u.uOff,...off);gl.uniform1i(u.uFrame,frame);gl.uniform1f(u.uAcc,acc);gl.uniform1i(u.uMode,S.mode);gl.uniform1i(u.uThumb,0);gl.uniform1f(u.uDist,dist());gl.uniform1f(u.uTan,TAN);
  gl.uniform1f(u.uB,B);gl.uniform1f(u.uNodes,S.nodes?1:0);gl.uniform1f(u.uCutOn,S.cut?1:0);gl.uniform1f(u.uCutD,S.cd/100*Math.min(B,1));gl.uniform3fv(u.uCutN,cutN(cur));gl.uniform1f(u.uDark,dark);gl.uniform3fv(u.uBg,BG());gl.uniform1f(u.uQ,q);
  gl.uniformMatrix3fv(u.uR,false,mat(quat));gl.uniform1i(u.uPrev,0);gl.uniform1f(u.uMix,prev?1-mix:0);
  field(u,pack(cur,sc,lev(cur).d),prev&&pack(prev,prev.sc,lev(prev).d))}
function draw(acc){const u=P.u,src=ta[ping],dst=ta[1-ping];gl.useProgram(P.p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst.b);gl.viewport(0,0,W,H);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src.t);
  scene(u,W,H,[0,0],k,acc,acc?110:84);gl.drawArrays(gl.TRIANGLES,0,3);ping=1-ping;show(null,cv.width,cv.height,ta[ping].t)}
function show(b,w,h,t){gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.viewport(0,0,w,h);gl.useProgram(Dp.p);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(Dp.u.uT,0);gl.uniform2f(Dp.u.uRes,w,h);gl.drawArrays(gl.TRIANGLES,0,3);if(S.mode===2)dots(w,h)}
function dots(w,h){if(!ptN)return;const u=Pp.u;gl.useProgram(Pp.p);gl.enableVertexAttribArray(0);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.uniformMatrix3fv(u.uR,false,mat(quat));gl.uniform1f(u.uS,sc);gl.uniform1f(u.uDist,dist());gl.uniform1f(u.uTan,TAN);gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uCutOn,S.cut?1:0);gl.uniform1f(u.uCutD,S.cd/100);gl.uniform3fv(u.uCutN,cutN(cur));gl.uniform1f(u.uDark,dark);
  const sz=Math.min(w,h)/560*(ptN<400?7:ptN<4000?4.6:2.9);gl.uniform1f(u.uPt,sz);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1f(u.uFloor,1);gl.uniform1f(u.uAl,Math.max(.018,.3/Math.sqrt(1+ptN/40)));gl.drawArrays(gl.POINTS,0,ptN);
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.uFloor,0);gl.drawArrays(gl.POINTS,0,ptN);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disableVertexAttribArray(0)}

/* ---------- Miniaturas, desenhadas pelo mesmo motor ---------- */
const TH=152,tq=[],pics={};let tt;
function thumb(o,c){if(pics[o.id]){c.getContext('2d').putImageData(pics[o.id],0,0);return}tq.push([o,c])}
function nextThumb(){const[o,c]=tq.shift();if(c.dataset.on&&!c.isConnected)return;if(!pics[o.id]){tt=tt||tex(TH,TH,1);const u=P.u,l=o.level(.5),s=l.reach*1.02;gl.useProgram(P.p);gl.bindTexture(gl.TEXTURE_2D,ta[ping]?.t||null);gl.bindFramebuffer(gl.FRAMEBUFFER,tt.b);gl.viewport(0,0,TH,TH);
  const m=S.mode,f=S.fix,n=S.nodes,q=S.cut,Q=quat,C=cur,pr=prev,z=zoom,b=B,sv=sc,dk=dark;S.mode=0;S.nodes=S.cut=false;cur=o;prev=null;zoom=1.08;B=1.02;sc=s;dark=0;quat=o.lig?deLado(-.42,.24):view(-.62,o.m&&o.l===Math.abs(o.m)?.75:.3);
  const pp=S.p;S.p=50;scene(u,TH,TH,[0,0],0,0,70);gl.uniform1i(u.uThumb,1);gl.drawArrays(gl.TRIANGLES,0,3);S.p=pp;S.mode=m;S.fix=f;S.nodes=n;S.cut=q;quat=Q;cur=C;prev=pr;zoom=z;B=b;sc=sv;dark=dk;
  const d=new Uint8Array(TH*TH*4);gl.readPixels(0,0,TH,TH,gl.RGBA,gl.UNSIGNED_BYTE,d);const I=new ImageData(TH,TH);for(let y=0;y<TH;y++)I.data.set(d.subarray((TH-1-y)*TH*4,(TH-y)*TH*4),y*TH*4);pics[o.id]=I}
  c.getContext('2d').putImageData(pics[o.id],0,0)}
const canv=o=>{const c=document.createElement('canvas');c.width=c.height=TH;c.setAttribute('aria-hidden','true');thumb(o,c);return c};

/* ---------- Medições ---------- */
const MAX=60000,pos=new Float32Array(MAX*3);let inN=0,sumR=0,rate=0,born=0;
function clearPts(){ptN=inN=sumR=0;born=0;stats()}
function addPts(n){n=Math.min(n,MAX-ptN);if(n<=0)return;const d=cur.level(S.p/100).d,at=ptN;for(let i=0;i<n;i++){const q=sorteia(cur);pos.set(q,ptN*3);ptN++;sumR+=cur.lig?Math.abs(q[2])<cur.h:Math.hypot(...q);if(valor(cur,...q)**2>=d)inN++}
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,at*12,pos.subarray(at*3,ptN*3))}
function stats(){$('stats').innerHTML=[[ptN.toLocaleString('pt-BR'),'elétrons medidos'],cur?.lig?[ptN?fmt(sumR/ptN*100,1)+'%':'–',`entre os núcleos (exato: ${fmt(cur.meio*100,1)}%)`]:[ptN?fmt(sumR/ptN,2)+' a₀':'–',`distância média (exata: ${fmt(cur?.mean||0,1)})`],[ptN?fmt(inN/ptN*100,1)+'%':'–',`dentro da superfície de ${S.p}%`]].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('')}

/* ---------- Laço ---------- */
let last=0,rs=.75,ss=1,idle=0,ue=0,auto=!still,giro=0,naTela=true;
new IntersectionObserver(e=>naTela=e[0].isIntersecting).observe(cv);
/* Nitidez em movimento: mede de 20 em 20 quadros. Baixa se estiver lento, sobe até o teto que já deu certo.
   Se baixar três vezes não acelera, quem limita é o navegador (economia de energia): devolve a nitidez. */
const Q={n:0,s:0,teto:.97,antes:0,inicio:0,inutil:0,fixo:false};
function regula(ms){if(Q.fixo||ms>700)return;Q.s+=ms;if(++Q.n<20)return;const m=Q.s/Q.n;Q.n=Q.s=0;
  if(m>30){if(rs<.285)return;Q.inutil=Q.antes&&m>Q.antes*.92?Q.inutil+1:0;if(!Q.antes)Q.inicio=rs;if(Q.inutil>=3){rs=Q.inicio;Q.fixo=true;return}Q.teto=rs;Q.antes=m;rs=Math.max(.28,rs*.8)}
  else{Q.antes=0;if(m<21&&rs*1.1<Q.teto)rs*=1.1}}
function moving(){return solta||indo||drag||spin||qT||prev||Math.abs(sc-scT)>.0015*scT||Math.hypot(...vel)>.0004}
function size(m){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(2,Math.round(r.width*d)),h=Math.max(2,Math.round(r.height*d));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;k=0;ss=Math.min(1,Math.sqrt(2.4e6/(w*h)));rule()}const s=m?rs:ss;targets(Math.max(2,Math.round(w*s)),Math.max(2,Math.round(h*s)))}
function tick(t){requestAnimationFrame(tick);const bruto=t-last,dt=Math.min(bruto,100)||16;last=t;if(!cur||!P)return;
  if(tq.length&&!job){for(let i=0,e=performance.now();i<4&&tq.length&&performance.now()-e<14;i++)nextThumb()}
  if(!naTela&&!job)return;
  if(job){photoStep();return}
  const m=moving();
  if(m){if(solta)passo(dt);if(indo)desliza(dt);if(auto&&(giro+=dt)>2e4){spin=auto=false;$('spin').setAttribute('aria-pressed',false)}
    if(spin&&!drag&&!qT)quat=qn(qm(qa(0,1,0,dt*.00032),quat));
    if(!drag&&Math.hypot(...vel)>.0004){quat=qn(qm(qm(qa(0,1,0,vel[0]*dt/16),qa(1,0,0,vel[1]*dt/16)),quat));vel=vel.map(v=>v*.93**(dt/16))}
    if(qT){const f=1-Math.exp(-dt*.007);let d=quat.reduce((s,v,i)=>s+v*qT[i],0);const g=d<0?-1:1;quat=qn(quat.map((v,i)=>v+(qT[i]*g-v)*f));if(Math.abs(d)>.999995){quat=qT;qT=null}}
    sc*=(scT/sc)**(1-Math.exp(-dt*.009));if(Math.abs(sc-scT)<.0015*scT)sc=scT;if(prev){mix+=dt/650;if(mix>=1)prev=null}
    B=bound(cur,sc);if(prev)B=Math.max(B,bound(prev,prev.sc));k=0;axes();rule();
    regula(bruto)}
  if(S.mode===2&&!paused&&!prev){born+=dt;const want=S.tab==='jogo'?(G.done?0:Math.min(6000,6*(born/1000)**2.1)):Math.min(MAX,30*(born/1000)+14*(born/1000)**3.1);if(want>ptN){addPts(Math.min(1500,Math.floor(want-ptN)));stats();if(S.tab==='jogo')gscore();if(!m&&k>=1){show(null,cv.width,cv.height,ta[ping].t)}}}
  const acc=!m&&flo?1:0,cap=S.mode===2?24:320;
  if(k<(flo?cap:1)||m){size(m);if(!m&&k>4&&bruto>140&&bruto<3000&&ss>.3&&k<12){ss*=.75;return}draw(acc);k++;$('q').textContent=m||!flo||S.mode===2?'':k<cap?`Refinando a imagem: ${Math.round(k/cap*100)}%`:'Imagem finalizada'}}

/* ---------- Foto 4K em blocos, para não travar a placa ---------- */
function photo(done){const as=cv.width/cv.height,w=as>1?3840:Math.round(3840*as),h=as>1?Math.round(3840/as):3840;job={w,h,s:0,i:0,N:64,a:[tex(w,h,2),tex(w,h,2)],done,x:4,y:4};document.querySelector('.app').inert=true}
function photoStep(){const J=job,t0=performance.now();do{const x=J.i%J.x,y=J.i/J.x|0,x0=Math.floor(J.w*x/J.x),x1=Math.floor(J.w*(x+1)/J.x),y0=Math.floor(J.h*y/J.y),y1=Math.floor(J.h*(y+1)/J.y);
    gl.useProgram(P.p);gl.bindFramebuffer(gl.FRAMEBUFFER,J.a[1].b);gl.viewport(0,0,J.w,J.h);gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,x1-x0,y1-y0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,J.a[0].t);scene(P.u,J.w,J.h,[0,0],J.s,1,130);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
    if(++J.i>=J.x*J.y){J.i=0;J.s++;J.a.reverse()}gl.flush()}while(J.s<J.N&&performance.now()-t0<8&&J.i%4);
  $('q').textContent=`Foto em 4K: ${Math.round((J.s+J.i/16)/J.N*100)}%`;
  if(J.s>=J.N){const o=tex(J.w,J.h,1),z=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,z);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,J.w,J.h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);show(o.b,J.w,J.h,J.a[0].t);gl.bindFramebuffer(gl.FRAMEBUFFER,o.b);const d=new Uint8Array(J.w*J.h*4);gl.readPixels(0,0,J.w,J.h,gl.RGBA,gl.UNSIGNED_BYTE,d);const c=document.createElement('canvas');c.width=J.w;c.height=J.h;const I=new ImageData(J.w,J.h),r=J.w*4;for(let y=0;y<J.h;y++)I.data.set(d.subarray((J.h-1-y)*r,(J.h-y)*r),y*r);for(let i=3;i<I.data.length;i+=4)I.data[i]=255;c.getContext('2d').putImageData(I,0,0);o.free();gl.deleteRenderbuffer(z);J.a.forEach(t=>t.free());job=null;k=0;document.querySelector('.app').inert=false;c.toBlob(J.done,'image/png')}}

/* ---------- Sobreposições ---------- */
function axes(){const r=rows(quat),dirs={x:2,y:0,z:1};$('axes').innerHTML=Object.entries(dirs).map(([n,j])=>({n,x:r[0][j]*29,y:-r[1][j]*29,z:r[2][j]})).sort((a,b)=>a.z-b.z).map(a=>`<line x2="${a.x}" y2="${a.y}" stroke="var(--ink)" stroke-width="2" opacity="${.55+.45*(a.z*.5+.5)}"/><text x="${a.x*1.32}" y="${a.y*1.32+5}" text-anchor="middle">${a.n}</text>`).join('')}
function rule(){const r=cv.getBoundingClientRect(),px=Math.min(r.width,r.height)/2/(TAN*dist())/sc;let v=1;for(const c of[.2,.5,1,2,5,10,20,50])if(c*px<Math.min(150,r.width*.3))v=c;$('bar').style.width=v*px+'px';$('barl').textContent=`${fmt(v,v<1?1:0)} a₀ = ${fmt(v*.0529177,v<1?3:2)} nm`;protons(r)}
// marca os dois prótons por cima da cena, com a mesma câmera do shader
function protons(r){const L=cur?.lig,m=mat(quat),el=.13,D=dist(),e=[0,Math.sin(el)*D,Math.cos(el)*D],n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},f=n([-e[0],-e[1]-.03,-e[2]]),up=[0,-f[2],f[1]];
  for(const[i,s]of[['pa',1],['pb',-1]]){$(i).hidden=!L;if(!L)continue;const z=s*cur.h/sc,w=[z*m[2],z*m[5],z*m[8]].map((v,j)=>v-e[j]),d=w[0]*f[0]+w[1]*f[1]+w[2]*f[2],k=Math.min(r.width,r.height)/2/(d*TAN);
    $(i).style.transform=`translate(${(r.width/2+w[0]*k).toFixed(1)}px,${(r.height/2-(w[1]*up[1]+w[2]*up[2])*k).toFixed(1)}px) translateX(-50%)`}}

/* ---------- Gráfico radial ---------- */
let probe=null,seen='';
function chart(){$('p-perfil').hidden=!cur.lig;if(cur.lig){perfil();return chartL()}const v=$('chart'),w=v.clientWidth||320,h=168,o=cur,x1=S.fix?FIX*1.2:Math.min(o.rmax,o.level(.985).reach*1.12),L=4,R=w-6,T=20,Bt=h-24,X=r=>L+(R-L)*r/x1,Y=p=>Bt-(Bt-T)*p/o.pmax;
  let d='';for(let i=0;i<=260;i++){const r=x1*i/260;d+=`${i?'L':'M'}${X(r).toFixed(1)} ${Y((r*Rnl(o,r))**2).toFixed(1)}`}
  const st=[1,2,5,10,20].find(s=>x1/s<=6)||10,tk=[];for(let r=0;r<x1*.97;r+=st)tk.push(r);
  const mx=X(o.mean),end=mx>w*.62;
  v.setAttribute('viewBox',`0 0 ${w} ${h}`);v.innerHTML=`<path d="${d}L${X(x1)} ${Bt}L${L} ${Bt}Z" fill="var(--ink)" opacity=".12"/><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2"/>`+
  o.nodes.filter(r=>r<x1).map(r=>`<line x1="${X(r)}" x2="${X(r)}" y1="${Bt-9}" y2="${Bt+5}" stroke="var(--neg)" stroke-width="3"/>`).join('')+
  `<line x1="${mx}" x2="${mx}" y1="${T-6}" y2="${Bt}" stroke="var(--pos)" stroke-width="2"/><text x="${mx+(end?-6:6)}" y="13" text-anchor="${end?'end':'start'}" style="fill:var(--pos)">raio médio ${fmt(o.mean)} a₀</text>`+
  (probe!=null?`<line x1="${X(probe*x1)}" x2="${X(probe*x1)}" y1="${T}" y2="${Bt}" stroke="var(--ink)" stroke-dasharray="3 3"/>`:'')+
  tk.map((r,i)=>`<text x="${X(r)}" y="${h-6}" text-anchor="${i?'middle':'start'}">${r}${i===tk.length-1?' a₀':''}</text>`).join('');
  if(probe!=null){const r=probe*x1,i=Math.min(o.cr.length-1,Math.round(r/o.rmax*(o.cr.length-1)));$('cn').textContent=`Até ${fmt(r)} a₀ do núcleo: ${fmt(o.cr[i]/o.norm*100)}% de chance.`}
  else $('cn').textContent=o.nodes.length?`${o.nodes.length>1?'Marcas vermelhas: distâncias':'Marca vermelha: distância'} em que a chance é zero (${o.nodes.map(num).join('; ')} a₀).`:'Passe o dedo ou o mouse para ver a chance acumulada até cada distância.'}
{const v=$('chart'),mv=e=>{const r=v.getBoundingClientRect();if(cur.lig){if(e.buttons||e.type==='pointerdown'){const[a,b]=PARES[cur.par].R;setR(a+(b-a)*(e.clientX-r.left-GL)/(r.width-GL-GD))}return}probe=Math.max(0,Math.min(1,(e.clientX-r.left-4)/(r.width-10)));chart()};v.addEventListener('pointermove',mv);v.addEventListener('pointerdown',mv);v.addEventListener('pointerleave',()=>{probe=null;chart()});v.tabIndex=0;v.addEventListener('blur',()=>{probe=null;chart()});v.addEventListener('keydown',e=>{const d={ArrowRight:.02,ArrowLeft:-.02}[e.key];if(!d)return;e.preventDefault();if(cur.lig)return setR(cur.R+d*2.5*PARES[cur.par].passo/.05);probe=Math.max(0,Math.min(1,(probe??.3)+d));chart()})}
if(!$('stage').requestFullscreen)$('full').hidden=true;

/* ---------- Texto do orbital ---------- */
const pl=(n,a,b)=>`${n?n:'nenhum'} ${n>1?b:a}`;
function info(){const o=cur,M=Math.abs(o.m),nr=o.n-o.l-1,secret=S.tab==='jogo'&&!G.done;$('ct').textContent=o.lig?PARES[o.par].energia?'Energia em cada distância':'Sobreposição em cada distância':'Onde o elétron costuma estar';
  $('nm').innerHTML=secret?'?':label(o);
  $('desc').textContent=secret?o.lig?'Que combinação é esta?':'Que orbital é este?':o.lig?`${PARES[o.par].nome}, orbital ${o.s>0?'ligante':'antiligante'}`:`${pl(nr,'nó radial','nós radiais')}, ${pl(o.l,'nó angular','nós angulares')}`;
  $('p-dados').hidden=document.querySelector('.rule').hidden=secret;if(secret)return;if(o.lig)return infoL();
  $('nums').innerHTML=[[`${fmt(-13.6057/o.n**2,2)} eV`,'energia'],[`${num(o.rmp)} a₀`,'raio mais provável'],[`${o.n}, ${o.l}, ${M}`,'n, l, |m|']].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('');
  const cone=o.l-M,parts=[];if(M)parts.push(M>1?`${M} planos que passam pelo eixo z`:'1 plano que passa pelo eixo z');if(cone%2)parts.push('o plano horizontal');if(cone>1)parts.push(`${cone-cone%2} cones em torno de z`);
  $('why').textContent=(o.l?`Nós angulares: ${parts.join(' e ')}. `:'Sem nós angulares: é uma esfera. ')+(nr?`${nr>1?`${nr} cascas esféricas vazias separam`:'1 casca esférica vazia separa'} as camadas de dentro e de fora; corte a peça para ver.`:`Com l máximo para n = ${o.n}, o pico fica exatamente em n² = ${o.n**2} a₀.`)}

/* ---------- Ligação ---------- */
const ABAS=['explorar','ligacao','roteiro','jogo'],GL=34,GD=8;let solta=null,indo=null,viu=false,estante='',minA=null;const LENTA=6; // câmera lenta: 6 fs por segundo

const PISTA={'L1s+':'Duas esferas que viram uma só, sem plano vazio: é o ligante σ do 1s.','L1s-':'Um plano vazio separa duas esferas: é o antiligante σ* do 1s.','L2ps+':'Há pontos de sobra no meio e dois lobos menores por fora, tudo sobre o eixo: é o σ do 2p.','L2ps-':'Os pontos fogem do meio para as pontas, sobre o eixo: é o σ* do 2p.','L2pp+':'Vazio sobre o eixo e cheio dos dois lados, sem corte no meio: é o π.','L2pp-':'Quatro lobos: vazio sobre o eixo e também no plano do meio. É o π*.'};
function setL(par,s,R,face=true){solta=indo=null;const o=molecula(par,s,R??PARES[par].R0);if(cur&&cur.id!==o.id&&!still){prev=cur;prev.sc=sc;mix=0}else prev=null;cur=o;if(S.tab!=='jogo')S.lig={par,s,R:o.R};if(estante!=='l')shelfL();sc=scT=fit(o);clearPts();if(face)aim();sync()}
// leva os átomos até outra distância sem dar salto; depois() roda na chegada
function vai(R,depois){if(still||!P){setR(R);depois?.();return}solta=null;prev=null;indo={de:cur.R,para:R,t:0,T:500+260*Math.min(5,Math.abs(R-cur.R)/PARES[cur.par].R0*2),depois}}
function desliza(dt){const g=indo,x=Math.min(1,(g.t+=dt)/g.T),e=x*x*(3-2*x);if(x>=1){indo=null;setR(g.para);g.depois?.();return}quadro(g.de+(g.para-g.de)*e)}
function setR(R){const[a,b]=PARES[cur.par].R;solta=indo=null;prev=null;cur=molecula(cur.par,cur.s,Math.max(a,Math.min(b,R)));S.lig={par:cur.par,s:cur.s,R:cur.R};sc=scT=fit(cur);clearPts();sync()}
function shelfL(){estante='l';const L=$('list');L.textContent='';lazy.length=0;for(const p in PARES){const d=document.createElement('div');d.className='sub';d.innerHTML=`<i>${PARES[p].nome}</i>`;
  for(const s of[1,-1]){const o=molecula(p,s,PARES[p].R0),b=document.createElement('button');b.dataset.i=o.id;b.append(canv(o));const t=document.createElement('span');t.innerHTML=label(o);b.append(t);b.setAttribute('aria-label',`${PARES[p].nome}, ${s>0?'ligante':'antiligante'}`);b.onclick=()=>setL(p,s,cur.par===p?cur.R:PARES[p].R0);d.append(b)}L.append(d)}L.scrollLeft=0;seen=''}
function frase(m){if(m.par==='2ps')return m.s>0?'Os lobos se encontram de frente, sobre o eixo: ligação σ. A sobreposição é máxima a 9 a₀.':'De frente, mas com sinais opostos: a onda se anula no plano do meio. É o antiligante σ*.';
  if(m.par==='2pp')return m.s>0?'Os lobos se encontram de lado, fora do eixo: ligação π. Sobre o eixo a chance continua zero.':'De lado e com sinais opostos: o eixo fica vazio e o plano do meio também. É o antiligante π*.';
  if(solta&&m.s>0)return solta.atrito?'Perdendo energia a cada vaivém: os átomos assentam no fundo do poço.':'Eles passam do ponto e voltam. Sem perder energia, vibram para sempre: a ligação só se firma se algo levar energia embora.';if(solta)return'Com pouco elétron no meio, os prótons se repelem e a molécula se desfaz em poucos femtossegundos.';if(m.s<0)return'As ondas se cancelam no meio. A energia fica acima da dos átomos separados em qualquer distância: eles se empurram.';
  const d=m.R-minA.R;return Math.abs(d)<.13?`Fundo do poço: a molécula é estável aqui. Separar os átomos custa ${fmt(-minA.E,2)} eV.`:d<0?m.E>0?'Perto demais: a repulsão entre os prótons já deixa a energia acima da dos átomos separados.':'Perto demais: a repulsão entre os prótons empurra os átomos de volta.':m.R>6?'Longe assim, um átomo quase não sente o outro.':'As ondas se somam no meio e o elétron puxa os dois prótons: aproximar baixa a energia.'}
// de onde soltar: se já está parado no fim do caminho, volta um pouco antes
const chegou=()=>cur.s>0?Math.abs(cur.R-minA.R)<.13:cur.R>6.5;
const FREIO=.09; // 1/fs, quando algo tira energia da molécula
function painelL(){const p=PARES[cur.par],d=$('dist'),t=`${fmt(cur.R,2)} a₀ (${fmt(cur.R*ANG,2)} Å)`;minA=minA||minimo('1s',1);[d.min,d.max]=p.R;d.step=p.passo;d.value=cur.R;$('lo').textContent=t;d.setAttribute('aria-valuetext',t);$('lx').textContent=frase(cur);
  document.querySelectorAll('#ls button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===cur.s));$('ls').hidden=S.tab==='roteiro';$('lb').hidden=!p.energia;$('lb').textContent=solta?'Parar':!p.energia||!chegou()?'Soltar os átomos':cur.s>0?'Afastar e soltar':'Aproximar e soltar';$('lq').hidden=!p.energia||cur.s<0||!solta;$('lq').setAttribute('aria-pressed',!!solta?.atrito)}
function soltar(){if(solta){setR(cur.R);return}const vaiSoltar=()=>{if(still||!P){setR(cur.s>0?minA.R:PARES['1s'].R[1]);fim();return}prev=indo=null;solta={R:cur.R,v:0,t:0,atrito:0,E:cur.E};painelL()};chegou()?vai(cur.s>0?5:2,vaiSoltar):vaiSoltar()}
const fim=()=>{$('lf').textContent=`${cur.s>0?'Os átomos pararam a':'Os átomos se afastaram até'} ${fmt(cur.R,2)} a₀.`};
// um quadro com outra distância: grade rápida e só o que muda na tela
function quadro(R){const[a,b]=PARES[cur.par].R;cur=molecula(cur.par,cur.s,Math.max(a,Math.min(b,R)),true);sc=scT=fit(cur);clearPts();if(S.mode===2){addPts(1500);stats()}painelL();if(!$('p-dados').hidden){chartL();perfil();infoL()}}
// movimento real em câmera lenta: massa do próton, força da curva de energia e, se pedido, um freio
function passo(dt){const e=solta,f=Math.min(dt,50)/1000*LENTA;e.t+=f;mover(e,cur.s,f,e.atrito);e.E=total(e,cur.s);
  if(e.R>=PARES['1s'].R[1]){setR(7);fim();return}if(cur.s>0&&e.E-minA.E<.004){setR(minA.R);fim();return}quadro(e.R)}
function chartL(){const v=$('chart'),w=v.clientWidth||320,h=168,p=PARES[cur.par],[a,b]=p.R,T=8,Bt=h-24,X=r=>GL+(w-GL-GD)*(r-a)/(b-a),ener=p.energia,lo=ener?-3.2:0,hi=ener?cur.s>0?4:10:.6,Y=e=>Bt-(Bt-T)*(e-lo)/(hi-lo);
  const cs=ener?[[curvaE('1s'),1,cur.s>0,'ligante',3.7,-2.6],[curvaE('1s'),2,cur.s<0,'antiligante',3.5,cur.s>0?3:4.4]]:[[curvaE('2ps'),3,cur.par==='2ps','σ, de frente',11.3,.31],[curvaE('2pp'),3,cur.par==='2pp','π, de lado',6.5,.46]],tk=ener?[1,2,3,4,5,6]:[6,8,10,12,14,16],ty=ener?cur.s>0?[-2,0,2,4]:[0,5,10]:[0,.2,.4,.6],atual=ener?cur.E:cur.S;
  let s=ty.map(e=>`<line x1="${GL}" x2="${w-GD}" y1="${Y(e)}" y2="${Y(e)}" stroke="var(--line)"/><text x="${GL-6}" y="${Y(e)+4}" text-anchor="end">${num(e).replace('-','−')}</text>`).join('')+tk.map((r,i)=>`<text x="${X(r)}" y="${h-6}" text-anchor="middle">${r}${i===tk.length-1?' a₀':''}</text>`).join('');
  for(const[c,k,on,nome,lx,ly]of cs){let d='',pen=false;for(const q of c){const y=q[k];if(y>hi){pen=false;continue}d+=`${pen?'L':'M'}${X(q[0]).toFixed(1)} ${Y(y).toFixed(1)}`;pen=true}s+=`<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="${on?2.5:1.5}" opacity="${on?1:.4}"/><text x="${X(lx)}" y="${Y(ly)}" style="${on?'fill:var(--ink);font-weight:700':''}">${nome}</text>`}
  const y=Math.max(T,Y(atual));s+=`<line x1="${X(cur.R)}" x2="${X(cur.R)}" y1="${T}" y2="${Bt}" stroke="var(--ink)" stroke-dasharray="3 3" opacity=".6"/><circle cx="${X(cur.R)}" cy="${y}" r="6" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>`;
  // energia total enquanto vibra: constante, a não ser que algo a leve embora
  if(solta&&cur.s>0){const c=curvaE('1s').filter(q=>q[1]<=solta.E);if(c.length)s+=`<line x1="${X(c[0][0])}" x2="${X(c.at(-1)[0])}" y1="${Y(solta.E)}" y2="${Y(solta.E)}" stroke="var(--neg)" stroke-width="2"/>`}
  v.setAttribute('viewBox',`0 0 ${w} ${h}`);v.setAttribute('aria-label',ener?`Energia de ${fmt(cur.E,2)} elétron-volts a ${fmt(cur.R,2)} raios de Bohr`:`Sobreposição de ${fmt(cur.S,2)} a ${fmt(cur.R,2)} raios de Bohr`);v.innerHTML=s;
  $('cn').textContent=ener?solta&&cur.s>0?'Linha vermelha: energia total. Os átomos voltam onde ela encontra a curva.':'Energia em eV; zero são os átomos separados. Arraste no gráfico para mudar a distância.':'S mede quanto as duas ondas ocupam o mesmo lugar: 0 é nada, 1 é tudo. Arraste no gráfico para mudar a distância.'}
function infoL(){const o=cur,p=PARES[o.par],M=[`${fmt(o.meio*100,0)}%`,'da chance entre os núcleos'];
  $('nums').innerHTML=(p.energia?[[`${o.E>0?'+':''}${fmt(o.E,2)} eV`,'energia'],M,...solta?[[`${fmt(solta.t,0)} fs`,'tempo real']]:[]]:[[fmt(o.S,2),'sobreposição S'],M]).map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('');
  const t=p.energia?'Dois prótons e um só elétron (H₂⁺). Cada onda 1s se deforma quando o outro próton chega, e a energia do ligante fica a 0,01 eV da solução exata. No H₂, com dois elétrons, a ligação é mais curta e mais forte: 1,40 a₀ e 4,75 eV. "Soltar" usa a massa real do próton, em câmera lenta: 1 segundo aqui são 6 femtossegundos.':'Esta parte é aproximada: soma de dois 2p puros. No hidrogênio o 2p se mistura com o 2s, e a energia desta soma enganaria, por isso o gráfico não a mostra. A forma e a sobreposição valem para comparar σ com π.';if($('why').textContent!==t)$('why').textContent=t}
/* As duas ondas ao longo do eixo (nos pares de lado, numa linha paralela, a 2 a₀): tracejadas, cada átomo; cheia, a soma */
function perfil(){const v=$('perfil'),w=v.clientWidth||320,h=124,o=cur,p=PARES[o.par],L=8,D=w-8,pp=o.par==='2pp',m=o.s>0&&o.par!=='2ps'?h-14:h/2,Z=p.R[1]/2+(p.energia?2.5:6),X=z=>D-(D-L)*(z+Z)/(2*Z),c=o.c,A=z=>c*o.onda(0,pp?2:0,z),Bz=z=>o.s*A(-z),zs=[...Array.from({length:161},(_,i)=>-Z+Z*i/80),-o.h,o.h].sort((q,r)=>q-r); // com os prótons: o 1s faz bico ali
  let pico=p.energia?.62:.085;const a=[],b=[],t=[];for(const z of zs){const f=A(z),g=Bz(z);a.push(f);b.push(g);t.push(f+g);pico=Math.max(pico,Math.abs(f+g))}
  const Y=f=>m-f/pico*(m-8),lin=q=>q.map((f,i)=>`${i?'L':'M'}${X(zs[i]).toFixed(1)} ${Y(f).toFixed(1)}`).join(''),area=g=>`M${X(-Z)} ${m}`+t.map((f,i)=>`L${X(zs[i]).toFixed(1)} ${Y(g>0?Math.max(f,0):Math.min(f,0)).toFixed(1)}`).join('')+`L${X(Z)} ${m}Z`;
  $('pt').textContent=pp?'As duas ondas numa linha ao lado do eixo':'As duas ondas ao longo do eixo';v.setAttribute('viewBox',`0 0 ${w} ${h}`);v.innerHTML=`<path d="${area(1)}" fill="var(--pos)" opacity=".28"/><path d="${area(-1)}" fill="var(--neg)" opacity=".28"/><line x1="${L}" x2="${D}" y1="${m}" y2="${m}" stroke="var(--mute)"/><path d="${lin(a)}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/><path d="${lin(b)}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="2 3"/><path d="${lin(t)}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>`+[-o.h,o.h].map(z=>`<circle cx="${X(z)}" cy="${m}" r="5" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>`).join('')}
$('dist').oninput=e=>setR(+e.target.value);$('ls').onclick=e=>{const b=e.target.closest('button');if(b)setL(cur.par,+b.dataset.v,cur.R)};$('lb').onclick=soltar;$('lq').onclick=()=>{if(solta){solta.atrito=solta.atrito?0:FREIO;painelL()}};

/* ---------- Troca de orbital e controles ---------- */
function setO(n,l,m,face=true){const o=orbital(n,l,m);if(cur&&cur!==o&&!still){prev=cur;prev.sc=sc;mix=0}cur=o;S.o=[n,l,m];solta=indo=null;if(S.n!==n||estante!=='o'){S.n=n;shelf()}
  scT=fit(o);if(!prev||S.fix===false)sc=scT;if(prev&&S.fix)prev.sc=sc=scT;clearPts();if(face)aim();sync()}
function aim(){const M=Math.abs(cur.m);let q;if(cur.lig)q=S.cut?deLado(-.3,.16):deLado(-.42,.24);else if(S.cut){const N=cutN(cur);q=view(.42-Math.atan2(N[1],N[0]),.2)}else q=view(-.62,S.tab==='jogo'&&!G.done?.5:M&&cur.l===M?.72:.3);if(still)quat=q;else qT=q}
const NOTE=['A peça contém a fração escolhida da probabilidade. A cor é o sinal de ψ, não carga elétrica.','A opacidade acompanha |ψ|²: onde a nuvem é mais densa, é mais fácil achar o elétron.','Cada ponto é uma medição em um átomo novo. O sinal de ψ não aparece: só |ψ|² se mede.'];
function sync(){if(!cur)return;scT=fit(cur);B=bound(cur,sc);k=0;
  document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===S.mode));
  $('mnote').textContent=NOTE[S.mode];$('lp').hidden=S.mode===1;$('op').textContent=S.p+'%';$('prob').value=S.p;$('cut').setAttribute('aria-pressed',S.cut);$('nodes').setAttribute('aria-pressed',S.nodes);$('nodes').disabled=S.mode!==0;for(const[i,x]of[['prob',S.p+'%'],['cutd',S.cd+'%']])$(i).setAttribute('aria-valuetext',x);$('scale').setAttribute('aria-pressed',S.fix);
  $('lc').hidden=!S.cut;$('oc').textContent=S.cd;$('cutd').value=S.cd;$('live').hidden=$('stats').hidden=S.mode!==2||S.tab!=='explorar'&&S.tab!=='ligacao';$('leg').hidden=S.mode===2;$('pause').textContent=paused?'Continuar':'Pausar';$('spin').setAttribute('aria-pressed',spin);
  $('shelf').hidden=S.tab==='jogo';for(const t of ABAS){$('p-'+t).hidden=t!==S.tab;$('t-'+t).setAttribute('aria-selected',t===S.tab)}
  {const L=!!cur.lig;if(S.tab==='ligacao')$('p-explorar').hidden=false;$('p-ligacao').hidden=!L||S.tab==='jogo';$('ns').hidden=L;document.querySelector('aside').classList.toggle('lig',L);if(L)painelL()}
  document.querySelectorAll('.sub button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.i===cur.id));document.querySelectorAll('#ns button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===S.n));
  {const b=document.querySelector('.sub button[aria-pressed=true]'),L=$('list');if(b&&b.dataset.i!==seen){seen=b.dataset.i;L.scrollLeft=b.offsetLeft-L.offsetLeft-L.clientWidth/2+41}}info();if(!$('p-dados').hidden)chart();stats();rule();axes()}
function shelf(){estante='o';const L=$('list');L.textContent='';lazy.length=0;for(let l=0;l<S.n;l++){const d=document.createElement('div');d.className='sub';d.innerHTML=`<i>${S.n}${LET[l]}</i>`;
  for(const m of msOf(l)){const o={id:[S.n,l,m].join(),n:S.n,l,m},b=document.createElement('button');b.dataset.i=o.id;b.title=`n=${o.n}, l=${l}, |m|=${Math.abs(m)}`;const c=document.createElement('canvas');c.width=c.height=TH;b.append(c);const s=document.createElement('span');s.textContent=l?SUBS[l][m]:'s';s.style.fontSize=s.textContent.length>8?'11.5px':'';b.append(s);b.setAttribute('aria-label',`Orbital ${S.n}${LET[l]} ${SUBS[l][m]}`);const nn=S.n;b.onclick=()=>setO(nn,l,m);d.append(b);
    if(pics[o.id])c.getContext('2d').putImageData(pics[o.id],0,0);else lazy.push([S.n,l,m,c])}L.append(d)}L.scrollLeft=0;seen=''}
const lazy=[];setInterval(()=>{if(lazy.length&&!tq.length){const v=$('list'),mid=v.getBoundingClientRect(),x=mid.left+mid.width/2,g=q=>Math.abs(q[3].getBoundingClientRect().left+38-x);let j=0;lazy.forEach((q,i)=>{if(g(q)<g(lazy[j]))j=i});const[n,l,m,c]=lazy.splice(j,1)[0];if(c.isConnected)thumb(orbital(n,l,m),c)}},45);
for(let n=1;n<=NMAX;n++){const b=document.createElement('button');b.textContent=n;b.dataset.n=n;b.setAttribute('aria-label','Nível n = '+n);b.onclick=()=>{S.n=n;shelf();const l=Math.min(S.o[1],n-1);setO(n,l,Math.max(-l,Math.min(l,S.o[2])))};$('ns').append(b)}
$('modes').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.mode=+b.dataset.v;paused=false;clearPts();sync()};
$('prob').oninput=e=>{S.p=+e.target.value;inN=0;const d=cur.level(S.p/100).d;for(let i=0;i<ptN;i++)if(valor(cur,pos[i*3],pos[i*3+1],pos[i*3+2])**2>=d)inN++;sync();if(S.mode===0){sc=scT;B=bound(cur,sc);k=0;rule()}};
$('cutd').oninput=e=>{S.cd=+e.target.value;sync()};
$('cut').onclick=()=>{S.cut=!S.cut;spin=spin&&!S.cut;if(S.cut)aim();sync()};$('nodes').onclick=()=>{S.nodes=!S.nodes;sync()};$('scale').onclick=()=>{S.fix=!S.fix;zoom=1;sync()};
$('spin').onclick=()=>{spin=!spin;auto=false;qT=null;sync()};$('pause').onclick=()=>{paused=!paused;sync()};$('clear').onclick=()=>{paused=false;clearPts();sync()};
$('full').onclick=()=>{const p=document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen?.();p?.catch(()=>{$('q').textContent='Tela cheia não disponível aqui'})};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia'});
// giro, zoom, teclado
const pts=new Map();let pinch=0;
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}pts.set(e.pointerId,[e.clientX,e.clientY]);drag=true;ue=e.timeStamp;qT=null;vel=[0,0];if(spin){spin=false;$('spin').setAttribute('aria-pressed',false)}pinch=0});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const s=Math.min(cv.clientWidth,cv.clientHeight);if(pts.size===2){pts.set(e.pointerId,[e.clientX,e.clientY]);const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)setZoom(zoom*d/pinch);pinch=d;return}
  const x=(e.clientX-p[0])/s*3.2,y=(e.clientY-p[1])/s*3.2;pts.set(e.pointerId,[e.clientX,e.clientY]);quat=qn(qm(qm(qa(0,1,0,x),qa(1,0,0,y)),quat));const de=Math.max(4,Math.min(60,e.timeStamp-ue)),f=.6*16/de;ue=e.timeStamp;vel=[x*f,y*f].map(v=>Math.max(-.12,Math.min(.12,v)));k=0;idle=performance.now()});
const up=e=>{pts.delete(e.pointerId);pinch=0;if(!pts.size){drag=null;if(still||performance.now()-idle>70)vel=[0,0]}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function setZoom(z){zoom=Math.max(.6,Math.min(S.fix?3.6:2.6,z));k=0;rule()}
cv.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0012))},{passive:false});
cv.addEventListener('keydown',e=>{const a={ArrowLeft:[0,1,0,-.14],ArrowRight:[0,1,0,.14],ArrowUp:[1,0,0,-.14],ArrowDown:[1,0,0,.14]}[e.key];if(a){e.preventDefault();spin=false;qT=null;quat=qn(qm(qa(...a),quat));sync()}else if(e.key==='+'||e.key==='=')setZoom(zoom*1.12);else if(e.key==='-')setZoom(zoom/1.12)});

/* ---------- Roteiro ---------- */
function topo(id) {
  const a = document.querySelector('aside'), c = $('stage');
  if (getComputedStyle(a).overflowY === 'visible') scrollTo(0, $(id).getBoundingClientRect().top + scrollY - c.offsetHeight - 14); // em pé: logo abaixo da cena presa
  else { a.scrollTop = 0; if (document.documentElement.scrollHeight > innerHeight + 4) scrollTo(0, c.offsetTop); }
}
const foco = (e) => { e.tabIndex = -1; e.focus({ preventScroll: true }); };
const TOUR=[
{t:'O elétron não orbita',x:'Este é o hidrogênio no estado de menor energia, 1s. Não há trajetória: a equação de Schrödinger só diz onde o elétron tem mais chance de ser encontrado. A nuvem é essa chance.',n:'Arraste para girar. É uma esfera: todas as direções são iguais.',s:{o:[1,0,0],mode:1}},
{t:'Uma medição, um ponto',x:'Meça a posição e você encontra o elétron inteiro em um lugar só. Repita em milhares de átomos iguais e a forma do orbital aparece aos poucos.',n:'Repare no plano vazio no meio do 2p: nunca cai ponto exatamente ali.',s:{o:[2,1,0],mode:2}},
{t:'A superfície é uma escolha',x:'A nuvem não tem borda. Os desenhos dos livros mostram a menor região que guarda uma fração da probabilidade. Aqui ela guarda 50%.',n:'As cores são o sinal de ψ. Ele não se mede sozinho, mas decide se dois orbitais se somam ou se cancelam numa ligação.',s:{o:[2,1,0],mode:0}},
{t:'Existe um lobo dentro do lobo',x:'Dentro do 3p há outro par de lobos, menor e com o sinal trocado. O corte mostra o que os separa: uma casca onde ψ = 0, a 6 a₀ do núcleo.',n:'Compare com o gráfico: a marca vermelha é essa casca.',s:{o:[3,1,0],mode:0,cut:true}},
{t:'Nós contam a história toda',x:'Todo orbital tem n − 1 nós. Desses, l são angulares (planos e cones) e o resto são cascas esféricas. Este 4d (z²) tem 3: dois cones e uma casca.',n:'As películas transparentes são os lugares onde ψ = 0.',s:{o:[4,2,0],mode:0,nodes:true}},
{t:'Por que cresce tão rápido',x:'Agora a escala está travada. Do 1s ao 4f o raio médio vai de 1,5 a 18 a₀, 12 vezes. A cauda decai como e^(−r/n), n vezes mais longe. Quando l é o maior possível (1s, 2p, 3d, 4f), o pico fica a n dessas distâncias: n × n = n².',n:'Clique em 1, 2, 3, 4 e 5 na barra de níveis e veja o tamanho saltar.',s:{o:[4,3,-2],mode:0,fix:true}},
{t:'Dois prótons, um elétron',x:'Agora entra outro próton: é o íon H₂⁺. A esta distância, 7 a₀, o orbital é só um par de esferas, e o elétron tem a mesma chance de estar em cada uma.',n:'Diminua a distância. O véu em volta é o resto da nuvem: ele se junta antes das peças.',s:{lig:['1s',1,7],mode:0}},
{t:'Sinais iguais se somam',x:'Com o mesmo sinal, as duas ondas se reforçam no meio. A 2 a₀, há 64% de chance de achar o elétron entre os núcleos, onde ele puxa os dois ao mesmo tempo. Esse é o orbital ligante, σ.',n:'No gráfico das ondas, as tracejadas são cada átomo e a cheia é a soma. Separar os átomos daqui custa 2,79 eV.',s:{lig:['1s',1,2],mode:0}},
{t:'Sinais opostos se cancelam',x:'Mesma distância, com um dos sinais trocado. No meio aparece um plano onde ψ = 0, e a chance de achar o elétron entre os núcleos cai para 23%. É o antiligante, σ*.',n:'Aperte "Soltar os átomos": com pouco elétron no meio, eles se afastam.',s:{lig:['1s',-1,2],mode:0,nodes:true}},
{t:'A ligação é um poço',x:'Os átomos estão a 5 a₀ e a energia ainda desce para a esquerda. Solte: eles passam do ponto, voltam e vibram sem parar, uma volta a cada 29 femtossegundos. Aperte "Tirar energia" e eles assentam em 2,00 a₀: é o comprimento da ligação.',n:'Na natureza, quem costuma levar a energia embora é uma batida com outra molécula. Sem isso, dois átomos que se encontram se separam de novo.',s:{lig:['1s',1,5],mode:0}},
{t:'2p de frente: ligação σ',x:'Dois lobos 2p apontam um para o outro, sobre o eixo que une os prótons. A chance de o elétron estar entre os núcleos sobe para 68%. A 9 a₀ a sobreposição chega ao máximo, S = 0,33.',n:'O corte mostra os lobos se juntando no meio.',s:{lig:['2ps',1,9],mode:0,cut:true}},
{t:'O antiligante σ* do 2p',x:'Com sinais opostos as ondas se cancelam no meio e os lobos de dentro encolhem. Sobram só 11% de chance entre os núcleos: o elétron vai para as pontas de fora.',n:'Compare com a parada anterior: mesmos átomos, mesma distância, só o sinal mudou.',s:{lig:['2ps',-1,9],mode:0,cut:true}},
{t:'2p de lado: ligação π',x:'Agora os 2p estão em paralelo. Eles se juntam dos dois lados do eixo, mas sobre o eixo a chance continua zero. A sobreposição é menor: S = 0,22, contra 0,33 na σ.',n:'Por isso, nesta distância, a ligação π segura menos que a σ.',s:{lig:['2pp',1,9],mode:0}},
{t:'O antiligante π*',x:'Quatro lobos, com sinais alternados. Há dois planos vazios: o que contém o eixo e o que passa no meio, entre os prótons.',n:'Um elétron aqui enfraquece a ligação π. É o que a luz faz ao excitar uma dupla C=C.',s:{lig:['2pp',-1,9],mode:0,nodes:true}},
{t:'A π precisa de átomos próximos',x:'Afaste os prótons para 13 a₀. A sobreposição σ cai de 0,33 para 0,21, mas a π quase some: 0,06. Os lobos paralelos param de se tocar primeiro.',n:'É uma das razões de C=C ser comum e Si=Si ser rara: o silício é maior.',s:{lig:['2pp',1,13],mode:0}}];
const NA=TOUR.findIndex(t=>t.s.lig);
function tour(i){S.step=i;const T=TOUR[i];{const{lig,o,...v}=T.s;Object.assign(S,{mode:0,cut:false,nodes:false,fix:false,cd:0,p:50},v)}solta=indo=null;paused=false;zoom=1;$('rg').textContent=`${T.s.lig?'Ligação':'Átomo'}: parada ${T.s.lig?i-NA+1:i+1} de ${T.s.lig?TOUR.length-NA:NA}`;$('rt').textContent=T.t;$('rx').textContent=T.x;$('rn').textContent=T.n;$('rp').disabled=!i;$('rq').textContent=i<TOUR.length-1?'Próximo':'Ir para o jogo';if(S.cut)spin=false;if(T.s.lig){const[p,g,R]=T.s.lig;if(cur?.lig&&cur.par===p&&cur.s===g&&!still&&P){setL(p,g,cur.R);vai(R)}else setL(p,g,R)}else setO(...T.s.o);topo('p-roteiro')}
$('rp').onclick=()=>tour(S.step-1);$('rq').onclick=()=>{if(S.step<TOUR.length-1)tour(S.step+1);else{go('jogo');foco($('gt'))}};

/* ---------- Jogo ---------- */
const G={r:0,s:0,done:false,opt:[]};const pick=a=>a[Math.random()*a.length|0];
const pool=n=>{const a=[];for(let l=0;l<n;l++)for(const m of msOf(l))if(m>=0||l>1&&m===-2)a.push([n,l,m]);return a};
const POOL=[[...pool(1),...pool(2)],[...pool(2),...pool(3)],pool(3),[...pool(3),...pool(4)],pool(4)];
// as duas últimas rodadas são de ligação
const MOL=Object.keys(PARES).flatMap(p=>[[p,1],[p,-1]]),NR=POOL.length+2,peca=a=>PARES[a[0]]?molecula(a[0],a[1],PARES[a[0]].R0):orbital(...a);
// formas iguais, só giradas, não podem disputar a mesma rodada
const shape=([n,l,m])=>PARES[n]?n+l:l===1?n+'p':l===2&&m&&!(m===0)?n+'d':l===3&&Math.abs(m)===2?n+'f2':[n,l,m].join();
// 300 medições sem perder nada; depois cai até 40. Errar custa 30, para chute não compensar
const ERRO=30,val=()=>Math.max(40,Math.round(100-46*Math.max(0,Math.log10(Math.max(ptN,1)/300))));
const mistura=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function round(){if(G.r>=NR){G.r=0;G.s=0}G.r++;G.done=false;Object.assign(S,{mode:2,cut:false,nodes:false,fix:false,p:50,cd:0});const L=G.r>POOL.length,a=pick(L?MOL.filter(m=>m.join()!==String(G.a)):POOL[G.r-1]),opt=[a],all=mistura(L?[...MOL]:[...POOL[G.r-1],...pool(3),...pool(4)]);zoom=1;
  for(const c of all)if(opt.length<4&&!opt.some(o=>shape(o)===shape(c)))opt.push(c);mistura(opt);G.a=a;
  $('go').textContent='';for(const o of opt){const q=peca(o),b=document.createElement('button');b.append(canv(q));const s=document.createElement('span');s.innerHTML=label(q);b.append(s);b.onclick=()=>guess(o,b);b.dataset.i=q.id;$('go').append(b)}
  $('gn').hidden=true;$('fala').textContent='';$('gr').textContent=`Rodada ${G.r} de ${NR}`;prev=null;cur=null;paused=false;L?setL(...a):setO(...a);spin=!still;auto=false;$('spin').setAttribute('aria-pressed',spin);gscore();topo('p-jogo')}
function gscore(){if(G.done)return;$('gs').textContent=G.s;$('gt').textContent=`Vale ${val()} pontos agora`;$('gx').textContent=`${ptN.toLocaleString('pt-BR')} medições. As 300 primeiras são de graça; depois o prêmio cai. Errar custa ${ERRO}. Gire e corte para procurar os nós.`}
function guess(o,b){if(G.done)return;const v=val(),ok=o.join()===G.a.join(),N=ptN,c=cur;G.done=true;G.s=ok?G.s+v:Math.max(0,G.s-ERRO);document.querySelectorAll('#go button').forEach(x=>{x.disabled=true;if(x.dataset.i===c.id)x.classList.add('ok')});if(!ok)b.classList.add('no');
  $('gs').textContent=G.s;$('gt').textContent=ok?`Certo: +${v} pontos com ${N.toLocaleString('pt-BR')} medições`:`Não era esse: −${ERRO} pontos`;
  const nr=c.n-c.l-1;$('gx').textContent=(c.lig?PISTA[c.id]:`O ${c.n}${LET[c.l]} tem ${nr||'zero'} ${nr===1?'nó radial':'nós radiais'} e ${c.l||'zero'} ${c.l===1?'nó angular':'nós angulares'}: ${c.n-1} no total, sempre n − 1.`)+(G.r===NR?` Fim: você fez ${G.s} de ${NR*100}.`:'');
  S.mode=0;$('gn').hidden=false;$('gn').textContent=G.r<NR?'Próxima rodada':'Jogar de novo';sync();sc=scT=fit(cur);B=bound(cur,sc);k=0;$('gn').focus({preventScroll:true});$('fala').textContent=$('gt').textContent+'. '+$('gx').textContent}
$('gn').onclick=()=>{round();$('go').firstChild.focus({preventScroll:true})};

/* ---------- Abas e início ---------- */
let kept=null;
function go(t){if(t===S.tab&&t!=='roteiro')return;if(S.tab==='explorar'||S.tab==='ligacao')kept={...S};solta=indo=null;if(S.tab==='jogo'){spin=false;if(!G.done)G.r--}S.tab=t;$('cut').hidden=false;const tg=$('cut').parentNode;(t==='jogo'?$('p-jogo'):$('p-explorar')).append(tg,$('lc'));if(t!=='jogo'){$('p-explorar').insertBefore(tg,$('live'));$('p-explorar').insertBefore($('lc'),$('live'))}$('nodes').hidden=t==='jogo';$('scale').hidden=t==='jogo'||t==='ligacao';
  if(t==='explorar'){const step=S.step;if(kept)Object.assign(S,kept,{tab:t,step});G.done=true;shelf();setO(...S.o)}else if(t==='ligacao'){const step=S.step;if(kept)Object.assign(S,kept,{tab:t,step});G.done=true;spin=auto=false;const R=S.lig.R;if(!viu&&!still&&P&&S.lig.par==='1s'){setL('1s',S.lig.s,7);S.lig.R=R;vai(R)}else setL(S.lig.par,S.lig.s,R);viu=true}else if(t==='roteiro')tour(S.step);else round();sync()}
for(const t of ABAS)$('t-'+t).onclick=()=>go(t);
const mq=matchMedia('(prefers-color-scheme:dark)'),theme=()=>{const a=document.documentElement.dataset.theme;dark=a?+(a==='dark'):+mq.matches;k=0};mq.addEventListener('change',theme);const mo=new MutationObserver(theme);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});theme();
const ro=new ResizeObserver(()=>{if(cur){k=0;rule();if(!$('p-dados').hidden)chart()}});ro.observe($('stage'));ro.observe($('chart'));
const d={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}};
function fotoPronta(){if(!flo)return;const b=$('photo');b.hidden=false;b.onclick=()=>{if(job)return;b.disabled=true;prev=qT=null;vel=[0,0];spin=false;sync();photo(async data=>{b.disabled=false;try{await d.save({filename:S.tab==='jogo'&&!G.done?'orbital-misterioso.png':cur.lig?`ligacao-${cur.par}-${cur.s>0?'ligante':'antiligante'}.png`:`orbital-${cur.n}${LET[cur.l]}-m${cur.m}.png`,data})}catch{$('q').textContent='A foto não foi salva'}})}}
function aviso(x){let f=$('fail');if(!f){f=document.createElement('p');f.id='fail';$('stage').append(f)}f.textContent=x;f.hidden=!x}
function ligar(){try{if(!gl)throw Error('WebGL2');flo=!!gl.getExtension('EXT_color_buffer_float');temLin=!!gl.getExtension('OES_texture_float_linear');Dp=prog(QUAD,src('ds'));Pp=prog(src('pv'),src('pf'));buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.DYNAMIC_DRAW);P=prog(QUAD,src('fs'));ta=[];tt=null;W=H=k=0;aviso('')}
  catch(e){console.error(e);P=null;aviso('O 3D precisa de WebGL 2. Ative a aceleração por hardware nas configurações do navegador e recarregue. Os gráficos e números continuam funcionando.')}}
function start(d){if(d?.S){Object.assign(S,d.S);if(d.quat)quat=d.quat}
  ligar();
  const n=S.n;S.n=0;S.o[0]=n;const o=S.o,t=S.tab;S.tab='explorar';if(!d?.quat)quat=view(-1.5,.3);setO(...o);if(t==='roteiro')go(t);requestAnimationFrame(tick)}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();P=null;job=null;document.querySelector('.app').inert=false;$('photo').disabled=false;aviso('A placa de vídeo reiniciou. Voltando…')});
cv.addEventListener('webglcontextrestored',ligar);
{const abas=[...document.querySelectorAll('[role=tab]')];abas.forEach((b,i)=>{b.setAttribute('aria-controls','p-'+b.id.slice(2));b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const x=abas[(i+d+abas.length)%abas.length];x.focus();x.click()}}})}
self.__lab={S,G,setO,setL,setR,soltar,get cur(){return cur},get solta(){return solta},sync,go,tour,round,guess,get k(){return k},get pt(){return ptN},stop(){spin=false;qT=null;vel=[0,0]},pose(y,p){quat=view(y,p);qT=null;spin=false;k=0},get sc(){return sc},born(v){born=v}};
start();fotoPronta();
}
