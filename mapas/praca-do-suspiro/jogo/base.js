// Base do passeio: contas, sorteio, ruídos e a luz comum a todos os materiais.
import * as T from 'three';
export const RAD = Math.PI / 180, lim = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const sorte = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const v3 = (x, y, z) => new T.Vector3(x, z, -y); // mundo da praça: x leste, y norte, z altura
const h2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return mix(mix(h2(i, j), h2(i + 1, j), a), mix(h2(i, j + 1), h2(i + 1, j + 1), a), b); };
export const fbm = (x, y, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * ruido(x, y); [x, y] = [x * 1.6 + y * 1.2 + 7.1, y * 1.6 - x * 1.2 + 3.3]; a *= .5; } return s; };
export const cristas = (x, y, o = 6) => { let s = 0, a = .5, p = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(ruido(x, y) * 2 - 1); n *= n; s += a * n * p; p = lim(n * 1.6, 0, 1); [x, y] = [x * 1.62 + y * 1.18 + 5.3, y * 1.62 - x * 1.18 + 1.7]; a *= .5; } return s; };
export const dentro = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const distSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = lim(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };

// área com mapa de luz: x0, y0, largura, altura
export const AREA = [-72, -56, 160, 112];

export const U = { // valores que todos os materiais leem
  uT: { value: 0 }, uFr: { value: 0 }, uNoite: { value: 1 }, uMolhado: { value: 1 }, uQ: { value: 1 }, uSolD: { value: new T.Vector3(0, 1, 0) }, uSolC: { value: new T.Vector3() }, uAmbC: { value: new T.Vector3() }, uAmbB: { value: new T.Vector3() },
  uZen: { value: new T.Vector3() }, uHor: { value: new T.Vector3() }, uHalo: { value: new T.Vector3() }, uSolV: { value: new T.Vector3() }, uNuA: { value: null }, uNuB: { value: null }, uNuK: { value: 0 }, uLua: { value: new T.Vector3(-.42, .50, .76).normalize() },
  uSh: { value: null }, uShM: { value: new T.Matrix4() }, uShN: { value: .05 }, uG: { value: null }, uGR: { value: new T.Vector4(...AREA) }, uEnv: { value: null }, uEnvK: { value: 0 }, uOnda: { value: null }, uPx: { value: 500 }, uLed: { value: 1 }, uJogador: { value: new T.Vector3() },
};

