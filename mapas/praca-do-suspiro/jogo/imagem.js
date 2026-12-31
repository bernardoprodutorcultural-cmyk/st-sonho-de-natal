// Imagem do passeio: sombra, céu com nuvens volumétricas, névoa e raios de luz, reflexo por traçado de raio, lente.
import * as T from 'three';
import { U, CEU, LUZ, RUIDO, COMUM, AREA, lim, mix, suave, RAD } from './base.js';

const TELA = 'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}';
const HF = T.HalfFloatType, mt = (fs, u) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, ...u }, vertexShader: TELA, fragmentShader: fs, depthTest: false, depthWrite: false });
const NUVENS = `${COMUM}uniform vec3 uLzD;uniform float uTv,uCob;in vec2 v;out vec4 o;
float dn(vec3 p){float h=(p.y-1300.)/1100.;if(h<0.||h>1.)return 0.;vec3 q=p*.00072+vec3(uTv*.010,0.,uTv*.004);float s=vn3(q)*.52+vn3(q*2.13+7.)*.27+vn3(q*4.4+3.)*.135+vn3(q*9.1)*.075;float c=mix(.62,.38,uCob);return max(0.,s-c-abs(h-.32)*.20)*smoothstep(0.,.10,h)*smoothstep(1.,.55,h)*4.6;}
void main(){vec2 p=(v-.5)/.495;float r=length(p);if(r>1.02){o=vec4(0.);return;}float el=max((1.-r)*1.5708,.012);vec2 a=p/max(r,1e-5);vec3 d=vec3(a.x*cos(el),sin(el),a.y*cos(el));float t0=1300./d.y,t1=min(2400./d.y,t0+9000.);if(t0>42000.){o=vec4(0.);return;}
 const int N=38;float dt=(t1-t0)/float(N),t=t0+dt*ign(gl_FragCoord.xy);float T1=1.;vec3 s=vec3(0.);float mu=dot(d,uLzD),fa=.30+.9*pow(max(mu,0.),8.)+1.6*pow(max(mu,0.),40.);
 for(int i=0;i<N;i++){vec3 q=d*t;float n=dn(q);if(n>.004){float l=0.;for(int k=1;k<=4;k++)l+=dn(q+uLzD*float(k*k)*42.)*float(k)*42.;float lz=exp(-l*.011)+.22*exp(-l*.0025);float x=1.-exp(-n*dt*.0062);float h=(q.y-1300.)/1100.;s+=T1*x*vec3(lz*fa,.35+.65*h,.9-.7*h);T1*=1.-x;if(T1<.02)break;}t+=dt;}
 float w=exp(-t0*.000045);o=vec4(s*w,(1.-T1)*w);}`;
const PROJ = `uniform highp sampler2D uZ;uniform mat4 uIVP,uVP;uniform vec3 uOlho;uniform vec2 uRes;
vec3 mundo(vec2 q,float z){vec4 h=uIVP*vec4(vec3(q,z)*2.-1.,1.);return h.xyz/h.w;}`;
const VOLUME = `${LUZ}${PROJ}uniform vec4 uVap[12];uniform float uNev,uFest;in vec2 v;out vec4 o;
void main(){float z=texture(uZ,v).r;vec3 P=mundo(v,z),d=P-uOlho;float L=length(d);d/=L;L=min(L,uQ>.5?95.:70.);int N=uQ>1.5?22:uQ>.5?15:9;float j=ign(gl_FragCoord.xy+uFr*5.588),T1=1.;vec3 s=vec3(0.);float mu=dot(d,uSolD),fa=.22+1.1*pow(max(mu,0.),10.);
 float ant=0.;for(int i=0;i<N;i++){float f=(float(i)+j)/float(N);float t=L*f*f;float dt=t-ant;ant=t;vec3 q=uOlho+d*t;float h=max(q.y,0.);float n=uNev*exp(-h*.10)*(.55+.9*vn3(q*vec3(.16,.28,.16)+vec3(uT*.10,0.,uT*.05)));
  vec3 am=(uAmbC+uAmbB)*.32;vec3 g=lum(q);float s1=1.;{vec4 e=uShM*vec4(q,1.);if(max(abs(e.x-.5),abs(e.y-.5))<.49)s1=texture(uSh,vec3(e.xy,e.z-.001));}
  vec3 lz=uSolC*s1*fa+am+QUENTE*g.r*uLed*1.15*exp(-h*.22)+POSTE*g.b*uNoite*.85*smoothstep(8.6,7.2,h);
  float va=0.;for(int k=0;k<12;k++){vec4 w=uVap[k];if(w.w<=0.)continue;vec3 e=q-w.xyz;float y=e.y/(2.6*w.w);if(y<0.||y>1.)continue;e.xz+=vec2(sin(e.y*1.7-uT*.9+w.x),cos(e.y*1.3-uT*.7+w.z))*.22*y*w.w;e.x-=y*y*.7*w.w;float r=length(e.xz)/((.10+.52*y)*w.w);if(r<1.)va+=(1.-r)*smoothstep(0.,.06,y)*pow(1.-y,1.4)*smoothstep(.34,.70,vn3(vec3(e.xz*3.4,e.y*2.1-uT*1.5)+w.x)*.65+vn3(vec3(e.xz*8.,e.y*5.-uT*2.8))*.35)*2.6;}
  float dd=n+va;if(dd>0.){float x=1.-exp(-dd*dt);s+=T1*x*lz*(va>0.?mix(1.,.72,va/dd):1.);T1*=1.-x;}}
 o=vec4(s,T1);}`;
