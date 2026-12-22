// Third set of visuals; same rules as scenes.js: whole cycles per loop, ss()/sq() instead of smoothstep/pow.
const ROCK = `
// Rough stone: brightness 0..1, lit from direction l.
float rock(vec2 p,vec2 l){
  float a=.5,s=0.;vec2 q=p*1.3+uSeed*1.7,m=l*.05;
  for(int i=0;i<6;i++){s+=a*(abs(vn2(q)*2.-1.)-abs(vn2(q+m*exp2(float(i)*.6))*2.-1.));q=mat2(1.6,1.2,-1.2,1.6)*q+4.1;a*=.6;}
  return clamp(.36+s*2.1,0.,1.);
}
`;
const HILLS = `
vec3 blueSky(vec2 p,float n){
  float f=.5+fbm(p*vec2(.8,1.2)+4.+.35*vec2(fbm(p+9.,n,3),fbm(p,n,3)),n,6)*1.25;
  return mix(mix(c2,c2*c2*.55,ss(-.6,1.,p.y)),vec3(1.05),ss(.52,.86,f)*(.75+.25*f));
}
// Rolling meadow from far to near; low = height of the nearest hill.
vec3 meadow(vec2 u,vec3 col,float flowers){
  float n=cells(1.4);
  for(float j=0.;j<5.;j++){
    float x=u.x*(1.5-j*.2)+j*7.3+uSeed*2.7,h=.22-j*.27+.24*(vn2(vec2(x*.9,j))-.5)*2.+.05*(vn2(vec2(x*2.6,j+4.))-.5);
    float d=h-u.y;if(d<0.)continue;
    float k=8.+j*7.,sl=vn2(vec2(x*.9+.1,j))-vn2(vec2(x*.9-.1,j));
    float g=.55+.5*vn2(vec2(u.x*k*4.+.35*wav(1.,x*.1),u.y*k*1.2+x))-.2*vn2(vec2(x,u.y*3.)*k*.5);
    float li=(.5+.55*exp(-d*3.4)-sl*.9)*(.72+.65*gn(vec3(u*.9+j,uP*n),n)+.12*j);
    vec3 c=mix(c0,mix(c1,c3,clamp(li*g*.9-.1,0.,1.)),clamp(li*g*1.5,0.,1.));
    vec2 q=u*k*1.7+j*5.,i=floor(q);vec3 r=h3(vec3(i,20.+j)),s=h3(vec3(i,30.+j));
    float f=exp(-sq(length(q-i-.25-.5*r.xy-vec2(.05*wav(2.,r.x),0.))*(4.5+4.*s.x)))*step(1.-.75*flowers,r.z)*ss(.0,.06,d);
    c=mix(c,mix(vec3(.95,.9,.75),mix(vec3(1.,.55,.12),vec3(.9,.18,.22),step(.6,s.z)),step(.4,s.y))*(.35+.8*li),f);
    col=mix(col,mix(c,c1*.8+c3*.12,.3-.06*j),ss(0.,PX*2.,d));
  }
  return col;
}
`;
// A flying dove, drawn as soft curves; uT holds its shape.
function paintDove() {
  const [c, x] = newCanvas(1024, 1024);
  x.translate(512, 512); x.scale(4.3, 4.3); x.fill(new Path2D(
    'M-72 24C-62 18 -56 10 -44 10C-34 10 -28 16 -18 15C-10 8 -2 -10 2 -34C6 -60 20 -84 48 -100C46 -88 50 -82 58 -80C52 -72 54 -64 62 -60C54 -54 54 -46 62 -42C52 -36 50 -30 56 -24C46 -20 42 -14 44 -8C38 -2 34 6 32 14'
    + 'C48 26 72 34 100 32C92 40 84 44 76 46C82 50 88 53 96 54C78 66 48 62 28 52C8 58 -20 56 -38 42C-46 36 -50 30 -58 28C-62 27 -68 26 -72 24Z'));
  // The far wing, separated from the near one by a thin gap.
  x.fill(new Path2D('M-26 8C-44 -4 -62 -30 -58 -76C-50 -70 -44 -70 -38 -74C-38 -66 -32 -62 -26 -64C-26 -56 -20 -52 -14 -52C-10 -30 -12 -8 -20 8Z'));
  return c;
}

