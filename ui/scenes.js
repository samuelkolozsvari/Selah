// Every visual is a function of uP (0..1, position in the loop). All motion uses whole
// numbers of cycles per loop (cyc / cells), so frame uP=1 is identical to uP=0.

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uR; uniform float uP,uK,uSeed,uZoom,uA,uB,uC,uD,uE; uniform vec3 c0,c1,c2,c3;
uniform sampler2D uT,uT2;
#define TAU 6.2831853
#define PX (2./(uR.y*uZoom))
#define EY max(1.,1./uZoom)
#define EX (EY*uR.x/uR.y)
vec3 h3(vec3 p){
  uvec3 v=uvec3(ivec3(floor(p)))+uvec3(0u,0u,uint(uSeed)*7919u);
  v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
  return vec3(v>>8u)/16777216.;
}
// Own versions: GLSL leaves pow(negative) and smoothstep with falling edges undefined.
float sq(float x){return x*x;}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float cyc(float rate){return max(1.,floor(rate*uK+.5));}
float cells(float rate){return max(3.,floor(rate*uK+.5));}
float wav(float rate,float ph){return sin(TAU*(uP*cyc(rate)+ph));}
vec2 orb(float r,float ph){float a=TAU*(uP+ph);return r*vec2(cos(a),sin(a));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 pal(float t){
  // Smooth spline through the four colors, so gradients show no hard bands.
  vec3 k[6]=vec3[6](sqrt(c0),sqrt(c0),sqrt(c1),sqrt(c2),sqrt(c3),sqrt(c3));
  t=clamp(t,0.,1.)*3.;int i=min(int(t),2);float f=t-float(i);
  vec3 a=k[i],b=k[i+1],c=k[i+2],d=k[i+3];
  vec3 v=max(b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a))),0.);return v*v;
}
#define G(a,b,z,c) dot(h3(vec3(i.xy+vec2(a,b),z))*2.-1.,f-vec3(a,b,c))
float gn(vec3 x,float pz){
  vec3 i=floor(x),f=x-i,u=f*f*f*(f*(f*6.-15.)+10.);
  int m=int(pz),z=(int(i.z)%m+m)%m;float z0=float(z),z1=float((z+1)%m); // integers: float mod() can miss the wrap
  return 1.4*mix(
    mix(mix(G(0.,0.,z0,0.),G(1.,0.,z0,0.),u.x),mix(G(0.,1.,z0,0.),G(1.,1.,z0,0.),u.x),u.y),
    mix(mix(G(0.,0.,z1,1.),G(1.,0.,z1,1.),u.x),mix(G(0.,1.,z1,1.),G(1.,1.,z1,1.),u.x),u.y),u.z);
}
float fbm(vec2 p,float n,int o){
  float a=.5,s=0.;
  for(int i=0;i<o;i++){s+=a*gn(vec3(p,uP*n+float(i)*1.37),n);p=mat2(1.6,1.2,-1.2,1.6)*p+19.7;a*=.5;}
  return s;
}
`;

const FRAG_HELPERS = `
out vec4 o;
float vn2(vec2 x){
  vec2 i=floor(x),f=x-i;f=f*f*(3.-2.*f);
  return mix(mix(h3(vec3(i,9)).x,h3(vec3(i+vec2(1,0),9)).x,f.x),mix(h3(vec3(i+vec2(0,1),9)).x,h3(vec3(i+1.,9)).x,f.x),f.y);
}
float stars(vec2 u,float amount){
  float s=0.;
  for(float l=0.;l<3.;l++){
    vec2 g=u*(9.+l*9.),i=floor(g);vec3 r=h3(vec3(i,40.+l)),q=h3(vec3(i,50.+l));
    float d=length(g-i-.2-.6*r.xy)/(9.+l*9.);
    float w=max(PX,.0018*(1.+q.x));
    s+=step(1.-amount,r.z)*exp(-d*d/(w*w))*(.3+1.6*q.y*q.y)*(.65+.35*wav(1.+3.*q.z,q.x))*min(1.,.0025/w);
  }
  return s;
}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float crossSd(vec2 p,float s,float w){
  return min(box(p,vec2(w,1.)*s),box(p-vec2(0,.38)*s,vec2(.62,w)*s));
}
`;

// Natural motion. Things travel instead of changing in place.
const FLOW = `
float n2(vec2 x,float k){
  vec2 i=floor(x),f=x-i,u=f*f*f*(f*(f*6.-15.)+10.);
  float a=dot(h3(vec3(i,k)).xy*2.-1.,f),b=dot(h3(vec3(i+vec2(1,0),k)).xy*2.-1.,f-vec2(1,0));
  float c=dot(h3(vec3(i+vec2(0,1),k)).xy*2.-1.,f-vec2(0,1)),d=dot(h3(vec3(i+1.,k)).xy*2.-1.,f-1.);
  return 1.5*mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float f2(vec2 p,float k,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*n2(p,k);p=mat2(1.6,1.2,-1.2,1.6)*p+19.7;a*=.5;}return s;}
