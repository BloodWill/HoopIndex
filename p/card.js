function HoopCards(canvas, opts) {
  opts = opts || {};
  var W = 2.5, H = 3.5, T = 0.085, RC = 0.15, CH = 0.022, EYE = opts.eye || 9.5;
  var CY = 0.43, R0 = 0.385, R1 = 0.92;
  var N = 13, NO = 7;
  var SK = ['PULL-UP', 'DRIVE', 'SPOT-UP', 'PLAYMAKING', 'OFF-BALL', 'EFFICIENCY', 'RIM FINISH', 'RIM D', 'OUTSIDE D', 'MATCHUP D', 'TEAM D', 'HANDS D', 'BOARDS D'];
  var TIER = {
    bronze:   { name: 'BRONZE',   mat: 0, bg: ['#2B1D14', '#17100B', '#0F0B08'], border: '#C08457', accent: '#E29A62', ink: '#FBEBDD', muted: '#C9A487' },
    silver:   { name: 'SILVER',   mat: 1, bg: ['#262C32', '#14181C', '#0C0F12'], border: '#C9D3DC', accent: '#6FB7FF', ink: '#F1F5F9', muted: '#A9B6C2' },
    gold:     { name: 'GOLD',     mat: 2, bg: ['#2C220B', '#17120A', '#0F0C06'], border: '#F5B841', accent: '#F5B841', ink: '#FFF3D6', muted: '#C9B37A' },
    platinum: { name: 'PLATINUM', mat: 3, bg: ['#34383F', '#1C1F24', '#111317'], border: '#E8ECF1', accent: '#B8F1E6', ink: '#FFFFFF', muted: '#BFC6CF' },
    diamond:  { name: 'DIAMOND',  mat: 4, bg: ['#12404C', '#0A2029', '#06131A'], border: '#B9F2FF', accent: '#7DF9FF', ink: '#F0FDFF', muted: '#8FD3E0' },
    purple:   { name: 'PURPLE DIAMOND', mat: 5, bg: ['#3D1460', '#200A33', '#13061F'], border: '#E0B3FF', accent: '#D58CFF', ink: '#FBF0FF', muted: '#CDA8EA' },
    crown:    { name: 'CROWN',    mat: 6, bg: ['#4A1219', '#260A0E', '#150508'], border: '#FFD36B', accent: '#FFD36B', ink: '#FFF4E0', muted: '#E9BD8C' }
  };
  var lin = function (h) { return [1, 3, 5].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); };

  var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: opts.preserve !== false, powerPreference: 'high-performance' });
  if (!gl) return null;

  var VS = '#version 300 es\n' + [
    'precision highp float;',
    'layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aF;',
    'uniform mat3 uR; uniform vec3 uT; uniform vec4 uView; uniform float uEye;',
    'out vec3 vL; out vec3 vW; out vec3 vN; flat out int vF;',
    'void main(){ vL=aP; vN=aN; vF=int(aF+.5); vec3 w=uR*aP+uT; vW=w; float k=uEye-w.z;',
    ' gl_Position=vec4(w.xy*uEye*uView.xy+uView.zw*k, -w.z*.02*k, k); }'
  ].join('\n');

  var f4 = function (x) { return x.toFixed(4); };
  var FS = function (mat) { return '#version 300 es\n#define MAT ' + mat + '\n' + [
    'precision highp float; precision highp int; precision highp sampler2D;',
    'in vec3 vL; in vec3 vW; in vec3 vN; flat in int vF; out vec4 oC;',
    'uniform mat3 uR; uniform float uEye; uniform vec3 uLamp; uniform float uLampK, uSeed, uTex;',
    'uniform float uV[13]; uniform float uM[13];',
    'uniform vec3 uBg0,uBg1,uBg2,uMetal,uAccent,uInk;',
    'uniform sampler2D uTexA,uTexB,uEnv,uFoil;     // A: flat ink. B: r bevel, g metal letters. Env: the room. Foil: colour by angle',
    'const float TAU=6.28318530718, STEP=TAU/13., HW=1.25, HH=1.75, CYY=' + f4(CY) + ', R0=' + f4(R0) + ', R1=' + f4(R1) + ', BR=R1+.030;',

    'float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)+uSeed); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
    'vec2 hash2(vec2 p){ float n=hash(p); return vec2(n,hash(p+n+3.7)); }',
    'float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }',
    'vec3 env(vec3 d,float lod){ float m=2.*sqrt(d.x*d.x+d.y*d.y+(d.z+1.)*(d.z+1.))+1e-4; return textureLod(uEnv,d.xy/m+.5,lod).rgb; }',
    'vec3 fres(vec3 f0,float c){ float k=1.-clamp(c,0.,1.); k*=k*k*k*k; return f0+(1.-f0)*k; }',
    'vec3 foil(vec3 L,vec3 V,vec3 Tn,vec3 Bn,float d,float tight){ vec3 h=L+V; float w=dot(h,Tn); return textureLod(uFoil,vec2(abs(dot(h,Bn))*d/6000.,.5),0.).rgb*exp(-w*w*tight); }',
    'const vec3 L1=vec3(-.3970,.6617,.6352), L2=vec3(.8037,.0945,.5862), KEY=vec3(-.5228,.6032,.6032), SIDE=vec3(.7811,.2003,.5908);',
    'vec3 film(vec3 x){ x=max(x,0.); float m=max(max(x.r,x.g),max(x.b,1e-4)), k=1.-exp(-m*1.18); vec3 y=x/m*k; y=mix(y,vec3(k),smoothstep(.9,3.6,m)*.72); return pow(clamp(y,0.,1.),vec3(.4545)); }',

    'void main(){',
    ' vec3 V=normalize(vec3(0.,0.,uEye)-vW), Lp=normalize(uLamp-vW); vec2 p=vL.xy; vec3 col;',
    ' vec2 fx=dFdx(p), fy=dFdy(p); float px=max((length(fx)+length(fy))*.75,1e-4);',

    ' if(vF>=2){ vec3 n=vN; float sd0=0.; if(vF==3){ sd0=1.; float s=(abs(n.x)>abs(n.y)?p.y:p.x)*34.; vec3 t=normalize(vec3(-n.y,n.x,0.)); n=normalize(n+t*cos(TAU*s)*.55*smoothstep(.030,.010,px)); }',
    '  vec3 nw=normalize(uR*n), r=reflect(-V,nw); vec3 f0=uMetal*(MAT==0?.62:1.);',
    '  col=env(r,sd0>.5?3.5:1.7)*fres(f0,dot(nw,V))*1.15+f0*pow(max(dot(r,Lp),0.),60.)*uLampK*1.4+f0*.10; oC=vec4(film(col),1.); return; }',

    ' bool back=vF==1; float mx=back?-1.:1.; vec2 uv=vec2(mx*p.x/2.5+.5,p.y/3.5+.5), ux=vec2(mx*fx.x/2.5,fx.y/3.5), uy=vec2(mx*fy.x/2.5,fy.y/3.5);',
    ' vec2 q=p-vec2(0.,CYY); q.x*=mx; float r=length(q), a=atan(q.x,q.y); vec2 er=q/max(r,1e-4), et=vec2(er.y,-er.x);',

    ' float t13=mod(a/STEP,13.); int i0=min(int(t13),12), i1=i0==12?0:i0+1; float f=t13-float(i0), v0=uV[i0], v1=uV[i1], R, dR;',
    ' float Ra=R0+(R1-R0)*v0, Rb=R0+(R1-R0)*v1;',
    '#if MAT==4||MAT==5',
    ' { float x=f*STEP, den=Ra*sin(x)+Rb*sin(STEP-x); R=Ra*Rb*sin(STEP)/den; dR=-R*(Ra*cos(x)-Rb*cos(STEP-x))/den; }',
    '#else',
    ' { float m0=uM[i0], m1=uM[i1], f2=f*f, f3=f2*f; R=R0+(R1-R0)*((2.*f3-3.*f2+1.)*v0+(f3-2.*f2+f)*m0+(3.*f2-2.*f3)*v1+(f3-f2)*m1); dR=(R1-R0)*((6.*f2-6.*f)*v0+(3.*f2-4.*f+1.)*m0+(6.*f-6.*f2)*v1+(3.*f2-2.*f)*m1)/STEP; }',
    '#endif',
    ' float b=er.y>0.?HH-CYY:HH+CYY; vec2 z=vec2(abs(er.x)/HW,abs(er.y)/b); float E=pow(pow(z.x,7.)+pow(z.y,7.),-1./7.);',
    ' float sl=dR/max(r,.02), sk=sqrt(1.+sl*sl), dist=(R-r)/sk, dO=dist; float inside=smoothstep(-px,px,dist), disc=smoothstep(px,-px,r-R0), water=0.;',
    ' if(back){ water=inside; inside=0.; disc=0.; }',
    ' vec2 gd=normalize(er-et*sl*clamp(r/max(R,.01),0.,1.4)); bool dfn=a<-STEP*.5;',
    ' float ph=r<R?max((r-R0)/(R-R0),0.):1.+(r-R)/max(E-R,1e-3);',
    ' float dph=sk*px/max(r<R?R-R0:E-R,.02);',

    ' float g01=clamp(.5-(p.x*.34+p.y*.94)/3.6,0.,1.); vec3 glass=mix(mix(uBg0,uBg1,smoothstep(0.,.55,g01)),uBg2,smoothstep(.5,1.,g01)); if(MAT==6) glass*=vec3(1.42,.62,.80);',
    ' float gro=cos(TAU*ph*36.)*smoothstep(.75,.25,dph*36.)*smoothstep(0.,.05,ph);',
    ' vec3 nE=vec3(gd*gro*(back?.13:.30),1.); nE.x*=mx; nE.z*=mx; nE=normalize(nE);',
    ' vec3 rE=reflect(-V,normalize(uR*nE)), hue=uBg0/max(max(uBg0.r,uBg0.g),uBg0.b), lit=env(rE,4.7);',
    ' col=glass*(.74+.95*lit)+hue*.092*lit*pow(1.-g01,1.3)+hue*pow(max(dot(rE,Lp),0.),10.)*uLampK*.20;',
    ' if(back) col*=1.+.55*water*smoothstep(-1.15,-.55,p.y);',

    ' float w1=ph*12., fw=max(dph*12.,1e-4), ln=abs(fract(w1-.5)-.5); float wire=smoothstep(fw*1.0,fw*.2,ln)*smoothstep(1.01,1.06,ph);',
    ' float calm=max(max(smoothstep(-.42,-.80,p.y),smoothstep(.62,.95,abs(p.x))*smoothstep(1.02,1.30,p.y)),smoothstep(R1+.02,R1+.05,r)*smoothstep(R1+.23,R1+.17,r));',
    ' wire=back?max(wire*.13,smoothstep(px*1.4,px*.4,abs(dO))*.34):wire*mix(.62,.16,calm);',
    ' vec3 Tl=normalize(uR*vec3(-gd.y*mx,gd.x,0.)), Bl=normalize(uR*vec3(gd.x*mx,gd.y,0.)), nW=normalize(uR*vec3(0.,0.,mx)), rW=reflect(-V,nW); float cW=max(dot(nW,V),0.);',
    ' col=mix(col,min(env(reflect(-V,normalize(nW+Bl*.35)),4.5),vec3(.75))*uMetal*.80+uMetal*.16,wire);',
    '#if MAT>=2',
    ' const float FK=MAT==6?1.:MAT==5?.85:MAT==4?.70:MAT==3?.34:.12;',
    ' vec3 gr=foil(Lp,V,Tl,Bl,2100.,30.)*uLampK*1.2+foil(L1,V,Tl,Bl,2100.,40.)*.8+foil(L2,V,Tl,Bl,2100.,40.)*.65;',
    ' col+=gr*FK*(back?.35:mix(1.,.30,calm))*(1.15*wire+.030*(gro*.5+.5))*(1.-inside)*(1.-disc);',
    '#else',
    ' const float FK=0.;',
    '#endif',

    ' if(!back){',
    '  float well=smoothstep(R1+.018+px,R1+.018-px,r)*(1.-inside)*(1.-disc); vec3 wc=(glass*.30+env(rW,5.)*glass*.35)*mix(.35,1.,smoothstep(0.,.10,-dist));',
    '  float sp=abs(fract(t13+.5)-.5)*STEP*r; wc+=uMetal*.13*smoothstep(px*1.2,px*.2,sp-.0010);',
    '  wc+=uMetal*.22*smoothstep(px*1.2,px*.2,abs(r-mix(R0,R1,.5))-.0008)*step(.42,fract(a/TAU*130.));',
    '  col=mix(col,wc,well);',

    '  if(inside>0.&&disc<1.){ vec3 sc; float s=clamp((r-R0)/max(R-R0,.02),0.,1.);',
    '#if MAT==4||MAT==5',
    '   float a0=float(i0)*STEP, a1=a0+STEP; vec2 u0=vec2(sin(a0),cos(a0)), u1=vec2(sin(a1),cos(a1)), um=vec2(sin(a0+STEP*.5),cos(a0+STEP*.5));',
    '   vec3 A=vec3(u0*Ra,0.), B=vec3(u1*Rb,0.), At=vec3(u0*R0*1.10,.145), Bt=vec3(u1*R0*1.10,.145), M=vec3(um*mix(R0*1.10,.5*(Ra+Rb),MAT==5?.42:.46),.085);',
    '   float sA=(q.x-A.x)*(M.y-A.y)-(q.y-A.y)*(M.x-A.x), sB=(q.x-M.x)*(B.y-M.y)-(q.y-M.y)*(B.x-M.x), sC=(q.x-At.x)*(M.y-At.y)-(q.y-At.y)*(M.x-At.x), sD=(q.x-M.x)*(Bt.y-M.y)-(q.y-M.y)*(Bt.x-M.x);',
    '   float eA=abs(sA)/length(M.xy-A.xy), eB=abs(sB)/length(B.xy-M.xy), eC=abs(sC)/length(M.xy-At.xy), eD=abs(sD)/length(Bt.xy-M.xy), ee; vec3 n1;',
    '   if(sA>0.&&sB>0.){ n1=cross(B-A,M-A); ee=min(eA,eB); } else if(sC<0.&&sD<0.){ n1=cross(Bt-At,M-At); ee=min(eC,eD); } else if(f<.5){ n1=cross(M-A,At-A); ee=min(eA,eC); } else { n1=cross(Bt-B,M-B); ee=min(eB,eD); }',
    '   n1=normalize(n1); if(n1.z<0.) n1=-n1; ee=min(ee,min(length(q-u0*dot(q,u0)),length(q-u1*dot(q,u1))));',
    '   vec3 nw=normalize(uR*n1), rr=reflect(-V,nw); vec3 surf=env(rr,.2)*fres(vec3(.17),dot(nw,V));',
    '   float t2=a/STEP*(MAT==5?3.:2.)+.5, i2=floor(t2), side=fract(t2)-.5, rn=(r-R0)/(R1-R0)*(MAT==5?4.:3.); float ck=floor(rn+abs(side)*1.7)*7.+floor(rn-abs(side)*1.7)*3.+(side>0.?1.:0.);',
    '   vec2 pv=hash2(vec2(i2,ck))-.5; vec3 n2=-normalize(uR*normalize(vec3(er*(-.50+pv.x)+et*(sign(side)*.45+pv.y*.8),1.)));',
    '   const float DS=MAT==5?.061:.044; vec3 dA=reflect(refract(-V,nw,.62*(1.+DS)),n2), dG=reflect(refract(-V,nw,.62),n2), dB=reflect(refract(-V,nw,.62*(1.-DS)),n2);',
    '   vec3 deep=vec3(env(normalize(vec3(dA.xy*1.25,abs(dA.z))),.4).r,env(normalize(vec3(dG.xy*1.25,abs(dG.z))),.4).g,env(normalize(vec3(dB.xy*1.25,abs(dB.z))),.4).b);',
    '   const vec3 body=MAT==5?vec3(.47,.115,1.):vec3(.27,.86,1.); vec3 pale=mix(body,vec3(1.),smoothstep(.25,1.9,dot(deep,vec3(.3,.5,.2)))*.80), ex=mix(body,vec3(1.),.55);',
    '   sc=deep*pale*(MAT==4?1.25:1.05)+surf*mix(body,vec3(1.),.62)*1.05+body*.085+body*body*.10*(.5+.5*n1.y);',
    '   sc+=mix(body,vec3(1.),.6)*pow(max(dot(rr,Lp),0.),90.)*uLampK*3.0+foil(Lp,V,Tl,Bl,2600.,10.)*uLampK*(MAT==5?.40:.26);',
    '   sc+=ex*.20*smoothstep(px*1.4,px*.3,ee)+ex*.50*smoothstep(.012,.004,dist); if(dfn) sc*=vec3(.93,.94,1.);',
    '#else',
    '   float k=clamp(dist/.055,0.,1.), ib=clamp((r-R0)/.030,0.,1.), flat1=smoothstep(.45,1.,k)*smoothstep(.4,1.,ib);',
    '   const float FL=(MAT==6||MAT==2)?.30:MAT==3?.16:MAT==0?.14:0., NR=MAT==0?10.:17., NY=MAT==0?8.:14.;',
    '   vec2 tilt=normalize(er-et*sl)*(1.-k)*1.15-er*(1.-ib)*.9+er*.34*(s-.45)+et*FL*sin(a*13.)*smoothstep(0.,.35,s)*smoothstep(0.,.8,k); vec2 gv=vec2(0.);',
    '#if MAT!=1',
    '   gv=dfn?et*cos(TAU*t13*NY)*smoothstep(.7,.25,NY/STEP/max(r,.05)*px)*(MAT==0?.34:.24):gd*cos(TAU*s*NR)*smoothstep(.7,.25,NR*dph)*(MAT==0?.40:.24);',
    '#endif',
    '   vec3 n=normalize(vec3(tilt+gv*flat1,1.));',
    '#if MAT==0',
    '   float nz=vnoise(q*34.)*.6+vnoise(q*90.)*.4; n=normalize(n+vec3((vnoise(q*60.)-.5)*.35,(vnoise(q*60.+9.)-.5)*.35,0.)); vec3 F0=mix(vec3(.55,.215,.075),vec3(.86,.42,.17),nz)*.80; const float LOD=4.7,AMB=.10,SH=22.,SG=.9;',
    '#elif MAT==1',
    '   const vec3 F0=vec3(.90,.92,.95); const float LOD=3.5,AMB=.16,SH=40.,SG=2.2;',
    '#elif MAT==2',
    '   const vec3 F0=vec3(1.,.655,.095); const float LOD=2.6,AMB=.16,SH=120.,SG=2.2;',
    '#elif MAT==3',
    '   const vec3 F0=vec3(.93,.94,.95); const float LOD=3.9,AMB=.16,SH=120.,SG=2.2;',
    '#else',
    '   const vec3 F0=vec3(1.,.69,.15); const float LOD=1.95,AMB=.16,SH=120.,SG=2.2;',
    '#endif',
    '   vec3 nw=normalize(uR*n), rr=reflect(-V,nw), hh=normalize(Lp+V); float cs=max(dot(nw,V),0.); vec3 F=fres(F0,cs);',
    '   sc=env(rr,LOD)*F*1.05+F0*F0*AMB+F*pow(max(dot(nw,hh),0.),SH)*uLampK*SG;',
    '#if MAT==1',
    '   { vec3 tw=normalize(uR*vec3(er,0.)); float br=.72+.56*vnoise(vec2(a*160.,3.)), j=(vnoise(vec2(a*70.,8.))-.5)*.10; float x1=(dot(tw,normalize(KEY+V))+j)*5.2, x2=(dot(tw,normalize(SIDE+V))+j)*7., x3=(dot(tw,hh)+j)*6.;',
    '     sc=F0*(.055+.70*exp(-x1*x1)+.42*exp(-x2*x2)+.62*exp(-x3*x3)*uLampK)*br*mix(.55,1.,flat1)+sc*mix(1.,.16,flat1); }',
    '#endif',
    '#if MAT==3',
    '   { float th=cs*1.9+vnoise(q*3.1+uSeed)*1.6+vnoise(q*7.)*.5+s*.55; vec3 ir=.5+.5*cos(TAU*(th*vec3(1.,1.12,1.27)+vec3(0.,.33,.62))); vec3 pearl=mix(vec3(.86,.87,.88),ir,.42);',
    '     sc=sc*.55+pearl*(.20+.62*pow(max(dot(nw,vec3(-.303,.505,.808)),0.),1.6))+ir*pow(max(dot(nw,hh),0.),10.)*uLampK*.55; }',
    '#endif',
    '#if MAT==6||MAT==2',
    '   { vec3 T3=normalize(uR*vec3(dfn?er:vec2(-gd.y,gd.x),0.)), B3=normalize(uR*vec3(dfn?et:gd,0.));',
    '#if MAT==6',
    '     vec3 gg=(foil(Lp,V,T3,B3,1900.,18.)*uLampK*.95+foil(L1,V,T3,B3,1900.,24.)*.70+foil(L2,V,T3,B3,1900.,24.)*.60)*flat1; float ga=clamp(max(max(gg.r,gg.g),gg.b),0.,1.); sc=sc*(1.-.45*ga)+gg*1.15; }',
    '#else',
    '     sc+=foil(Lp,V,T3,B3,1900.,18.)*uLampK*.16*flat1*F0; }',
    '#endif',
    '#endif',
    '   float seam=min(cos(a)<-.9?abs(r*sin(a)):1.,cos(a+STEP*.5)>.9?abs(r*sin(a+STEP*.5)):1.); sc*=1.-.55*smoothstep(.007,.002,seam);',
    '#endif',
    '   col=mix(col,sc,inside*(1.-disc)); }',

    '  float gapd=min(length(q+BR*vec2(0.,1.)),length(q-BR*vec2(sin(-STEP*.5),cos(STEP*.5))));',
    '  float arc=smoothstep(px,-px,abs(r-BR)-.0075)*smoothstep(.028,.034,gapd); vec3 an=normalize(uR*vec3(er*(r-BR)*107.,1.));',
    '  col=mix(col,env(reflect(-V,an),3.1)*(dfn?uInk:uMetal)*1.3+(dfn?uInk:uAccent)*.42,arc);',
    '#if MAT==6',
    '  { const float nS=104.; const float rs=TAU*BR/nS*.47; float si=floor(a/TAU*nS)+.5, sa=si/nS*TAU; vec2 sd=q-vec2(sin(sa),cos(sa))*BR; float sr=length(sd);',
    '    vec3 gn=normalize(uR*vec3(er*(r-BR)*19.4,1.)); col=mix(col,(env(reflect(-V,gn),2.8)*vec3(1.,.69,.15)+vec3(1.,.55,.08)*.10)*.8,smoothstep(.036+px,.036-px,abs(r-BR)));',
    '    vec2 h2=hash2(vec2(si,3.)); float sb=atan(sd.y,sd.x)+h2.x*6., fa=(floor(sb/TAU*8.)+.5)*TAU/8.; vec2 fd=vec2(cos(fa),sin(fa)), ph2=hash2(vec2(si,floor(sb/TAU*8.)))-.5;',
    '    vec3 r3=reflect(-V,normalize(uR*normalize(vec3(fd*(dot(sd/rs,fd)>.5?.9:0.)+(h2-.5)*.25,1.)))), r4=normalize(uR*normalize(vec3(ph2*2.4,1.))), w0=dfn?vec3(1.,1.,1.02):vec3(1.,.80,.30);',
    '    vec3 st=env(r3,.4)*.8*w0+env(reflect(-V,r4),.4)*w0+w0*.13+textureLod(uFoil,vec2(.07+.043*hash(vec2(si,fa)),.5),0.).rgb*pow(max(dot(r4,normalize(Lp+V)),0.),30.)*uLampK*1.8+vec3(2.)*pow(max(dot(r3,Lp),0.),60.)*uLampK;',
    '    col=mix(col,st,smoothstep(rs+px,rs-px,sr)); }',
    '#endif',
    '  { int si=int(mod(floor(t13+.5),13.)); float sa=float(si)*STEP; const float rs=MAT==6?.041:.034; vec2 sd=q-vec2(sin(sa),cos(sa))*BR; float sr=length(sd);',
    '    if(uV[si]>.8949&&sr<rs*1.6){ vec3 bn=normalize(uR*vec3(sd/max(sr,1e-4)*clamp((sr/rs-1.12)*4.,-1.,1.),1.)); col=mix(col,env(reflect(-V,bn),2.4)*uMetal*1.15+uMetal*.22,smoothstep(rs*1.34+px,rs*1.34-px,sr)); vec3 st;',
    '#if MAT>=4',
    '     float sb=atan(sd.y,sd.x)+.2, fa=(floor(sb/TAU*8.)+.5)*TAU/8., rk=floor(sr/rs*3.); vec2 fd=vec2(cos(fa),sin(fa)), ph2=hash2(vec2(floor(sb/TAU*16.),rk))-.5; const vec3 w0=MAT==5?vec3(.86,.62,1.):MAT==4?vec3(.70,.97,1.):vec3(1.);',
    '     vec3 r3=reflect(-V,normalize(uR*normalize(vec3(fd*(dot(sd/rs,fd)>.52?.95:0.),1.)))), r4=normalize(uR*normalize(vec3(ph2*2.2,1.)));',
    '     st=env(r3,.4)*.75*w0+env(reflect(-V,r4),.4)*w0*1.05+w0*.16+textureLod(uFoil,vec2(.07+.043*hash(vec2(fa,rk)),.5),0.).rgb*pow(max(dot(r4,normalize(Lp+V)),0.),24.)*uLampK*1.6+vec3(2.)*pow(max(dot(r3,Lp),0.),60.)*uLampK;',
    '#else',
    '     vec3 sn=normalize(uR*vec3(sd/rs*.95,1.)); vec3 b0=MAT==3?vec3(.95,.95,.96):uMetal; st=env(reflect(-V,sn),MAT==3?4.2:2.4)*b0*1.1+b0*(MAT==3?.42:.20)+vec3(.8)*pow(max(dot(sn,normalize(Lp+V)),0.),60.)*uLampK;',
    '     if(MAT==3) st*=.86+.14*cos(TAU*(max(dot(sn,V),0.)*vec3(1.6,1.8,2.)+vec3(0.,.3,.6)));',
    '#endif',
    '     col=mix(col,st,smoothstep(rs+px,rs-px,sr)); } }',
    '  if(disc>0.){ vec3 dc=(glass*.34+env(rW,4.8)*glass*.5)*mix(.55,1.,smoothstep(1.,.80,r/R0)); vec3 rn2=normalize(uR*vec3(er*.5,1.)); dc=mix(dc,env(reflect(-V,rn2),2.8)*uMetal*1.2+uMetal*.32,smoothstep(px,-px,abs(r-R0+.020)-.0045)); col=mix(col,dc,disc); }',
    ' }',

    ' float tl=log2(max(px*uTex,1.)), inkA=0.; vec4 Ax=textureGrad(uTexA,uv,ux,uy); vec2 Bm=textureGrad(uTexB,uv,ux,uy).rg; vec3 inkC=vec3(0.);',
    ' if(Bm.x>.004){ vec2 e=vec2(.00232,.00166); float hx=textureLod(uTexB,uv+vec2(e.x,0.),tl).r-textureLod(uTexB,uv-vec2(e.x,0.),tl).r, hy=textureLod(uTexB,uv+vec2(0.,e.y),tl).r-textureLod(uTexB,uv-vec2(0.,e.y),tl).r;',
    '  vec3 n=normalize(vec3(-hx*1.5,-hy*1.5,1.)), nw=normalize(uR*vec3(n.x*mx,n.y,n.z*mx)); vec3 m=env(reflect(-V,nw),2.76)*uMetal*1.15+uMetal*.50+uMetal*pow(max(dot(nw,normalize(Lp+V)),0.),70.)*uLampK*1.8;',
    '  if(FK>0.) m+=foil(Lp,V,normalize(uR*vec3(0.,1.,0.)),normalize(uR*vec3(1.,0.,0.)),1700.,3.)*uLampK*FK*.16; col=mix(col,m,Bm.y);',
    '  if(Ax.a>.003){ inkA=Ax.a; inkC=Ax.rgb/Ax.a*clamp(1.+.40*(n.y*.6-n.x*.4),.82,1.05); } }',

    ' vec2 ed=abs(p)-vec2(HW,HH)+.15; float inE=.15-length(max(ed,0.))-min(max(ed.x,ed.y),0.), fr=smoothstep(.052+px,.052-px,inE);',
    ' if(fr>0.){ float t=inE/.052; vec3 n=normalize(vec3(sign(p.x)*step(ed.y,ed.x)*(.5-t)*.7,sign(p.y)*step(ed.x,ed.y)*(.5-t)*.7,mx)), nw=normalize(uR*n), rr=reflect(-V,nw); vec3 f0=uMetal*(MAT==0?.75:1.);',
    '  vec3 fc=env(rr,MAT==0?4.5:2.4)*f0*1.15+f0*.16+f0*pow(max(dot(rr,Lp),0.),50.)*uLampK*1.2+foil(Lp,V,Tl,Bl,2100.,9.)*uLampK*FK*.30; col=mix(col,fc*(smoothstep(.052,.044,inE)*.75+.25),fr); }',
    ' float kf=1.-cW; kf*=kf*kf*kf*kf; col+=env(rW,.2)*(.035+.965*kf)*.85;',
    ' oC=vec4(mix(film(col),clamp(inkC,0.,1.),inkA),1.);',
    '}'
  ].join('\n'); };

  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
  var par = gl.getExtension('KHR_parallel_shader_compile'), progs = {};
  function begin(mat) { if (progs[mat]) return progs[mat]; var p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, VS), b = sh(gl.FRAGMENT_SHADER, FS(mat)); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return (progs[mat] = { p: p, f: b, U: null }); }
  function ready(mat) { var g = begin(mat); return g.U ? true : par ? gl.getProgramParameter(g.p, par.COMPLETION_STATUS_KHR) : true; }
  function program(mat) { var g = begin(mat); if (g.U) return g; if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error('shader ' + mat + ': ' + (gl.getShaderInfoLog(g.f) || gl.getProgramInfoLog(g.p)));
    g.U = {}; ['uR', 'uT', 'uView', 'uEye', 'uLamp', 'uLampK', 'uV', 'uM', 'uSeed', 'uTex', 'uBg0', 'uBg1', 'uBg2', 'uMetal', 'uAccent', 'uInk', 'uTexA', 'uTexB', 'uEnv', 'uFoil'].forEach(function (k) { g.U[k] = gl.getUniformLocation(g.p, k); }); return g; }

  var norm = function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }, sstep = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  var clampTex = function () { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  var envTex = (function () {
    var LT = [[[-0.52, 0.60, 0.60], 0.40, 0.26, 0.05, [3.2, 3.09, 2.91]], [[0.78, 0.20, 0.59], 0.11, 0.70, 0.04, [1.76, 1.88, 2.0]], [[0.12, -0.80, 0.58], 0.75, 0.15, 0.06, [0.9, 0.81, 0.72]]].map(function (l) { var c = norm(l[0]), u = norm([c[2], 0, -c[0]]); return { c: c, u: u, w: [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]], s: [l[1], l[2]], b: l[3], k: l[4] }; });
    var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (var lv = 0, n = 256; n >= 1; lv++, n >>= 1) { var d = new Float32Array(n * n * 4), soft = 0.018 * Math.pow(1.86, Math.min(lv, 5.5));
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var a = (x + 0.5) / n * 2 - 1, b = (y + 0.5) / n * 2 - 1, m2 = a * a + b * b, i = (y * n + x) * 4; if (m2 > 0.999) { var q = Math.sqrt(0.999 / m2); a *= q; b *= q; m2 = 0.999; }
        var f = 2 * Math.sqrt(1 - m2), D = [a * f, b * f, 1 - 2 * m2], g = sstep(-0.75, 0.75, D[1] - 0.35 * D[0]), z = 1 - 0.45 * sstep(0.55, 0.95, D[2]), c = [(0.05 + 0.41 * g) * z, (0.04 + 0.41 * g) * z, (0.04 + 0.42 * g) * z];
        LT.forEach(function (l) { var k = dot(D, l.c); if (k <= 0.02) return; var bb = l.b + soft, e = sstep(l.s[0] + bb, l.s[0] - bb * 0.6, Math.abs(dot(D, l.u)) / k) * sstep(l.s[1] + bb, l.s[1] - bb * 0.6, Math.abs(dot(D, l.w)) / k); for (var j = 0; j < 3; j++) c[j] += l.k[j] * e; });
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 1; }
      gl.texImage2D(gl.TEXTURE_2D, lv, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, d); }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); clampTex(); return t;
  })();
  var foilTex = (function () {
    var bump = function (x, y) { return Math.max(0, Math.min(1, 1 - x * x - y)); }, A = [[3.54585104, 0.69549072, 0.02312639, 3.90307140, 0.11748627, 0.84897130], [2.93225262, 0.49228336, 0.15225084, 3.21182957, 0.86755042, 0.88445281], [2.41593945, 0.27699880, 0.52607955, 3.96587128, 0.66077860, 0.73949448]];
    var spec = function (w, c) { if (w < 395 || w > 705) return 0; var x = Math.max(0, Math.min(1, (w - 400) / 300)), k = A[c]; return bump(k[0] * (x - k[1]), k[2]) + bump(k[3] * (x - k[4]), k[5]); };
    var n = 1024, d = new Float32Array(n * 4); for (var i = 0; i < n; i++) { var u = (i + 0.5) / n * 6000; for (var c = 0; c < 3; c++) { var s = 0; for (var m = 1; m <= 5; m++) s += spec(u / m, c) / (0.6 + 0.4 * m); d[i * 4 + c] = s; } d[i * 4 + 3] = 1; }
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, 1, 0, gl.RGBA, gl.FLOAT, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); clampTex(); return t;
  })();

  var mesh = (function () {
    var per = [], K = 14, v = [], z = T / 2, h = z - CH, s = Math.SQRT1_2;
    [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(function (c) { for (var i = 0; i <= K; i++) { var t = (c[2] + 90 * i / K) * Math.PI / 180, nx = Math.cos(t), ny = Math.sin(t); per.push([c[0] * (W / 2 - RC) + nx * RC, c[1] * (H / 2 - RC) + ny * RC, nx, ny]); } });
    var put = function (x, y, zz, nx, ny, nz, f) { v.push(x, y, zz, nx, ny, nz, f); };
    per.forEach(function (a, i) { var b = per[(i + 1) % per.length], ax = a[0] - a[2] * CH, ay = a[1] - a[3] * CH, bx = b[0] - b[2] * CH, by = b[1] - b[3] * CH;
      put(0, 0, z, 0, 0, 1, 0); put(ax, ay, z, 0, 0, 1, 0); put(bx, by, z, 0, 0, 1, 0);
      put(0, 0, -z, 0, 0, -1, 1); put(bx, by, -z, 0, 0, -1, 1); put(ax, ay, -z, 0, 0, -1, 1);
      [1, -1].forEach(function (d) { var A = [ax, ay, d * z, a[2] * s, a[3] * s, d * s, 2], B = [a[0], a[1], d * h, a[2] * s, a[3] * s, d * s, 2], C = [b[0], b[1], d * h, b[2] * s, b[3] * s, d * s, 2], D = [bx, by, d * z, b[2] * s, b[3] * s, d * s, 2]; (d > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]).forEach(function (q) { put.apply(null, q); }); });
      put(a[0], a[1], h, a[2], a[3], 0, 3); put(a[0], a[1], -h, a[2], a[3], 0, 3); put(b[0], b[1], -h, b[2], b[3], 0, 3); put(a[0], a[1], h, a[2], a[3], 0, 3); put(b[0], b[1], -h, b[2], b[3], 0, 3); put(b[0], b[1], h, b[2], b[3], 0, 3); });
    var va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(function (q) { gl.enableVertexAttribArray(q[0]); gl.vertexAttribPointer(q[0], q[1], gl.FLOAT, false, 28, q[2]); });
    return { va: va, n: v.length / 7 };
  })();

  var FF = (opts.font || "'Barlow Condensed'") + ", 'Arial Narrow', sans-serif";
  var sgn = function (v) { return v == null ? '\u2013' : (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(1); }, one = function (v) { return v == null ? '\u2013' : (Math.round(v * 10) / 10).toFixed(1); }, up = function (s) { return s.toLocaleUpperCase('en'); };
  function layers(S) { var mk = function () { var c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); var x = c.getContext('2d'); x.setTransform(S, 0, 0, S, W / 2 * S, H / 2 * S); x.textBaseline = 'alphabetic'; return x; }; return { a: mk(), g: mk(), S: S }; }
  function width(x, s, size, wt, track) { x.font = wt + ' ' + size + 'px ' + FF; if (!track) return x.measureText(s).width; var c = Array.from(s); return c.reduce(function (p, k) { return p + x.measureText(k).width; }, 0) + track * size * (c.length - 1); }
  function txt(x, s, px, py, size, wt, align, track) { var w = width(x, s, size, wt, track), x0 = align === 'center' ? px - w / 2 : align === 'right' ? px - w : px; x.textAlign = 'left'; if (!track) x.fillText(s, x0, -py); else Array.from(s).forEach(function (c) { x.fillText(c, x0, -py); x0 += x.measureText(c).width + track * size; }); return w; }
  function fit(x, s, max, wid, wt, track) { var w = width(x, s, max, wt, track); return w > wid ? max * wid / w : max; }
  function ringText(x, s, ang, rad, size, wt, track) {
    x.font = wt + ' ' + size + 'px ' + FF; x.textAlign = 'center'; var cs = Array.from(s), ws = cs.map(function (c) { return x.measureText(c).width + track * size; }), tot = ws.reduce(function (p, c) { return p + c; }, 0) - track * size, low = Math.cos(ang) < -0.12, rb = low ? rad + size * 0.70 : rad, t = -tot / 2;
    cs.forEach(function (c, i) { var m = (t + (ws[i] - track * size) / 2) / rb, th = low ? ang - m : ang + m; t += ws[i]; x.save(); x.translate(Math.sin(th) * rb, -(CY + Math.cos(th) * rb)); x.rotate(low ? th + Math.PI : th); x.fillText(c, 0, 0); x.restore(); });
  }
  function crest(x, tier, cx, cy, s) {
    x.save(); x.translate(cx, -cy); x.scale(s, s); x.lineWidth = 0.17; x.lineJoin = x.lineCap = 'round'; x.beginPath(); var P = function (l) { l.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); };
    if (tier === 'crown') { P([[-0.92, 0.55], [-1, -0.42], [-0.46, 0.04], [0, -0.72], [0.46, 0.04], [1, -0.42], [0.92, 0.55]]); x.closePath(); x.fill(); x.fillRect(-0.92, 0.70, 1.84, 0.17); }
    else if (tier === 'diamond' || tier === 'purple') { P([[-0.95, -0.18], [-0.52, -0.72], [0.52, -0.72], [0.95, -0.18], [0, 0.90]]); x.closePath(); if (tier === 'purple') { x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 0.10; } else x.stroke(); x.beginPath(); P([[-0.95, -0.18], [0.95, -0.18]]); P([[-0.40, -0.18], [0, 0.90], [0.40, -0.18], [0, -0.72], [-0.40, -0.18]]); x.stroke(); }
    else if (tier === 'platinum') { for (var i = 0; i < 6; i++) { var t = Math.PI / 6 + i * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](0.86 * Math.cos(t), 0.86 * Math.sin(t)); } x.closePath(); x.stroke(); x.beginPath(); x.arc(0, 0, 0.34, 0, 7); x.fill(); }
    else { x.arc(0, 0, 0.80, 0, 7); x.stroke(); var k = tier === 'gold' ? 3 : tier === 'silver' ? 2 : 1; for (var j = 0; j < k; j++) x.fillRect((j - (k - 1) / 2) * 0.36 - 0.09, -0.36, 0.18, 0.72); }
    x.restore();
  }
  function styleText(c) { return c.s.map(function (s) { return !s || s === 'No standout pattern' ? '' : s.replace(' (no strong type)', '').split(' / ')[0]; }).filter(Boolean); }
  function splitName(n) { var p = n.split(' '); if (p.length === 1) return ['', n]; var suf = /^(Jr\.?|Sr\.?|II|III|IV)$/.test(p[p.length - 1]) ? ' ' + p.pop() : ''; return [p.slice(0, -1).join(' '), p[p.length - 1] + suf]; }

  function paintFront(c, S) {
    var t = TIER[c.tier], L = layers(S), a = L.a, g = L.g; g.fillStyle = g.strokeStyle = '#fff'; if (c.bare) return L;
    var js = sgn(c.j), sz = fit(g, js, 0.335, R0 * 1.66, 800); txt(g, js, 0, CY - sz * 0.285, sz, 800, 'center'); a.fillStyle = t.muted; txt(a, 'JPM', 0, CY - 0.235, 0.088, 700, 'center', 0.10);
    SK.forEach(function (s, i) { var v = c.v[i], hi = v != null && v >= 90; a.fillStyle = hi ? t.accent : t.muted; ringText(a, s, i * 2 * Math.PI / N, R1 + (c.tier === 'crown' ? 0.101 : 0.088), hi ? 0.094 : 0.087, hi ? 800 : 700, 0.05); });
    a.fillStyle = t.ink; txt(a, c.t, -1.095, 1.475, 0.215, 800, 'left', 0.01); a.fillStyle = t.muted; txt(a, { C: 'CENTER', F: 'FORWARD', G: 'GUARD' }[c.p] || c.p || '', -1.092, 1.362, 0.088, 700, 'left', 0.06);
    crest(g, c.tier, 1.0, 1.545, 0.092); a.fillStyle = t.ink; t.name.split(' ').forEach(function (w, i) { txt(a, w, 1.095, 1.362 - i * 0.092, 0.088, 700, 'right', 0.06); });
    [['DEFENCE', c.d, -1.095, 'left', t.muted], ['OFFENCE', c.o, 1.095, 'right', t.accent]].forEach(function (h) { a.fillStyle = h[4]; txt(a, h[0], h[2], -0.615, 0.082, 700, h[3], 0.08); a.fillStyle = t.ink; txt(a, sgn(h[1]), h[2], -0.530, 0.185, 800, h[3]); });
    var nm = splitName(c.n), last = up(nm[1]), ns = fit(a, last, 0.46, 2.19, 800), base = -1.245; a.fillStyle = t.ink; txt(a, last, -1.10, base, ns, 800, 'left'); if (nm[0]) txt(a, up(nm[0]), -1.092, base + ns * 0.70 + (/[\u0300-\u036f]/.test(last.normalize('NFD')) ? 0.075 + ns * 0.13 : 0.075), 0.135, 700, 'left', 0.05);
    var st = styleText(c).map(up).join('  /  '); a.fillStyle = t.accent; txt(a, st, -1.092, -1.415, fit(a, st, 0.102, 2.18, 700, 0.05), 700, 'left', 0.05);
    a.fillStyle = t.muted; txt(a, c.ed || '', -1.092, -1.607, 0.088, 700, 'left', 0.05); txt(a, 'hoopIndex', 1.095, -1.607, 0.092, 700, 'right', 0.01);
    return L;
  }
  function paintBack(c, S) {
    var t = TIER[c.tier], L = layers(S), a = L.a, g = L.g, x0 = -1.06, x1 = 1.06, y = 1.205, bx = -0.30, bw = 0.98, bh = 0.046; g.fillStyle = '#fff';
    a.fillStyle = t.ink; txt(a, up(c.n), x0, 1.405, fit(a, up(c.n), 0.21, 1.62, 800), 800, 'left'); a.fillStyle = t.muted; txt(a, c.y || '', x1, 1.405, 0.115, 700, 'right', 0.03);
    var head = function (lab, v, col) { a.fillStyle = col; txt(a, lab, x0, y, 0.092, 700, 'left', 0.08); txt(a, sgn(v), x1, y, 0.125, 800, 'right'); y -= 0.048; a.globalAlpha = 0.55; a.fillRect(x0, -y - 0.003, x1 - x0, 0.006); a.globalAlpha = 1; y -= 0.128; };
    var line = function (i) { var v = c.v[i], l = c.l ? c.l[i] : null, hi = v != null && v >= 90, my = -y - 0.040;
      a.fillStyle = t.ink; txt(a, SK[i], x0, y, 0.115, 700, 'left', 0.03); a.fillStyle = t.muted; a.globalAlpha = 0.20; a.fillRect(bx, my - bh / 2, bw, bh); a.globalAlpha = 1;
      if (v != null) { a.fillStyle = i < NO ? t.accent : t.ink; a.fillRect(bx, my - bh / 2, Math.max(0.012, bw * v / 100), bh); }
      if (l != null) { var lx = bx + bw * l / 100; a.fillStyle = t.bg[2]; a.fillRect(lx - 0.015, my - 0.052, 0.030, 0.104); a.fillStyle = t.ink; a.fillRect(lx - 0.006, my - 0.052, 0.012, 0.104); }
      if (hi) { var sx = bx + bw * v / 100, dot = function (x, rr) { x.beginPath(); x.arc(sx, my, rr, 0, 7); x.fill(); }; a.fillStyle = t.bg[2]; dot(a, 0.050); dot(g, 0.041); a.globalCompositeOperation = 'destination-out'; dot(a, 0.040); a.globalCompositeOperation = 'source-over'; a.fillStyle = '#FFFFFF'; dot(a, 0.024); }
      a.fillStyle = hi ? t.accent : t.ink; txt(a, v == null ? '\u2013' : String(v), x1, y, 0.130, 800, 'right'); y -= 0.1465; };
    head('OFFENCE', c.o, t.accent); for (var i = 0; i < NO; i++) line(i); y -= 0.050; head('DEFENCE', c.d, t.muted); for (i = NO; i < N; i++) line(i);
    y = -1.315; [[c.pts, 'POINTS'], [c.reb, 'REBOUNDS'], [c.ast, 'ASSISTS']].forEach(function (z, k) { var x = x0 + k * 0.79; a.fillStyle = t.ink; txt(a, one(z[0]), x, y, 0.235, 800, 'left'); a.fillStyle = t.muted; txt(a, z[1], x, y - 0.110, 0.085, 700, 'left', 0.05); });
    a.fillStyle = t.muted; txt(a, 'Numbers are league percentiles.' + (c.l ? ' The notch is last season.' : ''), x0, -1.607, 0.082, 700, 'left', 0.015);
    return L;
  }

  var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  function upload(cv, unit) { var tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); clampTex();
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return tx; }
  function pack(L) {
    var A = L.a.canvas, G = L.g.canvas, w = A.width, h = A.height, o = document.createElement('canvas'), x; o.width = w; o.height = h; x = o.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
    var tint = function (src, col, blur) { var q = document.createElement('canvas'); q.width = w; q.height = h; var z = q.getContext('2d'); if (blur && z.filter === undefined) { z.globalCompositeOperation = 'lighter'; z.globalAlpha = 1 / 17; for (var i = 0; i < 17; i++) { var an = i * 2.39996, rr = blur * 1.75 * Math.sqrt(i / 16); z.drawImage(src, Math.cos(an) * rr, Math.sin(an) * rr); } z.globalAlpha = 1; } else { if (blur) z.filter = 'blur(' + blur + 'px)'; z.drawImage(src, 0, 0); if (blur) z.filter = 'none'; } z.globalCompositeOperation = 'source-in'; z.fillStyle = col; z.fillRect(0, 0, w, h); x.drawImage(q, 0, 0); };
    tint(G, '#f00', L.S * 0.0058); tint(A, '#a00', L.S * 0.0058); tint(G, '#0f0', 0); return o; }

  var self = { canvas: canvas, gl: gl, TIER: TIER, SKILLS: SK, warm: function (tier) { return ready(TIER[tier].mat); } };
  var slopes = function (v) { return v.map(function (_, i) { var p = v[(i + 12) % 13], q = v[(i + 1) % 13], d0 = v[i] - p, d1 = q - v[i]; if (d0 * d1 <= 0) return 0; var s = (d0 + d1) / 2; return Math.sign(s) * Math.min(Math.abs(s), 3 * Math.min(Math.abs(d0), Math.abs(d1))); }); };
  self.make = function (c, S) {
    S = S || 420; var f = paintFront(c, S), b = paintBack(c, S), v = c.v.map(function (x) { return Math.max(0.045, (x == null ? 0 : x) / 100); });
    var tex = [upload(f.a.canvas, 0), upload(pack(f), 1), upload(b.a.canvas, 0), upload(pack(b), 1)]; begin(TIER[c.tier].mat);
    return { c: c, t: TIER[c.tier], S: S, v: new Float32Array(v), m: new Float32Array(slopes(v)), tex: tex, seed: ((parseInt(String(c.k).slice(-4), 10) || 7) % 97) / 97 };
  };
  self.free = function (k) { k.tex.forEach(function (x) { gl.deleteTexture(x); }); };
  self.clear = function () { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  self.draw = function (k, o) {
    var cx = Math.cos(o.rx || 0), sx = Math.sin(o.rx || 0), cy = Math.cos(o.ry || 0), sy = Math.sin(o.ry || 0), cz = Math.cos(o.rz || 0), sz = Math.sin(o.rz || 0), w = canvas.width, h = canvas.height, t = k.t, g = program(t.mat), U = g.U;
    gl.viewport(0, 0, w, h); gl.useProgram(g.p); gl.bindVertexArray(mesh.va); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.uniformMatrix3fv(U.uR, false, [cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz, -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz, sy, -sx * cy, cx * cy]);
    gl.uniform3f(U.uT, 0, 0, o.z || 0); gl.uniform4f(U.uView, 2 * o.ppi / w, 2 * o.ppi / h, 2 * o.x / w - 1, 1 - 2 * o.y / h); gl.uniform1f(U.uEye, EYE);
    var lp = o.lamp || [-1.0, 1.8, 3.0]; gl.uniform3f(U.uLamp, lp[0], lp[1], lp[2]); gl.uniform1f(U.uLampK, o.lampK == null ? 1 : o.lampK); gl.uniform1fv(U.uV, k.v); gl.uniform1fv(U.uM, k.m); gl.uniform1f(U.uSeed, k.seed); gl.uniform1f(U.uTex, k.S);
    [['uBg0', t.bg[0]], ['uBg1', t.bg[1]], ['uBg2', t.bg[2]], ['uMetal', t.border], ['uAccent', t.accent], ['uInk', t.ink]].forEach(function (z) { gl.uniform3fv(U[z[0]], lin(z[1])); });
    var bk = cx * cy < 0 ? 2 : 0; [k.tex[bk], k.tex[bk + 1], envTex, foilTex].forEach(function (x, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(U[['uTexA', 'uTexB', 'uEnv', 'uFoil'][i]], i); });
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  };
  return self;
}