SCENES.push(
  { id: 'ink', name: 'Watercolor', tag: 'Color', colors: ['#050302', '#a33a1c', '#e8752e', '#efdcb8'], glow: .1,
    params: [['Paint size', .4, 2.5, 1], ['Dark space', 0, 1, .45], ['Paint edges', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.1);vec2 p=u/uA,w=vec2(fbm(p*.9,n,3),fbm(p*.9+8.,n,3));vec3 col=c0;
      float pap=.9+.2*vn2(u*90.)*vn2(u*41.);
      for(float i=0.;i<5.;i++){
        vec2 q=p*(.75+.1*i)+w*.9+i*5.7;float f=fbm(q,n,5)*1.3+.12*(vn2(q*14.)-.5)+.1-.05*i-uB*(.1+.55*abs(p.y+.25*w.x));
        vec3 r=h3(vec3(i,61,2)),k=mod(i,3.)<.5?c1:mod(i,3.)<1.5?c3:c2;
        float m=ss(0.,.012,f),e=exp(-max(f,0.)*22.);
        k*=(.78+.5*fbm(q*1.8+3.,n,3)+.16)*(1.-.4*e*uC)*pap;col=mix(col,k,m*(.82+.15*r.y));}
      return col;}` },

  { id: 'shimmer', name: 'Shimmer', tag: 'Light', colors: ['#040100', '#6e1208', '#c9782c', '#f2f08a'], glow: .45,
    params: [['Lines', 30, 140, 84], ['Wave height', 0, 1.2, .55], ['Fill', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float k=uA/(2.*EX),j=floor(u.x*k),x=(j+.5)/k,f=(u.x-x)*k,n=cells(1.8),v=0.;vec3 col=c0;
      float ln=exp(-sq(f/max(.17,PX*k*.7)));
      for(float i=0.;i<4.;i++){
        float h=-.62+i*.34+uB*gn(vec3(x*.9+i*3.,i*2.,uP*n),n)+uB*.35*gn(vec3(x*2.6,i*5.,uP*n),n),d=u.y-h;
        v+=(1.-i*.17)*(d>0.?exp(-d*7.):uC*.3*exp(d*1.1)+.7*exp(d*9.));}
      return col+pal(clamp(v*.62-.12*u.y,0.,1.))*ln*(.25+v*.9)+c1*.06*v;}` },

  { id: 'doors', name: 'Glass Doors', tag: 'Shapes', colors: ['#000000', '#3a1503', '#c96a1c', '#ffcf8a'], glow: .55,
    params: [['Spacing', .25, 1, .46], ['Height', .3, 1, .62], ['Glass light', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float X=abs(u.x),mv=fract(uP*cyc(.5)),w=max(.004,PX);vec3 col=c0;
      for(float i=0.;i<12.;i++){
        float a=i+mv-.5,x0=max(a,0.)*uA,x1=x0*1.36+.018;if(x0>EX*1.3)break;
        float in_=ss(0.,.6,a),H=uB*(.78+.3*x0),y0=H,s=.1*a/max(1.,a),y=abs(u.y),hx=H*(1.+.22*(X-x0));
        float dx=min(abs(X-x0),abs(X-x1)),dy=abs(y-hx),e=1e3;
        if(y<hx)e=dx;if(X>x0&&X<x1)e=min(e,dy);
        float b=(.55+.45*wav(1.,-a*.11))*in_;
        col+=b*(c3*1.3*exp(-e*e/(w*w))*.0045/w+c2*.55*exp(-e*26.));
        if(X>x0&&X<x1&&y<hx){float t=(X-x0)/(x1-x0);col+=uC*b*(c1*(.35+.5*t)*(1.-.6*y/hx)+c2*.22*exp(-(hx-y)*7.));}
      }
      return col;}` },

  { id: 'scan', name: 'Scan Blocks', tag: 'Shapes', colors: ['#030303', '#262626', '#bdbdbd', '#ffffff'], glow: .25,
    params: [['Columns', 6, 40, 20], ['Filled', 0, 1, .5], ['Line count', 20, 120, 62]],
    frag: `vec3 scene(vec2 u){
      float n=cells(2.2),k=uA/(2.*EX),i=floor(u.x*k);vec3 r=h3(vec3(i,2,8));
      float y=u.y*3.2+r.x*4.,j=floor(y),v=gn(vec3(i*.43,j*.61,uP*n),n)+.5*gn(vec3(i*1.9,j*2.3,uP*n+.5),n);
      float on=ss(.02,.1,v+(uB-.5)*.8),l=u.y*uA*0.+u.y*uC*.5,f=abs(fract(l)-.5)*2.,aa=PX*uC*.6;
      float sc=mix(.5,ss(.42-aa,.42+aa,f),ss(1.2,.4,aa)),x=abs(fract(u.x*k)-.5)*2.;
      float t=on*(.72+.28*h3(vec3(i,j,4)).x)*ss(1.,1.-PX*k*3.,x);
      return mix(c0+c1*(.25+.45*sc),mix(c2,c3,t),t*(.35+.65*sc));}` },

  { id: 'strokes', name: 'Paint Strokes', tag: 'Color', colors: ['#0d2a42', '#2a6ea0', '#6db7dc', '#eaf6fb'], glow: .05,
    params: [['Stroke size', .4, 2.5, 1], ['Direction', 0, 180, 35], ['Movement', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.2);vec3 col=c0;vec2 p=u/(.34*uA)*rot(radians(-uB));
      for(float l=0.;l<4.;l++){
        vec2 q=p*(.72+l*.14)+l*7.7+uC*.35*vec2(gn(vec3(p*.22+l*3.,uP*n),n),gn(vec3(p*.22-l*5.,uP*n),n)),i=floor(q);
        for(float y=-1.;y<2.;y++)for(float x=-2.;x<3.;x++){
          vec2 o=i+vec2(x,y);vec3 r=h3(vec3(o,70.+l)),s=h3(vec3(o,80.+l));if(s.z<.22)continue;
          vec2 d=rot((r.z-.5)*.8)*(q-o-.5-(r.xy-.5)*.8);float L=.45+.75*s.x,w=.24+.16*s.y;
          float e=length(vec2(max(abs(d.x)-L,0.),d.y))-w*(1.+.1*(vn2(d*5.+o*3.)-.5)),aa=PX/(.34*uA)*2.;
          if(e>aa)continue;
          float hair=.9+.2*vn2(vec2(d.x*2.5+o.x*9.,d.y*34.)),h=ss(-w,w,d.y);
          col=mix(col,pal(clamp(.12+.95*s.x*.6+.35*r.x+.12*wav(1.,s.y),0.,1.))*hair*(.72+.36*h)*(1.+.25*exp(-abs(e)*16.)*h),ss(aa,-aa,e));}}
      return col;}` },

  { id: 'tunnel', name: 'Color Tunnel', tag: 'Shapes', colors: ['#03143c', '#0d3f9c', '#1f8a9a', '#8fe6df'], glow: .15,
    params: [['Steps', 2, 14, 6], ['Center left/right', -1, 1, 0], ['Soft edges', 0, 1, .15]],
    frag: `vec3 scene(vec2 u){
      vec2 q=u-vec2(uB,0);float A=EX/EY;vec2 k=vec2(abs(q.x)/(A*(1.+(q.x<0.?uB:-uB)/A)),abs(q.y));
      float d=max(max(k.x,k.y),.03),x=log(d)*uA*.8-uP*cyc(.5),f=fract(x),sd=ss(-.012,.012,k.x-k.y);
      float aa=PX/d*uA*.8,st=f/max(1.-max(uC,aa),.05);st=f<1.-max(uC,aa)?st:(1.-f)/max(uC,aa);
      float dep=ss(.03,1.,d);vec3 a=mix(c0,c1,.25+.75*st),b=mix(c2*.75,mix(c2,c3,.35),st);
      return mix(b,a,sd)*(.55+.6*dep)+c3*.0+c0*exp(-d*14.);}` },

  { id: 'tape', name: 'Tape Blocks', tag: 'Shapes', colors: ['#030105', '#e2553c', '#6fb2f5', '#f0b8d8'], glow: .25,
    params: [['Rows', 3, 14, 7], ['Block length', .3, 2, 1], ['Lines', 0, 1, .6]],
    frag: `vec3 scene(vec2 u){
      float k=floor(uA+.5)*.5,y=u.y*k,j=floor(y);vec3 col=c0;
      for(float l=0.;l<2.;l++){
        vec3 R=h3(vec3(j,l,12));float sz=.8+.5*R.y,x=u.x*sz+R.x*9.+.25*wav(.6,R.z),i=floor(x);
        for(float o=-1.;o<2.;o++){
          vec3 r=h3(vec3(i+o,j,13.+l)),s=h3(vec3(i+o,j,15.+l));if(r.z<.3)continue;
          vec2 p=vec2((x-i-o-.5-(r.x-.5)*.5)/sz*k,y-j-.5);float th=l<1.&&r.y<.35?.07:.4;
          float L=k*uB*(.12+.24*r.y+.12*(1.+wav(1.,s.x))),e=box(p,vec2(L,th)-.07)-.07,aa=PX*k*1.2;
          vec3 c=s.y<.4?c1:s.y<.75?c2:c3;c=mix(c,mix(c2,c3,s.z),ss(-L,L,p.x)*.45);
          col=mix(col+c*.05*exp(-max(e,0.)*7.),c,ss(aa,-aa,e));}}
      float f=.5+.5*cos(u.y*TAU*46.),a=ss(.5,.2,PX*46.);
      return col*(1.-uC*.45*mix(.5,f,a));}` },

  { id: 'endless', name: 'Endless Light', tag: 'Color', colors: ['#0d4f86', '#1f7f9c', '#4fb3b4', '#f0cfb8'], glow: .1,
    params: [['Start left/right', -1.4, 1.4, -.75], ['Beam width', .2, 2, 1], ['Softness', .2, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.5);vec2 p=vec2(u.x-uA*EX/1.78,u.y+.05*wav(1.,u.x*.12));float r=length(p*vec2(1.,1.8)),a=abs(p.y)/(.16+max(0.,p.x)*.36+.1*max(0.,-p.x))/uB;
      float w=.12*gn(vec3(p*vec2(.6,1.6),uP*n),n)+.06*wav(1.,.2);
      float v=.18+.42*ss(1.7+uC*.3,.55-uC*.2,a+w)-.26*ss(.85,.35-.1*uC,a+w)*ss(-.2,.9,p.x)+.34*ss(.42,.05,a+w*.5);
      v+=.5*exp(-r*1.7)*(1.+.1*wav(1.,0.));v*=mix(1.,.72,ss(0.,2.6,p.x))*mix(.75,1.,ss(-1.6,0.,p.x));
      return pal(clamp(v,0.,1.));}` },

  { id: 'dome', name: 'Light Dome', tag: 'Light', colors: ['#070012', '#4a2ae0', '#e8405e', '#ffb27a'], glow: .35,
    params: [['Columns', 8, 60, 30], ['Curve', 0, 1.2, .5], ['Grid lines', 0, 1, .7]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.8),hz=.12+.1*uB*u.x*u.x*.4,y=u.y-hz,s=y>0.?1.:-1.,a=abs(y)+.05;
      float d=a/(1.+uB*.28*u.x*u.x*s*-1.),x=u.x/(.62+a*.62),X=x*uA*.32,Y=log(d+.04)*4.2;
      float gx=abs(fract(X)-.5)*2.,gy=abs(fract(Y*2.)-.5)*2.,ax=fwidth(X)*2.+.03,ay=fwidth(Y*2.)*2.+.03;
      float g=1.-uC*(1.-ss(1.,1.-.22-ax,gx)*ss(1.,1.-.2-ay,gy));
      float t=gn(vec3(floor(X)*.21,s,uP*n),n)+.7*gn(vec3(floor(X)*.55,floor(Y*2.)*.2+s*4.,uP*n),n);
      vec3 k=mix(mix(c1,c2,ss(-.25,.3,t+.25*s*(d-.35))),c3,ss(.18,.75,t+.2*s));
      float b=s>0.?.45+.75*ss(0.,1.,d):.75*exp(-d*.9);
      return c0+k*g*b*(.75+.55*t)+c3*.25*exp(-abs(y)*26.)*(.7+.3*wav(1.,x*.3));}` },

  { id: 'chroma', name: 'Chroma Check', tag: 'Color', colors: ['#0b0a5c', '#c2283a', '#4fae8a', '#efe29a'], glow: .1,
    params: [['Tile size', .3, 2, 1], ['Color split', 0, 2, 1], ['Softness', .05, 1, .4]],
    frag: `vec3 scene(vec2 u){
      vec2 p=u/(.42*uA)*3.14159+vec2(.5*wav(1.,0.),.35*wav(1.,.25)),o=vec2(0,.75)*uB*(1.+.2*wav(1.,u.x*.1));vec3 v;
      for(int i=0;i<3;i++){vec2 q=p+o*(float(i)-1.);v[i]=ss(-uC,uC,sin(q.x+.12*sin(q.y))*sin(q.y));}
      float m=(v.x+v.y+v.z)/3.;vec3 b=mix(c0,c3,m);
      return max(b+(v.x-m)*c1*1.5+(v.y-m)*c2*.6+(v.z-m)*(c2*.9+c0),0.);}` },

  { id: 'drums', name: 'Glowing Barrels', tag: 'Light', colors: ['#050000', '#6e0d02', '#e23a10', '#ffb36a'], glow: .5,
    params: [['Columns', 2, 8, 4], ['Rows', 1, 4, 2], ['Ribs', 6, 40, 20]],
    frag: `vec3 scene(vec2 u){
      vec2 N=floor(vec2(uA,uB)+.5),g=(u/vec2(EX,EY)*.5+.5)*N,i=floor(g),p=(g-i)*2.-1.;float n=cells(1.6);vec3 r=h3(vec3(i,3));
      float w=abs(p.x),bul=sqrt(max(0.,1.-w*w*.86)),y=p.y/mix(1.,bul,.45),R=y*floor(uC+.5)*.5+.35*w*w*sign(p.y),aa=fwidth(R)*1.5;
      float rib=mix(.45,.25+.75*pow(.5+.5*cos(R*TAU),1.5),ss(.7,.25,aa));
      float l=.62+gn(vec3(i*2.7+p*.45,uP*n),n)*1.1+.2*wav(1.,r.x),e=ss(1.,.72,w)*ss(1.02,.8,abs(p.y));
      float v=clamp(l*bul*rib*e,0.,1.);
      return c0+pal(v)*(.35+v)+c1*.12*e*l;}` },

  { id: 'pixels', name: 'Pixel Lines', tag: 'Color', colors: ['#04060d', '#12508f', '#d9541e', '#f0ddc6'], glow: .08,
    params: [['Rows', 6, 60, 26], ['Steps', 4, 60, 24], ['Black lines', 0, .8, .2]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.6),j=floor((u.y*.5+.5)*uA/1.),J=floor(j*.34);vec3 r=h3(vec3(j,5,1)),R=h3(vec3(J,6,1));
      float k=uB/(2.*EX)*exp2(floor(r.x*2.)-1.),i=floor(u.x*k),x=(i+.5)/k;
      float t=.5+.95*gn(vec3(x*.75+R.x*9.,J*1.7+r.y*.5,uP*n),n)+.35*gn(vec3(x*2.1,j,uP*n),n);
      vec3 c=pal(clamp(floor(t*11.+.5)/11.,.12,1.));float e=abs(fract((u.y*.5+.5)*uA)-.5)*2.;
      return mix(c0,c*(.9+.1*r.z),step(uC,h3(vec3(j,7,1)).x)*ss(1.,1.-PX*uA*1.2,e));}` },

  { id: 'shards', name: 'Falling Shards', tag: 'Particles', colors: ['#050008', '#4a1090', '#ff7a1c', '#ffd84a'], glow: .4,
    params: [['Shards', 8, 60, 34], ['Shard size', .4, 2, 1], ['Cross', 0, 1, .55]],
    frag: `vec3 scene(vec2 u){
      vec3 col=c0;
      for(float i=0.;i<60.;i++){if(i>=uA)break;
        vec3 r=h3(vec3(i,1,40)),q=h3(vec3(i,2,40)),s=h3(vec3(i,3,40));float z=mix(.08,.42,q.y*q.y)*uB;
        float l=fract(r.y+uP*cyc(.35+.7*q.x));vec2 o=vec2((r.x*2.-1.)*EX*1.05,mix(-1.,1.,l)*(EY+z));if(length(u-o)>z*1.3)continue;
        float a=TAU*(r.z+uP*cyc(.4+.5*s.x)*(s.y>.5?1.:-1.)),t=TAU*(q.z+uP*cyc(.5+.6*s.z));mat2 M=rot(a);vec2 fl=vec2(1.,.28+.72*abs(cos(t)));
        vec2 v0=M*(vec2(1.,.1)*fl)*z,v1=M*(vec2(-.45,.55+.35*s.x)*fl)*z,v2=M*(vec2(-.5+.3*s.y,-.75)*fl)*z,p=u-o;
        vec2 e0=v1-v0,e1=v2-v1,e2=v0-v2;float g=sign(e0.x*e2.y-e0.y*e2.x);
        float d0=g*((p-v0).x*e0.y-(p-v0).y*e0.x)/length(e0),d1=g*((p-v1).x*e1.y-(p-v1).y*e1.x)/length(e1),d2=g*((p-v2).x*e2.y-(p-v2).y*e2.x)/length(e2);
        float d=min(min(d0,d1),d2),li=.5+.5*cos(t+p.x/z*1.1+p.y/z*.7);
        vec3 k=mix(c1,mix(c2,c3,ss(.5,1.,li)),ss(.15,.7,li))*(.55+.7*li);k+=c3*.5*exp(-max(d,0.)*60./uB)*li;
        col=mix(col,k,ss(-PX,PX,d));}
      if(uC>.03){vec2 p=u;p.x/=.75+.25*cos(TAU*uP*cyc(.5));float d=crossSd(p,uC,.13);float li=.65+.35*sin(p.y*3.+p.x*4.+TAU*uP*cyc(1.));
        col=mix(col,mix(c2,c3*1.15,li),ss(PX,-PX,d))+c2*.35*exp(-max(d,0.)*9.);}
      return col;}` },

  { id: 'patterns', name: 'Pattern Grid', tag: 'Shapes', colors: ['#030303', '#5a2a50', '#c4552c', '#dfe6e2'], glow: .2,
    params: [['Columns', 2, 10, 5], ['Rows', 1, 7, 3], ['Gap', 0, .5, .14]],
    frag: `vec3 scene(vec2 u){
      vec2 N=floor(vec2(uA,uB)+.5),g=(u/vec2(EX,EY)*.5+.5)*N,i=floor(g),cs=vec2(EX,EY)/N,p=((g-i)*2.-1.)*cs/min(cs.x,cs.y);
      vec3 r=h3(vec3(i,3)),s=h3(vec3(i,4));vec2 b=cs/min(cs.x,cs.y)-uC;float d=box(p,b),aa=PX/min(cs.x,cs.y)*1.5,n=cells(1.5);if(d>aa)return c0;
      float t=floor(r.x*6.),v=0.,w=aa+.06,ph=uP*cyc(.5+.8*r.y);
      if(t<1.)v=ss(w,0.,abs(fract(length(p)*4.5-ph)-.5));
      else if(t<2.)v=ss(w,0.,abs(fract(p.y*5.+.25*sin(p.x*4.+TAU*ph))-.5));
      else if(t<3.)v=ss(w,0.,abs(fract(p.x*4.+.5*gn(vec3(p*1.3+i,uP*n),n))-.5));
      else if(t<4.)v=.25+.55*(.5+.5*sin(TAU*(ph+r.z)));
      else if(t<5.)v=.75*ss(.3,.6,vn2(vec2(floor(p.y*16.)+i.y*9.,3.*sin(TAU*ph)+i.x*9.))-.35*abs(p.x));
      else v=ss(w,0.,abs(fract((p.x+p.y)*3.+ph)-.5));
      vec3 k=s.x<.3?c1:s.x<.55?c2:c3;
      return c0+(k*v+k*.09)*ss(aa,-aa,d)*(.75+.35*wav(1.,s.z));}` },

  { id: 'rainbow', name: 'Rainbow Edge', tag: 'Color', colors: ['#000000', '#5a1ae0', '#f0c020', '#ffffff'], glow: .2, vignette: 0,
    params: [['Border size', .05, .8, .24], ['Torn edge', 0, 2, 1], ['Rainbow', 0, 1, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.5);vec2 e=vec2(EX,EY)-abs(u);float w=uB*(.12*gn(vec3(u*2.2,uP*n),n)+.09*fbm(u*5.,n,4));
      float d=min(e.x,e.y)+w-uA,t=atan(u.y,u.x)/TAU+uP*cyc(.4)+d*1.4+.12*gn(vec3(u*1.6,uP*n),n);
      vec3 k=mix(mix(c1,c2,.5+.5*sin(TAU*t)),(.5+.5*cos(TAU*(t+vec3(0.,.33,.67)))),uC);
      float in_=ss(PX*1.5,-PX*1.5,d);k*=.7+.5*vn2(vec2(d*30.,1.));
      return c0+k*in_*1.05+k*.22*exp(-max(d,0.)*13.)+c3*.55*exp(-sq(d/.006))*in_;}` },

  { id: 'hills', name: 'Rolling Hills', tag: 'Nature', colors: ['#050a02', '#2c4410', '#5b9bd8', '#c9d45a'], glow: .12,
    params: [['Flowers', 0, 1, .5], ['Look up/down', -.6, .5, -.25]],
    frag: HILLS + `vec3 scene(vec2 u){return meadow(vec2(u.x,u.y+uB),blueSky(u,cells(1.4)),uA);}` },

  { id: 'skywindow', name: 'Heaven and Earth', tag: 'Nature', colors: ['#050a02', '#2c4410', '#2f7fd8', '#c9d45a'], glow: .2,
    params: [['Window size', .3, 1.1, .72], ['Tilt', -45, 45, 10], ['Flowers', 0, 1, .4]],
    frag: HILLS + `vec3 scene(vec2 u){
      vec2 p=(u-vec2(0,.02+.02*wav(1.,0.)))*rot(radians(uB));float d=(length(p/(vec2(1.32,.68)*uA/.72))-1.)*.6;
      vec3 g=meadow(vec2(u.x,u.y-.75),c0,uC)*(1.-.45*exp(-max(d,0.)*5.));
      return mix(g,blueSky(vec2(-p.x,p.y)*1.25,cells(1.5))*1.08,ss(PX,-PX,d))+vec3(.9,.97,1.)*.5*exp(-sq(d/.008));}` },

  { id: 'foil', name: 'Dark Foil', tag: 'Color', colors: ['#010204', '#0a1c38', '#3f78c8', '#eaf3ff'], glow: .35,
    params: [['Fold size', .4, 2.5, 1], ['Shine', .2, 2, 1], ['Movement', 0, 2, 1]],
    frag: `float hf(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){float v=vn2(p);s+=a*abs(v*2.-1.);p=mat2(1.2,1.,-1.,1.2)*p+vec2(5.2,1.3);a*=.42;}return s;}
      vec3 scene(vec2 u){
        float n=cells(1.2);vec2 p=u*1.5/uA+uSeed+uC*.16*vec2(gn(vec3(u*.6,uP*n),n),gn(vec3(u*.6+7.,uP*n),n));float e=.012;
        vec2 g=vec2(hf(p+vec2(e,0))-hf(p-vec2(e,0)),hf(p+vec2(0,e))-hf(p-vec2(0,e)))/(2.*e);
        float a=g.x*1.15+g.y*.9+.9*sin(TAU*uP*cyc(.6)+u.x*.8),b=g.y*1.35-g.x*.7+1.7+.8*sin(TAU*uP*cyc(.6)+1.+u.y);
        float s=pow(.5+.5*sin(a*1.5),9.),t=pow(.5+.5*sin(b*1.7),18.);
        return c0+c1*(.1+.45*sq(.5+.5*sin(a*.7+b*.4)))+(c2*s*s*.6+c3*t*t*.9)*uB;}` },

  { id: 'water', name: 'Living Water', tag: 'Nature', colors: ['#02050f', '#1c3a66', '#8fa6c8', '#fff4ec'], glow: .35,
    params: [['Wave size', .4, 2.5, 1], ['Shine', .2, 2, 1], ['Roughness', 0, 1, .5]],
    frag: `float hw(vec2 p,float n){vec2 w=vec2(gn(vec3(p*.7,uP*n),n),gn(vec3(p*.7+5.,uP*n),n));p+=w*.8;
        return gn(vec3(p,uP*n),n)*.6+(1.-sqrt(sq(gn(vec3(p*2.1+w,uP*n),n))+.03)*2.)*.24+uC*(.12*gn(vec3(p*4.6,uP*n),n)+.07*gn(vec3(p*10.,uP*n),n));}
      vec3 scene(vec2 u){
        float n=cells(1.8),e=.015;vec2 p=u*vec2(1.1,1.7)/uA;float h=hw(p,n);
        vec2 g=vec2(hw(p+vec2(e,0),n)-h,hw(p+vec2(0,e),n)-h)/e;vec3 N=normalize(vec3(-g*.9,1.));
        float r=.5+.5*dot(N,normalize(vec3(.4,.7,.35))),s=pow(max(dot(N,normalize(vec3(-.35,.55,.75))),0.),26.),t=pow(max(dot(N,normalize(vec3(.6,.35,.7))),0.),60.);
        return pal(clamp(r*.62-.08+h*.35,0.,1.))*(.6+.5*r)+(c3*s*.55+c3*t*1.1)*uB;}` },

  { id: 'falls', name: 'Rushing Water', tag: 'Nature', colors: ['#010506', '#1c5660', '#8fd0d4', '#ffffff'], glow: .25,
    params: [['Water width', .3, 1.6, 1], ['Mist', 0, 2, 1], ['Streaks', .4, 2.5, 1]],
    frag: `vec3 scene(vec2 u){
      float m=cells(11.),n=cells(1.8);vec2 p=u;p.x+=.05*gn(vec3(u*1.4,uP*n),n);
      float v=0.,a=.5,k=3.*uC;for(int i=0;i<5;i++){v+=a*gn(vec3(p.x*k+float(i)*3.7,float(i),u.y*(.55+.22*float(i))*1.6+uP*m),m);k*=1.95;a*=.72;}
      float w=.55*uA*EX+.18*gn(vec3(u.y*1.3,4.,uP*n),n),e=ss(w+.55,w-.25,abs(u.x)+.35*v);
      float mi=.5+fbm(u*1.1+vec2(0.,2.),n,5),b=clamp(.42+v*1.05,0.,1.)*e;
      b+=uB*.3*mi*e*(.4+.6*ss(.6,-1.,u.y));
      return c0+pal(clamp(b,0.,1.))*(.25+.9*b);}` },

  { id: 'fragrance', name: 'Rising Light', tag: 'Color', colors: ['#5a1c08', '#c2562a', '#e8925c', '#e6f4ff'], glow: .15,
    params: [['Source left/right', -1.4, 1.4, 0], ['Rays', .3, 3, 1], ['Soft blur', 0, 1, .5]],
    frag: `vec3 scene(vec2 u){
      vec2 p=u-vec2(uA,-1.35);float r=length(p),n=cells(1.5),a=atan(p.x,p.y);vec3 v;
      for(int i=0;i<3;i++){float b=a+(float(i)-1.)*.02;v[i]=.5+.9*gn(vec3(b*2.6*uB,r*.35,uP*n),n)+(1.-uC)*.6*gn(vec3(b*9.*uB,r*.2,uP*n),n)+.18*gn(vec3(b*7.*uB+4.,r*.4,uP*n),n);}
      float m=(v.x+v.y+v.z)/3.;vec3 c=mix(c0,mix(c1,c2,ss(.45,1.05,m)),ss(.05,.6,m));
      vec3 k=mix(c,c3,ss(.35,1.,m)*exp(-sq(r*1.25))*1.6);
      return max(k+(v-m)*exp(-r*1.4)*1.4,0.)*mix(1.,.72,ss(1.2,2.8,r));}` },

  { id: 'tomb', name: 'Empty Tomb', tag: 'Cross', colors: ['#040302', '#4a3420', '#d9a868', '#fff6e4'], glow: .7,
    params: [['Opening', .25, .8, .5], ['Stone rolled away', 0, 1.6, .95], ['Light rays', 0, 2, 1]],
    frag: ROCK + `vec3 scene(vec2 u){
      vec2 o=vec2(-.12,.02),p=u-o;float r=length(p),R=uA*(1.+.05*(vn2(vec2(atan(p.y,p.x)*3.,2.))-.5)),d=r-R,n=cells(1.5);
      float br=1.+.08*wav(1.,0.);vec2 l=-p/max(r,.01);
      float k=rock(u*1.2,l),dk=exp(-max(d,0.)*2.6);vec3 col=(c1*.12+mix(c1,c2,dk)*dk*1.5*br)*k*k*2.4;
      float a=atan(p.y,p.x);col+=c2*uC*.4*max(0.,.45+gn(vec3(vec2(cos(a),sin(a))*3.4,uP*n),n))*exp(-max(d,0.)*1.7);
      float fl=-u.y-.55-.05*vn2(vec2(u.x*3.,1.));if(fl>0.){float w=exp(-sq((u.x-o.x)/(.35+fl*1.5)));col=mix(col,(c1*.15+mix(c2,c3,.4)*w*1.1*br)*(.5+.8*rock(vec2(u.x,u.y*3.),vec2(0,1))),ss(0.,.05,fl));}
      col=mix(col,c3*(1.5+.25*exp(-r*3.))*br,ss(PX,-PX*2.,d));
      vec2 q=u-o-vec2(uB,-.02-.03*uB);float D=length(q)-uA*1.1,e=ss(PX*1.5,-PX*1.5,D);
      if(e>0.){float t=clamp(-D/.12,0.,1.);vec2 N=normalize(q)*(1.-t);float s=rock(q*rot(uB*1.6)*1.5+3.,vec2(-1,.1)),li=.1+1.4*max(0.,-N.x)*exp(-max(0.,q.x+uA)*2.)+.07*(1.-N.y);
        col=mix(col,mix(c1,c2,.6)*li*(.35+1.1*s),e);}
      return col;}` },

  { id: 'split', name: 'The Rocks Split', tag: 'Cross', colors: ['#030201', '#4a3018', '#c99a62', '#fff8ec'], glow: .75,
    params: [['Opening', .02, .5, .12], ['Crack shape', 0, 2, 1], ['Light on stone', 0, 2, 1]],
    frag: ROCK + `vec3 scene(vec2 u){
      float x0=uB*(.22*(vn2(vec2(u.y*1.4,3.))-.5)+.2*(vn2(vec2(u.y*4.,5.))-.5)+.07*(vn2(vec2(u.y*13.,7.))-.5)+.025*(vn2(vec2(u.y*40.,9.))-.5)),s=u.x>x0?1.:-1.;
      float w=uA*(.55+.9*vn2(vec2(u.y*2.1,11.+s)))*(1.+.06*wav(1.,0.)),d=abs(u.x-x0)-w,n=cells(1.5);
      float br=(1.+.12*wav(1.,.1))*(.8+.5*gn(vec3(u.y*1.2,2.,uP*n),n)+.2),k=rock(u*1.1+s*4.,vec2(-s,.25));
      float bed=.75+.35*vn2(vec2(u.x*.8+s*3.,u.y*5.+2.*vn2(u*1.5)));
      vec3 col=(c1*.07+uC*(c2*exp(-max(d,0.)*2.1)*.95+c3*exp(-max(d,0.)*13.)*.8)*br)*k*k*2.5*bed;
      return mix(col,c3*1.6*br,ss(PX*1.5,-PX*3.,d))+c2*.13*uC*exp(-max(d,0.)*1.5)*br;}` },

  { id: 'sparkcross', name: 'Cross of Sparks', tag: 'Cross', colors: ['#020101', '#2a1204', '#e8923a', '#fff0c8'], glow: .6, count: 1500,
    params: [['Cross size', .4, 1, .74], ['Thickness', .06, .3, .15], ['Drift', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){float n=cells(1.5),d=max(crossSd(u,uA,uB),0.);return c0+c1*(.6+gn(vec3(u*1.2,uP*n),n))*exp(-d*2.6);}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);float w=uB*uA,arm=.62*uA,sp=step(.78,s.z),l=fract(q.y+uP*cyc(.4+.9*q.z));
      vec2 p=q.x<.62?vec2((r.x*2.-1.)*w,(r.y*2.-1.)*uA):vec2((r.x*2.-1.)*arm,.38*uA+(r.y*2.-1.)*w);
      float e=sin(l*3.14159);p+=uC*(.02*vec2(wav(1.,s.x),wav(1.,s.y))+sp*l*l*vec2(.3*(s.x-.5)+.05*sin(l*7.+s.y*6.),.5));
      col=mix(c2,c3,s.y*s.y)*mix(.25,1.5,pow(s.x,3.))*(.6+.4*wav(3.,s.y))*mix(1.,e*1.3,max(sp,.55));
      shp=vec3(3,0,0);quad(p,vec2(1,0),vec2(mix(.006,.022,pow(q.z,5.))),c);}` },

  { id: 'crown', name: 'Crown of Light', tag: 'Cross', colors: ['#030201', '#3a2004', '#e8a83a', '#fff4d0'], glow: .75,
    params: [['Size', .4, 1.4, .95], ['Line width', .3, 3, 1], ['Light rays', 0, 2, .8]],
    frag: `float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
      vec3 scene(vec2 u){
        vec2 p=(u-vec2(0,.02))/uA;p.x=abs(p.x);float n=cells(1.5);
        vec2 a=vec2(0,.52),b=vec2(.17,.08),c=vec2(.36,.42),d=vec2(.47,.04),e=vec2(.7,.3),f=vec2(.52,-.36);
        float cy=.09*(1.-sq(p.x/.52)),k=min(min(seg(p,a,b),seg(p,b,c)),min(seg(p,c,d),min(seg(p,d,e),seg(p,e,f))));
        if(p.x<.52)k=min(k,min(abs(p.y+.36+cy),abs(p.y+.24+cy*1.05)));
        float g=min(min(length(p-a-vec2(0,.05)),length(p-c-vec2(.01,.05))),length(p-e-vec2(.03,.045)))-.035;
        k=min(k,abs(g))*uA;float w=max(.0055*uB,PX),li=.65+.35*sin(p.x*2.6+p.y*3.-TAU*uP*cyc(1.));
        float r=length(u),t=atan(u.x,u.y),ry=max(0.,.4+gn(vec3(vec2(sin(t),cos(t))*3.6,uP*n),n));
        return c0+c1*(.5*exp(-r*1.3)+uC*ry*exp(-r*1.)*.8)+li*(c3*1.5*exp(-k*k/(w*w))+c2*(.5*exp(-k*24.)+.16*exp(-k*6.)))+c2*ss(PX,-PX,g*uA)*.8*li;}` },

  { id: 'dove', name: 'The Dove', tag: 'Cross', colors: ['#2a0a2e', '#b5451c', '#e8a878', '#ffffff'], glow: .45,
    tex: () => [paintDove()],
    params: [['Dove size', .3, 1.4, .8], ['Circle size', .2, 1.4, .85], ['Wing movement', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.4),r=length(u),R=uB*(1.+.05*wav(1.,0.)),w=gn(vec3(u*1.1,uP*n),n);
      float x=(r-R)/.42+w*.35;vec3 col=mix(c0,c1,ss(-1.,.05,x));col=mix(col,c2,ss(0.,1.15,x));col*=1.+.12*w;
      vec2 p=(u-vec2(.0,.03*wav(1.,.25)))/uA;p*=rot(.12*wav(1.,.1)*uC*.5);
      p.y/=1.+uC*.07*wav(1.,.5)*ss(.0,.5,abs(p.y));p.x+=uC*.03*wav(1.,.7)*p.y;
      vec2 q=p/1.18*.5+.5;float ld=log2(max(1.,1024.*PX/uA/1.18*.5));
      float s=q.x<.01||q.y<.01||q.x>.99||q.y>.99?0.:1.,a=s*textureLod(uT,q,ld).r,g=s*(textureLod(uT,q,4.5).r+textureLod(uT,q,6.).r)*.5;
      float sh=.84+.16*ss(-.5,.6,p.y)+.1*w;
      return mix(col+c3*g*.35,c3*sh,ss(.3,.7,a))+c3*.1*exp(-r*3.);}` },

  { id: 'aura', name: 'Spirit Halo', tag: 'Light', colors: ['#000000', '#1c4fe0', '#ff8a2c', '#ffffff'], glow: .3, vignette: 0,
    params: [['Dark space', .5, 1.25, 1.02], ['Color split', 0, 2, 1], ['Movement', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.5);vec2 q=u*vec2(EY/EX*1.62,.98);vec3 v;
      for(int i=0;i<3;i++){float k=(float(i)-1.)*.075*uB*sign(u.x)*ss(0.,.6,abs(u.x));
        float d=length(q*(1.+k*.5))+uC*(.16*gn(vec3(q*1.2,uP*n),n)+.05*gn(vec3(q*3.,uP*n),n))+k-uA*1.18;v[i]=ss(0.,.5,d);}
      float m=(v.x+v.y+v.z)/3.;vec3 t=mix(c2,c1,ss(-.4,.4,u.x+.3*wav(1.,0.)));
      return c0+v*mix(t,c3,ss(.3,.95,m))*1.1;}` },

  { id: 'square', name: 'Glowing Square', tag: 'Shapes', colors: ['#000000', '#26262c', '#a8a8b4', '#ffffff'], glow: .8,
    params: [['Size', .15, .9, .5], ['Round corners', 0, 1, .06], ['Only outline', 0, 1, 0]],
    frag: `vec3 scene(vec2 u){
      float b=1.+.03*wav(1.,0.),s=uA*b,r=uB*s,d=box(u,vec2(s-r))-r,n=cells(1.4),w=max(.008,PX);
      float in_=mix(ss(PX,-PX,d),exp(-sq(d/w))*1.4,ss(.45,.55,uC)),e=max(uC>.5?abs(d):d,0.);
      float li=.86+.14*wav(1.,.25)+.18*gn(vec3(u*1.3,uP*n),n);
      return c0+c3*in_*1.25*li+li*(c2*(.42*exp(-e*15.)+.2*exp(-e*4.))+c1*.6*exp(-e*1.5));}` },

  { id: 'beam', name: 'Warm Glow', tag: 'Color', colors: ['#000000', '#5a2408', '#e2a060', '#fff0cc'], glow: .2, vignette: 0,
    params: [['Shape (beam to arch)', 0, 1, 0], ['Size', .1, 1.2, .34], ['Softness', .1, 1.5, .6]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.4),w=.07*gn(vec3(u*.8,uP*n),n),b=abs(u.y+.02*wav(1.,.2))-uB,a=length((u+vec2(0,1.05))*vec2(.62,.8))-uB*2.2;
      float d=mix(b,a,ss(0.,1.,uA))+w,v=ss(uC*.55,-uC*.55,d*(1.+.08*wav(1.,0.)));
      return pal(v)*ss(0.,.12,v)*(.95+.12*wav(1.,.4));}` },

  { id: 'xmas', name: 'Christmas Grid', tag: 'Shapes', colors: ['#2a0303', '#c4241c', '#1f5a34', '#f5e6c8'], glow: .03, vignette: .15,
    params: [['Tile size', .4, 2.5, 1], ['Green tiles', 0, 1, .18], ['Turning', 0, 1, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 g=u/(.25*uA),i=floor(g),p=(g-i)*2.-1.;vec3 r=h3(vec3(i,3)),s=h3(vec3(i,4));bool ck=mod(i.x+i.y,2.)<.5;
      vec3 bg=ck?c3:(s.x<uB?c2:c1),fg=ck?(s.x<uB?c2:c1):c3;float t=floor(r.x*6.),aa=PX/(.25*uA)*2.5,d=1.;
      if(t<3.)p*=rot(uC*.35*wav(1.,s.y));
      float R=length(p),a=atan(p.y,p.x);
      if(t<1.){float k=1.0471976,h=mod(a+k*.5,k)-k*.5;vec2 q=R*vec2(cos(h),abs(sin(h)));d=max(q.y-.055,q.x-.74);
        for(int j=0;j<2;j++){vec2 z=q-vec2(.3+.24*float(j),0);z=vec2(z.x*.5+z.y*.866,z.y*.5-z.x*.866);d=min(d,max(abs(z.y)-.05,max(z.x-.24,-z.x)));}}
      else if(t<2.)d=(sqrt(abs(p.x))+sqrt(abs(p.y))-.92)*.4;
      else if(t<3.){d=R-.17;for(float j=0.;j<8.;j++){float b=j*.7853982;d=min(d,length(p-.52*vec2(cos(b),sin(b)))-.11);}}
      else if(t<4.){vec2 q=vec2(p.x,mod(p.y+1.,.66)-.33);d=abs(q.y-(abs(fract(p.x*1.5)-.5)*.7-.17))-.09;d=max(d,abs(p.x)-.86);}
      else if(t<5.){float y=p.y+.62;d=1.;for(float j=0.;j<3.;j++){float yy=y-.18-j*.32,h=.5;d=min(d,max(abs(p.x)-(.56-.12*j)*(1.-yy/h),-yy)*.7);}d=min(d,box(p+vec2(0,.62),vec2(.09,.16)));}
      else{vec2 q=vec2(mod(p.x+1.,.5)-.25,p.y);d=min(length(vec2(q.x,q.y))-.12,abs(abs(p.y)-.55)-.08);d=max(d,abs(p.x)-.9);}
      vec3 c=mix(bg,fg,ss(aa,-aa,d));
      return c*(.93+.1*vn2(u*60.))*(.94+.08*wav(1.,r.z+.1*i.x));}` },

  { id: 'ornaments', name: 'Ornaments', tag: 'Shapes', colors: ['#050201', '#7a1410', '#d9a441', '#fff2d0'], glow: .5, count: 90,
    params: [['Ball size', .5, 1.6, 1], ['Swing', 0, 2, 1], ['Hang height', -.4, .6, 0]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.4);vec3 col=c0+c1*.12*(.6+gn(vec3(u*.9,uP*n),n));
      for(float i=0.;i<7.;i++){
        vec3 r=h3(vec3(i,5,1)),q=h3(vec3(i,6,1));float R=(.13+.1*r.x)*uA,a=uB*.05*wav(1.,r.y),L;vec2 o=vec2((i-3.)/3.*EX*.82+.1*(q.x-.5),1.05);
        L=.45+.95*r.z-uC*.6;vec2 b=o+L*vec2(sin(a),-cos(a)),d=u-b;
        vec2 s=normalize(b-o);float t=dot(u-o,s),st=abs(dot(u-o,vec2(-s.y,s.x)));if(t<L)col+=c2*.55*exp(-sq(st/max(.0025,PX)))*ss(L-R*.9,L-R*1.1,t);
        vec2 k=vec2(dot(d,vec2(-s.y,s.x)),dot(d,-s));float cp=box(k-vec2(0,R*1.07),vec2(R*.2,R*.13));
        col=mix(col,mix(c2,c3,.5+.5*sin(k.x/R*14.))*.8,ss(PX,-PX,cp));
        float D=length(d);if(D<R+PX*2.){vec3 N=vec3(d/R,sqrt(max(0.,1.-D*D/R/R)));vec3 H=normalize(vec3(-.45+.2*sin(a*8.),.55,.7));
          float li=max(dot(N,H),0.),fr=pow(1.-N.z,3.),sp=pow(max(dot(reflect(vec3(0,0,-1),N),H),0.),60.);vec3 kd=q.y<.45?c2:q.y<.8?c1:c3*.8;
          float band=.5+.5*sin(N.y*8.+N.x*2.+TAU*(uP*cyc(.5)+r.x)),g=q.z>.5?.8+.35*ss(.4,.6,band):1.;
          float win=ss(.08,.0,box(N.xy-vec2(-.38,.42),vec2(.11,.15)));
          col=mix(col,kd*(.1+.95*li)*g+kd*fr*.9+c3*(sp*1.2+win*.35)+c2*.25*max(0.,-N.y)*N.z,ss(PX,-PX,D-R));}}
      return col;}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.);vec2 p=(r.xy*2.-1.)*vec2(EX,EY)*1.05+.02*vec2(wav(1.,q.x),wav(1.,q.y));
      col=mix(c2,mix(c1,c3,q.y),q.z)*mix(.02,.16,r.z*r.z)*(.65+.35*wav(1.+3.*q.x,q.y));shp=vec3(0,.12,.35);quad(p,vec2(1,0),vec2(mix(.015,.1,q.x*q.x)),c);}` },

  { id: 'goldframe', name: 'Golden Frame', tag: 'Shapes', colors: ['#000000', '#5a3408', '#d99a34', '#fff0c0'], glow: .35, vignette: 0,
    params: [['Frame width', .06, .4, .17], ['Ornament', 0, 1, .7], ['Moving shine', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 B=vec2(EX,EY)-.05,a=abs(u),e=B-a;float d=min(e.x,e.y),t=d/uA;if(d<0.||t>1.02)return c0+c2*.05*exp(-max(d-uA,0.)*7.)*step(0.,d);
      bool sd=e.x<e.y;float l=sd?u.y:u.x,k=sd?a.y:a.x;
      float pr=.5+.5*sin(t*10.5+.4),h=mix(.35,1.,pr),bd=floor(l*13.);vec2 q=vec2(fract(l*13.)-.5,(t-.5)*uA*13.);
      float bead=ss(.42,.1,length(q)),lf=sin(l*34.+sin(l*17.)*1.5)*sin((t-.22)*9.);
      float dir=sd?-sign(u.x):sign(u.y),sl=cos(t*10.5+.4);
      float li=.42+.33*sl*dir+.28*uB*(bead*1.4-.3)*step(.32,t)*step(t,.68)+.2*uB*lf*step(t,.32);
      li+=.5*uC*exp(-sq((fract(.5+atan(u.y,u.x)/TAU-uP*cyc(.5))-.5)*9.))*(.4+.6*pr)+.12*uC*wav(1.,l*.2);
      float mt=exp(-sq((e.x-e.y)/max(.004,PX*1.5)));li-=.25*mt;
      return pal(clamp(li*h+.1,0.02,1.))*(.6+.6*h)*ss(1.02,1.,t)*ss(0.,PX*2.,d);}` },

  { id: 'veil', name: 'Soft Columns', tag: 'Light', colors: ['#020203', '#23252b', '#8b9099', '#ffffff'], glow: .2,
    params: [['Column size', .3, 3, 1], ['Contrast', .3, 2, 1], ['Lean', -.6, .6, 0]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.6),x=(u.x+u.y*uC)/uA,y=u.y*.16,v=.42+.9*gn(vec3(x*1.5,y,uP*n),n)+.45*gn(vec3(x*3.4+5.,y*1.5,uP*n),n)+.12*gn(vec3(x*8.,y*2.,uP*n),n);
      v=clamp(.45+(v-.45)*uB,0.,1.);return pal(v*v*(1.15-.2*u.y))*(.35+.8*v);}` },

  { id: 'oil', name: 'Oil Paint', tag: 'Color', colors: ['#04120c', '#0f4a3a', '#1c4fa0', '#d9401c'], glow: .05,
    params: [['Swirl', 0, 2, 1], ['Paint size', .4, 2.5, 1], ['Brush lines', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.1);vec2 p=u*.8/uB+uSeed;vec2 q=vec2(fbm(p,n,4),fbm(p+5.2,n,4)),r=vec2(fbm(p+uA*2.6*q+1.7,n,4),fbm(p+uA*2.6*q+8.3,n,4));
      float f=fbm(p+uA*2.4*r,n,6),h=vn2(vec2(f*26.+r.x*9.,q.y*20.+r.y*22.)),t=clamp(.5+f*1.1+r.x*.7,0.,1.);
      vec3 c=mix(c0,c1,ss(.1,.45,t));c=mix(c,c2,ss(.45,.68,t+.4*q.x));c=mix(c,c3,ss(.62,.86,t+.55*r.y));c=mix(c,vec3(.85,.7,.3),.55*ss(.2,.42,r.y-.2*q.y));
      return c*(.72+uC*.42*(h-.35)+.5*max(0.,f+.2))*1.25;}` },

  { id: 'flowers', name: 'Flowers', tag: 'Nature', colors: ['#040608', '#1f5a2c', '#e23a1c', '#fff2ea'], glow: .2,
    params: [['Flower size', .5, 1.8, 1], ['Blur', 0, 2, .8], ['Wind', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.4);vec3 col=c0+c1*.12*ss(.6,-1.,u.y)*(.7+gn(vec3(u,uP*n),n));
      for(float i=0.;i<22.;i++){
        vec3 r=h3(vec3(i,5,3)),q=h3(vec3(i,6,3)),s=h3(vec3(i,7,3));float z=i/22.,R=mix(.09,.24,z*z+.25*r.z)*uA,bl=(.012+.11*uB*sq(abs(z-.62)*1.7))+PX;
        float sw=uC*(.05*wav(1.,q.x)+.02*wav(2.,q.y));vec2 o=vec2((r.x*2.-1.)*EX*.95+sw,mix(.35,-.75,z)+.5*(r.y-.5)),p=u-o;
        float y=clamp((u.y+1.1)/(o.y+1.1),0.,1.),cx=o.x-sw*(1.-y*y)-.16*(q.z-.5)*(1.-y)*(1.-y);
        if(u.y<o.y)col=mix(col,c1*(.35+.6*z),ss(.007+bl,.007-bl*.6,abs(u.x-cx))*.9*ss(.0,.35,1.02-y+.35)*(1.-ss(.02,.12,bl)*.6));
        p.y/=.62+.3*s.x;float a=atan(p.y,p.x)+q.x*6.+.1*wav(1.,s.y),d=length(p),k=5.+floor(s.z*3.),pt=abs(cos(a*k*.5)),e=d-R*(.62+.38*sqrt(pt));
        if(e>bl*2.)continue;
        vec3 c=q.y<.55?c2:q.y<.85?c3:mix(c2,vec3(1.,.72,.2),.75);float sh=(.45+.6*d/R)*(.72+.3*pt)*(.8+.35*vn2(vec2(a*9.,d/R*2.+i)));
        c=mix(c*sh,vec3(.06,.05,.02)+vec3(.85,.6,.15)*vn2(p*90.),ss(R*.24+bl,R*.2-bl,d));
        col=mix(col,c*(.4+.75*z),ss(bl,-bl,e));}
      return col;}` },

  { id: 'colorrain', name: 'Color Rain', tag: 'Particles', colors: ['#020108', '#2a3cff', '#1fd08a', '#ffd9f0'], glow: .5, count: 1300,
    params: [['Drop length', .3, 3, 1], ['Drop width', .4, 3, 1], ['Many colors', 0, 1, .7]],
    frag: `vec3 scene(vec2 u){float n=cells(1.6),v=.5+gn(vec3(u.x*1.8,u.y*.35,uP*n),n);return c0+mix(c1,c2,ss(.2,.8,v))*.045*v*v;}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);float l=fract(r.y+uP*cyc(.5+1.4*q.x)),len=mix(.012,.11,q.y*q.y)*uA,k=s.x;
      vec3 h=k<.4?c1:k<.7?c2:c3;if(uC>.02&&s.y<uC)h=s.y<uC*.5?h.brg:h.gbr;
      float x=floor(r.x*170.)/170.*2.-1.;vec2 p=vec2(x*EX*1.02,mix(1.,-1.,l)*(EY+len));
      col=h*mix(.12,1.7,pow(q.z,3.))*(.6+.4*wav(4.,s.z));shp=vec3(0,.5,0);quad(p,vec2(0,1),vec2(len,mix(.0022,.0055,s.z)*uB),c);}` },

  { id: 'refract', name: 'Light Field', tag: 'Light', colors: ['#010103', '#1c2ad8', '#e2281c', '#dfe6ff'], glow: .4,
    params: [['Dash count', 20, 90, 52], ['Angle', -90, 90, 28], ['Waves', .3, 3, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.9);vec2 g=u*uA*.5;float od=mod(floor(g.y),2.)*.5;g.x+=od;vec2 i=floor(g),o=(i+.5-vec2(od,0.))/(uA*.5);
      vec3 r=h3(vec3(i,8));float a=radians(uB)+1.1*gn(vec3(o*.8*uC,uP*n),n);vec2 p=(rot(a)*(g-i-.5-(r.xy-.5)*.3));vec3 v;
      for(int k=0;k<3;k++){float f=.5+1.25*gn(vec3(o*vec2(.9,1.5)*uC+float(k)*.16+vec2(0,.6*sin(o.x)),uP*n),n)-.35*o.y;f=clamp(f,0.,1.);
        float L=.12+.36*f;v[k]=f*f*exp(-sq(length(vec2(max(abs(p.x)-L*.6,0.),p.y))/max(.085,PX*uA*.4)));}
      return c0+v.r*c2*1.5+v.g*c3*.55+v.b*c1*1.9;}` },
);
