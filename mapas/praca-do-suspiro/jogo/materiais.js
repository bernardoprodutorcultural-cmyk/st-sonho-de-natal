// Materiais físicos feitos por código: cor, relevo e rugosidade calculados a partir das medidas em metros.
import { material, LUZ, SAIDA, U } from './base.js';

export const SUPERF = `
struct Sup{vec3 a;float r,m,h,k,refl;vec3 e;vec3 n;};
vec4 paralelo(vec2 p){float l=floor(p.y/.125);p.x+=.11*mod(l,2.)+.05*h11(l);vec2 c=vec2(floor(p.x/.215),l),f=vec2(fract(p.x/.215),fract(p.y/.125));vec2 j=(h22(c+3.)-.5)*.10;vec2 q=abs(f-.5+j)*vec2(.215,.125);vec2 b=vec2(.1075,.0625)-q;float d=min(b.x,b.y);float t=smoothstep(.004,.026,d);return vec4(t*(.016+.007*h21(c)),h21(c+7.),t,h21(c+1.7));}
vec4 seixo(vec2 p,float e){vec2 i=floor(p/e),f=fract(p/e);float m=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(i+g)*.7+.15;float d=length(g+o-f);if(d<m){m=d;id=h21(i+g+5.);}}float t=smoothstep(.62,.25,m);return vec4(t*.012,id,t,0.);}
vec4 hexa(vec2 p,float s){p/=s;const vec2 r=vec2(1.,1.7320508);vec2 a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 id=p-g;vec2 q=abs(g);float d=.5-max(dot(q,vec2(.5,.8660254)),q.x);return vec4(smoothstep(.0,.07,d)*.012,h21(floor(id*4.+.5)),smoothstep(.015,.06,d),0.);}
// sala vista pela janela: raio dentro de uma caixa
vec3 sala(vec2 f,vec2 tam,float prof,vec3 V,vec3 N,float s){vec3 T=normalize(cross(vec3(0,1,0),N));vec3 d=vec3(dot(-V,T),-V.y,max(dot(V,N),.02));vec3 o=vec3(f*tam,0.);vec3 lim=vec3(d.x>0.?tam.x:0.,d.y>0.?tam.y:0.,prof);vec3 t=(lim-o)/(d+vec3(1e-5));float k=min(t.x,min(t.y,t.z));vec3 q=o+d*k;vec3 c=mix(vec3(.62,.55,.45),vec3(.45,.55,.6),h11(s*7.));if(k==t.y)c=d.y>0.?vec3(.8):vec3(.32,.22,.15);else if(k==t.z)c*=.8+.35*step(.5,fract(q.x*1.1+s))*step(q.y,tam.y*.7);float l=1.2/(1.+1.4*dot(q-vec3(tam.x*.5,tam.y*.95,prof*.4),q-vec3(tam.x*.5,tam.y*.95,prof*.4)));return c*(l+.16);}
`;

