// Modifiers change the finished picture of any visual. Each one is off until it is added.
// [id, name, [[label, min, max, start, step] or [label, [[value, name], ...], start], ...at most 3]]
const MODS = [
  ['place', 'Move and turn', [['Left / right', -1, 1, 0], ['Up / down', -1, 1, 0], ['Turn', -180, 180, 0, 1]]],
  ['mirror', 'Mirror', [['Direction', [[1, 'Sideways'], [2, 'Up–down'], [3, 'Both']], 1]]],
  ['kaleido', 'Kaleidoscope', [['Mirrors', 3, 16, 6, 1], ['Zoom', .4, 2.5, 1], ['Turning', 0, 1, 1, 1]]],
  ['tiles', 'Tiles', [['Count', 2, 8, 3, 1], ['Gap', 0, 1, 0]]],
  ['wave', 'Waves', [['Strength', 0, 1, .3], ['Wave size', .2, 2, .8]]],
  ['twist', 'Swirl', [['Strength', -2, 2, .7], ['Movement', 0, 1, .3]]],
  ['lens', 'Lens', [['Bend', -1, 1, .5]]],
  ['flute', 'Fluted glass', [['Ribs', 6, 90, 34, 1], ['Strength', 0, 1, .45], ['Direction', [[0, 'Upright'], [1, 'Flat']], 0]]],
  ['pixel', 'Mosaic', [['Block size', .01, .3, .06], ['Edges', 0, 1, .3]]],
  ['camera', 'Camera movement', [['Zoom', 0, 1, .4], ['Sway', 0, 1, .4], ['Turn', 0, 1, 0]]],
  ['blur', 'Soft focus', [['Amount', 0, 1, .35], ['Keep middle sharp', 0, 1, 0]]],
  ['streak', 'Motion blur', [['Length', 0, 1, .35], ['Direction', -90, 90, 0, 1]]],
  ['burst', 'Zoom blur', [['Length', 0, 1, .4]]],
  ['split', 'Color split', [['Strength', 0, 1, .3]]],
  ['color', 'Color mix', [['Shift colors', -180, 180, 0, 1], ['Color strength', 0, 2, 1.2], ['Contrast', .5, 2, 1.1]]],
  ['cycle', 'Changing colors', [['Range', 0, 180, 40, 1]]],
  ['sweep', 'Light sweep', [['Strength', 0, 2, .8], ['Width', .05, 1, .3], ['Direction', -90, 90, 25, 1]]],
  ['leak', 'Light leaks', [['Strength', 0, 2, .8]]],
  ['dust', 'Floating dust', [['Amount', 0, 1, .4], ['Size', .3, 3, 1]]],
  ['calm', 'Dark middle for lyrics', [['Darkness', 0, 1, .55], ['Size', .3, 1.6, .9]]],
  ['frame', 'Frame', [['Width', 0, .5, .08], ['Round corners', 0, .5, .08], ['Softness', 0, 1, 0]]],
  ['lines', 'Screen lines', [['Strength', 0, 1, .35], ['Lines', 40, 540, 220, 10]]],
];
const modStart = params => params.map(p => Array.isArray(p[1]) ? p[2] : p[3]);
// Stored data may be old or damaged: keep known modifiers and values inside their range.
function cleanMods(raw) {
  const out = {};
  for (const [id, , params] of MODS) if (Array.isArray(raw?.[id])) out[id] = params.map((p, i) => {
    const v = raw[id][i], start = modStart(params)[i];
    if (!Number.isFinite(v)) return start;
    return Array.isArray(p[1]) ? (p[1].some(o => o[0] === v) ? v : start) : Math.min(p[2], Math.max(p[1], v));
  });
  return out;
}
// One vec4 per modifier: its values, and 1 in w when it is on.
const modUniforms = mods => Object.fromEntries(MODS.map(([id]) => [`m_${id}`, mods[id] ? [0, 1, 2].map(i => mods[id][i] ?? 0).concat(1) : [0, 0, 0, 0]]));

