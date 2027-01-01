// 맑은샘 물방울: 그래픽 카드로 매 순간 새로 그리는 3D 물방울과 물결입니다.
// 좌표는 캔버스 픽셀이고, 세로는 아래에서 위로 셉니다.
window.Water = (canvas, keep) => {
  const FS = `
precision highp float;
uniform vec2 uR, uC, uO, uY, uN;
uniform vec3 uD[4];
uniform vec3 u0[6];
uniform float uZ, uI, uS, uT, uK, uW, uB, uF, uX, uG, uQ, uL, uP, uH, uM, uU, uE, uV, uJ, uA;
#define PI 3.14159265
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float smax(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }

// 물 표면 높이의 제곱. 0보다 크면 물 안쪽입니다.
float drop(vec2 p){
  float a=atan(p.y,p.x);
  p*=1.+uW*(.55*sin(2.*a+uT*3.1)+.3*sin(3.*a-uT*2.3)+.15*sin(5.*a+uT*4.));
  float T=uA;
  float ro=cos(clamp(p.y/T,0.,1.)*PI*.5);
  ro=pow(max(ro,0.),max(1.12,T*T*.40532));
  float r2=mix(1.-p.y*p.y,ro*ro-max(p.y-T,0.)-.0014*smoothstep(T*.9,T,p.y),smoothstep(0.,.3,p.y));
  return mix(r2-p.x*p.x,1.-dot(p,p),uK);
}
// 여러 방울. 가까이 가면 물처럼 붙고 멀어지면 떨어집니다. uD: 가운데 x, y, 반지름
float beads(vec2 p){
  float h=-1e3;
  for(int i=0;i<4;i++){
    vec2 d=p-uD[i].xy; float n=dot(d,d), a=uT*.9+float(i)*1.7;
    float r=uD[i].z*(1.+uW*((d.x*d.x-d.y*d.y)*cos(a)+2.*d.x*d.y*sin(a))/(n+.35*uD[i].z*uD[i].z));
    h=smax(h,r*r-n,uL*uD[i].z*uD[i].z);
  }
  return h;
}
float field(vec2 p){
  if(uZ>0.) return beads(p);
  float m=1.-smoothstep(0.,mix(.34,.24,uJ),uB), h=-1e3;
  if(m>.02) h=drop((p+vec2(0.,uJ*uB*6.))/m)*m*m;
  if(uB>0.){
    float e=1.-pow(1.-uB,2.2), k=mix(.34,.07,uJ)*(1.-uB)+.015, born=mix(min(1.,uB*7.),smoothstep(.03,.24,uB),uJ);
    for(int i=0;i<22;i++){
      float f=float(i), h1=hash(f+1.), h2=hash(f+31.), h3=hash(f+77.);
      float an=(f+h1*.9)/22.*mix(2.*PI,PI,uJ);
      vec2 c=vec2(cos(an),sin(an))*(.62*min(1.,uB*7.)+(.35+h2*1.15)*e*uL);
      c.y-=uB*uB*uL*mix(.35,1.75,uJ);
      float r=(.07+.27*h3*h3)*born*(1.-.45*uB)*mix(1.,.62*step(.42,h1)*(1.-uB*uB),uJ);
      vec2 d=p-c;
      h=smax(h,r*r-dot(d,d),k*(r+.12)*2.);
    }
  }
  return h;
}

// 물속에 비치는 빛줄기
float threads(vec2 p){
  float v=0., a=1.;
  for(int i=0;i<4;i++){
    p+=vec2(sin(p.y*1.3+uT*.55),cos(p.x*1.1-uT*.45))*.75;
    p=mat2(.8,.6,-.6,.8)*p*1.32;
    v+=a*pow(1.-abs(sin(p.x+.6*sin(p.y))),9.); a*=.62;
  }
  return v;
}
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float cross2(vec2 p){ return min(box(p-vec2(0.,.05),vec2(.062,.60),.022),box(p-vec2(0.,.23),vec2(.345,.062),.022)); }

float cross3(vec2 p){ return min(box(p-vec2(0.,.0),vec2(.080,.56),.026),box(p-vec2(0.,.17),vec2(.355,.080),.026)); }
float clear_;
vec3 shade(vec2 p, float h, vec2 g){
  float z=sqrt(max(h,0.));
  vec3 n=normalize(vec3(-g*.5,z+1e-4));
  float len=length(n.xy), up=n.y*.5+.5;
  vec2 l=normalize(vec2(-.62,.78));
  // 몸통 색: 위는 짙은 파랑, 아래로 갈수록 맑은 하늘빛
  vec3 c=mix(mix(vec3(.78,.95,1.),vec3(.60,.90,.98),uX),mix(vec3(.50,.84,.97),vec3(.16,.73,.86),uX),smoothstep(.0,.55,up));
  c=mix(c,mix(vec3(.30,.70,.93),vec3(.08,.58,.84),uX),smoothstep(.45,1.,up));
  // 굴절되어 뒤집혀 보이는 물속 빛줄기
  vec2 q=p*.9-n.xy*(1.-n.z)*1.6;
  float th=threads(q*1.55+3.);
  c+=vec3(.58,.68,.72)*th*(.17-.11*uX)*(.35+.65*n.z);
  // 가운데는 맑게 비치고 가장자리는 두껍게
  c=mix(c,vec3(.95,1.,1.),(.50-.36*uX)*pow(n.z,1.6)*(1.-up*.45));
  c=mix(c,mix(vec3(.54,.93,.85),vec3(.42,.86,.90),uX),(.62+.06*uX)*(1.-smoothstep(.10,.84,up-n.x*.10)));
  c*=1.-mix(vec3(.36,.14,.07),vec3(.40,.16,.14),uX)*smoothstep(.62,.985,len)*(.55+.45*dot(n.xy,l));
  // 빛의 반대편 아래쪽에 모이는 밝은 빛
  float ca=pow(max(dot(n.xy,-l),0.),2.4)*smoothstep(.25,.80,len)*(1.-smoothstep(.90,1.,len));
  c=mix(c,vec3(.84,1.,.98),min(ca*.95,.9));
  // 무지갯빛 가장자리
  float rim=smoothstep(.80,.94,len)*(1.-smoothstep(.95,1.,len));
  c+=rim*vec3(.42,.40,.16)*max(dot(n.xy,normalize(vec2(.9,.45))),0.)*.6;
  c+=rim*vec3(.10,.42,.46)*max(dot(n.xy,normalize(vec2(-.9,-.3))),0.)*(uZ>0.?.12:.7);
  // 십자가 (로고)
  if(uX>0.){
    vec2 s=p*(1.-.10*n.z)-vec2(0.,.03);
    float e=.006, d=cross3(s);
    vec2 gd=vec2(cross3(s+vec2(e,0.))-d,cross3(s+vec2(0.,e))-d)/e;
    float px=1.6/uS;
    c*=1.-.24*uX*(1.-smoothstep(-.04,.20,cross3(s+vec2(-.03,.05))));
    float bev=1.-smoothstep(0.,.030,-d);
    vec3 w=mix(vec3(1.),vec3(.88,.95,1.),smoothstep(.6,-.7,s.y));
    w+=bev*dot(gd,l)*vec3(.10,.08,.04);
    w-=bev*max(dot(gd,-l),0.)*vec3(.30,.17,.04);
    c=mix(c,w,uX*(1.-smoothstep(-px,px,d)));
  }
  // 가장자리를 따라 맺히는 부드러운 빛
  vec2 dn=n.xy/max(len,1e-3); float al=dot(dn,l), cr=dn.x*l.y-dn.y*l.x;
  float arc=exp(-pow((len-.74)/(.085*smoothstep(.62,1.,al)+.012),2.))*smoothstep(.70,.93,al);
  float dotl=exp(-(pow((len-.73)/.045,2.)+pow((cr+.80)/.055,2.)))*step(0.,al);
  float hi=clamp(arc*.88+dotl*.75,0.,1.); c=mix(c,vec3(1.),hi*(1.-.15*uX));
  // clear_: how solid the water is. The middle lets the page show through, the edge does not.
  clear_=mix(max(mix(.40,.84,smoothstep(.30,.94,len)),hi),1.,uX);
  c+=vec3(.5,.75,1.)*exp(-dot(n.xy-l*.45,n.xy-l*.45)*7.)*.16;
  // 작은 반짝임과 테두리 반사
  c+=pow(max(dot(n,normalize(vec3(.50,-.60,.62))),0.),420.)*.8;
  c+=vec3(.75,.92,1.)*pow(1.-n.z,4.5)*mix(.18,.55,uX);
  c=mix(c,vec3(.16,.62,.88),(1.-uX)*(uZ>0.?.14:.26)*smoothstep(.90,1.,len));
  if(uZ>0.) c=mix(c,vec3(.80,.95,1.),.30*(1.-hi));
  return c;
}

vec3 sea(vec2 f){
  float m=min(uR.x,uR.y);
  vec2 v=f/uR, d2=(f-uO)/m; float d=length(d2); vec2 dir=d2/max(d,1e-3);
  float s=0.;
  for(int i=0;i<4;i++){
    float r=uQ*2.1-float(i)*.24;
    if(r>0.){ float x=d-r; s+=cos(x*34.)*exp(-x*x*46.)*exp(-r*.85)*smoothstep(0.,.3,r); }
  }
  float r2=fract(uT*.11)*2.2, x2=d-r2;
  s+=.38*cos(x2*30.)*exp(-x2*x2*40.)*exp(-r2*1.3)*smoothstep(0.,.25,r2)*smoothstep(.55,1.05,uQ);
  vec2 sl=dir*s*.55+.10*vec2(sin(f.y/m*9.+uT*.9),cos(f.x/m*8.-uT*.8));
  for(int i=0;i<6;i++) if(u0[i].z<5.){
    float a=u0[i].z; vec2 e=(f-u0[i].xy)/m; float n=length(e), x=n-.03-a*.15;
    sl+=e/max(n,1e-3)*cos(x*40.)*exp(-x*x*120.)*exp(-a*.8)*smoothstep(0.,.5,a)*.27;
  }
  vec3 c=mix(vec3(.80,.95,.99),vec3(.54,.83,.97),smoothstep(0.,1.,v.y*.8+(v.x-.3)*.35));
  c=mix(c,vec3(.74,.95,.94),(1.-smoothstep(0.,.75,length(v-vec2(0.,0.))))*.55);
  float th=threads(f/m*3.4+sl*1.3);
  c=mix(c,vec3(1.),min(th*.26*(.35+.65*smoothstep(.10,.75,d)),.8));
  float lit=dot(sl,normalize(vec2(-.5,.8)));
  c=mix(c,vec3(1.),min(max(lit,0.)*.85,.9)); c-=vec3(.42,.20,.05)*max(-lit,0.)*.9;
  c+=pow(max(lit,0.)*1.5,5.)*.35;
  return c;
}

// 첫 화면의 샘: 비스듬히 내려다본 잔잔한 수면. uH 수평선, uY 물방울이 닿는 곳, uM 닿은 뒤 흐른 시간, uE 십자가 빛
vec4 pool(vec2 f){
  float t=(uH-f.y)/uH; if(t<=0.) return vec4(0.);
  float z=1./(t+.13), z0=1./((uH-uY.y)/uH+.13);
  vec2 w=vec2((f.x-uY.x)/uR.y*z,(z-z0)*.7);
  float d=length(w); vec2 dir=w/max(d,1e-3);
  float s=0.;
  for(int i=0;i<3;i++){
    float x=d-uM*.36+float(i)*.13;
    s+=cos(x*40.)*exp(-x*x*90.)*exp(-uM*.75)*(1.-float(i)*.25)*smoothstep(0.,.3,uM);
  }
  s+=.20*cos(d*26.-uT*2.2)*exp(-d*3.2);
  vec2 sl=dir*s*.6+.05*vec2(sin(w.y*7.+uT*.8),cos(w.x*9.-uT*.7));
  // 만진 자리마다 퍼지는 물결. u0: x, y, 흐른 시간
  for(int i=0;i<6;i++) if(u0[i].z<5.){
    float a=u0[i].z, zs=1./((uH-u0[i].y)/uH+.13);
    vec2 e=w-vec2((u0[i].x-uY.x)/uR.y*zs,(zs-z0)*.7); float n=length(e), x=n-.04-a*.17;
    sl+=e/max(n,1e-3)*cos(x*42.)*exp(-x*x*130.)*exp(-a*.8)*smoothstep(0.,.5,a)*.29;
  }
  vec3 c=mix(vec3(.82,.95,.99),vec3(.48,.82,.94),smoothstep(.0,.75,t));
  c=mix(c,vec3(.67,.94,.88),.55*(1.-smoothstep(0.,1.1,length((f-vec2(0.,0.))/uR.y*vec2(.8,1.6)))));
  c=mix(c,vec3(1.),min(threads(w*vec2(3.2,2.4)+sl*1.6)*.17*smoothstep(.05,.5,t),.6));
  float lit=dot(sl,normalize(vec2(-.4,.9)));
  c=mix(c,vec3(1.),min(max(lit,0.)*1.1,.9)); c-=vec3(.40,.17,.10)*max(-lit,0.)*1.0;
  // 물 위에 비친 십자가 빛. 물결을 따라 일렁입니다.
  vec2 q=vec2(w.x*2.9,w.y*1.12)+sl*vec2(.16,.22)+vec2(.022*sin(w.y*21.+uT*1.5)+.014*sin(w.y*47.-uT*2.3),0.);
  float k=cross2(q), gl=.72+.28*sin(w.y*58.-uT*2.1+2.*sin(w.x*11.+uT*.6)); gl=mix(gl,1.,.35)*(1.-.45*smoothstep(.05,.62,-q.y));
  c=mix(c,vec3(.36,.72,.90),uE*.34*exp(-max(k,0.)*5.));
  c=mix(c,vec3(1.,1.,.97),uE*clamp((1.-smoothstep(-.065,.075,k))*.92*gl+exp(-max(k,0.)*7.)*.34,0.,1.));
  float a=smoothstep(0.,.42+.4*uI,t);
  return vec4(clamp(c,0.,1.),1.)*a*uP;
}
void main(){
  vec2 f=gl_FragCoord.xy; vec4 o=vec4(0.);
  vec2 p=(f-uC)/uS;
  if(uP>0. && !(uF>0. && uJ>=1. && length((f-uO)*vec2(1.,uV))<uF*.51-2.)) o=pool(f);
  // 방울 아래로 번지는 푸른 빛
  if(uG>0.){
    vec2 q=p-vec2(.16,-.42);
    float w=max(0.,1.-dot(q*vec2(.75,1.),q*vec2(.75,1.))/.9), s=exp(-dot(q,q)*1.15)*w*w*.55*uG*max(0.,1.-uB*4.);
    o=vec4(mix(vec3(.50,.86,.95),vec3(.46,.83,.95),clamp(.5-q.y*.5,0.,1.))*s,s)+o*(1.-s);
  }
  if(uZ>0. && uI<1.){
    float s=0.;
    for(int i=0;i<4;i++){ vec2 q=(p-uD[i].xy)/uD[i].z-vec2(.14,-.46); float w=max(0.,1.-dot(q*vec2(.75,1.),q*vec2(.75,1.))/.95); s=max(s,exp(-dot(q,q)*1.1)*w*w*.6); }
    s*=1.-uI; o=vec4(vec3(.47,.82,.96)*s,s);
  }
  if(uF>0.){
    vec2 d=(f-uO)*vec2(1.,uV); float a=atan(d.y,d.x), D=length(d);
    float R=uF*(1.+.035*sin(a*5.+uT*1.3)+.022*sin(a*9.-uT)+.012*sin(a*17.+uT*2.));
    float e=R-D, k=mix(clamp(e+.5,0.,1.),smoothstep(0.,1.,e/(uF*.42+1.)),uJ);
    if(k>0.){
      vec3 c=sea(f);
      float w=uS*.09+6., lip=exp(-pow((e-w)/w,2.));
      lip*=1.-uJ; c=mix(c,vec3(.26,.72,.92),lip*.55);
      c+=(1.-uJ)*exp(-pow((e-w*.7)/(w*.22),2.))*.55*(.5+.5*dot(d/max(D,1.),normalize(vec2(-.5,.8))));
      o=mix(o,vec4(c,1.),k);
    }
  }
  // 샘으로 똑 떨어지는 작은 물방울
  if(uU>0.){
    vec2 q=(f-uN)/uU; float e=1.-dot(q,q);
    if(e>0.){ vec3 c=clamp(shade(q,e,-2.*q),0.,1.); o=mix(o,vec4(c,1.),min(1.,e*uU*.5)); }
  }
  // 물방울이 닿지 않는 곳은 계산하지 않습니다.
  float far=uB>0.?4.8:2.6, h=-1.;
  if(uS>1. && (uZ>0. || (abs(p.x)<far && p.y<far))) h=field(p);
  float wide=uD[0].z*uD[0].z, pud=uI>0.?smoothstep(0.,.62,h/wide):0.;
  if(uI>=1.){ if(pud>0.) o=mix(o,vec4(clamp(sea(f),0.,1.),1.),pud); }
  else if(h>-.15 && uS>1.){
    float e=1./uS;
    vec2 g=vec2(field(p+vec2(e,0.))-field(p-vec2(e,0.)),field(p+vec2(0.,e))-field(p-vec2(0.,e)))/(2.*e);
    float a=clamp(h/(max(length(g),1e-3)*e)+.5,0.,1.);
    // 물에 닿으면 수면 아래는 보이지 않게
    if(uJ>0.){ float x=clamp((f.x-uC.x)/uS,-1.,1.); a*=smoothstep(-.12,.42,(f.y-uY.y)/uS+.26*sqrt(1.-x*x)); }
    if(a>0.){ vec3 c=clamp(shade(p,h,g),0.,1.); float v=clear_; if(uI>0.){ c=mix(c,clamp(sea(f),0.,1.),uI); v=mix(v,pud,uI); } o=mix(o,vec4(c,1.),a*v); }
  }
  // 색 띠가 보이지 않게 아주 고운 입자를 섞습니다.
  float dz=(fract(52.9829189*fract(dot(f,vec2(.06711056,.00583715))))-.5)/255.;
  if(o.a>0.) o+=dz*vec4(1.,1.,1.,o.a<.99?2.:0.);
  o=clamp(o,0.,1.);
  gl_FragColor=vec4(min(o.rgb,vec3(o.a)),o.a);
}`;
  const names = ['uR', 'uC', 'uO', 'uS', 'uT', 'uK', 'uW', 'uB', 'uF', 'uX', 'uG', 'uQ', 'uL', 'uY', 'uN', 'uP', 'uH', 'uM', 'uU', 'uE', 'uV', 'uJ', 'uA', 'uZ', 'uI', 'uD', 'u0'];
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !!keep, powerPreference: 'high-performance' });
  if (!gl) return null;
  let loc = null;
  const init = () => {
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error('water:', gl.getShaderInfoLog(s)); return false; }
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error('water:', gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    loc = Object.fromEntries(names.map(n => [n, gl.getUniformLocation(pr, n)]));
    return true;
  };
  if (!init()) return null;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); loc = null; });
  canvas.addEventListener('webglcontextrestored', init);
  // C: 방울 중심, S: 반지름, K: 둥근 정도, W: 출렁임, B: 터짐, F: 물이 번진 반지름, O: 물결 중심, Q: 물결 진행, X: 십자가, G: 그림자 빛, L: 튀는 거리
  return o => {
    if (!loc) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const v = { C: [0, 0], O: o.C || [0, 0], S: 0, T: 0, K: 0, W: 0, B: 0, F: 0, X: 0, G: 0, Q: 0, L: 3, Y: [0, 0], N: [0, 0], P: 0, H: 1, M: 99, U: 0, E: 0, V: 1, J: 0, A: 1.78, Z: 0, I: 0, D: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 0: [0, 0, 99, 0, 0, 99, 0, 0, 99, 0, 0, 99, 0, 0, 99, 0, 0, 99], ...o, R: [canvas.width, canvas.height] };
    for (const n of names) { const x = v[n[1]]; Array.isArray(x) ? x.length > 2 ? gl.uniform3fv(loc[n], x) : gl.uniform2f(loc[n], x[0], x[1]) : gl.uniform1f(loc[n], x); }
    // 그릴 것이 있는 네모 안만 칠합니다.
    if (o.box) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...o.box); } else gl.disable(gl.SCISSOR_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};
