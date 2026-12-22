// Turns a picture into something that can move: finds which way its light streaks run, which
// areas are soft (sky, haze) and which edges must stay put, and picks its four main colors.
const PICTURES = {}; // key -> { image: canvas, colors, maps: { flow name: canvas } }

function blurMap(a, w, h, r) {
  for (let pass = 0; pass < 2; pass++) for (const [n, m, step, line] of [[w, h, 1, w], [h, w, w, 1]]) {
    const out = new Float32Array(a.length);
    for (let j = 0; j < m; j++) {
      let sum = 0;
      const at = i => a[j * line + Math.min(n - 1, Math.max(0, i)) * step];
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) { out[j * line + i * step] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    }
    a = out;
  }
  return a;
}

// Many small, round, separate lights on a dark picture (bokeh, embers, stars)?
// Then returns a map that gives every light its own number (0 = dark background), otherwise null.
function looseLights(lum) {
  const { w, h, v } = lum, seen = new Uint8Array(w * h), round = []; let total = 0, dark = 0;
  for (const x of v) if (x < .2) dark++;
  if (dark < v.length * .6) return null;
  const label = new Int32Array(w * h), next = (p, fn) => { const x = p % w; if (x) fn(p - 1); if (x < w - 1) fn(p + 1); if (p >= w) fn(p - w); if (p < w * (h - 1)) fn(p + w); };
  let edge = [], lights = 0;
  for (let s = 0; s < v.length; s++) {
    if (seen[s] || v[s] < .4) continue;
    const stack = [s]; seen[s] = 1; lights++; let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = p / w | 0; n++; label[p] = lights; edge.push(p);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      next(p, q => { if (!seen[q] && v[q] >= .4) { seen[q] = 1; stack.push(q); } });
    }
    if (n < 4) continue;
    total++;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (n / (bw * bh) > .62 && Math.max(bw, bh) / Math.min(bw, bh) < 1.7 && n < v.length * .05) round.push(n);
  }
  if (round.length < 12 || round.length <= total * .6) return null;
  // Dim pixels around each light belong to it too.
  while (edge.length) { const grown = []; for (const p of edge) next(p, q => { if (!label[q] && v[q] > .06) { label[q] = label[p]; grown.push(q); } }); edge = grown; }
  return label;
}