const COMPOR = `${LUZ}${CEU}${PROJ}uniform sampler2D uC,uN,uV;uniform float uPassos,uPerto,uLonge;in vec2 v;out vec4 o;
float lin(float z){return uPerto*uLonge/(uLonge-z*(uLonge-uPerto));}
void main(){float z=texture(uZ,v).r;vec4 c0=texture(uC,v);vec3 c=c0.rgb;vec3 P=mundo(v,min(z,.9999999)),D1=P-uOlho;float L=length(D1);vec3 d=D1/L;vec4 vo=texture(uV,v);
 if(z>=.9999999){c+=ceu(d,1.);float h=exp(-max(d.y,0.)*14.);c=mix(c,ceuBase(d)*1.0,h*.45);o=vec4(c*mix(1.,vo.a,.6)+vo.rgb*.8,1.);return;}
 vec4 n=texture(uN,v);if(n.z>.01){vec3 N=vec3(n.x,sqrt(max(0.,1.-dot(n.xy,n.xy))),n.y);float r=n.w;float u1=ign(gl_FragCoord.xy+uFr*5.588),u2=ign(gl_FragCoord.yx*1.7+uFr*3.117+9.);float a=r*r;float th=atan(a*sqrt(u1*.85/(1.-u1*.85)));float ph=6.2832*u2;vec3 H=normalize(N+vec3(cos(ph)*sin(th),0.,sin(ph)*sin(th)));vec3 R=reflect(d,H);if(R.y<.02){R.y=.02;R=normalize(R);}
  float nv=max(dot(N,-d),0.);vec3 F=fres(vec3(.028),nv,r*.8)*n.z;vec3 rc=ambienteE(R,r*.7)*uEnvK;
  if(uPassos>0.&&L<120.){float t=.04+L*.004,ta=0.,hit=0.;vec2 q=v;float st=1.+(uPassos>30.?.17:.27);float dt=.05+L*.010;dt*=.6+.8*u1;t=dt;for(float i=0.;i<uPassos;i++){vec3 X=P+N*.015+R*t;vec4 h=uVP*vec4(X,1.);if(h.w<.05)break;vec3 s=h.xyz/h.w*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)break;float zc=texture(uZ,s.xy).r;float a1=h.w,b=lin(zc);if(a1>b+.02&&a1<b+.35+dt*1.6){float lo=ta,hi=t;for(int k=0;k<5;k++){float m=.5*(lo+hi);vec4 g=uVP*vec4(P+N*.015+R*m,1.);vec2 e=g.xy/g.w*.5+.5;if(g.w>lin(texture(uZ,e).r)+.02)hi=m;else lo=m;q=e;}hit=1.;break;}ta=t;dt*=st;t+=dt;}
   if(hit>0.){vec2 b=smoothstep(vec2(.5),vec2(.40),abs(q-.5));vec3 k=min(textureLod(uC,q,0.).rgb,vec3(5.));rc=mix(rc,k,b.x*b.y);}}
  c=c*(1.-F)+rc*F;}
 float f=1.-exp(-L*mix(.00020,.00030,uNoite));vec3 fc=ceuBase(normalize(vec3(d.x,max(d.y,.0)+.03,d.z)));c=mix(c,fc,f*exp(-max(P.y,0.)*.0011));o=vec4(c*vo.a+vo.rgb,1.);}`;