// Wind for a loop: two copies travel on, and each one starts again only while it is invisible.
// tw = way of copy 1, way of copy 2 (-.5 to .5), strength of copy 1; tk = their seeds.
vec3 tw;vec2 tk;
void wind(float rate){
  float c=cyc(rate),a=uP*c;int m=int(c);
  tw=vec3(fract(a)-.5,fract(a+.5)-.5,0.);tw.z=ss(0.,1.,1.-abs(2.*tw.x));
  tk=vec2(float(int(floor(a))%m),float(int(floor(a+.5))%m)+20.);
}
float both(float a,float b){float w=tw.z,v=1.-w;return (a*w+b*v)/sqrt(w*w+v*v);}
float gust(vec2 p,vec2 v,int o){return both(f2(p-v*tw.x,tk.x,o),f2(p-v*tw.y,tk.y,o));}
// Puffy cloud: round lumps on a soft base; t lets the small parts roll while the cloud travels.
float puff(vec2 p,float k,float t,int o){
  float s=n2(p*.62,k)*.95+.30*n2(p*1.3+5.,k),a=.46;p+=.16*vec2(n2(p*1.7+3.,k),n2(p*1.7+8.,k));
  for(int i=0;i<o;i++){s+=a*(abs(n2(p*1.25,k))*1.9-.40);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(7.3,2.9)+t*.5;a*=.50;}
  return s;
}
// Returns thickness and light (from the upper left).
vec2 clouds(vec2 p,vec2 v,int o){
  vec2 a=p-v*tw.x,b=p-v*tw.y,l=vec2(-.10,.17);
  float d=both(puff(a,tk.x,tw.x,o),puff(b,tk.y,tw.y,o)),e=both(puff(a+l,tk.x,tw.x,o-2),puff(b+l,tk.y,tw.y,o-2));
  return vec2(d,d-e);
}
// Water: many waves that run on, long ones faster. Whole turns per loop, so it repeats exactly.
float sea(vec2 p,float dir,float spread,float k,int n,float rate){
  float s=0.,a=1.,W=0.,k0=k;
  for(int i=0;i<n;i++){
    vec3 r=fract((float(i)+1.)*vec3(.6180,.7549,.5698)+uSeed*vec3(.137,.731,.317));float t=dir+spread*(r.x*2.-1.);vec2 d=vec2(cos(t),sin(t));
    float x=dot(d,p)*k+TAU*(r.y-uP*cyc(rate*sqrt(k)*(.85+.3*r.z))),e=exp(sin(x)-1.);
    p-=d*e*cos(x)*a*.32/k0;s+=e*a;W+=a;a*=.81;k*=1.19;
  }
  return s/W;
}
`;

// Noise that repeats after m rows, so light can run along y without a seam.
const RUN = `
float run(vec2 x,int m,float k){
  vec2 i=floor(x),f=x-i,u=f*f*(3.-2.*f);int y=int(i.y);float a=float((y%m+m)%m),b=float(((y+1)%m+m)%m);
  return mix(mix(h3(vec3(i.x,a,k)).x,h3(vec3(i.x+1.,a,k)).x,u.x),mix(h3(vec3(i.x,b,k)).x,h3(vec3(i.x+1.,b,k)).x,u.x),u.y);
}
`;

const PART_VERT = `
out vec2 vq; flat out vec3 vc; flat out vec3 vS;
vec2 pos; vec3 col=vec3(1); vec3 shp=vec3(0,.2,0); vec2 loc;
vec3 R(float id,float k){return h3(vec3(id,k,77.));}
// Places a quad; thinner than a pixel becomes dimmer instead of flickering.
void quad(vec2 p,vec2 d,vec2 s,vec2 c){
  vec2 m=max(s,vec2(PX*1.2)); col*=(s.x/m.x)*(s.y/m.y);
  pos=p+d*c.x*m.x+vec2(-d.y,d.x)*c.y*m.y; loc=c;
}
`;
const PART_MAIN = `
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  part(float(gl_InstanceID),c);
  vq=loc;vc=col;vS=shp;
  gl_Position=vec4(pos*uZoom*vec2(uR.y/uR.x,1.),0,1);
}`;
// shape.x: 0 disc, 1 hexagon, 2 streak (tail x=-1, head x=1), 3 soft point, 4 flame, 5 snowflake
const PART_FRAG = COMMON + `
in vec2 vq; flat in vec3 vc; flat in vec3 vS; out vec4 o;
void main(){
  float a,d=length(vq);
  if(vS.x<1.5){
    if(vS.x>.5){vec2 p=abs(vq);d=max(p.x*.866+p.y*.5,p.y)/.88;}
    float e=max(vS.y,fwidth(d)*1.5);
    a=ss(1.,1.-e,d)*(1.+vS.z*ss(.4,.95,d));
  }else if(vS.x<2.5){
    float x=vq.x*.5+.5;
    x=clamp(x,0.,1.);a=(pow(x,vS.y)+vS.z*ss(.93,.985,x))*ss(1.,.975,x)*exp(-3.5*vq.y*vq.y);
  }else if(vS.x<3.5){
    a=max(0.,exp(-d*d*5.)-.0067);
  }else if(vS.x>4.5){
    float k=1.0471976,g=mod(atan(vq.y,vq.x)+k*.5,k)-k*.5,w=.035+vS.y*.1,e=max(vS.y,fwidth(d)*2.);vec2 p=d*vec2(cos(g),abs(sin(g)));
    float b=max(p.y-w,p.x-.9);
    for(int i=0;i<3;i++){float x=.3+.22*float(i),l=.26-.05*float(i);vec2 q=p-vec2(x,0);q=vec2(q.x*.5+q.y*.866,q.y*.5-q.x*.866);b=min(b,max(abs(q.y)-w*.8,max(q.x-l,-q.x)));}
    a=ss(e*.28,-e*.12,b)*ss(1.,.9,d)*exp(-vS.y*.8);
  }else{
    vec2 p=vec2(vq.x/(.62-.34*vq.y),vq.y*1.05);d=length(p);
    a=ss(1.,1.-vS.y,d)*(.55+.9*ss(1.,0.,d));
  }
  o=vec4(vc*a,1);
}`;

const SNOW = `
void part(float id,vec2 c){
  vec3 r=R(id,1.),q=R(id,2.);
  float l=fract(r.y+uP*cyc(.4+q.x)),s=mix(.0025,.011,pow(q.y,5.));
  vec2 p=vec2((r.x*2.-1.)*EX*1.1+.06*wav(1.,q.z),mix(1.05,-1.05,l)*EY);
  col=c3*mix(.12,.7,q.z)*ss(0.,.1,l);shp=vec3(0,.8,0);quad(p,vec2(1,0),vec2(s),c);
}`;

// Mountain landscape. Camera is static; light, sky and snow move.
const TERRAIN = `
float hgt(vec2 p,int o){
  float a=.5,s=0.;vec2 q=p*1.3+uSeed*3.1;
  for(int i=0;i<o;i++){float n=1.-abs(vn2(q)*2.-1.);s+=a*n*n;q=mat2(1.6,1.2,-1.2,1.6)*q+7.3;a*=.47;}
  vec2 m=(p-vec2(uB,3.1))*vec2(1.,1.25);
  return s*.36-.32+uA*exp(-2.1*sqrt(dot(m,m)+.012))*(.75+.7*s)+.03*p.y;
}
// Returns distance, or -1 for sky.
float hit(vec3 ro,vec3 rd){
  float t=.8,l=.8;
  if(rd.y>.42)return -1.;
  for(int i=0;i<90;i++){
    vec3 p=ro+rd*t;float d=p.y-hgt(p.xz,5);
    if(d<.0012*t){ // halve the last step until the surface is exact, or slopes show steps
      float a=l,b=t;for(int k=0;k<6;k++){float m=(a+b)*.5;vec3 q=ro+rd*m;if(q.y>hgt(q.xz,5))a=m;else b=m;}
      return b;
    }
    l=t;t+=max(.006*t,d*.45);
    if(t>9.)break;
  }
  return -1.;
}
vec3 nrm(vec3 p,float t){
  float e=.0022*t;
  return normalize(vec3(hgt(p.xz-vec2(e,0),8)-hgt(p.xz+vec2(e,0),8),2.*e,hgt(p.xz-vec2(0,e),8)-hgt(p.xz+vec2(0,e),8)));
}
`;

const PALETTES = [
  ['#0a0401', '#5a2606', '#d9822b', '#ffe6b0'], ['#02040f', '#0f2566', '#3f7be0', '#dbe9ff'],
  ['#050505', '#2e2e30', '#8c8c90', '#ffffff'], ['#0c0101', '#5e0a0a', '#d8321f', '#ffd0a0'],
  ['#020a06', '#12402c', '#4c9a68', '#e2f7d4'], ['#080212', '#3d1470', '#9a4fd8', '#f5dcff'],
  ['#01090c', '#0c4552', '#3aa2ab', '#dcfbf5'], ['#0d0509', '#5c2742', '#c9708c', '#ffe3dc'],
  ['#0b0a07', '#54452e', '#b39a6c', '#fff4d8'], ['#04081a', '#123a78', '#e0702c', '#ffe9cf'],
  ['#0a0312', '#7a1f4f', '#4f6fe0', '#ffe0f0'], ['#03100d', '#8c2018', '#3f8f5a', '#fff0d2'],
];

const NAMES = 'ALPHA AND OMEGA, YAHWEH, ELOHIM, PRINCE OF PEACE, REDEEMER, LAMB OF GOD, HEALER, EMMANUEL, KING OF KINGS, MIGHTY GOD, SAVIOR, EL SHADDAI, LION OF JUDAH, GOOD SHEPHERD, JEHOVAH JIREH, LIVING WATER, HOLY ONE, WONDERFUL COUNSELOR, DELIVERER, LIGHT OF THE WORLD';
const ISAIAH = `Who hath believed our report? and to whom is the arm of the LORD revealed? 2 For he shall grow up before him as a tender plant, and as a root out of a dry ground: he hath no form nor comeliness; and when we shall see him, there is no beauty that we should desire him. 3 He is despised and rejected of men; a man of sorrows, and acquainted with grief: and we hid as it were our faces from him; he was despised, and we esteemed him not. 4 Surely he hath borne our griefs, and carried our sorrows: yet we did esteem him stricken, smitten of God, and afflicted. 5 But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed. 6 All we like sheep have gone astray; we have turned every one to his own way; and the LORD hath laid on him the iniquity of us all. 7 He was oppressed, and he was afflicted, yet he opened not his mouth: he is brought as a lamb to the slaughter, and as a sheep before her shearers is dumb, so he openeth not his mouth.`;

// ---- Text painters: return the canvases that become uT and uT2 ----
// Windows does not have the Mac fonts, so each one names a close relative to use instead.
const FONT_LIKE = {
  'Helvetica Neue': 'Arial', 'Avenir Next': 'Segoe UI', 'Futura': 'Century Gothic, Segoe UI', 'Gill Sans': 'Gill Sans MT, Trebuchet MS',
  'Baskerville': 'Baskerville Old Face, Palatino Linotype', 'Didot': 'Bodoni MT, Constantia', 'Snell Roundhand': 'Segoe Script',
};
const fontOf = name => FONT_LIKE[name] ? `${name}, ${FONT_LIKE[name]}, sans-serif` : name;
function newCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff';
  return [c, x];
}
// 8 rows of names, each stretched to tile exactly across the texture.
function paintRows(s) {
  const [c, x] = newCanvas(4096, 512);
  const words = s.words.split(/[,\n]/).map(w => w.trim()).filter(Boolean);
  if (!words.length) return c;
  x.font = `bold 50px ${fontOf(s.font)}`; x.textBaseline = 'middle';
  for (let r = 0; r < 8; r++) {
    let line = '', i = r * 3;
    do line += words[i++ % words.length] + '   '; while (x.measureText(line).width < 4000);
    x.save(); x.translate(0, r * 64 + 34); x.scale(4096 / x.measureText(line).width, 1); x.fillText(line, 0, 0); x.restore();
  }
  return c;
}
function paintBigWord(s) {
  const [c, x] = newCanvas(2048, 1024);
  const lines = s.text.split('\n').filter(l => l.trim());
  if (!lines.length) return c;
  x.font = `900 400px ${fontOf(s.font)}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const size = Math.min(620 / lines.length ** .8, 400 * 1780 / Math.max(...lines.map(l => x.measureText(l).width)));
  x.font = `900 ${size}px ${fontOf(s.font)}`;
  lines.forEach((l, i) => x.fillText(l, 1024, 512 + (i - (lines.length - 1) / 2) * size * 1.02));
  return c;
}
function paintWordTile(s) {
  const text = (s.text.replace(/\n/g, ' ').trim() || ' ') + ' ';
  const m = newCanvas(1, 1)[1]; m.font = `900 400px ${fontOf(s.font)}`; m.textBaseline = 'middle';
  const size = m.measureText(text), width = size.width, w = Math.max(64, Math.min(4096, Math.round(width)));
  // Taller rows where accents (É, Ő) or tails (g) would be cut off.
  const up = Math.max(232, size.actualBoundingBoxAscent + 14), down = Math.max(208, size.actualBoundingBoxDescent + 14);
  const [c, x] = newCanvas(w, Math.max(16, Math.round(w / width * (up + down))));
  x.scale(w / width, w / width); x.font = m.font; x.textBaseline = 'middle'; x.fillText(text, 0, up);
  return c;
}
function paintPage(s) {
  const [c, x] = newCanvas(2048, 2048);
  const words = s.words.split(/\s+/).filter(Boolean), rows = 46, lh = 2048 / rows;
  if (!words.length) return c;
  x.font = `bold 37px ${fontOf(s.font)}`; x.textBaseline = 'middle';
  [[24, 330], [420, 830], [1316, 330], [1710, 310]].forEach(([left, width], col) => {
    let i = col * 41 % words.length;
    x.fillRect(left + width + 28, 0, 3, 2048);
    for (let r = 0; r < rows; r++) {
      if (col !== 1 && (r + col * 5) % 13 > 10) continue;
      const line = []; let used = 0;
      while (line.length < 40) {
        const w = words[i % words.length], ww = x.measureText(w).width;
        if (line.length && used + ww + line.length * 9 > width) break;
        line.push([w, ww]); used += ww; i++;
      }
      const gap = line.length > 1 ? (width - used) / (line.length - 1) : 0;
      let px = left;
      for (const [w, ww] of line) { x.fillText(w, px, (r + .5) * lh, width); px += ww + gap; }
    }
  });
  return c;
}