const solVS = `in vec4 cor,mat;out vec3 vP,vN;out vec4 vC;out vec2 vU;flat out vec4 vM;
#ifdef INST
in vec4 iPos;in vec4 iCor;
#endif
void main(){vec3 p=position,n=normal;vC=vec4(cor.rgb*cor.rgb,cor.a);
#ifdef INST
 float c=cos(iPos.w),s=sin(iPos.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iPos.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);if(cor.a>.98&&mat.x>15.5)vC.rgb=iCor.rgb;
#endif
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*n);vU=uv;vM=mat;gl_Position=projectionMatrix*viewMatrix*w;}`;
const solFS = `${LUZ}${SUPERF}${SAIDA}
uniform sampler2D uTx;in vec3 vP,vN;in vec4 vC;in vec2 vU;flat in vec4 vM;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;float d=length(cameraPosition-vP),k=smoothstep(55.,12.,d),ao=1.,env=1.,peca=0.;int id=int(vM.x+.5);vec3 a=vC.rgb,e=vec3(0.);float r=vM.y/255.,m=vM.z/255.,h=0.,sd=vM.w/255.;vec2 u=vU;vec3 P=vP;
 float suj=fb(P.xz*.35+P.y*.27+sd*9.);
 if(id==0){a*=.86+.22*suj;a*=1.-.16*smoothstep(.55,.9,fb(vec2((P.x+P.z)*1.7,P.y*.18)));h=vn(u*70.)*.0012*k;}
 else if(id==1){float y=u.y/.15,l=floor(y);a*=.72+.5*h21(vec2(l,sd));a*=.9+.2*vn(vec2(u.x*3.,y*9.));float f=fract(y);h=smoothstep(0.,.08,f)*smoothstep(1.,.92,f)*.006;a*=mix(1.,.45+.55*smoothstep(0.,.07,f),k);}
 else if(id==2){float x=u.x/.19,y=u.y/.36,l=floor(y);float c=floor(x);float w=abs(sin(3.14159*x));float t=h21(vec2(c,l));a*=mix(1.,.62+.62*t,.75);a=mix(a,a*vec3(1.08,.92,.88),step(.72,t)*.6);a=mix(a,vec3(.09,.075,.06),smoothstep(.60,.90,suj)*.42);h=(w*.045+(1.-fract(y))*.018);a*=mix(1.,(.42+.58*smoothstep(.0,.5,w))*(.7+.3*smoothstep(.0,.12,fract(y))),smoothstep(90.,25.,d));r=.62;}
 else if(id==3){h=sin(u.x*52.)*.004*k;a*=.80+.25*suj;a*=1.-.12*step(.985,fract(u.y/3.2));r=.38+.2*suj;}
 else if(id==4||id==8||id==15){vec2 ce,f;vec2 tam;float lit=0.,vid=0.;vec3 T=normalize(cross(vec3(0,1,0),N));
  if(id==4){tam=vec2(1.25,1.12);vec2 q=u/tam;ce=floor(q);f=fract(q);vec2 b=min(f,1.-f)*tam;vid=smoothstep(.02,.035,min(b.x,b.y));vec2 sl=floor(u/vec2(3.75,3.36));float on=h21(sl+sd*91.);lit=step(.80,on);f=fract(u/vec2(3.75,3.36));tam=vec2(3.75,3.36);ce=sl;float ab=step(.93,h21(floor(q)+4.));a=mix(a,a*2.2+.02,ab*.4);}
  else if(id==8){float fh=3.,bw=2.3+floor(sd*5.)*.35;vec2 q=u/vec2(bw,fh);ce=floor(q);f=fract(q);float an=floor(vC.a*255.+.5);float ww=.30+.12*h11(sd*13.),dentroA=step(ce.y,an-.5);vec2 g=abs(f-vec2(.5,.56))-vec2(ww,.26);float bd=max(g.x*bw,g.y*fh);vid=smoothstep(.0,-.03,bd)*dentroA;float cx=abs(f.x-.5)*bw;vid*=smoothstep(.02,.035,cx);float mold=smoothstep(.12,.10,bd)*(1.-smoothstep(.0,-.02,bd))*dentroA;vec3 par=a*(.84+.24*suj)*(1.-.18*smoothstep(.55,.9,fb(vec2(u.x*1.3,u.y*.2+sd*7.))));if(sd>.62)par*=mix(1.,.35,step(f.y,.12)*dentroA);par=mix(par,par*1.25+.03,mold);a=par;lit=step(.66,h21(ce+sd*57.));tam=vec2(bw,fh);if(ce.y<.5&&sd>.35){vid=smoothstep(.45,.40,abs(f.x-.5))*step(f.y,.78)*step(.04,f.y);lit=step(.45,h21(ce+sd*3.));}}
  else{tam=vec2(3.4,3.);vec2 q=u/tam;ce=floor(q);f=fract(q);vec2 b=min(f,1.-f)*tam;vid=smoothstep(.05,.07,min(b.x,b.y));lit=.92;a=vec3(.05);}
  if(vid>0.){vec3 gl=vec3(.012,.016,.02);vec2 j=(h22(floor(u/vec2(1.25,1.12))+sd*31.)-.5)*.012;vec3 Ng=normalize(N+T*j.x+vec3(0,j.y,0));vec3 dentroS=d<75.?sala(f,tam,3.6,V,N,h21(ce+sd*5.)):vec3(.42,.37,.30)*(.6+.5*f.y);float cort=id==8?step(.55,h21(ce+8.))*.75:0.;dentroS=mix(dentroS,vec3(.62,.50,.36)*.55,cort);
   vec3 luzS=mix(vec3(1.,.66,.36),vec3(.85,.93,1.),step(.72,h21(ce+2.3)));vec3 em=dentroS*luzS*lit*(id==15?1.7:id==4?.75:1.05)*uNoite+dentroS*uAmbC*.10*(1.-uNoite);
   vec3 R=reflect(-V,Ng);vec3 F=fres(vec3(.05),max(dot(Ng,V),0.),.05);vec3 cv=gl+em*(1.-F)+ambienteE(R,.06)*F*1.25*uEnvK+espec(Ng,V,uSolD,vec3(.05),.08)*uSolC*sombra(P,N);
   vec3 cp=iluminar(P,N,V,a,.7,0.,1.,.4,0.);sair(mix(cp,cv,vid),N,0.,.5);return;}
  if(id==4){r=.35;m=.5;}else r=.85;}
 else if(id==5){vec2 q=u/vec2(.30,.095);q.x+=.5*mod(floor(q.y),2.);vec2 c=floor(q),f=fract(q);a*=.70+.55*h21(c+sd);float j=smoothstep(.0,.05,min(f.x,1.-f.x))*smoothstep(0.,.10,min(f.y,1.-f.y));a*=mix(1.,.5+.5*j,k);h=j*.006*k;}
 else if(id==6){a*=.80+.32*suj;a*=.94+.12*vn(u*45.);float li=fb(P.xz*1.7+P.y*2.3+3.),es=fb(vec2((P.x+P.z)*5.,P.y*.9));a=mix(a,a*vec3(.40,.43,.34),smoothstep(.42,.70,li)*.75*smoothstep(3.2,.4,P.y));a*=1.-.30*smoothstep(.52,.8,es)*step(abs(N.y),.5);h=vn(u*32.)*.002*k;}
 else if(id==9){float g=smoothstep(26.,7.,d);float q=vn3(P*9.),w=mix(.5,vn3(P*44.+5.),g),y=mix(.5,vn3(P*vec3(95.,70.,95.)),smoothstep(12.,3.,d));a*=(.30+.95*q)*(.35+1.3*w)*(.55+.9*y);h=q*.045+(w*.016+y*.006)*g;ao=.35+.4*q+.4*w;r=.75;env=.3;}
 else if(id==10){vec2 q=u/vec2(.62,.34);q.x+=.37*mod(floor(q.y),2.)+.2*h11(floor(q.y));vec2 c=floor(q),f=fract(q);float j=min(min(f.x,1.-f.x)*.62,min(f.y,1.-f.y)*.34);float t=smoothstep(.004,.03,j+.012*vn(u*14.)-.006);a*=.62+.5*h21(c+sd)+.25*(vn(u*9.)-.5);a*=.45+.55*t;a=mix(a,vec3(.07,.09,.04),smoothstep(.62,.85,suj)*.5);h=t*.022+vn(u*26.)*.005;}
 else if(id==11){e=a*vC.a*22.*mix(.04,1.,uNoite);}
 else if(id==12){float y=fract(u.y/.42);a*=.80+.3*h21(vec2(floor(u.x/2.6+.5*mod(floor(u.y/.42),2.)),floor(u.y/.42)));a*=mix(1.,.55+.45*smoothstep(.0,.16,y),smoothstep(80.,20.,d));a*=.85+.3*suj;h=y*.02*k;}
 else if(id==13){vec4 t=texture(uTx,u);a=t.rgb;e=a*vC.a*5.*uNoite;}
 else if(id==14){e=a*.13*uNoite*vC.a*8.;a*=.9+.15*suj;}
 if(h!=0.&&d<70.)N=relevo(P,N,h,smoothstep(70.,30.,d));
 vec3 c=iluminar(P,N,V,a,r,m,ao,env,peca)+e;sair(c,N,0.,r);}`;