export const RUIDO = `
float h11(float n){return fract(sin(n*12.9898)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+17.3));}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;

export const CEU = `
uniform vec3 uZen,uHor,uHalo,uSolV,uLua;uniform sampler2D uNuA,uNuB;uniform float uNuK;
vec3 ceuBase(vec3 d){float y=max(d.y,0.);float h=exp(-y*5.2);vec3 c=mix(uZen,uHor,h*.92+.08*exp(-y*22.));float m=max(dot(d,uSolV),0.);c+=uHalo*(pow(m,6.)*.22+pow(m,48.)*.55+pow(m,420.)*2.2);c+=vec3(.55,.62,.8)*.10*pow(max(dot(d,uLua),0.),160.)*uNoite;return c;}
vec4 nuvem(vec3 d){if(d.y<.015)return vec4(0.);vec2 u=normalize(d.xz+1e-6)*(1.-asin(clamp(d.y,0.,1.))*.63662)*.495+.5;vec4 n=mix(texture(uNuA,u),texture(uNuB,u),uNuK);n.a*=smoothstep(.015,.10,d.y);return n;}
vec3 ceu(vec3 d,float astros){vec3 c=ceuBase(d);
 if(astros>0.&&d.y>0.){vec3 q=d*150.;vec3 i=floor(q);float s=h31(i);vec3 o=fract(q)-.5;float b=smoothstep(.988,1.,s)*smoothstep(.36,.0,length(o));c+=vec3(.85,.92,1.)*b*b*1.5*uNoite*smoothstep(.02,.25,d.y);
  float m=dot(d,uLua);float r=acos(clamp(m,-1.,1.))/.017;if(r<1.){vec3 a=normalize(cross(uLua,vec3(0,1,0)));vec2 w=vec2(dot(d,a),dot(d,cross(a,uLua)))/.017;c+=vec3(1.,.96,.86)*3.4*uNoite*smoothstep(1.,.9,r)*(.72+.45*fb(w*2.2+4.));}
  float ds=dot(d,uSolV);c+=uHalo*60.*smoothstep(.99990,.99997,ds)*(1.-uNoite);}
 vec4 n=nuvem(d);vec3 l=uSolC*n.r*1.35+uAmbC*n.g*1.05+uAmbB*n.b*1.6*uNoite;return mix(c,l,n.a);}`;

export const COMUM = `
uniform float uT,uFr,uNoite,uMolhado,uQ,uShN,uEnvK,uLed;uniform vec3 uSolD,uSolC,uAmbC,uAmbB,uJogador;uniform highp sampler2DShadow uSh;uniform mat4 uShM;uniform sampler2D uG;uniform vec4 uGR;uniform samplerCube uEnv;
const vec3 QUENTE=vec3(1.,.54,.21),POSTE=vec3(1.,.80,.56);` + RUIDO;

export const LUZ = COMUM + `
float sombra(vec3 P,vec3 N){vec4 s=uShM*vec4(P+N*uShN,1.);vec3 q=s.xyz;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)>.495||q.z>1.)return 1.;float a=ign(gl_FragCoord.xy+uFr*5.588)*6.283,r=0.;float R=1.6/float(textureSize(uSh,0).x);int n=uQ>.5?6:3;for(int i=0;i<n;i++){float f=(float(i)+.5)/float(n);float t=a+float(i)*2.39996;r+=texture(uSh,vec3(q.xy+vec2(cos(t),sin(t))*sqrt(f)*R*1.9,q.z-.0006));}r/=float(n);return mix(r,1.,smoothstep(.42,.495,max(e.x,e.y)));}
vec2 guv(vec3 P){return (vec2(P.x,-P.z)-uGR.xy)/uGR.zw;}
vec3 lum(vec3 P){vec2 q=guv(P);vec2 b=smoothstep(vec2(.5),vec2(.47),abs(q-.5));return texture(uG,q).rgb*b.x*b.y;}
float D(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
vec3 espec(vec3 N,vec3 V,vec3 L,vec3 f0,float r){vec3 H=normalize(L+V);float nl=max(dot(N,L),0.),nv=max(dot(N,V),.04),nh=max(dot(N,H),0.),a=max(r*r,.012);float k=(r+1.)*(r+1.)/8.;float g=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);return (f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.))*D(nh,a)*g*nl;}
vec3 ambienteE(vec3 R,float r){return textureLod(uEnv,R,r*6.).rgb;}
vec3 fres(vec3 f0,float nv,float r){return f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);}
// luz completa: lua ou sol com sombra, céu, brilho das peças e dos postes vindo do mapa de luz, reflexo do entorno
vec3 iluminar(vec3 P,vec3 N,vec3 V,vec3 a,float r,float m,float ao,float env,float peca){
 vec3 f0=mix(vec3(.04),a,m),d=a*(1.-m);float s=sombra(P,N);vec3 c=(d/3.1416*max(dot(N,uSolD),0.)+espec(N,V,uSolD,f0,r))*uSolC*3.1416*s;
 vec3 g=lum(P);float e=exp(-g.g*.8*smoothstep(1.6,.2,P.y));c+=d*mix(uAmbB,uAmbC,N.y*.5+.5)*ao*e;
 vec2 q=guv(P),t=vec2(2.2)/uGR.zw;vec2 dx=texture(uG,q+vec2(t.x,0.)).rb-texture(uG,q-vec2(t.x,0.)).rb,dy=texture(uG,q+vec2(0.,t.y)).rb-texture(uG,q-vec2(0.,t.y)).rb;
 float gl=g.r*uLed*exp(-max(P.y,0.)*.20)*(1.-peca*.65);vec2 D1=vec2(dx.x,-dy.x)/(g.r+.02)*1.5;D1*=1./max(1.,length(D1));vec3 L1=normalize(vec3(D1.x,clamp(1.05-P.y*.32,-.35,1.),D1.y));
 float gp=g.b*uNoite*smoothstep(9.5,6.,P.y);vec2 D2=vec2(dx.y,-dy.y)/(g.b+.02)*.9;D2*=1./max(1.,length(D2));vec3 L2=normalize(vec3(D2.x,1.1,D2.y));
 c+=(d*(.30+.70*max(dot(N,L1),0.))+espec(N,V,L1,f0,max(r,.32))*1.2)*QUENTE*gl*mix(.6,1.,ao);
 c+=(d*(.16+.84*max(dot(N,L2),0.))+espec(N,V,L2,f0,max(r,.3))*1.1)*POSTE*gp*mix(.6,1.,ao)*e;
 if(env>0.){vec3 R=reflect(-V,N);c+=ambienteE(R,r)*fres(f0,max(dot(N,V),0.),r)*env*uEnvK*mix(.35,1.,ao);}
 return c;}
vec3 relevo(vec3 P,vec3 N,float h,float k){vec3 a=dFdx(P),b=dFdy(P),r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g*k);}`;

export const SAIDA = `layout(location=0) out highp vec4 oC;layout(location=1) out highp vec4 oN;
void sair(vec3 c,vec3 n,float refl,float rug){oC=vec4(min(c,vec3(60.)),1.);oN=vec4(n.xz,refl,rug);}`;

export const material = (vs, fs, u = {}, o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, ...u }, vertexShader: vs, fragmentShader: fs, ...o });
export const cor = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