// params: [label, min, max, default] map to uA, uB, uC. count is particles at 16:9.
const SCENES = [
  { id: 'embers', name: 'Ember Drift', tag: 'Particles', colors: ['#000000', '#1c0a02', '#e07a24', '#ffe9a8'], glow: .55, count: 420,
    params: [['Lens swirl', 0, 2, 1], ['Light size', .4, 2.5, 1], ['Big lights', 0, 24, 9]],
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);
      float l=fract(q.x+uP*cyc(.4+.8*r.z)),fade=ss(0.,.22,l)*ss(1.,.78,l);
      bool big=id<uC;
      vec2 p=(r.xy*2.-1.)*vec2(EX,EY)*1.08;
      p=rot((l-.5)*.35*uA*(big?.3:1.))*p*(1.+.22*(l-.5))+(s.xy-.5)*.35*(l-.5);
      float rr=length(p),z=(big?mix(.09,.27,q.y*q.y):mix(.005,.036,pow(q.y,2.6)))*uB;
      float st=big?1.:1.+uA*rr*rr*.7*step(z,.02*uB);
      vec2 t=rr>1e-4?vec2(-p.y,p.x)/rr:vec2(1,0);
      if(big){col=mix(c2,c3,.12*s.z)*mix(.55,.2,q.y);shp=vec3(0,.45,.1);}
      else{col=mix(c2,c3,s.z*s.z)*mix(.35,4.2,pow(s.y,3.))*mix(1.5,.7,q.y);shp=vec3(st>1.6?0.:1.,.22,.5);}
      if(s.x>.92)col=mix(col,vec3(.5,.02,.01)*length(c2),.7);
      col*=fade*(.8+.2*wav(2.+3.*q.z,q.z));quad(p,t,vec2(z*st,z),c);}` },

  { id: 'lanterns', name: 'Lantern Rise', tag: 'Particles', colors: ['#000000', '#1f0c00', '#e8931c', '#ffe0a0'], glow: .8, count: 75,
    params: [['Light size', .4, 2.5, 1], ['Sway', 0, 3, 1]],
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);
      float l=fract(r.y+uP*cyc(.35+.7*q.x)),z=mix(.018,.095,pow(q.y,1.8))*uA;
      vec2 p=vec2((r.x*2.-1.)*EX*1.05+.05*uB*wav(1.,q.z)+.02*uB*wav(2.,s.x),mix(-1.12,1.12,l)*EY);
      col=mix(c2,c3,s.y*s.y*.6)*mix(.1,1.5,s.z*s.z)*(.85+.15*wav(3.,s.x));shp=vec3(0,.38,-.35);quad(p,vec2(1,0),vec2(z),c);}` },

  { id: 'rain', name: 'Golden Rain', tag: 'Particles', colors: ['#0b0400', '#4a2204', '#e08a26', '#fff0b8'], glow: .6, count: 1100,
    params: [['Trail length', .2, 2.5, 1], ['Thickness', .4, 3, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.),a=.5+gn(vec3(u.x*7.,u.y*.35,uP*n),n),b=.5+gn(vec3(u.x*34.,u.y*.7,uP*n),n);
      return c0+c1*(.3*a*a*a+.55*b*b*a);}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);
      float len=mix(.12,.62,q.x)*uA,l=fract(r.y+uP*cyc(.9+2.2*q.z));
      float y=mix(EY,-EY-len,l),w=mix(.0018,.0078,q.y*q.y)*uB;
      col=mix(c2,c3,s.x*s.x)*mix(.12,3.2,pow(s.y,3.));shp=vec3(2,1.7,1.);
      quad(vec2((r.x*2.-1.)*EX*1.01,y+len*.5),vec2(0,-1),vec2(len*.5,w),c);}` },

  { id: 'river', name: 'River of Light', tag: 'Particles', colors: ['#0a0400', '#3a1a03', '#e08a26', '#fff0b8'], glow: .6, count: 25200,
    params: [['Trail length', .3, 2, 1], ['Thickness', .4, 3, 1]],
    frag: `vec3 scene(vec2 u){float n=cells(1.),b=.5+gn(vec3(u.x*9./(1.+max(0.,-u.y-.1)*2.),0.,uP*n),n);
      return c0+c1*b*b*(.3+.35*exp(-sq(u.y+.35)*9.));}`,
    part: `const float D=2.6;
      vec2 path(float x,float s){
        float Rr=.6,W=.95*EY+.55,a=(s-W)/Rr;vec2 yz;
        if(s<W)yz=vec2(Rr+W-s,0);else if(a<1.5708)yz=vec2(Rr-Rr*sin(a),Rr-Rr*cos(a));else yz=vec2(0,Rr+s-W-Rr*1.5708);
        return vec2(x,yz.x-.62)*D/(D-min(yz.y,2.25));}
      void part(float id,vec2 c){
        float st=floor(id/14.),sg=mod(id,14.);vec3 r=R(st,1.),q=R(st,2.),k=R(st,3.);
        float len=mix(.12,.5,q.x)*uA,T=.95*EY+.55+.95+1.3,head=fract(r.y+uP*cyc(.8+1.6*q.z))*(T+len);
        float t=(sg+c.x*.5+.5)/14.,s=head-len*(1.-t),x=(r.x*2.-1.)*EX*1.02;
        vec2 a=path(x,s),b=path(x,s+.004),d=normalize(b-a);
        float w0=mix(.0017,.0058,q.y*q.y)*uB*length(b-a)/.004,w=max(w0,PX*1.2);
        col=mix(c2,c3,k.x*k.x)*mix(.12,3.2,pow(k.y,3.))*w0/w;shp=vec3(2,1.6,1.);
        pos=a+vec2(-d.y,d.x)*c.y*w;loc=vec2(t*2.-1.,c.y);}` },

  { id: 'burst', name: 'Starburst', tag: 'Particles', colors: ['#01020a', '#121a3a', '#5f78b8', '#eef2ff'], glow: .5, count: 3600,
    params: [['Center height', -1.3, .6, -1.05], ['Trail length', 0, 3, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 p=u-vec2(0,uA);float r=length(p),n=cells(1.);vec2 d=p/max(r,1e-3);
      float a=.5+gn(vec3(d*9.,uP*n),n),b=.5+gn(vec3(d*42.,uP*n),n);
      return c0+c1*(a*a*.55+a*b*b*1.5)*ss(.05,.7,r)*exp(-r*.55);}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);
      float l=fract(r.y+uP*cyc(.35+.8*q.x)),a=TAU*r.x,rad=.08+pow(l,1.6)*(2.4+EX*.7);
      vec2 d=vec2(cos(a),sin(a)),p=vec2(0,uA)+d*rad;float f=ss(0.,.25,l)*ss(1.,.85,l);
      if(id<uR.x/uR.y*800.){float z=mix(.0035,.0115,q.y*q.y);col=mix(c2,c3,s.x)*mix(.3,3.5,pow(s.y,3.))*f;shp=vec3(3,0,0);quad(p,d,vec2(z),c);}
      else{float len=rad*mix(.08,.42,q.y)*uB;col=mix(c1,mix(c2,c3,s.x),s.z)*mix(.06,1.2,pow(s.y,3.))*f;shp=vec3(2,1.4,.6);
        quad(p-d*len*.5,d,vec2(len*.5,.0011+.0016*rad*q.z),c);}}` },

  { id: 'cosmos', name: 'Cosmos', tag: 'Particles', colors: ['#010207', '#0a1636', '#4f82e0', '#e2eeff'], glow: .8, count: 1300,
    params: [['Spread', .3, 2, 1], ['Star size', .4, 3, 1]],
    frag: `vec3 scene(vec2 u){float n=cells(1.),a=.5+fbm(u*1.1,n,4);return c0+c1*a*a*a*1.5*exp(-dot(u*vec2(.45,1.),u*vec2(.45,1.))*1.4);}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);
      float a=TAU*r.x,g=sqrt(-2.*log(1.-r.y*.985))*.42*uA;
      vec2 p=g*vec2(cos(a)*EX*.72,sin(a)*.85)+orb(.03+.06*q.x,q.y)*(s.x>.5?1.:-1.);
      float z=mix(.0045,.017,pow(q.z,5.))*uB;
      col=mix(c2,c3,s.y*s.y)*mix(.1,3.,pow(s.z,3.))*(.6+.4*wav(1.+3.*q.x,s.x));shp=vec3(3,0,0);quad(p,vec2(1,0),vec2(z),c);}` },

  { id: 'candles', name: 'Candles', tag: 'Particles', colors: ['#050100', '#4a1503', '#ff8a2e', '#ffe3b0'], glow: .75, count: 44,
    params: [['Flame size', .4, 2.2, 1], ['Flicker', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){float n=cells(1.5),a=.5+fbm(vec2(u.x*1.2,u.y*.5),n,3);
      return c0+c1*a*(ss(.45,-1.,u.y)*.85+.5*exp(-sq((u.y+.25)*2.2)));}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);
      float z=mix(.04,.115,q.x)*uA,fl=1.+uB*(.1*wav(5.+4.*q.y,q.z)+.07*wav(11.+5.*q.z,q.x));bool fr=r.z>.45;
      float x=(fract(id*.6180340+R(0.,9.).x)*2.-1.)*EX*1.02;
      vec2 p=vec2(x+uB*.004*wav(4.,q.x),mix(-.92,.32,pow(r.y,.85))+z*.1*fl);
      col=mix(c2,c3,.12+.5*s.x)*mix(.3,1.25,s.y*s.y)*fl;shp=vec3(fr?4.:0.,fr?.55:.3,0);
      quad(p,vec2(1,0),fr?vec2(z*.85,z*1.55*fl):vec2(z*.9),c);}` },

  { id: 'trails', v: 2, name: 'Light Trails', tag: 'Light', colors: ['#02020a', '#2a2fae', '#7f86ff', '#fff3e6'], glow: .5,
    params: [['Opening', .05, .8, .26], ['Lines', .3, 2.5, 1], ['Brightness', .2, 2, 1]],
    frag: RUN + `vec3 scene(vec2 u){
      // Light runs along curves that are narrow in the middle and open to both sides.
      float w=sqrt(uA*uA+.36*u.x*u.x),v=u.y/w,s=sign(u.x),x=asinh(u.x*1.4),a=0.,b=0.,h=0.,e=ss(1.28,.98,abs(v));
      for(int i=0;i<4;i++){float k=(5.+float(i)*9.)*uB;int m=5+i*3;
        float n=run(vec2(v*k+float(i)*31.+20.,x*(.55+.25*float(i))-uP*cyc(.5+.35*float(i))*float(m)),m,float(i));n=ss(.52,.98,n);a+=n*n*(1.-.17*float(i));
        float g=run(vec2(v*k*1.7+float(i)*11.+60.,x*.5+uP*cyc(.6)*float(m)),m,20.+float(i));b+=ss(.6,1.,g);}
      float edge=exp(-sq((abs(v)-1.)*5.5)),mid=exp(-v*v*60.);h=(.24+.62*edge+.75*mid+.30*v*v)*e;
      vec3 c=mix(c1,c2,clamp(a,0.,1.))*(a*.9+b*.30+.10)+c3*(pow(clamp(a*.70,0.,1.25),3.)*.95+.22*edge*a);
      return c0+c*h*uC*(1.+.5*exp(-u.x*u.x*3.));}` },
  { id: 'curtain', name: 'Curtain Light', tag: 'Light', colors: ['#0b0502', '#4a2811', '#b87c42', '#ffe2b4'], glow: .25,
    params: [['Folds', 3, 24, 10], ['Top light', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.4),x=u.x+.03*gn(vec3(u*vec2(1.,.8),uP*n),n);
      float a=gn(vec3(x*uA*.35,u.y*.12,uP*n),n),b=gn(vec3(x*uA+9.,u.y*.1,uP*n),n),d=gn(vec3(x*uA*3.1,u.y*.08,uP*n),n);
      float f=clamp(.5+a*.55+b*.5+d*.28,0.,1.),y=u.y*.5+.5;
      float l=mix(.42,1.,ss(0.,1.,y))+uB*.55*exp(-(1.-y)*(1.-y)*7.-u.x*u.x*.55);
      l*=1.-.35*exp(-sq((y-.35)*3.)-u.x*u.x*5.);
      return pal(f*(.35+.65*f)*l*1.2);}` },

  { id: 'glass', name: 'Fluted Glass', tag: 'Color', colors: ['#080200', '#6b1c02', '#e08a12', '#ffe27a'], glow: .2,
    params: [['Flutes', 8, 90, 42], ['Refraction', 0, 3, 1.2], ['Contrast', .3, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float k=uA/3.5556,x=u.x*k,i=floor(x),f=x-i-.5,n=cells(2.);
      vec2 q=vec2((i+.5+f*(1.+uB*5.))/k,u.y+f*.12*uB);vec3 r=h3(vec3(i,2,3));q.y+=(r.x-.5)*.16;
      float v=.4+uC*(1.05*gn(vec3(q*vec2(1.7,1.05),uP*n),n)+.75*gn(vec3(q*vec2(3.6,1.9)+7.,uP*n),n));
      float e=abs(f)*2.,aa=PX*k*2.;
      vec3 col=pal(v)*mix(1.,.72,e*e);
      col*=1.-.8*ss(.86-aa,.97,e);
      return col+pal(v+.2)*.22*exp(-sq((f+.36)*18.));}` },

  { id: 'blocks', name: 'Window Blocks', tag: 'Color', colors: ['#050100', '#7a0a04', '#f0641a', '#ffc266'], glow: .3,
    params: [['Columns', 1, 7, 3], ['Ribs', 10, 90, 46], ['Rows', 1, 4, 2]],
    frag: `vec3 scene(vec2 u){
      float cl=floor(uA+.5),rw=floor(uC+.5),ry=u.y*uB*.5,ri=floor(ry),rf=ry-ri-.5;
      float w=EX,n=cells(2.);vec3 rr=h3(vec3(ri,1,8));
      vec2 q=vec2(u.x,(ri+.5+rf*2.6)/uB*2.);
      vec2 g=vec2((q.x/w*.5+.5)*cl,(q.y*.5/EY+.5)*rw),id=floor(g),f=g-id-.5;
      vec3 col=c0;
      for(float dx=-1.;dx<2.;dx++){
        vec2 j=id+vec2(dx,0);if(j.x<0.||j.x>=cl||j.y<0.||j.y>=rw)continue;
        vec3 r=h3(vec3(j,21));vec2 p=(f-vec2(dx,0))*vec2(1.+(rf*rf*4.-.4)*.13*(.5+rr.x),1.);
        float narrow=mix(.4,.27,step(.7,r.x)),b=ss(.055,-.06,abs(p.x)-narrow)*ss(.05,-.05,abs(p.y)-.42);
        float a=.5+gn(vec3(q*vec2(1.6,1.1)+j*5.,uP*n),n)*1.1,hot=clamp(r.y*.55+(a-.5)*.8+abs(p.x)*.45,0.,1.);
        col+=b*mix(c1,mix(c2,c3,hot*hot*hot),ss(.15,.95,hot))*(.1+a*a*1.35)*(.7+.3*wav(1.,r.z));
        float ed=exp(-sq((abs(p.x)-narrow-.06)*28.))*ss(.36,.1,abs(p.y))*ss(.35,.75,a);col+=ed*c2*.5;
      }
      float s=ss(.5,.1,abs(rf));return c0+(col-c0)*mix(.12,1.15,s*s)*(.75+.5*rr.y);}` },

  { id: 'steps', name: 'Light Steps', tag: 'Color', colors: ['#080000', '#5c0502', '#c23a12', '#ff9a50'], glow: .12,
    params: [['Bars', 1, 25, 7], ['Height', .4, 2.5, 1], ['Movement', 0, 2, .7]],
    frag: `vec3 scene(vec2 u){
      float N=floor(uA+.5),i=floor((u.x/EX*.5+.5)*N),c=(i+.5)/N*2.-1.,y=u.y/EY*.5+.5;
      float w=uC*(.12*wav(1.,-abs(c)*.22)+.05*wav(2.,abs(c)*.4+.2));
      return pal(exp(-pow(max(0.,y+.1)/(uB*(.82+w-.3*c*c)),1.25)*1.5)*(1.-.5*c*c)*(1.03+w*.5));}` },

  { id: 'bars', name: 'Color Bars', tag: 'Color', colors: ['#03070f', '#0b4a8c', '#d9641c', '#dfe6ee'], glow: .05, vignette: 0,
    params: [['Direction (0 = rows, 1 = columns)', 0, 1, 0], ['Bar size', .4, 3, 1], ['Pixel blocks', 0, 1, 1]], steps: { 0: 1, 2: 1 },
    frag: `vec3 cp(float t){t=fract(t)*7.;float f=ss(.1,.9,fract(t));
        vec3 a[8]=vec3[8](c0,c1,mix(c1,c3,.35),c3,mix(c2,c3,.28),c2,c2*vec3(.5,.18,.12),c0);int i=int(t);return mix(a[i],a[i+1],f);}
      vec3 scene(vec2 u){
        vec2 E=vec2(EX,EY);if(uA>.5){u=u.yx;E=E.yx;}
        float y=u.y+E.y,ac=0.,j=0.,h=0.;vec3 r;
        for(;j<220.;j++){r=h3(vec3(j,3,3));h=mix(.03,.2,r.x*r.x)*uB;if(y<ac+h)break;ac+=h;}
        vec3 q=h3(vec3(j,4,3));float k=mix(5.,15.,q.x)/uB,x=uC>.5?(floor(u.x*k)+.5)/k:u.x;
        float dir=q.y>.5?1.:-1.;return cp(x*mix(.09,.32,q.z)+r.y+dir*uP*cyc(.35+.6*r.z)+.06*wav(1.,r.z));}` },

  { id: 'softsky', name: 'Soft Sky', tag: 'Color', colors: ['#2b1f52', '#8f3f62', '#e08a92', '#ffd9b8'], glow: .1,
    params: [['Angle', -90, 90, 35], ['Stretch', 1, 5, 2.4], ['Contrast', .3, 2, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 p=rot(radians(uA))*u*vec2(1./uB,1.)*vec2(1.5,1.)+orb(.12,0.);float n=cells(1.6);
      vec2 w=vec2(gn(vec3(p*.9,uP*n),n),gn(vec3(p*.9+31.,uP*n),n));
      float v=.48+uC*(.85*gn(vec3(p*.75+w*.7,uP*n),n)+.3*gn(vec3(p*2.+w*1.4,uP*n),n)+.1*gn(vec3(p*vec2(3.,6.)+w,uP*n),n));
      return pal(v-.12*u.y);}` },

  { id: 'horizon', name: 'Warm Horizon', tag: 'Color', colors: ['#010000', '#3a1405', '#c06a34', '#ffe0b4'], glow: .15,
    params: [['Horizon height', -1, 1, -.25], ['Softness', .2, 2, 1], ['Waves', 0, 2, .6]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.8),w=gn(vec3(u.x*.8,u.y*.5,uP*n),n)*.5+gn(vec3(u.x*2.1,u.y*1.1,uP*n),n)*.2+gn(vec3(u.x*5.,u.y*3.,uP*n),n)*.05;
      return pal(ss(uB,-uB,u.y-uA+w*uC));}` },

  { id: 'room', name: 'Light Room', tag: 'Color', colors: ['#0c4258', '#2f8aa6', '#9fd6da', '#e6fbf6'], glow: .12, vignette: .15,
    params: [['Depth', .3, 4, 1.1], ['Light movement', 0, 2, 1]],
    // Masks (w: which wall) instead of branches: Direct3D's shader compiler crashed on the branching version.
    frag: `vec3 scene(vec2 u){
      vec2 B=vec2(EX-.09,EY-.09),a=abs(u),q=a-B;float cam=2.3,fr=step(0.,max(q.x,q.y));vec2 v=min(a,B)*sign(u);
      float tx=B.x/max(abs(v.x),1e-4),ty=B.y/max(abs(v.y),1e-4),tz=(cam+uA)/cam,t=min(tz,min(tx,ty));
      vec3 w;w.z=step(tz,min(tx,ty));w.x=(1.-w.z)*step(tx,ty);w.y=1.-w.z-w.x;
      vec3 p=vec3(v*t,cam*(t-1.)),N=-w*vec3(sign(u),1.);
      vec3 L=vec3(vec2(-.35,.35)*B+orb(.55*uB,0.)*vec2(B.x*.8,.5),.35*uA),d=L-p;float r=dot(d,d);
      float dif=max(0.,dot(N,d)/sqrt(r))/(1.+r*.55);
      vec3 e=vec3(B-abs(p.xy),uA-p.z)+w*9.,k=1.-(1.-w)*.4*exp(-e*5.);
      float ao=k.x*k.y*k.z,edge=.1*exp(-min(min(e.x,e.y),e.z)*70.);
      float wall=(.24+dif*.72+.14*step(.5,N.y)+.1*step(.5,w.z))*ao+edge;
      float rim=.4+.12*u.y+.1*u.x/EX+.2*ss(.12,.0,max(q.x,q.y)/.09);
      return pal(mix(wall,rim,fr));}` },

  { id: 'sky', v: 2, name: 'Open Sky', tag: 'Nature', colors: ['#0b4f94', '#4c9ed6', '#8593a6', '#ffffff'], glow: .1, vignette: .12,
    params: [['Clouds', 0, 1, .5], ['Cloud size', .4, 2.5, 1], ['Softness', .1, 1, .4]],
    frag: FLOW + `vec3 scene(vec2 u){
      wind(.5);vec2 p=u*vec2(.8,1.05)/uB+3.,c=clouds(p,vec2(1.5,.12),7);
      float d=c.x+(uA-.5)*1.5,cov=ss(-.04-uC*.2,.06+uC*.42,d),l=clamp(.66+c.y*.95-ss(.10,1.2,d)*.34,0.,1.);
      vec3 sky=mix(c1,c0,ss(-.9,1.,u.y+.25*u.x))*(1.+.12*f2(p*.5,3.,2));
      float thin=ss(.05,.9,.45+gust(u*vec2(.5,1.6)*rot(.25)+9.,vec2(.9,0.),5))*.28;
      sky=mix(sky,mix(sky,c3,.75),thin);
      return mix(sky,mix(c2,c3*1.06,l*l*(3.-2.*l)),cov);}` },
  { id: 'heaven', v: 2, name: 'Heaven Opens', tag: 'Nature', colors: ['#3a1a14', '#9a5440', '#e3a878', '#fff1d4'], glow: .5,
    params: [['Center light', 0, 3, 1], ['Swirl', -2, 2, .25]],
    frag: FLOW + `vec3 scene(vec2 u){
        // Flying through rings of cloud: every ring grows past the viewer once per turn.
        float r=length(u)+1e-3,N=9.,a=uP*cyc(.4),b=fract(a)*N;int sh=int(floor(b));float part_=fract(b);vec2 dir=u/r;
        vec3 col=c3*(1.15+.9*uA*exp(-r*5.));
        for(float j=0.;j<N;j++){
          float g=(j+part_)/N,id=float((int(j)-sh+18)%9),z=exp2(2.3-3.7*g),hole=.05+2.35*pow(g,2.1);
          vec2 p=(u*rot(uB*(1.-g)*1.6+id*2.4))*z*1.05+id*7.3,q=((u-dir*.09/z)*rot(uB*(1.-g)*1.6+id*2.4))*z*1.05+id*7.3;
          float e=puff(p,id,0.,5),f=puff(q,id,0.,4),d=e*.62+(r-hole)/(hole+.10)*.85;
          float l=clamp(.40+(e-f)*.95-.34*ss(0.,1.3,d)+.42*exp(-max(r-hole,0.)*4.5/(hole+.1)),0.,1.);
          vec3 k=mix(mix(c0,c1,l),mix(c2,c3,l),clamp(l*1.15-.12,0.,1.));k=mix(k,c3*1.02,exp(-g*8.)*.9);
          col=mix(col,k*mix(.95,.42,ss(.25,1.,g)),ss(-.02,.24,d)*ss(0.,.10,g)*ss(1.,.93,g));
        }
        return col+c3*uA*(.30*exp(-r*r*16.)+.16*exp(-r*2.6));}` },
  { id: 'kingstar', name: 'Star over the Mountain', tag: 'Nature', colors: ['#030204', '#3a150b', '#c4623a', '#ffeadd'], glow: .35,
    params: [['Mountain', .2, 1.6, .85], ['Peak position', -1.5, 1.5, 0], ['Star size', .3, 2.5, 1]],
    frag: TERRAIN + `vec3 scene(vec2 u){
      vec2 S=vec2(uB*.62,.22);vec2 q=u-S;float r=length(q),tw=1.+.1*wav(3.,0.)+.06*wav(7.,.3),z=uC*tw;
      vec3 col=c0+c1*.05*exp(-r*1.4)+c3*.5*stars(u,.07);
      vec3 rd=normalize(vec3(u.x,u.y+.42,2.3)),ro=vec3(0,.34,-.6);float t=hit(ro,rd);
      if(t>0.){
        vec3 p=ro+rd*t,N=nrm(p,t),L=normalize(vec3(uB+.25,1.7,1.7)-p);
        float dif=max(0.,dot(N,L)),near=exp(-length(p.xz-vec2(uB,2.9))*1.25);
        col=c0*.7+mix(c1,c2,dif)*(dif*dif*.42+.012)*near+c1*.012*max(0.,N.y);
      }else{
        col+=c3*(.0032*z*z/(r*r+.0006)*exp(-r*4.)+.0021*z/(abs(q.x)*3.+.004)*exp(-abs(q.y)*3.4/z)*.55+.0006*z/(abs(q.y)*3.+.004)*exp(-abs(q.x)*7./z));
      }
      col+=mix(c2,c3,.45)*(.3*exp(-r*5.5/z)+.03*exp(-r*2.2));
      vec3 h=vec3(r-.80,r-.83,r-.86)/.045;col+=exp(-h*h)*.012*(.6+.4*sin(atan(q.y,q.x)*3.));
      return col;}` },

  { id: 'bethlehem', v: 2, name: 'Bethlehem Night', tag: 'Nature', colors: ['#040716', '#152a5c', '#4d86a8', '#fff3dc'], glow: .35,
    params: [['Hills', .2, 1.6, .7], ['Star position', -1.5, 1.5, .35], ['Star size', .3, 2.5, 1]],
    frag: FLOW + `float hill(float x,float j){x+=j*3.7+uSeed;return -.30-.19*j+uA*(.13*sin(x*(1.05+j*.12)+j*1.9)+.05*sin(x*2.3+j*4.1)+.012*sin(x*6.1+j));}
      vec3 scene(vec2 u){
        wind(.4);float X=uB,z=uC*(1.+.05*wav(2.,0.)+.03*wav(5.,.4));vec2 q=u-vec2(X,.42);float r=length(q);
        vec3 col=mix(c2*.42,c1*.62,ss(-.35,.25,u.y));col=mix(col,c0,ss(.05,1.05,u.y));
        col+=c1*.30*ss(.30,.95,.5+gust(u*rot(.3)*vec2(.6,1.7),vec2(.9,0.),5))*ss(-.1,.6,u.y)+c3*stars(u,.075)*ss(-.1,.6,u.y)*.55;
        // The star: a small core, a slim cross of light and a long beam down to the town.
        vec2 a=abs(q);float w=max(.0016,PX*.6);
        col+=c3*(1.5*exp(-r*r/(.00055*z*z))+.26*exp(-r*9./z)+.07*exp(-r*2.8/z));
        col+=c3*(1.1*exp(-a.x*a.x/(w*w)*.5)*exp(-a.y*(q.y<0.?2.1:5.)/z)+.8*exp(-a.y*a.y/(w*w)*.5)*exp(-a.x*6./z));
        vec2 g=abs(q*rot(.7854));col+=c3*.4*(exp(-g.x*g.x/(w*w)*.5)*exp(-g.y*16./z)+exp(-g.y*g.y/(w*w)*.5)*exp(-g.x*16./z));
        if(q.y<0.)col+=c3*.075*z*exp(-sq(q.x/(.018+.085*-q.y)))*exp(q.y*.9);
        for(float j=0.;j<4.;j++){
          float h=hill(u.x,j),d=h-u.y;vec3 k=mix(mix(c1,c2,.30)*.40,c0*.55,j/3.),win=vec3(0);
          if(j<1.){ // the town, dark against the bright horizon
            float T=9.;
            for(float l=0.;l<2.;l++){float W=.074-.012*l,i=floor((u.x-X)/W+l*.5),x=(i+.5-l*.5)*W;vec3 s=h3(vec3(i,l,5)),t=h3(vec3(i,l,6));if(abs(x)>.5)continue;
              float f=1.-abs(x)/.75,H=hill(X+x,0.)+(.03+.085*s.x*s.x+.02*l)*f+.012,hw=W*(.36+.14*s.z);vec2 p=vec2(u.x-X-x,u.y-H);
              float b=max(abs(p.x)-hw,p.y);if(t.x>.66)b=min(b,length(p*vec2(1.,.92))-hw*.74);if(t.x<.13)b=min(b,max(abs(p.x)-hw*.42,p.y-.075*f));
              d=max(d,-b);T=min(T,b);
              vec2 v=abs(p-vec2((t.y-.5)*hw,-.022-.012*t.z))-vec2(.0042,.0068);win+=step(.35,s.y)*ss(PX,-PX,max(v.x,v.y))*(.8+.2*wav(2.,t.y))+step(.35,s.y)*.10*exp(-length(p-vec2((t.y-.5)*hw,-.022-.012*t.z))*55.);}
            k=mix(k,c0*.55+c1*.12,ss(PX,-PX,max(T,hill(u.x,0.)-u.y-.03)));}
          k+=c2*.10*exp(-max(h-u.y,0.)*7.)*exp(-sq((u.x-X)*.9))*(1.2-j*.25)+mix(c1,c2,.4)*.05*ss(.0,.35,h-u.y)*(1.-j*.3);
          col=mix(col,k+win*vec3(1.,.62,.24)*1.5,ss(-PX,PX,d));}
        return col;}` },
  { id: 'frost', v: 2, name: 'Frost', tag: 'Nature', colors: ['#081028', '#1d3b7c', '#7f8fd0', '#f2f7ff'], glow: .35,
    params: [['Crystal size', .4, 2.5, 1], ['Frost light', .2, 2, 1]],
    frag: `// One ice fern along +x: a stem, side branches at 60 degrees and small needles on those.
      float fern(vec2 p,float L,vec3 r){
        p.y+=(r.x-.5)*1.5*p.x*p.x/L;float a=p.x,y=abs(p.y);if(a<0.||a>L||y>L*.5)return 0.;
        float px=PX*.75,sp=.062*L,sd=p.y>0.?1.:2.,tp=1.-a/L,w=max(.0045*L*tp,px),v=exp(-y*y/(w*w))*ss(0.,.1,tp)*1.2;
        float t=a-y*.45-.9*y*y/L,i=floor(t/sp),f=(t/sp-i-.5)*sp*.866,ba=(i+.5)*sp;if(t<0.)return v;
        float l=y*1.155,M=(L-ba)*(.42+.16*h3(vec3(i,sd,r.y*99.)).x)*ss(0.,.16*L,ba+.03*L),q=1.-l/max(M,1e-4);if(q<=0.)return v;
        float wb=max(.0030*L*q,px);v+=exp(-f*f/(wb*wb))*(.3+.6*q)+.10*q;
        float s2=.021*L,c=abs(f),t2=l-c*.577,g=(fract(t2/s2)-.5)*s2*.866,m=sp*.40*sqrt(q);
        float wn=max(.0014*L,px);v+=exp(-g*g/(wn*wn))*ss(m,m*.35,c)*.55*ss(1.,.35,px/s2*2.6);
        return v;}
      vec3 scene(vec2 u){
        float n=cells(1.2),v=0.,ed=max(abs(u.x)/EX,abs(u.y)/EY),gr=.97+.03*wav(1.,0.);
        vec3 col=pal(.20+.30*gn(vec3(u*.55,uP*n),n)+.28*ss(.1,1.4,length(u*vec2(.62,1.)))+.10*u.y);
        for(float i=0.;i<32.;i++){
          vec3 r=h3(vec3(i,1,21)),s=h3(vec3(i,2,21));float k=(i+r.x*.8)/32.*4.,e=floor(k),x=(fract(k)*2.-1.),L=uA*mix(.32,1.02,s.x*s.x)*gr;
          vec2 o=e<1.?vec2(x*EX,-EY):e<2.?vec2(EX,x*EY):e<3.?vec2(-x*EX,EY):vec2(-EX,-x*EY);float A=1.5708*(e+1.)+(r.z-.5)*1.7;
          vec2 D=vec2(cos(A),sin(A)),p=u-o+D*.05;p=vec2(dot(p,D),dot(p,vec2(-D.y,D.x)));
          v=max(v,fern(p,L,s)*(.3+.7*s.z*s.z));}
        float sh=.8+.35*gn(vec3(u*1.1+5.,uP*n),n);
        return col*(1.-.25*min(v,1.))+uB*sh*(c3*v*.62+mix(c2,c3,.5)*.16*ss(.62,1.05,ed+.12*fbm(u*2.,n,4)));}` },
  { id: 'ripples', v: 2, name: 'Ripples', tag: 'Nature', colors: ['#050506', '#34353a', '#a4a6ad', '#f6f6f8'], glow: .2,
    params: [['Rings', .4, 4, 1.4], ['Distortion', 0, 2, .3]],
    frag: FLOW + `float ring(vec2 u){
        // Rings run outwards from a falling drop and get lower on their way.
        float r=length(u)*(1.+.05*uB*gust(u*1.1+4.,vec2(.5),2)),x=pow(r+.02,.86)*uA*1.35-uP*cyc(.9),s=sin(TAU*x);
        return (exp(s*1.1)-1.27)*ss(0.,.16,r)*exp(-r*.75)*.075/uA+uB*.018*gust(u*1.6,vec2(.6,.2),3);}
      vec3 scene(vec2 u){
        wind(.5);float e=.006,h=ring(u),r=length(u);vec2 g=vec2(ring(u+vec2(e,0))-h,ring(u+vec2(0,e))-h)/e;
        vec3 N=normalize(vec3(-g*1.9,1.)),R=reflect(vec3(u*.12,-1.),N);
        float l=.5+.5*dot(N,normalize(vec3(-.55,.75,.35))),sky=ss(-.55,.95,R.y*.9-R.x*.45);
        float s=pow(max(dot(N,normalize(vec3(-.35,.5,.82))),0.),50.),drop=exp(-r*r*900.)*(.6+.4*wav(.9,.25));
        return pal(clamp(.03+.62*sky*l+.16*l,0.,1.))*mix(1.15,.40,ss(.3,2.,r))+c3*(s*.5*exp(-r*.6)+drop*.5);}` },
  { id: 'cross', name: 'Backlit Cross', tag: 'Cross', colors: ['#020100', '#2c190c', '#b88a52', '#fff3cc'], glow: .3,
    params: [['Cross size', .3, 1.1, .64], ['Thickness', .08, .35, .18], ['Light rays', 0, 2, 1]],
    frag: `vec3 lamp(vec2 u,vec2 L,float pw,float dz){
        float acc=0.,r=length(u-L);
        for(float i=0.;i<40.;i++){float t=(i+dz)/40.;vec2 q=mix(u,L,t);float k=length(q-L);
          acc+=ss(-.004,.012,crossSd(q,uA,uB))*exp(-k*5.)*(1.-t*.45);}
        float a=atan(u.y-L.y,u.x-L.x),n=cells(1.5);float ry=.75+.5*gn(vec3(vec2(cos(a),sin(a))*3.5,uP*n),n);
        return pw*((c1*1.5+c2*.4)*uC*acc/40.*ry*exp(-r*1.15)*2.3);}
      vec3 scene(vec2 u){
        float d=crossSd(u,uA,uB),dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 A=vec2(.3,.42)*uA+orb(.13*uA,.0),B=vec2(-.24,-.02)*uA+orb(.11*uA,.55);
        vec3 col=c0+lamp(u,A,1.,dz)+lamp(u,B,.7,dz);
        float ra=length(u-A),rb=length(u-B),o=ss(-PX,PX,d);
        col+=o*(mix(c2,c3,exp(-ra*2.4))*exp(-ra*ra*7./uA)*1.25+mix(c2,c3,exp(-rb*3.))*exp(-rb*rb*10./uA)*.85);
        return mix(col*.1,col,ss(-.012,.004,d));}` },

  { id: 'shining', name: 'Shining Cross', tag: 'Cross', colors: ['#02040a', '#16233f', '#7fa2dc', '#ffffff'], glow: .3, count: 320, part: SNOW,
    params: [['Cross size', .3, 1, .56], ['Thickness', .08, .35, .19], ['Floor light', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float fy=-.56,n=cells(1.5),fl=1.+.03*wav(2.,0.);vec2 O=vec2(0,fy+uA+.015);
      if(u.y>fy){float d=crossSd(u-O,uA,uB);
        float ms=.5+fbm(u*vec2(.9,1.4),n,4);
        return c0+c1*(.08+.32*ms*exp(-max(d,0.)*1.5))*(.6+.4*ss(1.,-.6,u.y))+fl*(c3*1.15*ss(PX,-PX,d)+c2*(.3*exp(-max(d,0.)*13.)+.1*exp(-max(d,0.)*2.6)));}
      float dp=.22/(fy-u.y+.06),q=fy-u.y;vec2 g=vec2(u.x*dp,dp*2.2);
      float b=vn2(g*vec2(9.,7.)),e=vn2(g*vec2(26.,19.)),m=vn2(g*vec2(3.,3.));
      float bump=(b-.5)*.6+(e-.5)*.4;vec2 rf=vec2(u.x+bump*.12*(.3+q),2.*fy-u.y+bump*.35*(.15+q));
      float d=max(0.,crossSd(rf-O,uA,uB));
      float li=exp(-abs(u.x)*1.15)*exp(-q*1.6)+.25*exp(-abs(u.x)*.45);
      return c0+(c1*.3+c2*.33)*li*uC*fl*clamp(.42+bump*1.9+m*.25,0.,2.)+c3*uC*fl*.42*exp(-d*11.)*(.4+b)*exp(-q*2.6)+c3*uC*.55*exp(-q*26.)*exp(-u.x*u.x*3.)*(.5+e);}` },

  { id: 'letters', name: 'Glowing Letters', tag: 'Words', colors: ['#040200', '#2a1a0c', '#9a7044', '#ffdcab'], glow: .55, text: 'JESUS', font: 'Arial Black',
    tex: s => [paintWordTile(s)],
    params: [['Letter size', .2, 1.2, .5], ['Row movement', 0, 1, 1]], steps: { 1: 1 },
    frag: `float T(vec2 q,float l){return textureLod(uT,q,l).r;}
      vec3 scene(vec2 u){
        vec2 ts=vec2(textureSize(uT,0));float tw=ts.x/ts.y,y=u.y/uA+.5,j=floor(y),n=cells(2.);
        float off=j*.37+(mod(j,2.)<.5?1.:-1.)*uP*(uB>.5?cyc(.3):0.);
        vec2 q=vec2(u.x/uA/tw+off,y);
        float lod=log2(max(1.,ts.y*PX/uA)),h=T(q,lod),s=0.,s2=0.;
        for(float i=0.;i<16.;i++){float a=i*2.39996,r=sqrt((i+.5)/16.);vec2 d=vec2(cos(a)/tw,sin(a))*r;
          vec2 w=q+d*.045,w2=q+d*.15;
          s+=(floor(w.y)==j?T(w,lod+2.):0.);s2+=(floor(w2.y)==j?T(w2,lod+4.):0.);}
        s/=16.;s2/=16.;
        float L=pow(clamp(.4+1.05*gn(vec3(u*1.05,uP*n),n)+.4*gn(vec3(u*2.3+5.,uP*n),n),0.,1.),1.7)*1.5;
        float rim=h*(1.-s)*2.1,halo=(1.-h)*s*1.1;
        return c0+c1*(.35+L*.9)*(.45+s2)+(c2*(h*.28+halo*1.1+s2*.3)+c3*rim*1.15)*L*(.75+.5*L);}` },

  { id: 'name', name: 'Hidden Name', tag: 'Words', colors: ['#030303', '#1c1c1e', '#9a9aa0', '#ffffff'], glow: .35, text: 'JESUS', words: NAMES, font: 'Arial Black',
    tex: s => [paintRows({ ...s, font: 'Menlo, monospace' }), paintBigWord(s)],
    params: [['Small text size', .4, 2, .72], ['Word strength', .2, 2, 1.1]],
    frag: `vec3 scene(vec2 u){
      float h=.062*uA,y=u.y/h,j=floor(y),n=cells(3.);vec3 r=h3(vec3(j,1,1));
      float s=u.x/(h*64.)+r.x+(r.y>.5?1.:-1.)*uP*cyc(.25);
      float t=textureLod(uT,vec2(s,(mod(j,8.)+y-j)/8.),log2(max(1.,64.*PX/h))).r;
      vec2 q=u/vec2(3.4,1.7)+.5;float m=0.;
      if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)m=textureLod(uT2,vec2(q.x,(floor(q.y*1.7/h*2.)+.5)*h/3.4),2.).r;
      float sh=.5+gn(vec3(u*vec2(2.,3.),uP*n),n)*1.1;
      float b=.03+.09*sh*sh+m*uB*(.4+.85*sh);
      return c0+t*(b<.3?mix(c1,c2,b/.3)*(.3+b):mix(c2,c3,min(1.,b-.3))*b*1.5)+c2*m*.11*uB;}` },

  { id: 'arch', name: 'Names Archway', tag: 'Words', colors: ['#020202', '#39393c', '#a0a0a6', '#ffffff'], glow: .3, words: NAMES, font: 'Avenir Next',
    tex: s => [paintRows(s)],
    params: [['Door size', .1, .8, .34], ['Text size', .5, 2.2, 1]],
    frag: `float tx(float s,float j,float v,float h){return textureLod(uT,vec2(s,(mod(j,8.)+v)/8.),log2(max(1.,64.*PX/h))).r;}
      vec3 scene(vec2 u){
        float fy=-.7,h=.062*uB,cy=.12,n=cells(2.),t,j,d,b;
        if(u.y<fy){
          float q=fy-u.y,z=.42/(q+.42);d=max(0.,abs(u.x)*z-uA);
          float y=(1./z-1.)*z*9./uB*1.6;j=floor(y);vec3 r=h3(vec3(j,2,2));
          t=tx(u.x*z/(h*80.)+r.x+(r.y>.5?1.:-1.)*uP*cyc(.25),j,1.-y+j,h*1.1);
          b=.5*exp(-q*1.6);
        }else{
          vec2 p=u-vec2(0,cy);d=p.y>0.?length(p)-uA:abs(p.x)-uA;
          if(d<0.)return c0+c1*.05*ss(-.3,0.,d);
          float y=d/h;j=floor(y);float R=uA+(j+.5)*h,s=p.y>0.?atan(p.x,p.y)*R:sign(p.x)*(1.5707963*R-p.y);
          vec3 r=h3(vec3(j,1,1));t=tx(s/(h*64.)+r.x+(r.y>.5?1.:-1.)*uP*cyc(.25),j,y-j,h);b=1.;
        }
        float a=.5+gn(vec3(u*vec2(1.6,1.6),uP*n),n)*1.1+.55*gn(vec3(u*7.,uP*n),n);
        b*=(.12+a*a*.95)*(.4+.9*exp(-d*1.7));
        return c0+t*mix(c2,c3,clamp(b,0.,1.))*b*1.25+c1*.05*b;}` },

  { id: 'scripture', name: 'Scripture', tag: 'Words', colors: ['#040406', '#26262e', '#8a8a9c', '#ececff'], glow: .3, words: ISAIAH, font: 'Baskerville',
    tex: s => [paintPage(s)],
    params: [['Text size', .5, 2.5, 1.1], ['Worn ink', 0, 1, .55]],
    frag: `vec3 scene(vec2 u){
      float k=1./(3.4*uA),n=cells(2.);vec2 q=u*k+.5;float lod=log2(max(1.,2048.*k*PX));
      vec2 a=q+vec2(-.05,-uP*cyc(.3));float t=textureLod(uT,a,lod).r;
      vec2 b=u*k*1.75+vec2(.31,.2+uP*cyc(.3));float g=textureLod(uT,b,lod+1.2).r;
      vec2 k1=fract(a);float w=vn2(k1*230.)*.6+vn2(k1*90.)*.4;
      vec2 wq=vec2(gn(vec3(u*.9,uP*n),n),0.);
      float L=pow(clamp(.5+1.*gn(vec3(u*vec2(.8,1.1)+wq,uP*n),n)+.4*gn(vec3(u*2.4+3.,uP*n),n),0.,1.),1.5);
      t*=mix(1.,ss(.22,.62,w),uB);
      return c0+c1*(.12+.35*L)*(.7+.6*fbm(u*3.,n,3))+mix(c2,c3,L*L)*t*(.09+1.15*L)+c2*g*.045*(1.-L);}` },
];
