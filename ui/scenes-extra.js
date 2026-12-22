// Third set of visuals; same rules as scenes.js: whole cycles per loop, ss()/sq() instead of smoothstep/pow.
const ROCK = `
// Rough stone: brightness 0..1, lit from direction l.
float rock(vec2 p,vec2 l){
  float a=.5,s=0.;vec2 q=p*1.3+uSeed*1.7,m=l*.05;
  for(int i=0;i<6;i++){s+=a*(abs(vn2(q)*2.-1.)-abs(vn2(q+m*exp2(float(i)*.6))*2.-1.));q=mat2(1.6,1.2,-1.2,1.6)*q+4.1;a*=.6;}
  return clamp(.36+s*2.1,0.,1.);
}
`;
const HILLS = FLOW + `
vec3 blueSky(vec2 p){
  vec2 q=p*vec2(.70,1.05)+4.,c=clouds(q,vec2(1.1,.06),6);
  float d=c.x-.10,l=clamp(.72+c.y*.9-ss(.1,1.2,d)*.30,0.,1.);
  return mix(mix(mix(c2,vec3(1),.42),mix(c2,c2*c2,.5),ss(-.7,.9,p.y)),mix(mix(c2,vec3(1),.5)*.78,vec3(1.04),l),ss(-.06,.24,d));
}
// Rolling meadow from far to near. Gusts run over the grass and cloud shadows follow them.
vec3 meadow(vec2 u,vec3 col,float flowers){
  vec3 air=mix(c2,vec3(1),.45);
  for(float j=0.;j<5.;j++){
    float x=u.x*(1.25-j*.13)+j*2.7+uSeed*1.9,h=.2-j*.27+.13*sin(x*1.15+j)+.07*sin(x*2.1+j*2.3);
    float d=h-u.y;if(d<-.03)continue;
    float sl=.15*cos(x*1.15+j)+.147*cos(x*2.1+j*2.3),k=120.-j*13.;
    vec2 g=vec2(x*1.1+d*.5,d*2.4+j*3.);
    float w=gust(g,vec2(2.6,-.25),3),fine=gust(g*vec2(2.6,2.)+5.,vec2(6.2,-.5),2),shade=ss(-.30,.25,gust(vec2(x*.42+j*.35,d*.7+j*.3),vec2(1.1,0.),2)+.08);
    float lean=(1.6*w+.5*fine)*(.6+.2*j)+2.*vn2(vec2(x*1.5,u.y*3.));
    // Blades at the edge of a hill stand out against the one behind it.
    float rim=(vn2(vec2(u.x*k*2.2+lean*.6,j))-.35)*(.0022+.0022*j)*ss(1.1,.25,PX*k);d+=rim;if(d<-PX)continue;
    float bl=vn2(vec2(u.x*k+lean,u.y*k*.26+j*9.))+.8*vn2(vec2(u.x*k*2.3-lean,u.y*k*.55))-.9,fd=ss(1.1,.25,PX*k);
    float li=.40+.40*exp(-max(d,0.)*3.2)-sl*.95+.05*(vn2(vec2(x*5.,d*16.))-.5)+.34*w+.13*fine;
    vec3 c=mix(c1*.55,c3,clamp(li,0.,1.))*(.92+bl*fd*(.18+.06*j))*mix(.52,1.06,shade);
    c+=c3*.10*ss(.25,.7,w+.35*fine)*shade;
    float K=26.-j*3.6;vec2 q=vec2(u.x-.010*w,u.y*1.7)*K+j*5.,i=floor(q);vec3 r=h3(vec3(i,20.+j)),s=h3(vec3(i,30.+j));
    float z=.10+.07*s.x,f=ss(z+PX*K,z-PX*K,length(q-i-.25-.5*r.xy-vec2(.10*w,0.)))*step(1.-.22*flowers*vn2(vec2(x*3.,j+u.y*4.))*1.6,r.z)*ss(.0,.05,d);
    c=mix(c,mix(vec3(1.,.97,.9),vec3(1.,.78,.25),step(.72,s.y))*(.45+.65*li)*mix(.6,1.,shade),f*.9);
    col=mix(col,mix(c,air,.34*exp(-j*.75)),ss(-PX,PX,d));
  }
  return col;
}
`;
// The dove from the front with spread wings, built from single feathers. Red = brightness, alpha = shape.
function paintDove() {
  const [c, x] = newCanvas(2048, 2048), T = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
  const gray = v => `rgb(${[0, 0, 0].map(() => Math.round(v * 255))})`;
  const feather = (px, py, angle, length, width, light = 1) => {
    x.save(); x.translate(px, py); x.rotate(angle * T);
    const g = x.createLinearGradient(0, -width, 0, width);
    g.addColorStop(0, gray(light)); g.addColorStop(.5, gray(light * .9)); g.addColorStop(1, gray(light * .5));
    x.fillStyle = g; x.beginPath(); x.moveTo(0, -width * .3);
    x.bezierCurveTo(length * .35, -width * 1.05, length * .97, -width * 1.05, length, width * .1);
    x.bezierCurveTo(length * .97, width * .85, length * .4, width, 0, width * .3); x.fill(); x.restore();
  };
  x.clearRect(0, 0, 2048, 2048); x.translate(1024, 1080); x.scale(8.6, 8.6);
  for (let i = 0; i < 4; i++) for (const s of i ? [-1, 1] : [1]) feather(0, 30, 90 + s * (30 - i * 9.5), 47 + i * 2.4, 6, .86 + i * .045);
  for (const side of [-1, 1]) {
    x.save(); x.scale(side, 1);
    // Long feathers from the wing tip to the body, then two shorter rows on top.
    for (const [rows, scale, width, light] of [[17, 1, 7, .92], [13, .58, 6, .97], [10, .32, 5.4, 1]])
      for (let i = 0; i < rows; i++) {
        const t = i / (rows - 1), hand = Math.max(0, 1 - t / .45), arm = Math.min(1, Math.max(0, (t - .3) / .7));
        const px = mix(mix(50, 60, hand), 9, arm), py = mix(mix(-50, -56, hand), -14, arm);
        feather(px, py, mix(-58, 80, t ** .82), (mix(60, 40, Math.min(1, t * 1.7)) - 8 * arm) * scale, width, light);
      }
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(2, -26); x.bezierCurveTo(18, -32, 36, -54, 60, -62);
    x.bezierCurveTo(66, -62, 65, -54, 59, -51); x.bezierCurveTo(42, -42, 28, -14, 8, -2); x.fill(); x.restore();
  }
  const body = x.createLinearGradient(-14, 0, 15, 8); body.addColorStop(0, '#fff'); body.addColorStop(.6, gray(.95)); body.addColorStop(1, gray(.74));
  x.fillStyle = body; x.beginPath(); x.moveTo(-9, -45);
  x.bezierCurveTo(-9, -57, 7, -58, 8.5, -46); x.bezierCurveTo(9, -36, 15, -28, 15, -10); x.bezierCurveTo(15, 12, 8, 28, 0, 40);
  x.bezierCurveTo(-8, 28, -15, 12, -15, -10); x.bezierCurveTo(-15, -28, -8, -34, -9, -45); x.fill();
  x.fillStyle = gray(.7); x.beginPath(); x.moveTo(-8.2, -50); x.quadraticCurveTo(-13, -49, -15.5, -45.5); x.quadraticCurveTo(-12, -45.5, -8.6, -45); x.fill();
  x.fillStyle = gray(.3); x.beginPath(); x.arc(-3.6, -49.5, 1.15, 0, 7); x.fill();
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

  { id: 'strokes', v: 2, name: 'Paint Strokes', tag: 'Color', colors: ['#0a2338', '#1f6699', '#74bfe0', '#f2fafd'], glow: .05,
    params: [['Stroke size', .4, 2.5, 1], ['Direction', 0, 180, 35], ['Movement', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float S=.17*uA,aa=PX/S;vec2 p=u*rot(radians(-uB))/S,sd=vec2(-.10,-.16)*rot(radians(-uB));vec3 col=c0;
      for(float l=0.;l<5.;l++){
        float sh=0.,m=0.;vec3 k=vec3(0);
        for(float a=-1.;a<2.;a++){
          float y=p.y+l*.41+l*31.,j=floor(y)+a;vec3 R=h3(vec3(j,l,70));float P=3.4+2.2*R.x,x=(p.x+R.y*40.+uC*1.1*wav(.5,R.z))/P,i=floor(x);
          for(float o=-1.;o<2.;o++){
            vec3 r=h3(vec3(i+o,j,71.+l)),s=h3(vec3(i+o,j,81.+l));if(r.z<.3)continue;
            vec2 d=vec2((x-i-o-.5)*P,y-j-.5);float th=.3+.12*s.x,L=P*(.24+.13*r.x)-th;
            float e=length(vec2(max(abs(d.x)-L,0.),d.y))-th;vec2 q=d-sd*1.6;
            sh=max(sh,ss(.42,-.2,length(vec2(max(abs(q.x)-L,0.),q.y))-th));
            float g=ss(aa,-aa,e);if(g>0.){float t=.16+.8*r.y+.16*d.x/(L+th);k=pal(clamp(t,0.,1.))*(.93+.13*d.y/th);m=g;}
          }
        }
        col=mix(col*(1.-.55*sh),k,m);
      }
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

  { id: 'patterns', v: 2, name: 'Pattern Grid', tag: 'Shapes', colors: ['#050506', '#7a3f8c', '#e0703c', '#e8ecff'], glow: .25,
    params: [['Columns', 2, 10, 5], ['Rows', 1, 6, 3], ['Gap', 0, .4, .12]],
    frag: FLOW + `vec3 scene(vec2 u){
      // A wall of small screens, each with a moving picture of its own.
      vec2 N=vec2(uA,uB),cell=2.*vec2(EX,EY)/N,g=(u+vec2(EX,EY))/cell,i=floor(g);float side=min(cell.x,cell.y)*(1.-uC);
      vec2 p=(g-i-.5)*cell/side*2.;float asp=1.;vec3 r=h3(vec3(i,19)),q=h3(vec3(i,20));float px=PX/side*2.;
      if(max(abs(p.x),abs(p.y))>1.)return c0*.4;
      float k=floor(r.x*8.),v=0.,d=length(p);vec3 a=mix(c1,c2,q.x),b=c3;
      if(k<1.)v=ss(.12+px*3.,.10-px*3.,abs(fract(p.y*7.-uP*cyc(2.))-.5)-.16);
      else if(k<2.){float x=d*5.-uP*cyc(3.);v=ss(px*5.,-px*5.,abs(fract(x)-.5)-.20);}
      else if(k<3.){float x=p.x*(5.-1.6*p.y*p.y*wav(1.,r.y));v=ss(px*6.,-px*6.,abs(fract(x)-.5)-.10);}
      else if(k<4.)return mix(a,b,ss(-1.1,1.4,p.y+.5*wav(1.,r.z)))*(.50+.2*wav(1.,q.y));
      else if(k<5.){float y=floor(p.y*22.)/22.,s=gust(vec2(y*4.,r.y*9.),vec2(0.,1.2),2)*1.4;v=ss(px*3.,-px*3.,abs(p.x-s*.75)-.05-.35*abs(s)*step(.5,fract(p.y*11.)));}
      else if(k<6.){vec2 h=p*3.5,j=floor(h);float o=.5+.5*wav(1.+floor(h3(vec3(j,21)).x*3.),h3(vec3(j,22)).y);v=ss(px*4.,-px*4.,length(fract(h)-.5)-.12-.26*o);}
      else if(k<7.){float w=sin(p.x*4.+TAU*uP*cyc(2.))*.45*sin(p.x*1.7+1.);v=0.;for(float t=-3.;t<4.;t++)v+=ss(px*2.5,0.,abs(p.y-w-t*.11)-.012)*(1.-abs(t)*.14);}
      else return mix(c0,a,.35+.35*ss(1.3,0.,d)*(.7+.3*wav(1.,r.y)));
      float l=.70+.30*wav(2.,q.z);return mix(c0+a*.10,mix(a,b,q.y),v)*l*(1.-.18*ss(.6,1.4,d));}` },
  { id: 'rainbow', v: 2, name: 'Rainbow Edge', tag: 'Color', colors: ['#020203', '#5a3ae8', '#ff9a5c', '#ffffff'], glow: .35, vignette: 0,
    params: [['Border size', .03, .8, .1], ['Waves', 0, 2, .5], ['Rainbow', 0, 1, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.3),rd=.14,d=box(u,vec2(EX,EY)-uA-rd)-rd+uB*.075*gn(vec3(u*.95,uP*n),n);
      float t=atan(u.y*EX/EY,u.x)/TAU+uP*cyc(.4)+.05*gn(vec3(u*.9+4.,uP*n),n);
      vec3 k=.5+.5*cos(TAU*(t+vec3(0.,.36,.68)));k=mix(k*k,vec3(1),.10);k=mix(mix(c1,c2,.5+.5*sin(TAU*t)),k,uC);
      float in_=ss(-PX,PX,d),w=max(.0045,PX);
      vec3 col=c0+k*(1.-in_)*(.55*exp(d*11.)+.16*exp(d*4.5))*ss(.0,.7,length(u));
      col=mix(col,k*(.30+.75*exp(-max(d,0.)*4.5)),in_);
      return col+mix(k,c3,.65)*1.3*exp(-sq(d/w));}` },
  { id: 'hills', v: 2, name: 'Rolling Hills', tag: 'Nature', colors: ['#050a02', '#2f5218', '#4f9ae0', '#b9cf52'], glow: .1,
    params: [['Flowers', 0, 1, .5], ['Look up/down', -.6, .5, -.15]],
    frag: HILLS + `vec3 scene(vec2 u){wind(.6);return meadow(vec2(u.x,u.y+uB),blueSky(u),uA);}` },
  { id: 'skywindow', v: 2, name: 'Heaven and Earth', tag: 'Nature', colors: ['#050a02', '#2f5218', '#3a8be0', '#b9cf52'], glow: .15,
    params: [['Window size', .3, 1.1, .72], ['Tilt', -45, 45, 10], ['Flowers', 0, 1, .4]],
    frag: HILLS + `vec3 scene(vec2 u){
      vec2 p=(u-vec2(0,.02*wav(1.,0.)))*rot(radians(uB)),b=vec2(1.3,.68)*uA/.72,q=u-vec2(.02,-.07);q=(q-vec2(0,.02*wav(1.,0.)))*rot(radians(uB));
      float a=length(p/b),d=a*(a-1.)/max(length(p/b/b),1e-3),A=length(q/b),sh=A*(A-1.)/max(length(q/b/b),1e-3);
      wind(.6);vec3 g=meadow(vec2(u.x,u.y-1.3),c1,uC)*(1.-.6*ss(.22,-.05,sh));
      vec3 s=blueSky(p*1.15)*(1.-.28*ss(-.16,0.,d));
      return mix(g,s,ss(PX,-PX,d))+vec3(1)*.75*ss(.006+PX,.006-PX,abs(d));}` },
  { id: 'foil', v: 2, name: 'Dark Crystal', tag: 'Color', colors: ['#02050c', '#0d2a5c', '#4a86d8', '#eef5ff'], glow: .3,
    params: [['Crystal size', .4, 2.5, 1], ['Shine', .2, 2, 1], ['Movement', 0, 2, 1]],
    frag: `vec2 st(vec2 g){vec3 r=h3(vec3(g,31)),q=h3(vec3(g,32));return g+.12+.76*r.xy+uC*.06*vec2(wav(1.,q.x),wav(1.,q.y));}
      vec3 scene(vec2 u){
        // Cells with straight edges; every cell is cut into facets that lean towards its borders.
        float n=cells(1.2),S=1.9/uA;vec2 p=u*S+3.7,i=floor(p),mg=vec2(0),mr=vec2(0);float md=9.;
        for(float y=-1.;y<2.;y++)for(float x=-1.;x<2.;x++){vec2 g=i+vec2(x,y),r=st(g)-p;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
        float a=9.,b=9.;vec2 e=vec2(0),id=vec2(0);
        for(float y=-2.;y<3.;y++)for(float x=-2.;x<3.;x++){if(x==0.&&y==0.)continue;vec2 g=mg+vec2(x,y),r=st(g)-p,k=normalize(r-mr);float d=dot(.5*(mr+r),k);
          if(d<a){b=a;a=d;e=k;id=g;}else b=min(b,d);}
        vec3 h=h3(vec3(mg*7.+id,35)),c=h3(vec3(mg,36));float A=TAU*(uP*cyc(.5)+.12*u.x),in_=1.-a/(length(mr)+a);
        vec3 N=normalize(vec3(e*(.55+.35*h.x)+(c.xy-.5)*.7,1.)),L=normalize(vec3(-.5+.35*cos(A),.75,.55+.2*sin(A)));
        float d=max(dot(N,L),0.),sw=.5+.5*gn(vec3(u*.8,uP*n),n),s=ss(.86,1.,d)*ss(.25,.75,sw),w=PX*S;
        float ed=ss(w*1.6,0.,a)*.7+ss(w*1.4,0.,(b-a)*.6)*.12;
        vec3 col=c0+c1*(.10+.85*d*d)*(.55+.75*sw)*(.7+.5*in_);
        col+=uB*(c2*.55*s*(.55+.6*in_)+c3*.75*s*s*ss(.55,1.,h.y)*in_);
        return col+uB*ed*mix(c2,c3,.4)*(.08+.55*d*sw);}` },
  { id: 'water', v: 2, name: 'Living Water', tag: 'Nature', colors: ['#040a1e', '#1d4a80', '#7fb2d6', '#fff6ea'], glow: .4,
    params: [['Wave size', .4, 2.5, 1], ['Shine', .2, 2, 1], ['Roughness', 0, 1, .5]],
    frag: FLOW + `float hw(vec2 p){return sea(p,.6,2.4,1.9,int(9.+13.*uC),.62);}
      vec3 scene(vec2 u){
        // Seen from above: the bottom bends through the waves, sun nets move on it, crests glitter.
        float e=.008;vec2 p=u*vec2(1.25,1.55)/uA;p+=.18*vec2(n2(p*.8,3.),n2(p*.8,5.));float h=hw(p);vec2 g=vec2(hw(p+vec2(e,0))-h,hw(p+vec2(0,e))-h)/e;
        vec3 N=normalize(vec3(-g*.62,1.));vec2 b=p-g*.30;
        float bed=.5+.75*f2(b*1.1+3.,4.,5),net=0.;
        for(float i=0.;i<2.;i++){float c=sea(b*(1.7+i*.9)+i*5.+.25*vec2(h),2.+i*2.,3.1,2.4,10,.55);net+=pow(clamp(1.-abs(c-.37)*4.2,0.,1.),7.)*(.75-.25*i);}
        float up=.5+.5*dot(N,normalize(vec3(-.45,.75,.5))),F=pow(1.-N.z,1.3);
        vec3 col=mix(c0,c1,clamp(bed*.9+.25*h,0.,1.))+c2*net*.42*(.4+bed);
        col=mix(col,mix(c1,c2,up),clamp(F*2.6+.10,0.,.85));
        float s=pow(max(dot(N,normalize(vec3(-.30,.42,.86))),0.),150.),t=pow(max(dot(N,normalize(vec3(.38,.30,.87))),0.),260.);
        return col*(.72+.55*up)+c3*(s*1.5+t*2.2+.10*pow(up,6.))*uB;}` },
  { id: 'falls', v: 2, name: 'Rushing Water', tag: 'Nature', colors: ['#02090c', '#155260', '#86c9d2', '#ffffff'], glow: .25,
    params: [['Water width', .3, 1.6, 1], ['Mist', 0, 2, 1], ['Streaks', .4, 2.5, 1]],
    frag: FLOW + `// Noise that repeats after m rows, so falling water can run through it.
      float ny(vec2 x,int m,float k){vec2 i=floor(x),f=x-i,u=f*f*(3.-2.*f);int y=int(i.y);float a=float((y%m+m)%m),b=float(((y+1)%m+m)%m);
        return mix(mix(h3(vec3(i.x,a,k)).x,h3(vec3(i.x+1.,a,k)).x,u.x),mix(h3(vec3(i.x,b,k)).x,h3(vec3(i.x+1.,b,k)).x,u.x),u.y)*2.-1.;}
      vec3 scene(vec2 u){
        wind(.7);float T=sqrt(max(1.32-u.y,.02)),run=uP*cyc(1.1); // falling water gets faster on its way down
        float W=.62*uA*EX*(1.+.10*(1.-u.y)),side=.10*f2(vec2(u.y*1.6,3.),5.,3),x=u.x+side*.5;
        float v=0.,a=.5,k=4.2*uC,s=0.;
        for(int i=0;i<6;i++){float q=1.+float(i)*.5;int m=int(16.*q);v+=a*ny(vec2(x*k*(1.-.10*T)+float(i)*13.7+.25*n2(vec2(x*3.,T*2.),9.),T*q*2.-run*float(m)),m,float(i));s+=a;k*=1.85;a*=.74;}
        v=v/s;float strand=.5+.5*n2(vec2(x*2.6*uC,1.5),12.),edge=ss(W+.22,W-.30,abs(x)+.10*v+.10*(strand-.5));
        float b=clamp(.50+.85*v+.42*(strand-.5),0.,1.)*edge;
        vec3 rock=c0+c1*.10*(.5+.5*f2(u*vec2(2.2,1.3)+4.,8.,6))*ss(1.6,.2,abs(u.x));
        vec3 col=mix(rock,pal(clamp(.08+.80*b,0.,1.))*(.30+.62*b),edge*ss(.02,.35,b+.12));
        // Spray at the bottom rises and drifts apart.
        float m=.5+.95*gust(vec2(u.x*1.1,u.y*1.4),vec2(.22*sign(u.x)*ss(0.,.5,abs(u.x)),.75),5),low=exp(-max(u.y+EY*.98,0.)*2.3);
        float mist=clamp(m*low*1.35*ss(W+1.1,W*.3,abs(u.x))+.10*m*edge,0.,1.)*uB;
        return mix(col,mix(c2,c3,.45)*.92,min(mist*.85,.92));}`,
    count: 260, part: `void part(float id,vec2 c){
        // Drops that jump out of the spray and fall back.
        vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);float l=fract(r.y+uP*cyc(3.+4.*q.x)),x=(r.x*2.-1.)*.62*uA*EX,h=.12+.42*q.y*q.y;
        vec2 p=vec2(x+(s.x-.5)*.5*l,-EY*.98+h*4.*l*(1.-l));col=c3*.55*uB*ss(0.,.12,l)*ss(1.,.7,l);shp=vec3(0,.7,0);quad(p,vec2(1,0),vec2(mix(.0022,.0065,s.y*s.y)),c);}` },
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

  { id: 'split', v: 2, name: 'The Rocks Split', tag: 'Cross', colors: ['#050302', '#4a3018', '#d9a566', '#fff6e6'], glow: .6,
    params: [['Opening', .02, .5, .12], ['Crack shape', 0, 2, 1], ['Light on stone', 0, 2, 1]],
    frag: `float rg(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){float g=gn(vec3(p,3.),9.);s+=a*(i<2?abs(g)*1.4:g*.8);p=mat2(1.7,1.1,-1.1,1.7)*p+4.1;a*=.52;}return s;}
      vec3 scene(vec2 u){
        // Stones are cells; left and right ones are pushed apart, the light stands behind them.
        float n=cells(1.4),br=1.+.05*wav(1.,0.)+.05*wav(2.,.3);vec2 p=u*vec2(1.25,1.);
        p+=uB*(.10*vec2(vn2(p*2.3)-.5,vn2(p*2.3+7.)-.5)+.05*vec2(vn2(p*7.)-.5,vn2(p*7.+3.)-.5)+.018*vec2(vn2(p*24.)-.5,vn2(p*24.+5.)-.5));
        p.x-=p.x/sqrt(p.x*p.x+.12)*uA*.2;
        vec2 i=floor(p),f=p-i,mg,mr;float md=9.;
        for(float y=-1.;y<2.;y++)for(float x=-1.;x<2.;x++){vec2 g=vec2(x,y),r=g+.22+.56*h3(vec3(i+g,31)).xy-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
        float dM=9.,dm=9.,S=step(0.,i.x+mg.x);vec2 bd=vec2(0);
        for(float y=-2.;y<3.;y++)for(float x=-2.;x<3.;x++){vec2 g=mg+vec2(x,y);if(x==0.&&y==0.)continue;
          vec2 r=g+.22+.56*h3(vec3(i+g,31)).xy-f,e=normalize(r-mr);float d=dot(.5*(mr+r),e);
          if(step(0.,i.x+g.x)!=S)dM=min(dM,d);else if(d<dm){dm=d;bd=e;}}
        vec3 h=h3(vec3(i+mg,33));float ax=abs(u.x),fall=exp(-ax*1.5),wM=uA*(.55+.35*vn2(vec2(u.y*1.7,3.))),gap=dM-wM,g2=dm-.012-.03*fall*h.y;
        float e=.012;vec2 q=u*vec2(1.5,1.9)+h.xy*30.;float b=rg(q);vec2 gr=vec2(rg(q+vec2(e,0))-b,rg(q+vec2(0,e))-b)/e;
        vec3 N=normalize(vec3((h.xy-.5)*1.5-gr*.40+bd*1.3*exp(-max(g2,0.)*16.),1.)),L=normalize(vec3(-u.x*1.3-sign(u.x)*.25,.12-u.y*.15,.42));
        float dif=max(dot(N,L),0.);
        vec3 col=c0+uC*br*(mix(c1,c2,dif)*dif*dif*(1.5*fall+.04)*(.75+.5*b)+c2*(1.1*exp(-max(gap,0.)*11.)+.25*exp(-max(gap,0.)*3.5))*(.35+dif));
        col=mix(col,c0*.4+c2*fall*fall*fall*2.4*br*uC,ss(.012,-.006,g2));
        return mix(col,c3*1.7*br,ss(.008,-.012,gap))+c2*.10*uC*br*exp(-ax*2.2);}` },
  { id: 'sparkcross', name: 'Cross of Sparks', tag: 'Cross', colors: ['#020101', '#2a1204', '#e8923a', '#fff0c8'], glow: .6, count: 1500,
    params: [['Cross size', .4, 1, .74], ['Thickness', .06, .3, .15], ['Drift', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){float n=cells(1.5),d=max(crossSd(u,uA,uB),0.);return c0+c1*(.6+gn(vec3(u*1.2,uP*n),n))*exp(-d*2.6);}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);float w=uB*uA,arm=.62*uA,sp=step(.78,s.z),l=fract(q.y+uP*cyc(.4+.9*q.z));
      vec2 p=q.x<.62?vec2((r.x*2.-1.)*w,(r.y*2.-1.)*uA):vec2((r.x*2.-1.)*arm,.38*uA+(r.y*2.-1.)*w);
      float e=sin(l*3.14159);p+=uC*(.02*vec2(wav(1.,s.x),wav(1.,s.y))+sp*l*l*vec2(.3*(s.x-.5)+.05*sin(l*7.+s.y*6.),.5));
      col=mix(c2,c3,s.y*s.y)*mix(.25,1.5,pow(s.x,3.))*(.6+.4*wav(3.,s.y))*mix(1.,e*1.3,max(sp,.55));
      shp=vec3(3,0,0);quad(p,vec2(1,0),vec2(mix(.006,.022,pow(q.z,5.))),c);}` },

  { id: 'crown', v: 2, name: 'Crown of Light', tag: 'Cross', colors: ['#040201', '#3a2004', '#e8a83a', '#fff4d0'], glow: .5,
    params: [['Size', .4, 1.4, .95], ['Line width', .3, 3, 1], ['Light rays', 0, 2, .8]],
    frag: `float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
      float hside(vec2 p,vec2 a,vec2 b){return (p.y-a.y)*(b.x-a.x)-(p.x-a.x)*(b.y-a.y);}
      vec3 scene(vec2 u){
        // Drawn flat, then bent around a cylinder, so every line meets exactly.
        vec2 p=(u+vec2(0,.02))/uA,o=vec2(abs(p.x),p.y);p.y+=.085*(1.-sq(p.x/.62));p.x=abs(p.x);float n=cells(1.4);
        vec2 A=vec2(0,.5),B=vec2(.165,.1),C=vec2(.33,.42),D=vec2(.46,.06),E=vec2(.64,.36),F=vec2(.5,-.3),H=vec2(.5276,-.18);
        float k=min(min(seg(p,A,B),seg(p,B,C)),min(seg(p,C,D),min(seg(p,D,E),seg(p,E,F))));
        k=min(k,min(seg(p,F,vec2(0,-.3)),seg(p,H,vec2(0,-.18))));
        float g=min(min(length(o-vec2(0,.468)),length(o-vec2(.332,.412))),length(o-vec2(.652,.420)))-.03;
        float top=p.x<B.x?hside(p,A,B):p.x<C.x?hside(p,B,C):p.x<D.x?hside(p,C,D):hside(p,D,E),in_=step(top,0.)*step(-.3,p.y)*step(hside(p,E,F),0.);
        vec2 j=abs(vec2(p.x<.12?p.x:p.x<.33?p.x-.22:p.x-.42,p.y+.24));float gem=(j.x*.9+j.y-.034)*.74;
        k*=uA;float w=max(.0052*uB,PX*.9),li=.82+.18*sin(p.x*2.2+p.y*2.-TAU*uP*cyc(.7)),r=length(u),t=atan(u.x,u.y);
        float ry=ss(.1,1.1,.45+.8*gn(vec3(vec2(sin(t),cos(t))*2.4,uP*n),n)+.3*gn(vec3(vec2(sin(t),cos(t))*7.,uP*n),n));
        vec3 col=c0+c1*(.42*exp(-r*1.5)+uC*ry*.75*exp(-r*1.1)*ss(.1,.8,r));
        col+=in_*mix(c1,c2,.35)*(.10+.32*ss(.5,-.3,p.y));
        float so=max(ss(PX,-PX,g*uA),ss(PX,-PX,gem*uA));
        return col+li*(c3*1.35*max(ss(w+PX,w-PX,k),so)+c2*(.42*exp(-k*30.)+.12*exp(-k*7.)+.3*exp(-max(min(g,gem),0.)*uA*34.)));}` },
  { id: 'dove', v: 2, name: 'The Dove', tag: 'Cross', colors: ['#2b0d2c', '#b8482a', '#efbd96', '#ffffff'], glow: .3,
    tex: () => [paintDove()],
    params: [['Dove size', .3, 1.4, .8], ['Circle size', .2, 1.4, .85], ['Wing movement', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.2),r=length(u),R=uB*(1.+.02*wav(1.,0.)),x=(r-R)/.5;
      vec3 col=mix(c0,c1,ss(-1.35,.0,x));col=mix(col,c2,ss(-.1,1.3,x));col*=1.+.07*gn(vec3(u*.8,uP*n),n);
      vec2 p=(u-vec2(0.,.02+.02*wav(1.,.25)))/uA;float X=abs(p.x);
      p.y-=uC*.085*wav(1.,.5)*X*X;p.x/=1.+uC*.03*wav(1.,.75);
      vec2 q=p*.54+.5;float ld=log2(max(1.,2048.*PX/uA*.54));
      float s=q.x<.005||q.y<.005||q.x>.995||q.y>.995?0.:1.;vec4 t=textureLod(uT,q,ld)*s;
      vec2 v=ss(.5,.2,abs(q.x-.5))*vec2(ss(.5,.2,abs(q.y-.5)));float g=v.x*(textureLod(uT,q,5.5).a+textureLod(uT,q,7.).a)*.5,L=t.r/max(t.a,.01);
      col+=c3*g*.22;col=mix(col,mix(c1*.5+c2*.3,c3*.93,ss(.30,.98,L)),t.a);col=mix(col,c0,t.a*ss(.34,.30,L));
      return col;}` },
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

  { id: 'oil', v: 2, name: 'Flowing Layers', tag: 'Color', colors: ['#061a30', '#0d5276', '#4fb3bd', '#f6efdf'], glow: .05,
    params: [['Swirl', 0, 2, 1], ['Pattern size', .4, 2.5, 1], ['Shadow', 0, 2, 1]],
    frag: `float fl(vec2 p,float n){
        vec2 q=vec2(gn(vec3(p,uP*n),n),gn(vec3(p+5.2,uP*n),n));
        return gn(vec3(p*.85+uA*.9*q+1.7,uP*n),n)+.42*q.x;}
      vec3 scene(vec2 u){
        // Like cut paper: every layer has one color, a clean edge and drops a soft shadow on the next.
        float n=cells(1.1),e=.01,N=12.;vec2 p=u*vec2(.55,.8)*rot(.5)/uB+uSeed*1.3;float f=fl(p,n);vec2 g=vec2(fl(p+vec2(e,0),n)-f,fl(p+vec2(0,e),n)-f)/e;
        float t=(.5+1.15*f)*N,i=floor(t),x=t-i,G=max(length(g)*1.15*N*.68/uB,1.2),up=(1.-x)/G,lo=x/G,aa=PX*1.2;
        float sd=.5+.5*dot(normalize(g+1e-4),normalize(vec2(-.45,.9)));
        vec3 a=pal(clamp((i+.3)/N,0.,1.)),b=pal(clamp((i-.7)/N,0.,1.));
        a*=1.-uC*(.16+.40*sd)*exp(-up*17.)-uC*.16*exp(-up*70.);a*=1.+.10*exp(-lo*30.)*(1.-sd);
        b*=1.-uC*(.16+.40*sd)-uC*.16;
        return mix(b,a,ss(0.,aa,lo+aa*.5));}` },
  { id: 'flowers', v: 2, name: 'Flowers', tag: 'Nature', colors: ['#0a1408', '#3f6b2a', '#e8401f', '#fff3e4'], glow: .22,
    params: [['Flower size', .5, 1.8, 1], ['Blur', 0, 2, .8], ['Wind', 0, 2, 1]],
    frag: FLOW + `// A wide petal along +y, length 1. Returns distance; w = width.
      float petal(vec2 p,float w){float y=clamp(p.y,0.,1.),h=w*sqrt(max(y*(1.-y*y*.96),0.))*1.35;return max(abs(p.x)-h,max(-p.y,p.y-1.))*.8;}
      vec3 scene(vec2 u){
        wind(.6);float y=(u.y+EY)/(2.*EY);
        // Meadow far out of focus.
        vec3 col=mix(c1*.62,c0+c1*.16,ss(.0,1.,y+.14*n2(u*1.3,2.)))+mix(c1,c3,.45)*.42*exp(-length(u-vec2(-.55*EX,.95))*1.25);
        for(float i=0.;i<16.;i++){vec3 r=h3(vec3(i,1,33)),q=h3(vec3(i,2,33));float R=.07+.13*r.z;vec2 o=vec2((r.x*2.-1.)*EX+uC*.03*wav(1.,r.x),mix(-.9,.75,q.x)*EY+.01*wav(1.,q.y));float d=length(u-o);
          col+=mix(c1,q.z>.72?c2:mix(c1,c3,.5),.7)*.13*ss(R,R*.86,d)*(.65+.35*ss(R*.5,R,d));}
        for(float j=0.;j<3.;j++){ // grass, sharper towards the viewer
          float K=9.-j*2.2,b0=.16-.055*j;for(float o=-1.;o<2.;o++){
            float x=u.x*K+j*3.3,i=floor(x)+o;vec3 r=h3(vec3(i,j,41)),q=h3(vec3(i,j,42));float H=(-.55-.16*j+.55*r.y)*EY,t=clamp((u.y+1.05*EY)/(H+1.05*EY),0.,1.),X=i/K-j*3.3/K+r.x/K;
            float dx=u.x-X-t*t*(.22*(r.z-.5)+uC*(.07*wav(1.,-X*.16)+.02*wav(2.,q.x-X*.3))),w=.020*(1.-t*t)*(.6+.8*q.y),bb=.006+b0*.25*uB;
            col=mix(col,mix(c1*.45,mix(c1,c3,.28),t*.8+.2*q.z)*(.45+.25*j),ss(w+bb,w-bb,abs(dx))*step(u.y,H)*ss(1.,.8,t)*min(1.,.03/bb*.4+.35));}}
        float N=27.;
        for(float i=0.;i<N;i++){
          float z=(i+.5)/N;vec3 r=h3(vec3(i,5,3)),q=h3(vec3(i,6,3)),s=h3(vec3(i,7,3));bool daisy=q.y<.45;
          float R=mix(.10,.25,z*z)*(.8+.4*r.z)*uA*(daisy?.85:1.),f=abs(z-.60)*1.9,bl=.004+.085*uB*f*f+PX;
          float X=(fract(i*.618034+r.x*.25)*2.-1.)*EX*1.02;
          // A gust runs over the field from left to right, so neighbours bend one after another.
          float sw=uC*(.075*wav(1.,-X*.16+.1*q.x)+.026*wav(2.,-X*.3+q.x)+.008*wav(6.,q.z)),Y=mix(.42,-.62,pow(z,.8))*EY+.34*(r.y-.5);
          vec2 o=vec2(X+sw*(1.+Y*.4),Y-abs(sw)*.12);
          float t=clamp((u.y+1.12*EY)/(o.y+1.12*EY),0.,1.),sx=mix(X-.10*(q.z-.5),o.x,t*t*(3.-2.*t))+.05*(s.x-.5)*sin(t*3.14),wd=.0055+.0035*z;
          if(u.y<o.y){float m=ss(wd+bl,wd-bl,abs(u.x-sx))*min(1.,wd*2.2/(wd+bl));col=mix(col,mix(c1*.55,mix(c1,c3,.35),ss(wd,-wd,u.x-sx))*(.35+.6*z),m);}
          vec2 p=u-o;if(length(p)>R*1.35+bl*2.)continue;
          p=p*rot(sw*1.6+(s.x-.5)*.6);p.y/=.66+.30*s.y;p/=R;float b=bl/R,dl=.55+.6*z;vec3 base=daisy?c3:mix(c2,c2*vec3(1.05,.55,.5),s.z*.7);
          if(daisy){
            for(float k=0.;k<2.;k++){float n=11.+floor(s.z*4.),an=atan(p.x,p.y)+k*3.1416/n+q.x,c=floor(an/TAU*n+.5)/n*TAU,j=h3(vec3(c*9.,i,8)).x;vec2 v=p*rot(k*3.1416/n+q.x-c);
              float L=.93+.12*j-k*.07,d=petal(v/L,.20)*L,sh=(.60+.42*ss(.15,.9,length(p)))*(.93+.07*sin(v.x*70.))*(.86+.16*j)*(k<.5?.72:1.);
              col=mix(col,base*sh*dl,ss(b,-b,d));}
            float d=length(p),k=vn2(p*34.+i);col=mix(col,mix(vec3(.55,.24,.02),vec3(1.,.70,.10),k*.6+.4*ss(.25,-.15,p.y*-1.+p.x*.4))*dl*(1.-.45*ss(.10,.25,d)),ss(.235+b,.235-b,d));
          }else{
            float n=5.+floor(s.x*1.99);
            for(float k=0.;k<n;k++){float c=(k*2.<n?k*2.:k*2.-n+(mod(n,2.)<.5?1.:0.))/n*TAU+q.x*6.+.05*wav(1.,s.y+k*.1),j=h3(vec3(k,i,9)).x;vec2 v=p*rot(c);
              v.x+=.03*sin(v.y*7.+j*9.);float L=.90+.16*j,d=petal(v/L,.50+.06*j)*L+.012*sin(v.x*26.+j*20.)*ss(.5,1.,v.y),rr=clamp(v.y/L,0.,1.);
              float fold=.80+.20*cos(v.x*5.+j*3.)-.10*abs(sin(v.x*24./(.35+rr)+j*9.))*rr,sh=mix(.38,1.12,ss(.05,.95,rr))*fold*(.80+.28*j);
              vec3 pc=base*sh+c3*.10*ss(.65,1.,rr);
              col=mix(col,col*.55,ss(b+.10,-b,d)*.6);col=mix(col,pc*dl,ss(b,-b,d));}
            float d=length(p),an=atan(p.y,p.x),st=ss(.22,.30,vn2(vec2(an*9.,d*26.+i)));
            col=mix(col,vec3(.035,.02,.03)+vec3(.45,.33,.16)*(1.-st)*ss(.13,.22,d),ss(.27+b,.20-b,d+.03*sin(an*17.)));
            col=mix(col,mix(c1,vec3(.55,.6,.25),.4)*(.4+.5*ss(.1,-.1,p.x-p.y)),ss(.105+b,.105-b,d));
          }}
        return col;}`,
    count: 46, part: `void part(float id,vec2 c){
        // Pollen in the sunlight.
        vec3 r=R(id,1.),q=R(id,2.);float l=fract(r.y+uP*cyc(.3+.5*q.x));vec2 p=vec2(mix(-1.1,1.1,l)*EX,(r.x*2.-1.)*EY+.10*wav(1.,q.y)+.04*wav(2.,q.z));
        col=mix(c3,vec3(1.,.8,.4),.5)*.40*ss(0.,.15,l)*ss(1.,.85,l)*(.6+.4*wav(3.,q.z));shp=vec3(0,.8,0);quad(p,vec2(1,0),vec2(mix(.003,.011,r.z*r.z)),c);}` },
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