// Result per pixel: xy = direction and strength (y up), z = softness.
function motionField(lum, flow) {
  const { w, h, v } = lum, N = w * h, fx = new Float32Array(N), fy = new Float32Array(N), asp = w / h;
  const gx = new Float32Array(N), gy = new Float32Array(N), mag = new Float32Array(N), s = blurMap(v, w, h, 1);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; gx[i] = (s[i + 1] - s[i - 1]) / 2; gy[i] = (s[i - w] - s[i + w]) / 2; mag[i] = Math.hypot(gx[i], gy[i]);
  }
  const map = f => Float32Array.from({ length: N }, (_, i) => f(i));
  const edge = blurMap(map(i => Math.min(1, Math.max(0, mag[i] - .018) * 28)), w, h, 3), soft = blurMap(map(i => Math.max(0, 1 - edge[i] * 3)), w, h, 3);
  const pos = i => [(i % w / w * 2 - 1) * asp, 1 - (i / w | 0) / h * 2];
  const fixed = { down: [0, -1], up: [0, 1], left: [-1, 0], right: [1, 0] };
  if (flow === 'auto' && looseLights(lum)) flow = 'up';
  if (flow === 'still') soft.fill(0);
  if (flow === 'outward' || fixed[flow]) {
    for (let i = 0; i < N; i++) {
      const [x, y] = pos(i), r = Math.hypot(x, y);
      [fx[i], fy[i]] = (fixed[flow] || [x / Math.max(r, .3), y / Math.max(r, .3)]).map(c => c * .5);
    }
  } else if (flow === 'auto') {
    const xx = blurMap(map(i => gx[i] ** 2), w, h, 6), yy = blurMap(map(i => gy[i] ** 2), w, h, 6), xy = blurMap(map(i => gx[i] * gy[i]), w, h, 6);
    const sorted = Float32Array.from(mag).sort(), t = Math.max(.004, sorted[N * .97 | 0] * .15), cover = blurMap(map(i => +(mag[i] > t)), w, h, 8);
    let a = 1e-3, b = 0, c = 1e-3, p = 0, q = 0, vx = 0, vy = 0;
    const wt = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const d = xx[i] - yy[i], m = Math.hypot(d, 2 * xy[i]), an = Math.atan2(2 * xy[i], d) / 2, nx = Math.cos(an), ny = Math.sin(an);
      const lerp = (lo, hi, k) => Math.min(1, Math.max(0, (k - lo) / (hi - lo)));
      wt[i] = lerp(.45, .85, m / (xx[i] + yy[i] + 1e-6)) * lerp(.3, .6, cover[i]);
      fx[i] = -ny; fy[i] = nx;
      const [x, y] = pos(i), k = nx * x + ny * y; // least squares: the point all streaks aim at
      a += wt[i] * nx * nx; b += wt[i] * nx * ny; c += wt[i] * ny * ny; p += wt[i] * nx * k; q += wt[i] * ny * k;
      vx += wt[i] * (ny * ny - nx * nx); vy += wt[i] * -2 * nx * ny;
    }
    const det = a * c - b * b, cx = (c * p - b * q) / det, cy = (a * q - b * p) / det;
    let bad = 0, sum = 1e-6;
    for (let i = 0; i < N; i++) { const [x, y] = pos(i), r = Math.hypot(x - cx, y - cy) + .01; bad += wt[i] * ((fy[i] * (x - cx) - fx[i] * (y - cy)) / r) ** 2; sum += wt[i]; }
    const radial = bad / sum < .07 && Math.abs(cx) < asp * 1.5 && Math.abs(cy) < 1.8;
    // Streaks must fill much of the picture; otherwise these are outlines (letters, a cross) and stay put.
    // Streaks that clearly meet in one point are light rays, even when faint.
    const share = sum / N, rays = radial && bad / sum < .03 && share > .15, gate = rays ? 1.8 : Math.min(1, Math.max(0, (share - .3) / .15));
    const main = Math.atan2(vy, vx) / 2, upright = Math.abs(Math.sin(main)) > .6;
    for (let i = 0; i < N; i++) {
      const [x, y] = pos(i), forward = radial ? fx[i] * (x - cx) + fy[i] * (y - cy) : upright ? -fy[i] : fx[i], k = Math.min(1, gate * wt[i]) * Math.sign(forward);
      fx[i] *= k; fy[i] *= k;
    }
  }
  return [blurMap(fx, w, h, 3), blurMap(fy, w, h, 3), soft];
}

function analysePicture(image) {
  const h = 160, w = Math.max(32, Math.min(640, Math.round(h * image.width / image.height)));
  const [c, x] = newCanvas(w, h); x.drawImage(image, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h).data, v = new Float32Array(w * h);
  for (let i = 0; i < v.length; i++) v[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
  // Colors: average of four brightness groups, vivid pixels count more.
  const order = Array.from(v.keys()).sort((a, b) => v[a] - v[b]), at = [[0, .15], [.35, .65], [.75, .93], [.985, 1]];
  const colors = at.map(([from, to]) => {
    const s = [0, 0, 0, 0];
    for (let k = from * v.length | 0; k < Math.ceil(to * v.length); k++) {
      const rgb = [0, 1, 2].map(j => px[order[k] * 4 + j]), wt = 8 + Math.max(...rgb) - Math.min(...rgb);
      rgb.forEach((n, j) => s[j] += n * wt); s[3] += wt;
    }
    return '#' + [0, 1, 2].map(j => Math.round(s[j] / s[3]).toString(16).padStart(2, '0')).join('');
  });
  return { image, colors, lum: { w, h, v }, maps: {} };
}
function motionMap(pic, flow) {
  if (pic.maps[flow]) return pic.maps[flow];
  const { w, h } = pic.lum, f = motionField(pic.lum, flow), [c, x] = newCanvas(w, h), d = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) d.data.set([f[0][i] * 127 + 128, f[1][i] * 127 + 128, f[2][i] * 255, 255], i * 4);
  x.putImageData(d, 0, 0);
  return pic.maps[flow] = c;
}
function emptyPicture() {
  const [c, x] = newCanvas(1920, 1080), g = x.createRadialGradient(960, 540, 0, 960, 540, 1100);
  g.addColorStop(0, '#5a5a66'); g.addColorStop(1, '#141418'); x.fillStyle = g; x.fillRect(0, 0, 1920, 1080);
  x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(710, 300, 500, 340); x.beginPath(); x.moveTo(960, 400); x.lineTo(960, 540); x.moveTo(890, 470); x.lineTo(1030, 470); x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 84px Helvetica Neue, sans-serif'; x.textAlign = 'center'; x.fillText('Add your picture', 960, 790);
  return c;
}
const pictureOf = d => PICTURES[d.image] || (PICTURES[''] ??= analysePicture(emptyPicture()));