// Junta os quadros na resolução da tela: cada quadro cai em um ponto diferente do pixel, a câmera é comparada sem o deslocamento
// (imagem parada fica parada) e o peso de cada ponto vai guardado no canal alfa.
const TAA = `precision highp float;uniform sampler2D uAt,uAn;uniform highp sampler2D uZ;uniform mat4 uIVP,uVPa,uVPu;uniform vec2 uRes,uSai,uJit;uniform float uTeto,uSolto,uNovo;in vec2 v;out vec4 o;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
vec4 bic(vec2 q){vec2 p=q*uSai,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);vec2 w12=w1+w2,t0=(c-1.)/uSai,t3=(c+2.)/uSai,t12=(c+w2/w12)/uSai;vec4 r=vec4(0.);r+=vec4(texture(uAn,vec2(t12.x,t0.y)).rgb,1.)*w12.x*w0.y;r+=vec4(texture(uAn,vec2(t0.x,t12.y)).rgb,1.)*w0.x*w12.y;r+=vec4(texture(uAn,t12).rgb,1.)*w12.x*w12.y;r+=vec4(texture(uAn,vec2(t3.x,t12.y)).rgb,1.)*w3.x*w12.y;r+=vec4(texture(uAn,vec2(t12.x,t3.y)).rgb,1.)*w12.x*w3.y;return vec4(max(r.rgb/r.a,0.),texture(uAn,q).a);}
void main(){vec2 p=v*uRes;ivec2 i0=ivec2(floor(p-uJit)),mx=ivec2(uRes)-1;float r=max(uSai.x/uRes.x,1.),W=0.,wm=0.,z=2.;vec3 s0=vec3(0.),m1=vec3(0.),m2=vec3(0.);vec2 zz=v;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 i=i0+ivec2(x,y),k=clamp(i,ivec2(0),mx);vec3 c=tm(texelFetch(uAt,k,0).rgb);vec2 d=(vec2(i)+.5+uJit-p)*r;float w=exp(-2.0*dot(d,d));s0+=c*w;W+=w;wm=max(wm,w);m1+=c;m2+=c*c;float a=texelFetch(uZ,k,0).r;if(a<z){z=a;zz=(vec2(k)+.5)/uRes;}}
 vec3 c=s0/max(W,1e-5);m1/=9.;vec3 sg=sqrt(max(m2/9.-m1*m1,0.));
 vec4 h=uIVP*vec4(vec3(zz,z)*2.-1.,1.);vec4 P=vec4(h.xyz/h.w,1.),a=uVPu*P,b=uVPa*P;vec2 mo=(b.xy/b.w-a.xy/a.w)*.5,q=v+mo;
 if(uNovo>.5||b.w<=0.||q.x<0.||q.y<0.||q.x>1.||q.y>1.){o=vec4(it(c),wm);return;}
 float mv=length(mo*uSai);vec4 H=mv<.004?texelFetch(uAn,ivec2(gl_FragCoord.xy),0):bic(q);vec3 an=tm(H.rgb),lo=m1-sg*mix(1.9,1.25,smoothstep(0.,2.,mv)),hi=m1+sg*mix(1.9,1.25,smoothstep(0.,2.,mv));an=mix(clamp(an,lo,hi),an,uSolto);
 float Wh=min(H.a,uTeto)*mix(1.,.55,smoothstep(1.,14.,mv));o=vec4(it(mix(an,c,wm/(Wh+wm))),min(Wh+wm,4000.));}`;