const MOD_FRAG = COMMON + MODS.map(([id]) => `uniform vec4 m_${id};`).join('') + `
out vec4 o;
float lod;
// Outside the picture its mirror image goes on, so no edge ever shows.
vec3 take(vec2 p){vec2 v=1.-abs(1.-mod(p*vec2(uR.y/uR.x,1.)*.5+.5,2.));return textureLod(uT,v,lod).rgb;}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){
  vec2 u=(gl_FragCoord.xy*2.-uR)/uR.y,p=u;float A=uR.x/uR.y,px=2./uR.y,scale=1.,shade=1.;lod=0.;
  if(m_flute.w>.5){
    float k=m_flute.x*.5/A,x=m_flute.z>.5?p.y:p.x,f=fract(x*k)-.5,d=f*(.4+1.6*abs(f))*m_flute.y*3.2/k;
    if(m_flute.z>.5)p.y-=d;else p.x-=d;shade*=1.-m_flute.y*(.16+.75*f*abs(f)*2.);scale*=1.+m_flute.y;}
  if(m_pixel.w>.5){vec2 g=p/m_pixel.x,f=abs(fract(g)-.5);p=(floor(g)+.5)*m_pixel.x;shade*=1.-m_pixel.y*.8*ss(.5-max(.08,px/m_pixel.x),.5,max(f.x,f.y));scale*=m_pixel.x/px*.6;}
  if(m_lens.w>.5){float r2=dot(p,p)/(1.+A*A),b=m_lens.x;p*=b>0.?mix(1.,.45+.55*r2,b):1.-b*1.4*r2;}
  if(m_wave.w>.5){float k=3.2/m_wave.y,a=m_wave.x*.22*m_wave.y;p+=a*vec2(sin(p.y*k+TAU*uP*cyc(1.))+.4*sin(p.y*k*2.3-TAU*uP*cyc(2.)),.7*sin(p.x*k*.9+TAU*(uP*cyc(1.)+.3)));}
  if(m_twist.w>.5){float r=length(p);p*=rot((m_twist.x+m_twist.y*.7*wav(.5,0.))*exp(-r*1.1)*2.2);}
  if(m_tiles.w>.5){float n=m_tiles.x;vec2 g=(p*vec2(1./A,1.)*.5+.5)*n,c=floor(g),f=g-c;float e=min(min(f.x,1.-f.x)*A,min(f.y,1.-f.y));
    f=mix(f,1.-f,mod(c,2.));p=(f*2.-1.)*vec2(A,1.);shade*=m_tiles.y>0.?ss(m_tiles.y*.12-px*n*.5,m_tiles.y*.12+px*n*.5,e):1.;scale*=n;}
  if(m_kaleido.w>.5){float n=m_kaleido.x,w=TAU/n,r=length(p)/m_kaleido.y,a=atan(p.y,p.x)+m_kaleido.z*TAU*uP*cyc(.15);a=abs(mod(a,w)-w*.5);p=r*vec2(cos(a),sin(a));p+=vec2(.12,.0)-.18*vec2(cos(TAU*uP),sin(TAU*uP));scale/=m_kaleido.y;}
  if(m_mirror.w>.5){if(m_mirror.x!=2.)p.x=-abs(p.x);if(m_mirror.x>1.5)p.y=abs(p.y);}
  if(m_place.w>.5)p=(p-vec2(m_place.x*A,m_place.y))*rot(radians(m_place.z));
  if(m_camera.w>.5){p*=1.-m_camera.x*(.17+.13*wav(.5,-.25));p-=m_camera.y*.10*vec2(wav(.5,0.),.6*wav(1.,.2));p*=rot(m_camera.z*.16*wav(.5,.1));}
  // Soft focus, motion blur and zoom blur share the same samples.
  float keep=mix(1.,ss(.25,1.35,length(u*vec2(.8,1.))),m_blur.y),R=m_blur.w*sq(m_blur.x)*.5*keep,L=m_streak.w*sq(m_streak.x)*1.5,B=m_burst.w*m_burst.x*.55,C=m_split.w*m_split.x*.035;
  vec2 dir=vec2(cos(radians(m_streak.y)),sin(radians(m_streak.y)));
  int N=R+L+B>0.?48:1;float n=float(N),gap=max(R*2./sqrt(n),max(L,B*length(p))/n*1.4);
  lod=max(0.,log2(max(scale,gap/px*1.3)));vec3 c=vec3(0);
  for(int i=0;i<N;i++){
    float f=float(i),a=f*2.39996,s=(f+.5)/n-.5,t=fract(f*.61803+.5)-.5,q=fract(f*.75488+.5);
    vec2 v=N>1?p+R*sqrt((f+.5)/n)*vec2(cos(a),sin(a))+dir*L*(R>0.?t:s)-p*B*(R+L>0.?q:s+.5):p;
    if(C>0.)c+=vec3(take(v*(1.+C)).r,take(v).g,take(v*(1.-C)).b);else c+=take(v);
  }
  c*=shade/n;
  float hue=radians(m_color.w*m_color.x+m_cycle.w*m_cycle.x*wav(.5,0.));
  if(hue!=0.){vec3 k=vec3(.57735);float h=cos(hue);c=max(c*h+cross(k,c)*sin(hue)+k*dot(k,c)*(1.-h),0.);}
  if(m_color.w>.5){float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,m_color.y),0.);c=.18*pow(c/.18+1e-6,vec3(m_color.z));}
  if(m_lines.w>.5){float y=u.y*m_lines.y*.5;c*=1.-m_lines.x*(.5+.5*cos(TAU*y))*ss(1.,.35,m_lines.y*px*.5);}
  if(m_sweep.w>.5){vec2 d=vec2(cos(radians(m_sweep.z)),sin(radians(m_sweep.z)));float w=m_sweep.y,far=A+1.+w*2.5,x=(dot(u,d)-mix(-far,far,fract(uP*cyc(.5))))/w,b=exp(-x*x*3.)*m_sweep.x;c=c*(1.+1.6*b)+mix(c2,c3,.6)*.10*b;}
  if(m_leak.w>.5){float z=cells(1.2),e=ss(.35,1.5,length(u*vec2(1./A,.75))*1.25),a=.5+gn(vec3(u*.55+3.,uP*z),z),b=.5+gn(vec3(u*.4+9.,uP*z),z);c+=(mix(c1,c2,.7)*ss(.35,1.,a)*1.3+mix(c2,c3,.55)*ss(.5,1.05,b)*.8)*e*m_leak.x;}
  if(m_dust.w>.5)for(float l=0.;l<3.;l++){
    float K=2.6+l*2.4;vec2 g=u*K+l*7.,i=floor(g);
    for(float y=-1.;y<2.;y++)for(float x=-1.;x<2.;x++){
      vec3 r=h3(vec3(i+vec2(x,y),80.+l)),s=h3(vec3(i+vec2(x,y),90.+l));if(s.x>m_dust.x*.9+.05)continue;
      vec2 v=g-i-vec2(x,y)-.5-(r.xy-.5)*.6-.42*vec2(wav(.5,r.x),wav(.5,r.y))-.1*vec2(wav(2.,s.y),0.);float w=(.012+.05*s.z*s.z)*m_dust.y*K*.45,d=length(v);w=max(w,px*K);
      c+=mix(c2,c3,.7)*.95*ss(w,w*.35,d)*(.45+.55*wav(1.,r.z))*(1.-.6*s.z);}}
  if(m_calm.w>.5)c*=1.-m_calm.x*exp(-pow(length(u*vec2(.62,1.))/(m_calm.y*.9),3.));
  if(m_frame.w>.5){float w=m_frame.x,r=min(m_frame.y,.98*(1.-w)),e=max(px,m_frame.z*.35);c*=ss(e*.5,-e*.5,box(u,vec2(A,1.)-w-r)-r+e*.5*step(px*2.,e));}
  o=vec4(max(c,0.),1);
}`;