// The rebuilt picture: every shape from fit.rs is one instance. Colors and weights are added up here
// and divided afterwards, so shapes can move without leaving holes. Drawn twice for endless flow:
// each copy jumps back only while it is invisible.
const SHAPES_VERT = COMMON + `
uniform float uImg,uSharp,uSize,uLights;uniform vec4 uMove[8];uniform float uGrab[8];
out vec2 vq;flat out vec4 vc;flat out float vk;
// Dragged parts: travelling in small steps bends the picture like rubber, so it never tears or folds over.
vec2 bend(vec2 p){
  for(int i=0;i<8;i++)if(uGrab[i]>0.){vec4 m=uMove[i];
    for(float k=0.;k<16.;k++)p+=m.zw/16.*ss(uGrab[i]+.5*length(m.zw),uGrab[i]*.5,length(p-m.xy-m.zw*k/16.));}
  return p;}
void main(){
  int id=gl_InstanceID/2;ivec2 at=ivec2(id%1024*3,id/1024);
  vec4 a=texelFetch(uT,at,0),b=texelFetch(uT,at+ivec2(1,0),0);vec4 g=texelFetch(uT,at+ivec2(2,0),0);
  float s=max(1.,uR.x/uR.y/uImg);vec2 p=(a.xy-.5)*2.*s*vec2(uImg,1.),h=p;
  bool base=b.y<2e-4;vec3 m=textureLod(uT2,clamp(a.xy,0.,1.),0.).xyz;
  vec2 f=(m.xy*255.-128.)/127.;f*=ss(.02,.12,length(f));
  float move=1.-uD*ss(1.,.25,length(p*vec2(.75,1.))),n=cells(1.4),lf=length(f),e=1.;
  if(!base){
    vec2 dir=lf>0.?f/lf:vec2(1,0);
    float ph=uP*cyc(3.)+.5*float(gl_InstanceID%2)+.9*gn(vec3(p*.9,0.),3.)+min(1.,lf*3.)*1.1*gn(vec3(dot(h,vec2(-dir.y,dir.x))*9.,dot(h,dir)*.5,1.),3.);
    if(uLights>.5)ph=uP*cyc(.8+1.6*g.z)+.5*float(gl_InstanceID%2)+g.y;
    ph=fract(ph);e=max(1e-3,ss(.12,.88,1.-abs(2.*ph-1.)));
    p+=uA*move*(ph-.5)*(f*.6+m.z*(1.-min(1.,lf*3.))*vec2(.13,.02));
    if(uLights>.5){p=h;if(g.y>=0.){p+=uA*move*(vec2(.12*(g.z-.5),.7)*(ph-.5)+.03*vec2(wav(1.,g.z),0.));e*=30.;}}
    else p+=vec2(gn(vec3(h*1.3,uP*n),n),gn(vec3(h*1.3+17.,uP*n),n))*.04*uA*move*m.z;
  }
  mat2 J=mat2(1);if(!base){vec2 t=bend(h);J=mat2(bend(h+vec2(.004,0))-t,bend(h+vec2(0,.004))-t)/.004;p+=t-h;}
  float cam=1.-uC*(.045+.022*cos(TAU*uP));
  p=(p-.016*uC*vec2(sin(TAU*uP),.5*sin(TAU*2.*uP)))/cam;
  vec2 r=max(vec2(a.w,b.x)*2.*s/cam*(base?1.3:uSize),vec2(PX*1.5)),c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,d=vec2(cos(a.z),sin(a.z));
  vq=c;vk=base?4.:4.*uSharp;vc=vec4(base&&uLights>.5?vec3(0):vec3(b.zw,g.x),b.y*e);
  p+=J*(d*c.x*r.x+vec2(-d.y,d.x)*c.y*r.y);
  gl_Position=vec4(p*uZoom*vec2(uR.y/uR.x,1.),0,1);
}`;
const SHAPES_FRAG = `#version 300 es
precision highp float;in vec2 vq;flat in vec4 vc;flat in float vk;out vec4 o;
void main(){float w=vc.a*pow(max(0.,1.-dot(vq,vq)),vk);o=vec4(vc.rgb*w,w);}`;
const PICTURE_COMMON = `
    // Undo the highlight roll-off of the final pass, so an untouched picture keeps its colors.
    vec3 lin(vec3 c){c=pow(c,vec3(2.2));return mix(c,.55+.45*atanh(clamp((c-.55)/.45,0.,.97)),step(.55,c));}
    vec3 lights(vec3 c,vec2 u){
      float n=cells(1.4),l=dot(c,vec3(.3,.59,.11)),n2=cells(5.);
      c*=1.+uB*(.14*gn(vec3(u*.9+5.,uP*n),n)+.55*ss(.2,.8,l)*gn(vec3(u*7.,uP*n2),n2));
      return mix(c,pal(pow(clamp(l,0.,1.),.45)),uE);}`;

