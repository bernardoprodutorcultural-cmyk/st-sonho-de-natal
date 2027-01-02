// Cena 3D: praça travada, reconstruída ponto a ponto a partir dos vídeos do drone, peças e luz.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PECAS, CAMADAS } from './catalogo.js';
import { criar, ehCriada, frente } from './criadas.js';
import { VILA } from './vila.js';
import { esc, VER } from './medidas.js';
const EXT = self.__m3dSite ? '.bin' : '.json'; // no site os modelos ficam em binário puro

const RAD = Math.PI / 180;
const COMUM = `
uniform float uN;uniform vec4 uGR;uniform sampler2D uG;
vec2 brilho(vec3 w){vec2 q=(vec2(w.x,-w.z)-uGR.xy)/uGR.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(0.);return texture2D(uG,q).rg;}
float fora(vec2 p){vec2 e=abs(p-vec2(-1.,-2.))-vec2(61.,44.),i=abs(p-vec2(12.,-54.))-vec2(10.,13.);return min(smoothstep(-5.,1.5,max(e.x,e.y)),smoothstep(-3.,1.5,max(i.x,i.y)));}
vec3 noite(vec3 a){float l=dot(a,vec3(.3,.6,.1));return mix(vec3(l),a,.78)*vec3(.240,.312,.512)*(1.-.40*smoothstep(.55,1.,l));}
const vec3 QUENTE=vec3(1.,.54,.21);`;

// ---------- materiais
// A praça é uma nuvem de gaussianas. Cada ponto leva a cor aprendida e, perto do ângulo de uma foto do drone, a cor da própria foto.
const pracaVS = COMUM + `
precision highp usampler2D;
attribute uint idx;uniform highp usampler2D uS;uniform vec2 uRes,uFoc;uniform float uAA;uniform mat4 m0,m1;uniform vec4 uVe;uniform vec3 uCam;uniform float uRec;uniform vec4 uP;
varying vec2 vP;varying vec4 vC;varying vec2 vG;varying vec4 q0,q1;varying float vZ;
void main(){ivec2 t=ivec2(int(idx&1023u)*2,int(idx>>10u));uvec4 a=texelFetch(uS,t,0),b=texelFetch(uS,t+ivec2(1,0),0);vec3 c=uintBitsToFloat(a.xyz);vec4 v=viewMatrix*vec4(c,1.);gl_Position=vec4(0.,0.,2.,1.);if(v.z>-.6)return;
 vec4 rgba=vec4(uvec4(a.w,a.w>>8u,a.w>>16u,a.w>>24u)&255u)/255.;float o=rgba.a;float z=-v.z;vec2 s0=unpackHalf2x16(b.x),s1=unpackHalf2x16(b.y),s2=unpackHalf2x16(b.z);mat3 S=mat3(s0.x,s0.y,s1.x,s0.y,s1.y,s2.x,s1.x,s2.x,s2.y);
 vec3 X=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x),Y=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y),Z=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
 vec3 T0=uFoc.x/z*(X+v.x/z*Z),T1=uFoc.y/z*(Y+v.y/z*Z);vec3 S0=S*T0,S1=S*T1;float A=dot(T0,S0),B=dot(T0,S1),D=dot(T1,S1);float A2=A+uAA,D2=D+uAA;float me=.5*(A2+D2),ra=length(vec2(.5*(A2-D2),B)),l1=me+ra,l2=max(me-ra,.06);
 vec2 cp=(projectionMatrix*v).xy/z;if(abs(cp.x)>1.25||abs(cp.y)>1.25)return;
 if(uVe.w>0.){vec3 oo=uVe.xyz-uCam,f=c-uCam;float tt=dot(f,oo)/dot(oo,oo);if(tt<.97&&c.y>uVe.y-uVe.w*.9){float d=length(f-oo*tt);o*=smoothstep(.8,1.15,d/(uVe.w*(.45+.55*tt)))*.97+.03;}}
 if(uRec>0.)o*=1.-uRec*fora(c.xz);
 if(b.w==1u)o*=1.-smoothstep(58.,30.,z)*(1.-max(uP.x,uP.y));
 if(o<.012)return;float k=min(sqrt(2.*log(o*255.+1.)),3.3);vec2 e1=abs(B)<1e-5?(A2>=D2?vec2(1.,0.):vec2(0.,1.)):normalize(vec2(B,l1-A2));vec2 e2=vec2(-e1.y,e1.x);
 vP=position.xy*k;vec2 of=e1*vP.x*min(sqrt(l1),1200.)+e2*vP.y*min(sqrt(l2),1200.);
 float de=max(A2*D2-B*B,1e-6);vec2 w=vec2(D2*of.x-B*of.y,A2*of.y-B*of.x)/de;vec3 P=c+S0*w.x+S1*w.y;q0=m0*vec4(P,1.);q1=m1*vec4(P,1.);
 vec4 h=projectionMatrix*v;h.xy+=of*2./uRes*h.w;vec4 h2=projectionMatrix*(v-vec4(0.,0.,.22+.0015*z,0.));h.z=h2.z/h2.w*h.w;gl_Position=h;vC=vec4(rgba.rgb*rgba.rgb,o);vZ=z;
 vec2 g=brilho(c);float H=max(c.y,0.);vG=vec2(g.x*exp(-H*.22),exp(-g.y*.9*smoothstep(1.4,.3,H)));}`;
const FOTO = `uniform sampler2D f0,f1,d0,d1;uniform vec4 uP;
vec4 foto(sampler2D t,sampler2D d,vec4 q,float w){if(w<=0.||q.w<=0.)return vec4(0.);vec2 u=q.xy/q.w*.5+.5;vec2 b=smoothstep(vec2(.5),vec2(.47),abs(u-.5));vec2 z=texture2D(d,u).rg;float pz=z.x/max(z.y,.01);w*=b.x*b.y*smoothstep(1.5+.012*pz,.5+.004*pz,q.w-pz);return vec4(texture2D(t,u).rgb*w,w);}`;
const pracaFS = COMUM + FOTO + `
varying vec2 vP;varying vec4 vC;varying vec2 vG;varying vec4 q0,q1;varying float vZ;
void main(){float al=vC.a*exp(-.5*dot(vP,vP));if(al<.004)discard;vec3 a=vC.rgb;vec4 A=foto(f0,d0,q0,uP.x),B=foto(f1,d1,q1,uP.y);A.rgb*=uP.z;B.rgb*=uP.w;float w=max(A.a,B.a);if(w>0.)a=mix(a,(A.rgb+B.rgb)/(A.a+B.a),w);
 vec3 l=mix(vec3(dot(a,vec3(.3,.6,.1))),a,.8);vec3 n=noite(l)*mix(1.,vG.y,.7)+l*QUENTE*vG.x;gl_FragColor=vec4(mix(a*vG.y,n,uN)*al,al);}`;
const profFS = `varying vec2 vP;varying vec4 vC;varying float vZ;void main(){float al=vC.a*exp(-.5*dot(vP,vP));if(al<.01)discard;gl_FragColor=vec4(vZ*al,al,0.,al);}`;
const pecaVS = `attribute vec4 p4,n4,c4,e4;uniform vec3 uLo,uSp;uniform float uCru;varying vec3 vW,vN,vC,vE;varying vec2 vU;varying vec3 vL;
void main(){vec3 q=uLo+p4.xyz*uSp;vec3 l=vec3(q.x,q.z,-q.y);vec4 w=modelMatrix*vec4(l,1.);vW=w.xyz;vec3 eS=vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz));vN=mat3(modelMatrix)*(vec3(n4.x,n4.z,-n4.y)/eS);vC=c4.rgb*c4.rgb;float m=floor(c4.a*255.+.5);vE=e4.rgb*e4.rgb*e4.a*e4.a*12.;
 m=m>129.5?0.:m>99.5?3.:m>3.5?0.:m;vU=m>2.5||uCru>.5?uv:uv*32.-16.;vL=vec3(p4.w*p4.w*8.,n4.w,m);gl_Position=projectionMatrix*viewMatrix*w;}`;