export const solido = (tx, inst) => material(solVS, solFS, { uTx: { value: tx } }, { defines: inst ? { INST: 1 } : {}, side: 2 });

// ---------- piso da praça
const pisoVS = `out vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const PISO = `
uniform sampler2D uA,uB,uOnda,uMan;uniform vec4 uMR;
Sup piso(vec3 P,vec3 V,float d){vec2 X=vec2(P.x,-P.z),q=(X-uMR.xy)/uMR.zw;vec4 A=texture(uA,q),B=texture(uB,q);float w=min(.5*max(fwidth(q.x)*uMR.z*12.8,.16),.49);A=smoothstep(.5-w,.5+w,A);B=smoothstep(.5-w,.5+w,B);
 Sup s;s.e=vec3(0.);s.m=0.;s.n=vec3(0,1,0);float k=smoothstep(48.,10.,d),kl=smoothstep(110.,25.,d);float md=fb(X*.22),mi=fb(X*1.9+7.);vec2 fx=fwidth(X);float px=max(fx.x,fx.y);kl*=smoothstep(.17,.05,px);float kh=smoothstep(.085,.025,px);
 vec2 mq=(X-vec2(-64.,-44.))/vec2(136.,92.);vec4 mt=texture(uMan,mq);float mb=smoothstep(0.,.03,min(min(mq.x,mq.y),min(1.-mq.x,1.-mq.y)));float mL=mix(1.,2.*mt.g*mt.g,mb),mK=mix(1.,.5+mt.r,mb);
 vec4 c=paralelo(X);vec3 a=mix(vec3(.100,.107,.116),vec3(.178,.187,.198),c.y)*(.84+.30*md);a=mix(a*.86,a*(.30+.70*c.z),kl);a=mix(a,vec3(.05,.065,.03),(1.-c.z)*smoothstep(.5,.75,md)*.6*kl);float h=c.x,r=mix(.62,.36,c.z);float poro=.6;
 if(A.r>0.){ // placas de concreto com brita aparente e rejunte de duas fileiras de pedra, na malha medida no vídeo do drone
  vec2 g=vec2((X.x+.6955-.06813*X.y)/2.1864,(X.y-24.3333+.06828*X.x)/2.20065);vec2 id=floor(g+.5),t=(g-id)*vec2(2.1864,2.20065);vec2 at=abs(t);bool ho=at.y<at.x;float cz=ho?t.y:t.x,al=ho?X.x:X.y,e=abs(cz);float j=smoothstep(.108,.096,e);
  vec2 pl=floor(g);float ip=h21(pl+2.),gr=vn(X*3.1+pl*5.),fi=smoothstep(.0085,.0035,px);vec4 z1=seixo(X,.021),z2=seixo(X+3.7,.034);vec3 la=vec3(.100,.103,.104)*(.90+.20*ip)*(.80+.40*mi)*(.88+.24*gr);la*=.86+.28*vn(X*17.);la*=mix(1.,(.55+.75*z1.z*(.55+.9*z1.y))*(.82+.36*z2.y*z2.z),fi*.85);la=mix(la,vec3(.30,.29,.27),smoothstep(.955,.99,z1.y)*z1.z*fi*.7);la=mix(la,la*vec3(.62,.72,.50),smoothstep(.60,.80,fb(X*.8+pl))*.5);
  float tr=smoothstep(.028,.0,abs(vn(X*1.3+pl*3.)-.5))*step(.70,h21(pl+9.))*smoothstep(.45,.6,mi);la*=1.-.45*tr*kl;
  float fl=step(0.,cz)+2.*(ho?id.y:id.x)+(ho?0.:50.),pd=al/.142+h11(fl)*7.+.25*vn(vec2(al*3.,fl));vec2 pc=vec2(floor(pd),fl);vec2 pf=vec2(abs(fract(pd)-.5),abs(abs(cz)-.052)/.104);float bd=min((.5-pf.x)*.142,(.5-pf.y)*.104)+.004*(vn(X*46.)-.5);float pt=smoothstep(.003,.013,bd);float pk=h21(pc+1.3);vec3 se=mix(vec3(.125,.116,.118),vec3(.245,.230,.230),pk)*(.86+.28*vn(X*60.));se=mix(se*.80,mix(vec3(.040,.040,.034),se,pt),kl);
  la=mix(la,se,j);a=mix(a,la,A.r);h=mix(h,mix(.012+fi*(z1.x*.32+vn(X*70.)*.0010),pt*(.010+.004*pk),j),A.r);r=mix(r,mix(.50,.56,j),A.r);}
 if(A.b>0.){vec2 t=mod(X,1.55);vec2 b=min(t,1.55-t);float j=smoothstep(.0,.014,min(b.x,b.y));vec3 ca=vec3(.205,.200,.190)*(.62+.6*mi)*(.78+.42*md)*(.55+.45*mix(1.,j,k));a=mix(a,ca,A.b);h=mix(h,j*.006+vn(X*30.)*.0015,A.b);r=mix(r,.60,A.b);}
 if(A.a>0.){vec4 z=hexa(X,.27);vec3 ha=mix(vec3(.21,.195,.175),vec3(.31,.29,.26),z.y)*(.65+.6*md)*mix(1.,.42+.58*z.z,kl);a=mix(a,ha,A.a);h=mix(h,z.x,A.a);r=mix(r,.58,A.a);}
 if(B.a>0.){vec3 as=vec3(.055,.056,.058)*(.7+.6*mi);as*=.8+.5*vn(X*60.);a=mix(a,as,B.a);h=mix(h,vn(X*55.)*.003,B.a);r=mix(r,.5,B.a);}
 if(B.g>0.){float g=smoothstep(.25,.55,mi+.2*vn(X*18.));a=mix(a,vec3(.52,.52,.50)*(.8+.2*mi),B.g*g);}
 if(B.b>0.){float g=smoothstep(.22,.5,mi+.2*vn(X*18.));a=mix(a,vec3(.56,.36,.04),B.b*g);}
 float duro=1.-max(A.g,B.r);
 float qmL=mix(mL,sqrt(mL),B.r);
 if(A.g>0.){float g=vn(X*7.),f=vn(X*vec2(46.,38.));vec3 ga=mix(vec3(.040,.074,.019),vec3(.078,.124,.034),g*.6+.4*md)*(.50+.85*f);ga*=.80+.40*vn(X*2.3);ga=mix(ga,vec3(.135,.115,.045),smoothstep(.66,.85,fb(X*.6+3.))*.45);a=mix(a,ga,A.g);h=mix(h,f*.03,A.g);r=mix(r,.85,A.g);}
 if(B.r>0.){vec3 te=mix(vec3(.050,.034,.022),vec3(.105,.070,.044),mi);a=mix(a,te*(.7+.5*vn(X*22.)),B.r);h=mix(h,vn(X*20.)*.03,B.r);r=mix(r,.95,B.r);}
 a*=qmL*vec3(mix(1.,mK,.8),1.,mix(1.,1./mK,.35));
 // chuva recente: poças seguem as depressões, o resto fica com filme de água
 float wt=uMolhado*duro*smoothstep(.55,.95,vN_y);float nivel=fb(X*.21+11.)*.75+fb(X*.9)*.25;float po=smoothstep(.555,.60,nivel+(.012-h)*1.6*kl)*wt;a*=mix(1.,.62,wt*poro);r=mix(r,r*.62,wt);
 s.a=mix(a,a*.55,po);s.r=mix(r,.035,po);s.h=h*(1.-po)*kh;s.k=po;s.refl=duro*max(po,wt*.62);return s;}`;
const pisoFS = `${LUZ}${SUPERF}${SAIDA}in vec3 vP,vN;float vN_y;${PISO}
void main(){vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 N=normalize(vN);vN_y=N.y;Sup s=piso(vP,V,d);if(d<60.)N=relevo(vP,N,s.h,smoothstep(60.,18.,d));if(s.k>0.){vec2 w=texture(uOnda,vP.xz*.42).xy*2.-1.;N=normalize(mix(N,vec3(w.x*.045,1.,w.y*.045),s.k));}
 vec3 c=iluminar(vP,N,V,s.a,s.r,0.,1.,0.,0.);sair(c,N,s.refl,s.r);}`;
export const matPiso = u => material(pisoVS, pisoFS, u);

export const MATA = `uniform sampler2D uMata;vec3 mataFoto(vec3 P,vec3 N){vec3 w=pow(abs(N),vec3(3.));w/=w.x+w.y+w.z;vec3 q=P/vec3(46.,46.,46.);vec2 k=vec2(1.,2.);vec3 c=texture(uMata,q.zy*k).rgb*w.x+texture(uMata,q.xz*k).rgb*w.y+texture(uMata,q.xy*k).rgb*w.z;return c*c*.62;}`;
// ---------- entorno: ruas da cidade, morros com mata e montanhas
const longeVS = `in float mata;out vec3 vP,vN;out float vF;void main(){vP=position;vN=normal;vF=mata;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const longeFS = `${LUZ}${SAIDA}${MATA}uniform vec4 uMR;in vec3 vP,vN;in float vF;
void main(){vec2 X=vec2(vP.x,-vP.z);vec2 q=(X-uMR.xy)/uMR.zw;if(q.x>.003&&q.y>.003&&q.x<.997&&q.y<.997)discard;vec3 V=cameraPosition-vP;float d=length(V);V/=d;vec3 N=normalize(vN);
 float g=vn(X*.13),f=vn3(vP*.45),t=fb(X*.05);vec3 mt=mix(vec3(.012,.028,.010),vec3(.032,.058,.018),f*.6+g*.4)*(.5+.9*vn3(vP*1.3));mt=mix(mt,vec3(.020,.045,.018)*(.6+.8*fb(X*.02)),smoothstep(200.,600.,d));mt=mix(mt,mataFoto(vP,N)*(.55+.7*f),smoothstep(900.,300.,d)*.9);float roc=smoothstep(.62,.45,N.y)*smoothstep(500.,900.,d);mt=mix(mt,vec3(.12,.115,.11)*(.6+.7*t),roc);
 float qd=vn(X*.045+7.),r0=length(X);vec3 ci=mix(vec3(.105,.110,.114),vec3(.165,.166,.164),t)*(.75+.5*vn(X*3.));ci=mix(ci,vec3(.20,.19,.175)*(.7+.5*vn(X*.9)),smoothstep(.45,.5,qd)*smoothstep(95.,130.,r0));ci=mix(ci,vec3(.040,.075,.020)*(.6+.8*f),smoothstep(.62,.66,vn(X*.07+31.))*smoothstep(95.,120.,r0));float en=max(vF,smoothstep(.5,2.2,vP.y)*smoothstep(420.,240.,r0));vec3 gr2=mix(vec3(.045,.080,.022),vec3(.085,.110,.040),t)*(.5+.8*f);mt=mix(gr2,mt,max(vF,smoothstep(.35,.6,vn(X*.16+3.))));vec3 a=mix(ci,mt,en);if(en>.5&&d<400.)N=relevo(vP,N,f*1.6+vn3(vP*1.3)*.5,.8);
 vec3 c=iluminar(vP,N,V,a,mix(.55,.9,vF),0.,mix(1.,.55+.5*f,vF),0.,0.);c+=vec3(1.,.62,.32)*.018*uNoite*(1.-vF)*(.5+t);sair(c,N,(1.-vF)*.45*uMolhado*step(d,160.),.4);}`;
export const matLonge = u => material(longeVS, longeFS, u);