SCENES.unshift({
  id: 'picture', name: 'Your Picture', tag: 'Picture', colors: ['#141418', '#33333a', '#5a5a66', '#ffffff'], glow: .15, vignette: 0, count: 260, amount: 0,
  tex: d => { const p = pictureOf(d); return [p.image, motionMap(p, d.flow)]; },
  params: [['Flow', 0, 2, 1], ['Light shimmer', 0, 2, 1], ['Camera movement', 0, 2, 1], ['Keep middle still', 0, 1, 0], ['Recolor', 0, 1, 0], ['Edge sharpness', 1, 4, 1.6], ['Shape size', .2, 2, 1]],
  shapes: PICTURE_COMMON + `vec3 scene(vec2 u){vec4 s=texelFetch(uT,ivec2(gl_FragCoord.xy),0);return lights(lin(clamp(s.rgb/max(s.a,1e-9),0.,1.)),u);}`,
  frag: PICTURE_COMMON + `
    vec3 pic(vec2 p,vec2 k,float l){vec2 q=1.-abs(1.-mod(p*k+.5,2.));return lin(textureLod(uT,q,l).rgb);}
    vec3 scene(vec2 u){
      vec2 ts=vec2(textureSize(uT,0));float ia=ts.x/ts.y,s=max(1.,uR.x/uR.y/ia);
      vec2 k=.5/(vec2(ia,1.)*s);float lod=log2(max(1.,ts.y*k.y*PX));
      float move=1.-uD*ss(1.,.25,length(u*vec2(.75,1.)));
      vec2 b=u*(1.-uC*(.045+.022*cos(TAU*uP)))+.016*uC*vec2(sin(TAU*uP),.5*sin(TAU*2.*uP));
      vec3 m=texture(uT2,b*k+.5).xyz;vec2 f=(m.xy*255.-128.)/127.;f*=ss(.02,.12,length(f));
      float n=cells(1.4);
      vec2 w=vec2(gn(vec3(b*1.3,uP*n),n),gn(vec3(b*1.3+17.,uP*n),n));
      vec2 d=uA*move*(f*.5+m.z*(1.-min(1.,length(f)*3.))*vec2(.13,.02));
      b+=w*.035*uA*move*m.z;
      // Two copies slide along the flow; each jumps back only while it is invisible.
      float ph=uP*cyc(3.)+vn2(u*.9),p1=fract(ph),p2=fract(ph+.5),a=ss(.2,.8,abs(2.*p1-1.)),e=1.-a;
      vec3 A=pic(b-d*(p1-.5),k,lod),B=pic(b-d*(p2-.5),k,lod),c=A*e+B*a;
      vec3 av=pic(b,k,max(lod,log2(ts.y*k.y*.12)));
      c=max(vec3(0),mix(c,av+(c-av)/sqrt(a*a+e*e),ss(.05,.25,length(d))));
      return lights(c,u);}`,
  part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);float l=fract(r.y+uP*cyc(.4+.7*q.x)),z=mix(.003,.02,pow(q.y,4.));
      vec2 p=vec2((r.x*2.-1.)*EX*1.05+.06*wav(1.,q.z),mix(-1.05,1.05,l)*EY);
      col=mix(c2,c3,s.x)*mix(.15,1.6,s.y*s.y)*ss(0.,.15,l)*ss(1.,.85,l)*(.75+.25*wav(3.,s.z));shp=vec3(0,.6,0);quad(p,vec2(1,0),vec2(z),c);}`,
});