const pecaFS = COMUM + `
uniform sampler2D uTx;uniform float uAV,uSel,uImg;uniform vec3 uTom;varying vec3 vW,vN,vC,vE;varying vec2 vU;varying vec3 vL;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW);if(!gl_FrontFacing)n=dot(n,V)<0.?-n:n;vec3 a=vC,e=vE;float d=length(cameraPosition-vW),fw=clamp(1.-d*.028,0.,1.);
 if(vL.z>2.5){vec4 t=texture2D(uTx,vec2(vU.x,vU.y*uAV));if(uImg>.5&&t.a<.5)discard;a=t.rgb;e=vE*a;}
 else if(vL.z>1.5){float rw=floor(vW.y*7.4),x=vU.x*5.2+.5*mod(rw,2.);a*=.8+.4*h21(vec2(floor(x)*.37+rw*1.71,rw*.53+2.));a*=mix(1.,smoothstep(0.,.1,fract(x)),fw);}
 else if(vL.z>.5){float y=vU.y*7.4;a*=mix(1.,(.72+.5*h21(vec2(floor(y),1.)))*smoothstep(0.,.09,fract(y)),fw);}
 a*=uTom;vec2 g=brilho(vW);vec3 I=QUENTE*(vL.x*1.05+g.x*.35*exp(-max(vW.y,0.)*.2));float m=max(dot(n,normalize(vec3(-.4,.75,.5))),0.);
 vec3 am=((vec3(.020,.028,.055)*(.55+.45*n.y)+vec3(.030,.042,.075)*m)*(.35+.65*vL.y)*2.6+vec3(.075,.098,.160)*(.40+.60*max(n.y,0.))*(.35+.65*vL.y))*1.6;
 vec3 no=a*(am+I)+e;vec3 di=a*(.55+.55*max(n.y,0.)+.25*max(n.z,0.))*(.45+.55*vL.y)*.95+e*.35;
 vec3 c=mix(di,no,uN);c+=uSel*mix(.10,.05,uN)*vec3(1.,.25,.3);gl_FragColor=vec4(c,1.);}`;
const ledVS = `attribute vec4 p4;uniform vec3 uLo,uSp;uniform float uPx,uN,uK,uMin,uTol;uniform sampler2D uDc;varying float vK;varying vec3 vC;
void main(){vec3 q=uLo+p4.xyz*uSp;vec4 m=modelViewMatrix*vec4(q.x,q.z,-q.y,1.);gl_Position=projectionMatrix*m;vec3 eL=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));float s=pow(eL.x*eL.y*eL.z,.3333333);float dd=projectionMatrix[3][3]<.5?-m.z:1.;float px=p4.w*.65535*s*3.2*uPx/dd;float k=1.;if(px<uMin){k=pow(px*px/(uMin*uMin),.72);px=uMin;}gl_PointSize=min(px,120.);float f=fract(sin(float(gl_VertexID)*12.9898)*43758.5453);vK=k*uK*(.72+.28*f)*mix(.42,1.,uN);vC=mix(vec3(1.,.44,.10),vec3(1.,.55,.18),fract(f*7.3));vec2 zz=texture2D(uDc,gl_Position.xy/gl_Position.w*.5+.5).rg;if(zz.y>.35)vK*=1.-smoothstep(uTol,uTol*1.8,-m.z-zz.x/zz.y)*min(zz.y*1.15,1.);}`;
const ledFS = `varying float vK;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float c=smoothstep(.42,.12,r),h=pow(1.-r,2.6);gl_FragColor=vec4((vC*h*.55+mix(vC,vec3(1.,.80,.46),.6)*c*2.4)*vK,1.);}`;
const telaVS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}';