const DESCE = 'precision highp float;uniform sampler2D uAt;uniform vec2 uE;uniform float uLim;in vec2 v;out vec4 o;void main(){vec3 s=vec3(0.);s+=texture(uAt,v).rgb*4.;s+=texture(uAt,v+uE*vec2(1,1)).rgb+texture(uAt,v+uE*vec2(-1,1)).rgb+texture(uAt,v+uE*vec2(1,-1)).rgb+texture(uAt,v+uE*vec2(-1,-1)).rgb;s/=8.;if(uLim>0.){float l=max(s.r,max(s.g,s.b));s*=max(l-uLim,0.)/max(l,.001);s=min(s,vec3(16.));}o=vec4(s,1.);}';
const SOBE = 'precision highp float;uniform sampler2D uAt,uBx;uniform vec2 uE;uniform float uK;in vec2 v;out vec4 o;void main(){vec3 s=texture(uBx,v+uE*vec2(-1,0)).rgb+texture(uBx,v+uE*vec2(1,0)).rgb+texture(uBx,v+uE*vec2(0,1)).rgb+texture(uBx,v+uE*vec2(0,-1)).rgb;s=s*2.+texture(uBx,v+uE*vec2(-1,-1)).rgb+texture(uBx,v+uE*vec2(1,-1)).rgb+texture(uBx,v+uE*vec2(-1,1)).rgb+texture(uBx,v+uE*vec2(1,1)).rgb;o=vec4(texture(uAt,v).rgb+s/12.*uK,1.);}';
const RISCO = 'precision highp float;uniform sampler2D uAt,uBx;uniform vec2 uE;uniform float uK;in vec2 v;out vec4 o;void main(){vec3 s=texture(uAt,v).rgb*.30+(texture(uAt,v+vec2(uE.x,0)).rgb+texture(uAt,v-vec2(uE.x,0)).rgb)*.22+(texture(uAt,v+vec2(uE.x*2.,0)).rgb+texture(uAt,v-vec2(uE.x*2.,0)).rgb)*.13;if(uK>0.)s+=texture(uBx,v).rgb*uK;o=vec4(s,1.);}';
const FIM = `precision highp float;uniform sampler2D uAt,uBl,uRi;uniform vec2 uE;uniform float uT,uExp,uBloom,uRisco,uFaixa,uAsp,uGrao,uSat,uEsc,uLente;in vec2 v;out vec4 o;
vec3 aces(vec3 x){x*=.82;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){vec2 c=v-.5;float r2=dot(c*vec2(uAsp/1.6,1.),c*vec2(uAsp/1.6,1.));vec2 q=.5+c*(1.+(r2*.045-.012)*uLente);vec2 ca=c*r2*.0042*uLente;vec3 s=vec3(texture(uAt,q+ca).r,texture(uAt,q).g,texture(uAt,q-ca).b);
 vec3 n=texture(uAt,q+vec2(0,uE.y)).rgb+texture(uAt,q-vec2(0,uE.y)).rgb+texture(uAt,q+vec2(uE.x,0)).rgb+texture(uAt,q-vec2(uE.x,0)).rgb;s=max(s+(s-n*.25)*.42/(1.+s*2.),0.);
 s+=texture(uBl,q).rgb*uBloom;vec3 ri=texture(uRi,q).rgb;s+=ri*vec3(.42,.62,1.)*uRisco;s*=uExp*(1.-smoothstep(.10,.62,r2)*.42);float l=dot(s,vec3(.2126,.7152,.0722));s=mix(vec3(l),s,uSat);s=aces(s);s=pow(s,vec3(1./2.2));s+=(h(gl_FragCoord.xy)-.5)*uGrao;
 float b=smoothstep(uFaixa-.002,uFaixa,v.y)*smoothstep(uFaixa-.002,uFaixa,1.-v.y);o=vec4(s*(uFaixa>0.?b:1.)*uEsc,1.);}`;

// saida: maior lado da imagem final; esc: fração usada com a câmera em movimento; quadros: quantos se somam com a câmera parada
export const NIVEIS = [
  { nome: 'Leve', q: 0, saida: 1600, esc: .60, max: 1000, sh: 2048, passos: 14, vol: .33, nuv: 512, quadros: 28 },
  { nome: 'Média', q: 1, saida: 2560, esc: .72, max: 1500, sh: 3072, passos: 24, vol: .5, nuv: 768, quadros: 40 },
  { nome: 'Alta', q: 2, saida: 3840, esc: .85, max: 2200, sh: 4096, passos: 40, vol: .5, nuv: 1024, quadros: 56 },
];
export class Imagem {
  constructor(tela, nivel) {
    const r = this.r = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace; r.info.autoReset = false; r.sortObjects = true;
    if (!r.extensions.has('EXT_color_buffer_float') && !r.extensions.has('EXT_color_buffer_half_float')) throw Error('Este aparelho não tem suporte para o passeio em 3D.');
    this.nivel = nivel; this.N = NIVEIS[nivel]; U.uQ.value = this.N.q; this.cena = new T.Scene(); this.efeitos = new T.Scene(); this.cam = new T.PerspectiveCamera(62, 1, .08, 6500); this.quadro = 0; this.dinamica = 1; this.cena.matrixWorldAutoUpdate = true;
    this.qs = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs.add(this.q); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // sombra
    const S = this.N.sh; this.sh = new T.WebGLRenderTarget(S, S, { depthTexture: new T.DepthTexture(S, S, T.UnsignedIntType), generateMipmaps: false }); this.sh.depthTexture.compareFunction = T.LessEqualCompare; this.sh.depthTexture.minFilter = this.sh.depthTexture.magFilter = T.LinearFilter; U.uSh.value = this.sh.depthTexture; this.shc = new T.OrthographicCamera(-50, 50, 50, -50, 1, 420); this.shc.layers.set(1); this.matSom = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1.);}', side: 2 }); this.shPos = new T.Vector3(1e6, 0, 0);
    // mapa de luz visto de cima
    this.gl = new T.WebGLRenderTarget(1280, 896, { type: HF, depthBuffer: false }); U.uG.value = this.gl.texture; this.cenaG = new T.Scene(); this.camG = new T.OrthographicCamera(AREA[0], AREA[0] + AREA[2], AREA[1] + AREA[3], AREA[1], -1, 1);
    // nuvens e entorno
    const C = this.N.nuv; this.nv = [0, 1, 2].map(() => new T.WebGLRenderTarget(C, C, { type: HF, depthBuffer: false })); this.nvT = 0; this.nvL = 0; this.mNuv = mt(NUVENS, { uLzD: { value: new T.Vector3() }, uTv: { value: 0 }, uCob: { value: .5 } }); U.uNuA.value = this.nv[0].texture; U.uNuB.value = this.nv[1].texture;
    this.cubo = new T.WebGLCubeRenderTarget(this.N.q ? 192 : 96, { type: HF, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); U.uEnv.value = this.cubo.texture; this.cuboCam = new T.CubeCamera(.3, 6000, this.cubo); this.cuboCam.position.set(1, 3.2, -2);
    this.domo = new T.Mesh(new T.SphereGeometry(5200, 24, 16), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, side: 1, depthWrite: false, vertexShader: 'out vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: COMUM + CEU + 'in vec3 d;out vec4 o;void main(){o=vec4(ceu(normalize(d),0.),1.);}' })); this.domo.visible = false; this.domo.frustumCulled = false; this.domo.renderOrder = -9; this.cena.add(this.domo);
    const v = x => ({ value: x }); this.u = { uZ: v(null), uIVP: v(new T.Matrix4()), uVP: v(new T.Matrix4()), uVPa: v(new T.Matrix4()), uVPu: v(new T.Matrix4()), uSai: v(new T.Vector2()), uJit: v(new T.Vector2()), uTeto: v(10), uSolto: v(0), uNovo: v(1), uOlho: v(new T.Vector3()), uRes: v(new T.Vector2()), uC: v(null), uN: v(null), uV: v(null), uPassos: v(this.N.passos), uPerto: v(.08), uLonge: v(6500), uVap: v(Array.from({ length: 12 }, () => new T.Vector4())), uNev: v(.004), uFest: v(0), uAt: v(null), uAn: v(null) };
    this.mVol = mt(VOLUME, this.u); this.mCom = mt(COMPOR, this.u); this.mTaa = mt(TAA, this.u); this.b = { uAt: v(null), uBx: v(null), uE: v(new T.Vector2()), uLim: v(0), uK: v(1) }; this.mDesce = mt(DESCE, this.b); this.mSobe = mt(SOBE, this.b); this.mRisco = mt(RISCO, this.b);
    this.f = { uAt: v(null), uBl: v(null), uRi: v(null), uE: v(new T.Vector2()), uExp: v(1), uBloom: v(.055), uRisco: v(.05), uFaixa: v(0), uAsp: v(1.6), uGrao: v(.0045), uSat: v(1.06), uEsc: v(1), uLente: v(1) }; this.mFim = mt(FIM, this.f); this.hora(21);
  }
  // ---------- hora do dia: sol, lua, cor do céu e exposição
  hora(h, cob = this.cob ?? .5) {
    this.h = h; this.cob = cob; const e = h > 5.1 && h < 18.7 ? 76 * Math.sin(Math.PI * (h - 5.1) / 13.6) : h >= 18.7 ? -(h - 18.7) * 15 : -(5.1 - h) * 15, az = mix(100, 262, lim((h - 5.1) / 13.6, -.1, 1.1)), c = Math.cos(e * RAD), sol = new T.Vector3(Math.sin(az * RAD) * c, Math.sin(e * RAD), -Math.cos(az * RAD) * c), dia = suave(-5, 9, e), alto = suave(2, 32, e), noite = 1 - suave(-9, 1.5, e), cre = suave(-13, -1, e) * (1 - suave(4, 22, e)); this.dia = dia;
    const V = (q, a, b, d) => U[q].value.set(a, b, d), M = (a, b, t) => a.map((x, i) => mix(x, b[i], t)), so = (a, b, k) => a.map((x, i) => x + b[i] * k); U.uSolV.value.copy(sol); U.uNoite.value = noite; U.uLed.value = mix(.10, 1, noite); this.mNuv.uniforms.uCob.value = cob;
    const zen = so(M([.0058, .0095, .024], [.115, .235, .56], dia), [.030, .050, .115], cre), hor = so(M([.022, .025, .040], [.52, .66, .86], dia), [.50, .235, .115], cre * .75); V('uZen', ...zen); V('uHor', ...hor); V('uHalo', ...M([.9, .30, .09], [.75, .66, .50], alto).map(x => x * suave(-12, 2, e)));
    if (e > 1) { U.uSolD.value.copy(sol); if (sol.y < .07) U.uSolD.value.setY(.07).normalize(); V('uSolC', ...M([1.5, .62, .24], [3.0, 2.72, 2.35], alto).map(x => x * suave(.5, 7, e) * mix(1, .62, suave(.55, 1, cob)))); } else { U.uSolD.value.copy(U.uLua.value); V('uSolC', ...[.085, .115, .190].map(x => x * noite)); }
    V('uAmbC', ...so(M([.0370, .0465, .0760], [.50, .60, .80], dia), [.13, .115, .15], cre)); V('uAmbB', ...so(M([.0300, .0255, .0225], [.23, .22, .19], dia), [.055, .04, .03], cre)); this.f.uExp.value = mix(2.05, .74, dia) * mix(1, .82, cre * (1 - noite)); this.f.uBloom.value = mix(.045, .075, noite); this.f.uRisco.value = mix(.012, .075, noite); this.f.uSat.value = mix(1.06, .94, dia); this.u.uNev.value = mix(.0012, .0052, noite) + cre * .002; U.uMolhado.value = this.molhado ?? 1; this.nvPronta = false; this.envSujo = 2; this.shSuja = true;
  }
  tamanho(W, H, dpr) { this.W = W; this.H = H; const k = Math.min(dpr, this.N.saida / Math.max(W, H)); this.saida(Math.max(64, Math.round(W * k)), Math.max(64, Math.round(H * k))); }
  // tamanho da imagem final: a tela e a memória dos quadros ficam sempre nele
  saida(w, h) {
    this.r.setPixelRatio(1); if (this.r.domElement.width !== w || this.r.domElement.height !== h) this.r.setSize(w, h, false); if (this.sw === w && this.sh2 === h) return; this.sw = w; this.sh2 = h; const n = a => a?.dispose(), al = (x, y) => new T.WebGLRenderTarget(Math.max(2, x), Math.max(2, y), { type: HF, depthBuffer: false });
    [...(this.hi || []), ...(this.bl || []), ...(this.bs || []), ...(this.ri || [])].forEach(n); for (const g of Object.values(this.guarda || {})) g.hi.forEach(n); this.guarda = {}; this.hi = [al(w, h), al(w, h)]; this.bl = [1, 2, 3, 4, 5, 6].map(i => al(w >> i, h >> i)); this.bs = [1, 2, 3, 4, 5].map(i => al(w >> i, h >> i)); this.ri = [2, 3, 4, 5, 6].map(i => al(w >> i, h >> 2)); this.novo = true; this.escalar(this.fr || this.dinamica * this.N.esc, this.fr);
  }
  // fração da imagem final desenhada a cada quadro; trocar não apaga o que já foi somado
  escalar(f, fina = 0) {
    let s = f; const m = Math.max(this.sw, this.sh2); if (!fina && m * s > this.N.max * this.dinamica) s = this.N.max * this.dinamica / m; this.fr = fina; const w = Math.max(64, Math.round(this.sw * s)), h = Math.max(64, Math.round(this.sh2 * s)); if (this.w === w && this.hh === h) return; this.w = w; this.hh = h;
    const c = this.alvos ||= [], k = w + 'x' + h; let a = c.find(q => q.k === k); if (a) c.splice(c.indexOf(a), 1); else { const al = (x, y) => new T.WebGLRenderTarget(Math.max(2, x), Math.max(2, y), { type: HF, depthBuffer: false }); a = { k, ga: new T.WebGLRenderTarget(w, h, { count: 2, type: HF, minFilter: T.LinearFilter, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }), vo: al(w * this.N.vol | 0, h * this.N.vol | 0), co: al(w, h) }; } c.unshift(a); while (c.length > 2) { const q = c.pop(); q.ga.depthTexture.dispose(); [q.ga, q.vo, q.co].forEach(t => t.dispose()); } this.ga = a.ga; this.vo = a.vo; this.co = a.co;
  }
  viva() { if (this.fina) { this.fina = 0; this.u.uSolto.value = 0; this.escalar(this.dinamica * this.N.esc); } }
  refinar(f = 1) { this.fina = 1; this.somados = 0; this.escalar(f, f); }
  passe(m, a) { this.q.material = m; this.r.setRenderTarget(a); this.r.render(this.qs, this.qc); }
  luzes() { const r = this.r; r.setRenderTarget(this.gl); r.setClearColor(0, 1); r.clear(); r.render(this.cenaG, this.camG); this.luzSuja = false; if (!this.semEnv) this.envSujo = Math.max(this.envSujo, 1); }
  nuvens(tudo) { // assadas em faixas para não pesar em um quadro só
    const r = this.r, m = this.mNuv.uniforms, F = 48, faz = (alvo, a, b) => { const C = alvo.width; m.uLzD.value.copy(U.uSolD.value); alvo.scissorTest = true; alvo.scissor.set(0, Math.floor(a * C), C, Math.ceil((b - a) * C)); this.passe(this.mNuv, alvo); alvo.scissorTest = false; };
    if (tudo || !this.nvPronta) { m.uTv.value = this.nvT; faz(this.nv[0], 0, 1); m.uTv.value = this.nvT += 9; faz(this.nv[1], 0, 1); U.uNuA.value = this.nv[0].texture; U.uNuB.value = this.nv[1].texture; this.nvL = 0; m.uTv.value = this.nvT += 9; this.nvPronta = true; return; }
    faz(this.nv[2], this.nvL / F, (this.nvL + 1) / F); U.uNuK.value = this.nvL / F; if (++this.nvL >= F) { this.nv.push(this.nv.shift()); U.uNuA.value = this.nv[0].texture; U.uNuB.value = this.nv[1].texture; U.uNuK.value = 0; this.nvL = 0; m.uTv.value = this.nvT += 9; }
  }
  sombra(c, raio) {
    const L = U.uSolD.value, s = this.shc, k = [34, 42, 52, 64, 78].find(v => v >= raio) || 78; if (!this.shSuja && this.shPos.distanceTo(c) < k * .10 && this.shR === k && this.quadro % 40) return; this.shSuja = false; this.shPos.copy(c); this.shR = k; s.left = s.bottom = -k; s.right = s.top = k; s.position.copy(c).addScaledVector(L, 190); s.lookAt(c); s.updateMatrixWorld(); { const e = s.matrixWorld.elements, t = 2 * k / this.N.sh, X = new T.Vector3(e[0], e[1], e[2]), Y = new T.Vector3(e[4], e[5], e[6]), a = c.dot(X), b = c.dot(Y); s.position.addScaledVector(X, Math.round(a / t) * t - a).addScaledVector(Y, Math.round(b / t) * t - b); } s.updateMatrixWorld(); s.updateProjectionMatrix(); U.uShN.value = k * 2.4 / this.N.sh + .012; U.uShM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(s.projectionMatrix).multiply(s.matrixWorldInverse);
    const tro = []; this.cena.traverse(o => { if (o.isMesh && o.layers.isEnabled(1)) { tro.push([o, o.material]); o.material = o.userData.sombra || this.matSom; } }); const r = this.r; U.uSh.value = null; r.setRenderTarget(this.sh); r.clear(true, true); r.render(this.cena, s); for (const [o, m] of tro) o.material = m; U.uSh.value = this.sh.depthTexture;
  }
  entorno() { U.uEnvK.value = 0; U.uEnv.value = null; this.domo.visible = true; this.cuboCam.update(this.r, this.cena); this.domo.visible = false; U.uEnv.value = this.cubo.texture; U.uEnvK.value = 1; this.envSujo = 0; }
  // comparação lado a lado: cada montagem guarda o próprio histórico de quadros
  lado(l) { if ((this.qual ||= 'a') === l) return; const g = this.guarda ||= {}; g[this.qual] = { hi: this.hi, vpa: this.vpa }; const n = g[l]; if (n) { this.hi = n.hi; this.vpa = n.vpa; } else { this.hi = [0, 1].map(() => new T.WebGLRenderTarget(this.sw, this.sh2, { type: HF, depthBuffer: false })); this.vpa = null; this.novo = true; } this.qual = l; }
  desenhar(dt, foco, raio = 46, corte = null) {
    const r = this.r, c = this.cam, w = this.w, h = this.hh, u = this.u, pri = !corte || corte.i === 0; r.info.reset(); if (this.luzSuja) this.luzes(); if (pri && !this.fina) { this.nuvens(); this.sombra(foco, raio); if (this.envSujo && this.quadro > 0 && performance.now() - (this.mexeu || 0) > 700) this.entorno(); }
    if (pri) this.quadro++; if (this.fina && pri) this.somados++; const nq = this.fina ? this.somados : this.quadro; U.uFr.value = nq % 64; const H = (i, b) => { let f = 1, s = 0; while (i > 0) { f /= b; s += f * (i % b); i = i / b | 0; } return s; }, n = nq % (this.fina ? 64 : 16) + 1, jx = H(n, 2) - .5, jy = H(n, 3) - .5;
    c.aspect = this.sw / this.sh2; c.updateProjectionMatrix(); c.updateMatrixWorld(); const vp = new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (!this.vpa) this.vpa = vp.clone(); u.uVPa.value.copy(this.vpa); u.uVPu.value.copy(vp); this.vpa.copy(vp);
    c.projectionMatrix.elements[8] += jx * 2 / w; c.projectionMatrix.elements[9] += jy * 2 / h; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); u.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.uIVP.value.copy(u.uVP.value).invert(); u.uOlho.value.copy(c.position); u.uRes.value.set(w, h); u.uSai.value.set(this.sw, this.sh2); u.uJit.value.set(jx, jy); U.uPx.value = h / (2 * Math.tan(c.fov * RAD / 2));
    r.setRenderTarget(this.ga); r.setClearColor(0, 1); r.clear(); r.render(this.cena, c); r.render(this.efeitos, c); u.uZ.value = this.ga.depthTexture; this.passe(this.mVol, this.vo); u.uC.value = this.ga.textures[0]; u.uN.value = this.ga.textures[1]; u.uV.value = this.vo.texture; this.passe(this.mCom, this.co);
    const [a, b] = this.hi; u.uAt.value = this.co.texture; u.uAn.value = a.texture; u.uNovo.value = this.novo ? 1 : 0; if (!corte || corte.i) this.novo = false; u.uSolto.value = this.fina && this.somados > 1 ? 1 : 0; u.uTeto.value = this.fina ? this.somados < 2 ? 1.5 : 4000 : 12; this.passe(this.mTaa, b); this.hi = [b, a]; this.mostrar(corte);
  }
  mostrar(corte = null) {
    const r = this.r, b = this.hi[0], g = this.b; let an = b; this.bl.forEach((t, i) => { g.uAt.value = an.texture; g.uE.value.set(1 / an.width, 1 / an.height); g.uLim.value = i ? 0 : .9; this.passe(this.mDesce, t); an = t; }); let ba = this.bl[5]; for (let i = 4; i >= 0; i--) { g.uAt.value = this.bl[i].texture; g.uBx.value = ba.texture; g.uE.value.set(1 / ba.width, 1 / ba.height); g.uK.value = .95; this.passe(this.mSobe, this.bs[i]); ba = this.bs[i]; }
    an = this.bl[1]; g.uK.value = 0; this.ri.forEach(t => { g.uAt.value = an.texture; g.uE.value.set(1.4 / an.width, 0); this.passe(this.mRisco, t); an = t; }); const f = this.f; f.uAt.value = b.texture; f.uBl.value = ba.texture; f.uRi.value = an.texture; f.uE.value.set(1 / this.sw, 1 / this.sh2); f.uAsp.value = this.sw / this.sh2; if (corte) { r.setRenderTarget(null); r.setScissor(corte.x, 0, corte.w, r.domElement.height); r.setScissorTest(true); } this.passe(this.mFim, null); if (corte) r.setScissorTest(false);
  }
  fim() { this.r.dispose(); this.r.forceContextLoss(); }
}