const extraCabo = it => PECAS[it.t]?.[2]?.cabo;
export class Cena {
  constructor(canvas, dados) {
    this.D = dados; this.cv = canvas;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace;
    this.leve = matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory || 8) < 4 || (() => { try { return localStorage.getItem('suspiro-modo') !== 'cheio'; } catch { return true; } })();
    const hf = r.extensions.has('EXT_color_buffer_half_float') || r.extensions.has('EXT_color_buffer_float');
    this.HF = hf ? T.HalfFloatType : T.UnsignedByteType;
    this.branca = new T.DataTexture(new Uint8Array([120, 120, 115, 255]), 1, 1); this.branca.needsUpdate = true;
    this.preta = new T.DataTexture(new Uint8Array(4), 1, 1); this.preta.needsUpdate = true;
    const M = () => new T.Matrix4(), b = this.branca;
    this.U = { uN: { value: 1 }, uGR: { value: new T.Vector4(-68, -48, 144, 100) }, uG: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uFoc: { value: new T.Vector2(1, 1) }, uAA: { value: .1 }, uVe: { value: new T.Vector4(0, 0, 0, 0) }, uCam: { value: new T.Vector3() }, uRec: { value: 0 }, uDc: { value: this.preta }, uPx: { value: 500 }, uMin: { value: 2 }, uK: { value: 1.35 }, f0: { value: b }, f1: { value: b }, d0: { value: b }, d1: { value: b }, m0: { value: M() }, m1: { value: M() }, uP: { value: new T.Vector4(0, 0, 1, 1) } };
    this.cena = new T.Scene(); this.sobre = new T.Scene(); this.grupo = new T.Group(); this.grupoB = new T.Group(); this.fixas = new T.Group(); this.cena.add(this.grupo, this.grupoB, this.fixas);
    const cam = this.cam = new T.PerspectiveCamera(dados.fov, 1, .6, 1600); cam.position.set(18, 62, 88);
    this.geo = {}; this.tex = {}; this.itens = new Map(); this.sel = null; this.suja = true; this.rapido = 0;
    const con = this.con = new OrbitControls(cam, canvas); Object.assign(con, { enableDamping: false, screenSpacePanning: false, zoomToCursor: true, minDistance: 12, maxDistance: 185, maxPolarAngle: 1.22, minAzimuthAngle: -1.15, maxAzimuthAngle: 2.2, rotateSpeed: .55, panSpeed: 1 });
    con.addEventListener('change', () => { const t = con.target; t.x = Math.max(-60, Math.min(66, t.x)); t.z = Math.max(-46, Math.min(44, t.z)); t.y = Math.max(0, Math.min(6, t.y)); if (!this.voo) this.aoMover?.(); this.rapido = performance.now(); this.pedir(); });
    this.fotos = dados.fotos.map(f => { const c = new T.PerspectiveCamera(dados.fov, 16 / 9, .6, 1600); c.position.set(...f.p); c.quaternion.set(...f.q); c.updateMatrixWorld(); c.updateProjectionMatrix(); const d = new T.Vector3(0, 0, -1).applyQuaternion(c.quaternion), k = d.y < -.05 ? (c.position.y - .5) / -d.y : 90, m = new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); return { ...f, c, alvo: c.position.clone().addScaledVector(d, Math.min(k, 170)), m, dist: Math.min(k, 170) }; });
    this.alvoGlow = new T.WebGLRenderTarget(1008, 700, { type: this.HF, depthBuffer: false });
    this.U.uG.value = this.alvoGlow.texture; this.cenaG = new T.Scene(); this.camG = new T.OrthographicCamera(-68, 76, 52, -48, -1, 1);
    this.montarPos(); this.montarMarca();
  }

  // entradas comuns aos dois motores
  prender(v) { this.con.enabled = !v; } porDia(v) { this.U.uN.value = v ? 0 : 1; this.pedir(); } get dia() { return this.U.uN.value < .5; }
  async preparar(diz) { diz?.(5, 'Abrindo a maquete do drone'); this.textura('placas.jpg', null, false).then(t => { this.placas = t; for (const e of this.itens.values()) if (e.mt && !e.g.tx) e.mt.uniforms.uTx.value = t; this.pedir(); }); await Promise.all([this.baixar('praca' + EXT + VER).then(b => this.praca(b)), this.terreno()]); new ResizeObserver(() => this.pedir()).observe(this.cv); }
  // ---------- arquivos
  // os modelos 3D vêm em texto (base64 dentro de JSON)
  async baixar(u) { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); const rd = r.body.getReader(), p = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; p.push(value); n += value.length; this.aoBaixar?.(value.length * (EXT === '.bin' ? 1 : .75)); } const b = new Uint8Array(n); let o = 0; for (const q of p) { b.set(q, o); o += q.length; } if (EXT === '.bin') return b.buffer; const q = 4 * 65536, fim = n - 1, tm = (fim - 1) / 4 * 3 - (b[fim - 1] === 61) - (b[fim - 2] === 61), s = new Uint8Array(tm), td = new TextDecoder(); for (let i = 1, k = 0; i < fim; i += q) { const t = atob(td.decode(b.subarray(i, Math.min(i + q, fim)))); for (let j = 0; j < t.length; j++) s[k++] = t.charCodeAt(j); } return s.buffer; }
  // pontos da praça: posição, tamanho, giro, cor e opacidade compactados em inteiros
  async praca(bin) {
    const m = this.D.praca, n = m.n, q = new Uint16Array(bin, m.o.p, n * 3), z = new Uint8Array(bin, m.o.s, n * 3), g = new Uint8Array(bin, m.o.q, n * 4), c = new Uint8Array(bin, m.o.c, n * 4), H = Math.ceil(n / 1024), px = new Uint32Array(1024 * 2 * H * 4), pf = new Float32Array(px.buffer), pu = new Uint8Array(px.buffer), pos = new Float32Array(n * 3), hf = T.DataUtils.toHalfFloat;
    for (let i = 0; i < n; i++) {
      const k = i * 8, l = i < m.perto ? m.lim[0] : m.lim[1]; for (let a = 0; a < 3; a++) pf[k + a] = pos[i * 3 + a] = l[0][a] + q[i * 3 + a] / 65535 * (l[1][a] - l[0][a]); for (let a = 0; a < 4; a++) pu[k * 4 + 12 + a] = c[i * 4 + a];
      const s0 = Math.exp(2 * (z[i * 3] / 255 * 7.5 - 4.7)), s1 = Math.exp(2 * (z[i * 3 + 1] / 255 * 7.5 - 4.7)), s2 = Math.exp(2 * (z[i * 3 + 2] / 255 * 7.5 - 4.7)); let w = g[i * 4] / 127.5 - 1, x = g[i * 4 + 1] / 127.5 - 1, y = g[i * 4 + 2] / 127.5 - 1, v = g[i * 4 + 3] / 127.5 - 1; const e = 1 / Math.hypot(w, x, y, v); w *= e; x *= e; y *= e; v *= e;
      const a0 = 1 - 2 * (y * y + v * v), a1 = 2 * (x * y - w * v), a2 = 2 * (x * v + w * y), b0 = 2 * (x * y + w * v), b1 = 1 - 2 * (x * x + v * v), b2 = 2 * (y * v - w * x), c0 = 2 * (x * v - w * y), c1 = 2 * (y * v + w * x), c2 = 1 - 2 * (x * x + y * y);
      px[k + 4] = hf(a0 * a0 * s0 + a1 * a1 * s1 + a2 * a2 * s2) | hf(a0 * b0 * s0 + a1 * b1 * s1 + a2 * b2 * s2) << 16; px[k + 5] = hf(a0 * c0 * s0 + a1 * c1 * s1 + a2 * c2 * s2) | hf(b0 * b0 * s0 + b1 * b1 * s1 + b2 * b2 * s2) << 16; px[k + 6] = hf(b0 * c0 * s0 + b1 * c1 * s1 + b2 * c2 * s2) | hf(c0 * c0 * s0 + c1 * c1 * s1 + c2 * c2 * s2) << 16;
      if (i < m.perto) { const X = pf[k], Y = -pf[k + 2]; if (X > -60 && X < 68 && Y > -40 && Y < 44 && Math.abs(pf[k + 1] - this.chao(X, Y)) < .17) px[k + 7] = 1; }
      if ((i & 131071) === 131071) await new Promise(o => setTimeout(o));
    }
    const t = new T.DataTexture(px, 2048, H, T.RGBAIntegerFormat, T.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; this.n = n;
    const mk = (fs, extra) => new T.ShaderMaterial({ uniforms: { ...this.U, uS: { value: t }, ...extra }, vertexShader: pracaVS, fragmentShader: fs, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide });
    const geo = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new T.InstancedBufferAttribute(new Uint32Array(n), 1); a.gpuType = T.IntType; a.setUsage(T.DynamicDrawUsage); g.setAttribute('idx', a); g.instanceCount = 0; return g; };
    const U1 = () => ({ uRes: { value: new T.Vector2() }, uFoc: { value: new T.Vector2() }, uAA: { value: .1 }, uVe: { value: new T.Vector4() } });
    this.pontos = new T.Mesh(geo(), mk(pracaFS)); this.pontos.frustumCulled = false; this.pontos.renderOrder = 6; this.cena.add(this.pontos);
    this.cenaD = new T.Scene(); this.matD = mk(profFS, U1()); this.pontosD = new T.Mesh(this.pontos.geometry, this.matD); this.pontosD.frustumCulled = false; this.cenaD.add(this.pontosD);
    this.cenaF = new T.Scene(); this.pontosF = new T.Mesh(geo(), this.matD); this.pontosF.frustumCulled = false; this.cenaF.add(this.pontosF);
    const w = this.ord = new Worker('ordena.js'); w.postMessage({ pos }, [pos.buffer]); this.fila = {}; w.onmessage = e => { const f = this.fila[e.data.id]; delete this.fila[e.data.id]; f(e.data); };
    await this.ordenar(this.cam, this.pontos.geometry); this.pedir();
  }
  // chão com a ortofoto limpa, logo abaixo dos pontos: fecha as falhas onde nenhuma câmera viu o piso
  async terreno() {
    const c = this.D.chao, g = new T.BufferGeometry(), po = new Float32Array(c.w * c.h * 3), ut = new Float32Array(c.w * c.h * 2), ii = []; for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) { const n = j * c.w + i, X = c.x + i * c.d, Y = c.y + j * c.d; po.set([X, c.z[n] / 100 - .03, -Y], n * 3); ut.set([(X + 64) / 136, (Y + 44) / 92], n * 2); if (i && j) ii.push(n - c.w - 1, n - c.w, n, n - c.w - 1, n, n - 1); }
    g.setAttribute('position', new T.BufferAttribute(po, 3)); g.setAttribute('uv', new T.BufferAttribute(ut, 2)); g.setIndex(ii); const t = await this.textura('chao.jpg'); t.anisotropy = 8;
    this.solo3d = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...this.U, uTx: { value: t } }, vertexShader: 'varying vec2 v;varying vec3 vW;void main(){v=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: COMUM + 'uniform sampler2D uTx;uniform float uRec;varying vec2 v;varying vec3 vW;void main(){vec3 a=texture2D(uTx,v).rgb;vec2 g=brilho(vW);float so=exp(-g.y*.9);vec3 l=mix(vec3(dot(a,vec3(.3,.6,.1))),a,.8);vec3 c=mix(a*so,noite(l)*mix(1.,so,.7)+l*QUENTE*g.x,uN);gl_FragColor=vec4(mix(c,mix(vec3(.34,.37,.40),vec3(.010,.014,.026),uN),uRec*fora(vW.xz)),1.);}', polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 }));
    this.solo3d.frustumCulled = false; this.solo3d.renderOrder = 1; this.cena.add(this.solo3d); this.pedir();
  }
  ordenar(cam, g) { cam.updateMatrixWorld(); const e = cam.matrixWorldInverse.elements, id = this.nOrd = (this.nOrd || 0) + 1; return new Promise(ok => { this.fila[id] = d => { const a = g.attributes.idx; g.livre = a.array; a.array = d.o; a.needsUpdate = true; g.instanceCount = d.k; ok(); }; const o = g.livre; g.livre = null; this.ord.postMessage({ v: [e[2], e[6], e[10], e[14]], id, o }, o ? [o.buffer] : []); }); }
  reordenar() { // só quando a câmera mudou de verdade, um pedido de cada vez
    if (!this.pontos || this.ordenando) return; const e = this.cam.matrixWorldInverse.elements, u = this.ultV; if (u && Math.abs(u[0] - e[2]) + Math.abs(u[1] - e[6]) + Math.abs(u[2] - e[10]) < .012 && Math.abs(u[3] - e[14]) < .6) return;
    this.ultV = [e[2], e[6], e[10], e[14]]; this.ordenando = true; this.ordenar(this.cam, this.pontos.geometry).then(() => { this.ordenando = false; this.pedir(); });
  }
  // foto do drone projetada na praça: cor da foto + profundidade vista dali, para não pintar o que estava escondido
  async ligarFoto(f) {
    if (f.lig) return; f.lig = 1; try {
      const t = await this.textura('f/' + f.u + '.jpg'); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; while (this.fazFoto) await this.fazFoto; let ok; this.fazFoto = new Promise(o => ok = o);
      await this.ordenar(f.c, this.pontosF.geometry); const rt = new T.WebGLRenderTarget(960, 540, { type: this.HF, depthBuffer: false }); this.renderProf(this.cenaF, f.c, rt); f.rt = rt; f.t = t; f.ini = performance.now(); this.fazFoto = null; ok(); this.pedir();
      const l = this.fotos.filter(q => q.t); if (l.length > (this.leve ? 3 : 8)) { const v = l.sort((a, b) => a.w - b.w)[0]; if (v !== f && !v.w) { v.t.dispose(); v.rt.dispose(); v.t = v.rt = null; v.lig = 0; } }
    } catch (e) { console.error("foto", f.u, e.message); f.lig = 2; this.fazFoto = null; }
  }
  renderProf(cena, cam, rt) { const u = this.matD.uniforms; u.uRes.value.set(rt.width, rt.height); const fc = rt.height / (2 * Math.tan(cam.fov * RAD / 2)); u.uFoc.value.set(fc, fc); u.uAA.value = .1; u.uVe.value.copy(cena === this.cenaD ? this.U.uVe.value : new T.Vector4()); const r = this.r; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(cena, cam); }
  pesos() { // quanto cada foto manda na imagem: total no ângulo dela, some conforme a câmera se afasta
    const p = this.cam.position, U = this.U, ag = performance.now(); let anda = false; for (const f of this.fotos) { const d = p.distanceTo(f.c.position) / f.dist, x = Math.max(0, Math.min(1, (.42 - d) / .34)); f.w = x * x * (3 - 2 * x); if (f.w > 0 && !f.lig && !this.voo && this.pontosF) this.ligarFoto(f); f.v = f.t ? f.w * Math.min(1, (ag - f.ini) / 350) : 0; if (f.t && f.w > 0 && ag - f.ini < 350) anda = true; }
    const l = [...this.fotos].sort((a, b) => b.v - a.v), b = this.branca; [0, 1].forEach(i => { const f = l[i], k = f && f.v > .003; U['f' + i].value = k ? f.t : b; U['d' + i].value = k ? f.rt.texture : b; if (k) U['m' + i].value.copy(f.m); }); U.uP.value.set(l[0].v > .003 ? l[0].v : 0, l[1].v > .003 ? l[1].v : 0, l[0].g || 1, l[1].g || 1); if (anda) requestAnimationFrame(() => this.pedir());
  }
  async textura(url, blob, flip = true) {
    const b = blob || await (await fetch(url)).blob(); let im;
    try { im = await createImageBitmap(b, { imageOrientation: flip ? 'flipY' : 'none' }); } catch { im = null; }
    const t = new T.Texture(im); if (!im) { const e = new Image(); e.src = URL.createObjectURL(b); await e.decode(); t.image = e; t.flipY = flip; } else t.flipY = false;
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  async peca(t) {
    if (this.geo[t]) return this.geo[t]; if (ehCriada(t) || VILA[t]) return this.geo[t] = criar(this, t).catch(e => { delete this.geo[t]; throw e; });
    return this.geo[t] = (async () => {
      const m = this.D.pecas[t], cx = this.pacotes ||= {}, bin = await (cx[m.k] ||= this.baixar('p/' + m.k + EXT + VER)), o = Object.fromEntries(Object.entries(m.o).map(([k, v]) => [k, v + m.f])), A = (K, k, n, w, nz = true) => new T.BufferAttribute(new K(bin, o[k], n * w), w, nz), r = { m, t };
      const bs = new T.Sphere(new T.Vector3((m.lo[0] + m.hi[0]) / 2, (m.lo[2] + m.hi[2]) / 2, -(m.lo[1] + m.hi[1]) / 2), Math.hypot(...m.hi.map((h, i) => h - m.lo[i])) / 2 + .3);
      if (m.v) { const g = r.g = new T.BufferGeometry(); g.setAttribute('p4', A(Uint16Array, 'p', m.v, 4)); g.setAttribute('n4', A(Int8Array, 'n', m.v, 4)); g.setAttribute('c4', A(Uint8Array, 'c', m.v, 4)); g.setAttribute('e4', A(Uint8Array, 'e', m.v, 4)); g.setAttribute('uv', A(Uint16Array, 'u', m.v, 2)); g.setIndex(A(m.v < 65536 ? Uint16Array : Uint32Array, 'i', m.i, 1, false)); g.boundingSphere = bs; }
      if (m.b) { const g = r.l = new T.BufferGeometry(); g.setAttribute('p4', A(Uint16Array, 'b', m.b, 4)); g.setDrawRange(0, m.b); g.boundingSphere = bs; }
      r.s = this.selo(new Uint8Array(bin, o.s, m.s * m.s * 2), m.s); return r;
    })();
  }
  selo(d, s) { const x = new Float32Array(s * s * 4); for (let i = 0; i < s * s; i++) { const e = d[i * 2] / 255; x[i * 4] = e * e * 4; x[i * 4 + 1] = -Math.log(Math.max(d[i * 2 + 1] / 255, .05)); x[i * 4 + 3] = 1; } const h = new Uint16Array(x.length); for (let i = 0; i < x.length; i++) h[i] = T.DataUtils.toHalfFloat(x[i]); const t = new T.DataTexture(h, s, s, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }

  // ---------- peças feitas na hora (letreiro, foto, volume)
  feita(it) {
    const V = [], N = [], C = [], E = [], Uv = [], I = [], L = [];
    const caixa = (c, s, cor, e = 0) => { for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const [a, b] = [0, 1, 2].filter(i => i !== ax), k = V.length / 4; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [...c]; q[ax] += sg * s[ax] / 2; q[a] += i * s[a] / 2; q[b] += j * s[b] / 2; V.push(...q, .22); const n = [0, 0, 0, 1]; n[ax] = sg; N.push(...n); C.push(...cor.map(Math.sqrt), 0); E.push(...cor.map(Math.sqrt), e); Uv.push(.5, .5); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
    const quadro = (x, y0, y1, z0, z1, sg, e) => { const k = V.length / 4; for (const [y, z, u, v] of [[y0, z0, 0, 0], [y1, z0, 1, 0], [y1, z1, 1, 1], [y0, z1, 0, 1]]) { V.push(x, y, z, .25); N.push(sg, 0, 0, 1); C.push(1, 1, 1, 3 / 255); E.push(1, 1, 1, e); Uv.push(sg > 0 ? u : 1 - u, v); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const borda = (x, w, z0, z1, p = .12) => { for (let y = -w / 2; y <= w / 2; y += p) L.push([x, y, z0], [x, y, z1]); for (let z = z0; z <= z1; z += p) L.push([x, -w / 2, z], [x, w / 2, z]); };
    const cor = new T.Color(it.cor || '#b3121f'), rgb = [cor.r, cor.g, cor.b]; let tx = null, dim, img = 0, cru = 1;
    if (it.t === 'letreiro') {
      const W = it.L || 5, H = it.A || 1.3, z = .9, txt = it.txt || 'Seu texto aqui';
      caixa([0, 0, z + H / 2], [.18, W + .12, H + .12], [.09, .045, .02]); for (const s of [-1, 1]) caixa([0, s * W * .38, z / 2], [.1, .1, z], [.03, .03, .035]);
      quadro(.1, -W / 2, W / 2, z, z + H, 1, .3); quadro(-.1, -W / 2, W / 2, z, z + H, -1, .3); borda(.12, W, z, z + H); borda(-.12, W, z, z + H); dim = [.3, W + .12, z + H + .06];
      const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(64, Math.min(1024, Math.round(1024 * H / W))); const x = c.getContext('2d'); x.fillStyle = it.cor || '#7a0f18'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff4dc'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const ls = txt.split('\n').slice(0, 3); let f = c.height / ls.length * .72; x.font = `700 ${f}px Philosopher, Georgia, serif`; const mw = Math.max(...ls.map(l => x.measureText(l).width)); f = Math.min(f, f * (c.width - 70) / mw); x.font = `700 ${f}px Philosopher, Georgia, serif`; ls.forEach((l, i) => x.fillText(l, c.width / 2, c.height * (i + .5) / ls.length)); tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    } else if (it.t === 'imagem') {
      const A = it.A || 3, W = it.L || A * (it.prop || 1), im = this.tex['img:' + it.img]; tx = im || null; img = 1; dim = [.25, W, A];
      if (im) { quadro(.02, -W / 2, W / 2, 0, A, 1, .12); quadro(-.02, -W / 2, W / 2, 0, A, -1, .12); } else caixa([0, 0, A / 2], [.05, W, A], [.4, .4, .4]);
    } else { const W = it.L || 3, D = it.P || 3, A = it.A || 3; caixa([0, 0, A / 2], [D, W, A], rgb, .1); if (it.luz !== false) { for (const x of [-D / 2, D / 2]) borda(x, W, .05, A, .16); for (const y of [-W / 2, W / 2]) for (let x = -D / 2; x <= D / 2; x += .16) L.push([x, y, .05], [x, y, A]); } dim = [D, W, A]; }
    const g = new T.BufferGeometry(), f = (a, w) => new T.BufferAttribute(new Float32Array(a), w); g.setAttribute('p4', f(V, 4)); g.setAttribute('n4', f(N, 4)); g.setAttribute('c4', f(C, 4)); g.setAttribute('e4', f(E, 4)); g.setAttribute('uv', f(Uv, 2)); g.setIndex(I);
    const lo = [-dim[0] / 2, -dim[1] / 2, 0], hi = [dim[0] / 2, dim[1] / 2, dim[2]], r = { m: { lo, hi, b: L.length, v: 1 }, g, tx, img, cru, propria: 1 }; g.boundingSphere = new T.Sphere(new T.Vector3(0, dim[2] / 2, 0), Math.hypot(...dim) / 2 + .4);
    if (L.length) { r.l = new T.BufferGeometry(); r.l.setAttribute('p4', f(L.flatMap(q => [...q, .07]), 4)); r.l.setDrawRange(0, L.length); r.l.boundingSphere = g.boundingSphere; }
    const S = 32, mg = 3, d = new Uint8Array(S * S * 2), x0 = lo[0] - mg, y0 = lo[1] - mg, x1 = hi[0] + mg, y1 = hi[1] + mg, fz = it.t === 'volume' && it.luz === false ? 0 : it.t === 'imagem' ? .25 : .5;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = x0 + (i + .5) / S * (x1 - x0), y = y0 + (j + .5) / S * (y1 - y0), q = Math.hypot(Math.max(Math.abs(x) - hi[0], 0), Math.max(Math.abs(y) - hi[1], 0)), k = Math.max(0, 1 - q / mg); d[(j * S + i) * 2] = Math.sqrt(fz * k * k / 4) * 255; d[(j * S + i) * 2 + 1] = 255 * (1 - .55 * Math.max(0, 1 - q / .9)); }
    r.s = this.selo(d, S); r.m.r = [x0, y0, x1, y1]; return r;
  }

  // ---------- itens na praça
  chao(x, y) { const c = this.D.chao, u = Math.max(0, Math.min(c.w - 1.001, (x - c.x) / c.d)), v = Math.max(0, Math.min(c.h - 1.001, (y - c.y) / c.d)), i = u | 0, j = v | 0, a = u - i, b = v - j, z = (p, q) => c.z[q * c.w + p] / 100; return (z(i, j) * (1 - a) + z(i + 1, j) * a) * (1 - b) + (z(i, j + 1) * (1 - a) + z(i + 1, j + 1) * a) * b; }
  cabo(c) { const k = this.D.cabo, u = Math.max(0, Math.min(k.p.length - 1.001, (c - k.s0) / k.d)), i = u | 0, a = u - i, p = k.p[i], q = k.p[i + 1]; return { p: p.map((v, n) => v + (q[n] - v) * a), i: Math.atan2(q[2] - p[2], Math.hypot(q[0] - p[0], q[1] - p[1])) }; }
  async por(it, lado = 'a', fixa = false) {
    const chave = lado + it.id; const e = { it, lado, o: new T.Group(), fixa }; this.itens.set(chave, e); (fixa ? this.fixas : lado === 'a' ? this.grupo : this.grupoB).add(e.o); this.vestir(e, PECAS[it.t]?.[2]?.feita ? this.feita(it) : await this.peca(it.t).catch(() => null)); if (this.itens.get(chave) !== e) return; this.pousar(e); this.pedirLuz();
  }
  vestir(e, g) {
    if (!g) return; e.g = g; e.o.clear(); const U = this.U, m = g.m, lo = g.cru ? new T.Vector3() : new T.Vector3(...m.lo), sp = g.cru ? new T.Vector3(1, 1, 1) : new T.Vector3(...m.hi.map((h, i) => Math.max(h - m.lo[i], 1e-3)));
    const pid = e.pid ||= this.nid = (this.nid || 0) + 1; e.cor = new T.Vector3((pid & 255) / 255, (pid >> 8) / 255, 1);
    if (g.g) { const mt = new T.ShaderMaterial({ uniforms: { ...U, uTx: { value: g.tx || this.placas || this.branca }, uAV: { value: g.tx ? 1 : 1 / this.D.av }, uSel: { value: 0 }, uImg: { value: g.img || 0 }, uTom: { value: new T.Vector3(1, 1, 1) }, uLo: { value: lo }, uSp: { value: sp }, uCru: { value: g.cru || 0 }, uId: { value: e.cor } }, vertexShader: pecaVS, fragmentShader: pecaFS, side: T.DoubleSide }); const o = new T.Mesh(g.g, mt); o.renderOrder = 5; o.userData.e = e; e.o.add(o); e.mt = mt; }
    if (g.l) { const mt = new T.ShaderMaterial({ uniforms: { ...U, uTol: { value: e.fixa ? 1.6 : .5 }, uLo: { value: lo }, uSp: { value: sp }, uId: { value: e.cor } }, vertexShader: g.cru ? ledVS.replace('p4.w*.65535', 'p4.w') : ledVS, fragmentShader: ledFS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }); const o = new T.Points(g.l, mt); o.renderOrder = 8; o.userData.e = e; e.o.add(o); }
    const q = e.selo ||= new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: { t: { value: null } }, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelMatrix*vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}' })); q.material.uniforms.t.value = g.s; q.frustumCulled = false; this.cenaG.add(q);
  }
  pousar(e) {
    const it = e.it, s = it.s || 1, [ex, ey, ez] = e.fixa ? [1, 1, 1] : esc(it); if (!e.g) return;
    if (e.fixa) { e.o.position.set(0, 0, 0); } else if (PECAS[it.t][2]?.cabo) { const c = this.cabo(it.c ?? 14); it.x = Math.round(c.p[0] * 100) / 100; it.y = Math.round(c.p[1] * 100) / 100; e.o.position.set(c.p[0], c.p[2], -c.p[1]); e.o.rotation.set(0, this.D.cabo.a, 0); e.o.rotateZ(c.i); e.o.scale.setScalar(s); } else { e.o.position.set(it.x, this.chao(it.x, it.y) + (it.h || 0), -it.y); e.o.rotation.set(0, (it.r || 0) * RAD, 0); e.o.scale.set(ex, ez, ey); }
    e.o.updateMatrixWorld(true); const r = e.g.m.r, a = e.fixa ? 0 : PECAS[it.t][2]?.cabo ? this.D.cabo.a : (it.r || 0) * RAD, cx = (r[0] + r[2]) / 2 * ex, cy = (r[1] + r[3]) / 2 * ey, q = e.selo; q.position.set((e.fixa ? 0 : it.x) + cx * Math.cos(a) - cy * Math.sin(a), (e.fixa ? 0 : it.y) + cx * Math.sin(a) + cy * Math.cos(a), 0); q.rotation.z = a; q.scale.set((r[2] - r[0]) * ex, (r[3] - r[1]) * ey, 1); q.updateMatrixWorld(true); this.pedirLuz();
  }
  mover(it) { const e = this.itens.get('a' + it.id); if (e) this.pousar(e); if (this.sel === it.id) this.marcar(it); }
  async refazer(it) { const e = this.itens.get('a' + it.id); if (!e) return; if (e.g?.propria) { e.g.g.dispose(); e.g.l?.dispose(); if (it.t !== 'imagem') e.g.tx?.dispose(); } this.vestir(e, PECAS[it.t][2]?.feita ? this.feita(it) : await this.peca(it.t)); this.pousar(e); if (this.sel === it.id) this.marcar(it); }
  tirar(id, lado = 'a') { const e = this.itens.get(lado + id); if (!e) return; e.o.removeFromParent(); e.selo?.removeFromParent(); this.itens.delete(lado + id); this.pedirLuz(); }
  montar(lista, camadas, lado = 'a') {
    for (const [k, e] of [...this.itens]) if (e.lado === lado) this.tirar(k.slice(1), lado);
    const p = lista.map(i => this.por(i, lado)); for (const c of camadas) p.push(this.por({ id: 'fx' + c, t: c, fx: 1 }, lado, true)); return Promise.all(p);
  }
  caixaDe(it) { const g = this.itens.get('a' + it.id)?.g, m = g?.m || this.D.pecas[it.t]; if (!m) return null; const s = esc(it); return { lo: m.lo.map((v, i) => v * s[i]), hi: m.hi.map((v, i) => v * s[i]), leds: m.b }; }
  realcar(l) { const v = new Set(l); for (const [k, e] of this.itens) if (e.mt && k[0] === 'a') e.mt.uniforms.uSel.value = v.has(e.it.id) ? 1 : 0; this.pedir(); }

  // ---------- marca da seleção
  montarMarca() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(24 * 3), 3)); this.marca = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); this.marca.frustumCulled = false; this.marca.visible = false; const f = new T.BufferGeometry(); f.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); this.seta = new T.Mesh(f, new T.MeshBasicMaterial({ color: 0xF9A23F, depthTest: false, side: T.DoubleSide })); this.seta.frustumCulled = false; this.seta.visible = false; const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.area = new T.Mesh(q, new T.MeshBasicMaterial({ color: 0xF9A23F, opacity: .26, transparent: true, depthTest: false, side: T.DoubleSide })); this.area.frustumCulled = false; this.area.visible = false; this.sobre.add(this.area, this.marca, this.seta); }
  frenteY(t) { return frente(t); }
  marcar(it) {
    for (const e of this.itens.values()) if (e.mt) e.mt.uniforms.uSel.value = it && e.it.id === it.id && e.lado === 'a' ? 1 : 0;
    this.sel = it?.id ?? null; const v = this.marca.visible = this.seta.visible = this.area.visible = !!it && !!this.itens.get('a' + it.id)?.g; if (!v) { this.U.uVe.value.set(0, 0, 0, 0); this.pedir(); return; }
    const e = this.itens.get('a' + it.id), { lo, hi } = e.g.m, M = e.o.matrixWorld, p = this.marca.geometry.attributes.position, L = (x, y) => new T.Vector3(x, .06, -y).applyMatrix4(M), c = [L(lo[0], lo[1]), L(hi[0], lo[1]), L(hi[0], hi[1]), L(lo[0], hi[1])]; let k = 0;
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; p.setXYZ(k++, a.x, a.y, a.z); p.setXYZ(k++, b.x, b.y, b.z); this.area.geometry.attributes.position.setXYZ(i, a.x, a.y, a.z); } this.marca.geometry.setDrawRange(0, k); p.needsUpdate = true; this.area.geometry.attributes.position.needsUpdate = true;
    const s = .55 / (it.s || 1), fy = this.frenteY(it.t), q = fy ? [L(-s, lo[1] - .3 * s), L(s, lo[1] - .3 * s), L(0, lo[1] - 1.9 * s)] : [L(hi[0] + .3 * s, -s), L(hi[0] + .3 * s, s), L(hi[0] + 1.9 * s, 0)], sp = this.seta.geometry.attributes.position; q.forEach((a, i) => sp.setXYZ(i, a.x, a.y, a.z)); sp.needsUpdate = true;
    const cx = e.g.m, al = (cx.hi[2] - Math.max(0, cx.lo[2])) * (it.s || 1); this.U.uVe.value.set(it.x, e.o.position.y + al / 2, -it.y, Math.max(4, Math.min(11, Math.hypot(cx.hi[0] - cx.lo[0], cx.hi[1] - cx.lo[1]) * (it.s || 1) * .62 + 1.5)));
    this.pega = fy ? L(0, lo[1] - 2.9 * s) : L(hi[0] + 2.9 * s, 0); this.pedir();
  }
  naTela(p) { const v = p.clone().project(this.cam), r = this.cv.getBoundingClientRect(); return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, z: v.z }; }

  // ---------- apontar
  raio(x, y) { const r = this.cv.getBoundingClientRect(), k = new T.Raycaster(); k.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), this.cam); return k.ray; }
  solo(x, y) { const a = this.raio(x, y); if (a.direction.y > -.02) return null; let z = .1, p; for (let i = 0; i < 6; i++) { p = a.origin.clone().addScaledVector(a.direction, (z - a.origin.y) / a.direction.y); z = this.chao(p.x, -p.z); } return { x: p.x, y: -p.z }; }
  dentro(it, x, y) { const e = this.itens.get('a' + it.id); if (!e?.g) return false; const { lo, hi } = e.g.m, b = new T.Box3(new T.Vector3(lo[0], Math.max(lo[2], -3), -hi[1]), new T.Vector3(hi[0], hi[2], -lo[1])); return this.raio(x, y).applyMatrix4(e.o.matrixWorld.clone().invert()).intersectsBox(b); }
  achar(x, y) {
    const r = this.r, c = this.cv.getBoundingClientRect(), S = 21, W = c.width, H = c.height, cam = this.cam, a = this.alvoId ||= new T.WebGLRenderTarget(S, S), px = x - c.left - S / 2, py = y - c.top - S / 2; cam.aspect = W / H;
    cam.setViewOffset(W, H, px, py, S, S);
    const tr = []; const mk = (o, pt) => o.userData.idm ||= new T.ShaderMaterial({ uniforms: { ...o.material.uniforms }, vertexShader: o.material.vertexShader, fragmentShader: pt ? 'uniform vec3 uId;varying float vK;varying vec3 vC;void main(){gl_FragColor=vec4(uId,1.);}' : 'uniform vec3 uId;void main(){gl_FragColor=vec4(uId,1.);}', side: T.DoubleSide });
    this.grupo.traverse(o => { if (o.userData.e) { tr.push([o, o.material]); if (o.userData.idm && o.userData.idm.vertexShader !== o.material.vertexShader) o.userData.idm = null; o.material = mk(o, o.isPoints); } });
    const vis = [this.fixas.visible, this.grupoB.visible], so = [this.pontos, this.solo3d].filter(Boolean), sv = so.map(o => o.visible); so.forEach(o => o.visible = false); this.fixas.visible = this.grupoB.visible = this.fundo.visible = false; const mn = this.U.uMin.value; this.U.uMin.value = 3; r.setRenderTarget(a); r.setClearColor(0, 1); r.clear(); r.render(this.cena, cam); const b = new Uint8Array(S * S * 4); r.readRenderTargetPixels(a, 0, 0, S, S, b); r.setRenderTarget(null);
    for (const [o, m] of tr) o.material = m; so.forEach((o, i) => o.visible = sv[i]); this.fixas.visible = vis[0]; this.grupoB.visible = vis[1]; this.fundo.visible = true; this.U.uMin.value = mn; cam.clearViewOffset(); cam.updateProjectionMatrix();
    let best = null, bd = 1e9; const rm = this.leve ? 10 : 6; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = (j * S + i) * 4; if (b[k + 2] < 200) continue; const d = Math.hypot(i - 10, j - 10); if (d < bd && d <= rm) { bd = d; best = b[k] + b[k + 1] * 256; } }
    if (best === null) return null; for (const e of this.itens.values()) if (e.pid === best && e.lado === 'a') return e.it; return null;
  }

  // ---------- câmera
  aproximar(f) { const t = this.con.target, d = this.cam.position.clone().sub(t); d.setLength(Math.max(9, Math.min(190, d.length() / f))); this.voar(t.clone().add(d), t.clone(), 260); }
  voar(pos, alvo, ms = 1100) {
    const c = this.con, a = new T.Spherical().setFromVector3(this.cam.position.clone().sub(c.target)), b = new T.Spherical().setFromVector3(pos.clone().sub(alvo)), t0 = c.target.clone(), i = performance.now(); let dt = b.theta - a.theta; dt -= Math.round(dt / (2 * Math.PI)) * 2 * Math.PI; if (b.phi < .06) dt = -a.theta - Math.round(-a.theta / (2 * Math.PI)) * 2 * Math.PI; if (matchMedia('(prefers-reduced-motion:reduce)').matches) ms = 1; const voo = this.voo = {};
    return new Promise(ok => { const p = () => { if (this.voo !== voo) return ok(false); const x = Math.min(1, (performance.now() - i) / ms), e = x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; c.target.lerpVectors(t0, alvo, e); const s = new T.Spherical(a.radius * (b.radius / a.radius) ** e, Math.max(.001, a.phi + (b.phi - a.phi) * e), a.theta + dt * e); this.cam.position.setFromSpherical(s).add(c.target); this.cam.lookAt(c.target); this.cam.updateMatrixWorld(); this.rapido = performance.now(); this.pedir(); if (x < 1) requestAnimationFrame(p); else { c.update(); this.voo = null; this.pedir(); ok(true); } }; p(); });
  }
  parar() { this.voo = null; }
  posicao(v) { // de onde olhar em cada vista
    const r = this.cv.getBoundingClientRect(), as = r.width / r.height, tg = Math.tan(this.D.fov * RAD / 2);
    if (v === 'planta') { const h = Math.max(50 / tg / as, 42 / tg), a = new T.Vector3(2, 0, 0); return [new T.Vector3(2, Math.min(h, 185), .1), a]; }
    const f = this.fotos.find(q => q.u === v); return [f.c.position.clone(), f.alvo.clone()];
  }
  irPara(v, ms) { const [p, a] = this.posicao(v); return this.voar(p, a, ms); }
  focar(it) { const c = this.caixaDe(it), t = c ? Math.max(c.hi[0] - c.lo[0], c.hi[1] - c.lo[1], c.hi[2] - Math.max(0, c.lo[2])) : 4, a = new T.Vector3(it.x, Math.min(3, t * .35) + this.chao(it.x, it.y), -it.y), s = new T.Spherical().setFromVector3(this.cam.position.clone().sub(this.con.target)); s.radius = Math.max(15, Math.min(60, t * 3.4)); s.phi = Math.max(.75, Math.min(1.1, s.phi)); if (!extraCabo(it)) { const g = (it.r || 0) * RAD - (this.frenteY(it.t) ? Math.PI / 2 : 0); let h = Math.atan2(Math.cos(g), -Math.sin(g)) + .35; while (h < -1.15) h += 2 * Math.PI; while (h > 5.13) h -= 2 * Math.PI; s.theta = h <= 2.2 ? h : h < 3.67 ? 2.15 : -1.1; } return this.voar(new T.Vector3().setFromSpherical(s).add(a), a, 900); }

  // ---------- desenho
  montarPos() {
    const q = this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(q); this.qc = new T.OrthographicCamera(); const mk = (f, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: telaVS, fragmentShader: 'varying vec2 v;' + f }), t = () => ({ value: null }), v2 = () => ({ value: new T.Vector2() });
    this.mFundo = mk(COMUM + 'void main(){vec3 a=mix(vec3(.30,.33,.35),vec3(.42,.46,.50),v.y);gl_FragColor=vec4(mix(a,vec3(.010,.014,.026),uN),1.);}', this.U);
    const fd = new T.Mesh(q.geometry, this.mFundo); fd.frustumCulled = false; fd.renderOrder = -20; this.fundo = fd; this.cena.add(fd);
    this.mLim = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*.5;vec3 a=min(texture2D(t,v+o*p).rgb,vec3(9.));float l=max(max(a.r,a.g),a.b);c+=a*smoothstep(.45,1.4,l);}gl_FragColor=vec4(c*.25,1.);}', { t: t(), p: v2() });
    this.mCop = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=texture2D(t,v+o*p).rgb;}gl_FragColor=vec4(c*.25,1.);}', { t: t(), p: v2() });
    this.mBor = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*.2270;c+=(texture2D(t,v+p*1.3846).rgb+texture2D(t,v-p*1.3846).rgb)*.3162;c+=(texture2D(t,v+p*3.2308).rgb+texture2D(t,v-p*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: t(), p: v2() });
    this.mFim = mk(`uniform sampler2D t,b0,b1,b2,b3,b4;uniform float uN;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}vec3 so(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=texture2D(t,v).rgb,b=texture2D(b0,v).rgb*.30+texture2D(b1,v).rgb*.26+texture2D(b2,v).rgb*.24+texture2D(b3,v).rgb*.22+texture2D(b4,v).rgb*.26;vec3 n=aces((c+b*.40)*1.25);float l=dot(n,vec3(.3,.6,.1));n=mix(vec3(l),n,1.10);n=mix(n,n*n*(3.-2.*n),.22);vec3 d=clamp(c+b*.10,0.,1.);gl_FragColor=vec4(so(mix(d,n,uN)),1.);}`, { t: t(), b0: t(), b1: t(), b2: t(), b3: t(), b4: t(), uN: this.U.uN });
  }
  passe(m, alvo) { this.q.material = m; this.r.setRenderTarget(alvo); this.r.render(this.qs, this.qc); }
  tamanho(ch, W, H, am) { const c = this.alvos ||= {}; let a = c[ch]; if (!a || a.W !== W || a.H !== H) { a?.t.dispose(); a?.bl.flat().forEach(b => b.dispose()); a = c[ch] = { W, H, t: new T.WebGLRenderTarget(W, H, { samples: am, type: this.HF }), bl: [1, 2, 3, 4, 5].map(i => [0, 1].map(() => new T.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, H >> i), { type: this.HF, depthBuffer: false }))) }; } this.alvo = a.t; this.bl = a.bl; }
  luzes(lado) { for (const e of this.itens.values()) if (e.selo) e.selo.visible = e.lado === lado; const r = this.r; r.setRenderTarget(this.alvoGlow); r.setClearColor(0, 1); r.clear(); r.render(this.cenaG, this.camG); }
  enquadrar(w, h) { const U = this.U, c = this.cam; c.aspect = w / h; c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); const f = h / (2 * Math.tan(c.fov * RAD / 2)); U.uPx.value = f; U.uFoc.value.set(f, f); U.uRes.value.set(w, h); U.uAA.value = Math.max(.06, .1 * (h / 810) ** 2); U.uCam.value.copy(c.position); const o = c.position, tg = this.con.target, dd = o.distanceTo(tg), el = Math.asin(Math.max(-1, Math.min(1, (o.y - tg.y) / dd))), su = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    // longe de onde o drone passou, o entorno sai de cena e fica só a praça, que está completa
    let m = 1e9; for (const q of this.D.rota) m = Math.min(m, Math.hypot(o.x - q[0], o.y - q[1], o.z - q[2])); const lf = su((m / Math.max(dd, 25) - .26) / .3); this.longe = lf; U.uRec.value = Math.max(su((el - 1.05) / .3), lf); if (!this.voo) this.con.maxPolarAngle = 1.22 - .24 * lf; }
  quadro(lado, w, h, marca = true) {
    const r = this.r; this.enquadrar(w, h); this.pesos(); if (this.luzSuja || this.ladoLuz !== lado) { this.luzes(lado); this.ladoLuz = lado; this.luzSuja = false; }
    this.grupo.visible = lado === 'a'; this.grupoB.visible = lado === 'b'; for (const e of this.itens.values()) if (e.fixa) e.o.visible = e.lado === lado;
    if (this.pontos && this.baixa && this.lento) this.U.uDc.value = this.preta; else if (this.pontos) { const pw = Math.round(w / 3), ph = Math.round(h / 3); if (this.rtD?.width !== pw || this.rtD.height !== ph) { this.rtD?.dispose(); this.rtD = new T.WebGLRenderTarget(pw, ph, { type: this.HF, depthBuffer: false }); } this.renderProf(this.cenaD, this.cam, this.rtD); this.U.uDc.value = this.rtD.texture; }
    r.setRenderTarget(this.alvo); r.setClearColor(0, 1); r.clear(); r.render(this.cena, this.cam);
    const m = (M, t, b, k = 1) => { M.uniforms.t.value = t; M.uniforms.p.value.set(k / b.width, k / b.height); this.passe(M, b); }; m(this.mLim, this.alvo.texture, this.bl[0][0]); for (let i = 0; i < 5; i++) { const [a, b] = this.bl[i]; if (i) m(this.mCop, this.bl[i - 1][0].texture, a, .5); this.mBor.uniforms.t.value = a.texture; this.mBor.uniforms.p.value.set(1 / a.width, 0); this.passe(this.mBor, b); this.mBor.uniforms.t.value = b.texture; this.mBor.uniforms.p.value.set(0, 1 / a.height); this.passe(this.mBor, a); this.mFim.uniforms['b' + i].value = a.texture; }
    this.mFim.uniforms.t.value = this.alvo.texture; this.passe(this.mFim, null); if (marca && lado === 'a') { r.setRenderTarget(null); r.render(this.sobre, this.cam); }
  }
  pedir() { this.suja = true; } pedirLuz() { this.luzSuja = true; this.suja = true; }
  desenhar(forcar) {
    const ag = performance.now(), mov = ag - this.rapido < 160; if (mov && this.baixa && this.suja) { const d = ag - this.ultQ; if (d < 1000) this.ritmo = (this.ritmo || 30) * .85 + d * .15; this.lento = this.ritmo > 75; } if (this.baixa && !mov) this.suja = true; if (!this.suja && !forcar) return false; this.suja = false; this.ultQ = ag; const c = this.cv, b = c.getBoundingClientRect(); if (b.width < 2) return false;
    const lim = this.leve ? 1700 : 2560, k = Math.min(devicePixelRatio || 1, 2, lim / Math.max(b.width, b.height)), w = Math.round(b.width * k), h = Math.round(b.height * k), red = mov ? Math.min(1, (this.lento ? 560 : this.leve ? 760 : 1250) / Math.max(w, h)) : 1, w2 = Math.round(w * red), h2 = Math.round(h * red); this.baixa = mov; this.U.uMin.value = Math.max(1.4, 1.6 * k * red); this.r.setPixelRatio(1); if (c.width !== w || c.height !== h) this.r.setSize(w, h, false); this.tamanho(mov ? 'mov' : 'fixo', w2, h2, mov ? 0 : 4); this.reordenar();
    const d = this.div; if (d === null || d === undefined) { this.r.setScissorTest(false); this.quadro('a', w2, h2); } else { const x = Math.round(w * d); for (const [l, x0, x1] of [['a', 0, x], ['b', x, w]]) { this.r.setScissorTest(false); this.quadroCorte(l, w2, h2, x0, x1, h); } }
    this.aoDesenhar?.(); return true;
  }
  quadroCorte(l, w, h, x0, x1, hc) { const f = this.passe; this.passe = (m, alvo) => { if (alvo === null) { this.r.setRenderTarget(null); this.r.setScissor(x0, 0, x1 - x0, hc); this.r.setScissorTest(true); } f.call(this, m, alvo); if (alvo === null) this.r.setScissorTest(false); }; this.quadro(l, w, h, false); delete this.passe; }
  imagem() { return this.gerando ||= this.gerar().finally(() => this.gerando = null); }
  async gerar() {
    const c = this.cv, w0 = c.width, h0 = c.height, L = this.leve ? 2200 : 3200, k = L / Math.max(w0, h0), w = Math.round(w0 * k), h = Math.round(h0 * k); this.r.setSize(w, h, false); this.tamanho('img', w, h, 4); this.U.uMin.value = 2; this.quadro('a', w, h, false); const b = await new Promise(o => c.toBlob(o, 'image/jpeg', .94)); const a = this.alvos.img; a.t.dispose(); a.bl.flat().forEach(q => q.dispose()); delete this.alvos.img; this.r.setSize(w0, h0, false); this.pedir(); this.desenhar(); return b;
  }
}
