// More visuals. Same rules as scenes.js: everything is a function of uP and repeats after one loop.

// A page of a hymn book, drawn with code: staves, notes and the words below them.
function paintHymn(s) {
  const W = 1024, H = 2048, [c, x] = newCanvas(W, H), words = s.words.split(/\s+/).filter(Boolean);
  let seed = 7, at = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  x.fillStyle = x.strokeStyle = '#fff'; x.textBaseline = 'middle';
  const staves = 8, gap = 15, step = H / staves;
  for (let n = 0; n < staves; n++) {
    const top = n * step + 62, left = 54, right = W - 54, lines = [0, 1, 2, 3, 4].map(i => top + i * gap);
    x.lineWidth = 2; x.globalAlpha = .75;
    for (const y of lines) { x.beginPath(); x.moveTo(left, y); x.lineTo(right, y); x.stroke(); }
    x.globalAlpha = 1; x.fillRect(left - 3, top - 1, 5, gap * 4 + 2);
    const bars = 4, first = left + 40, bw = (right - first) / bars;
    let level = 4;
    for (let b = 0; b < bars; b++) {
      const bx = first + b * bw; x.fillRect(bx + bw - 2, top, 2.5, gap * 4);
      const count = [2, 3, 4, 4, 6][rnd() * 5 | 0], notes = [];
      for (let i = 0; i < count; i++) {
        level = Math.min(8, Math.max(0, level + Math.round((rnd() - .5) * 5)));
        notes.push([bx + 24 + i * (bw - 36) / count, top + gap * 4 - level * gap / 2]);
      }
      const up = notes.reduce((t, p) => t + p[1], 0) / count > top + gap * 2, joined = count === 6;
      notes.forEach(([nx, ny], i) => {
        x.save(); x.translate(nx, ny); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, gap * .62, gap * .43, 0, 0, 7);
        if (count === 2) { x.lineWidth = 3.4; x.stroke(); } else x.fill(); x.restore();
        const sx = nx + (up ? 1 : -1) * gap * .54, pair = notes[i % 2 ? i - 1 : i + 1];
        const end = joined ? (up ? Math.min(ny, pair[1]) - gap * 2.7 : Math.max(ny, pair[1]) + gap * 2.7) : ny + (up ? -1 : 1) * gap * 3;
        x.fillRect(sx - 1.2, Math.min(ny, end), 2.4, Math.abs(end - ny));
        if (joined && i % 2 === 0) x.fillRect(sx - 1.2, end - (up ? 0 : 7), pair[0] - nx + 2.4, 7);
      });
      if (words.length) {
        x.textAlign = 'center'; let size = 23; x.font = `${size}px ${fontOf(s.font)}`;
        const part = [words[at++ % words.length], words[at++ % words.length]].join('   ');
        const w = x.measureText(part).width; if (w > bw - 10) x.font = `${size * (bw - 10) / w}px ${fontOf(s.font)}`;
        x.fillText(part, bx + bw / 2, top + gap * 4 + 52);
      }
    }
  }
  return c;
}

SCENES.push(
  { id: 'eternal', name: 'Eternal', tag: 'Color', colors: ['#030304', '#33363c', '#a9abad', '#ffffff'], glow: .2, vignette: .2,
    params: [['Width', .3, 3, 1], ['Color fringe', 0, 2, 1], ['Softness', 0, 1, .5]],
    frag: FLOW + `float band(vec2 u,vec2 v){
        // Wide soft curtains that slide past each other.
        float a=both(n2(vec2(u.x-v.x*tw.x,u.y*.22),tk.x),n2(vec2(u.x-v.x*tw.y,u.y*.22),tk.y));
        float b=both(n2(vec2(u.x*2.3+v.x*1.4*tw.x,u.y*.35+4.),tk.x),n2(vec2(u.x*2.3+v.x*1.4*tw.y,u.y*.35+4.),tk.y));
        float c=both(n2(vec2(u.x*.7+9.,u.y*.8+v.x*tw.x),tk.x),n2(vec2(u.x*.7+9.,u.y*.8+v.x*tw.y),tk.y));
        return ss(-.55*mix(.35,1.3,uC),.75*mix(.5,1.3,uC),a*1.1+b*.55+c*.45);}
      vec3 scene(vec2 u){
        wind(.6);vec2 p=vec2(u.x*1.5/uA+3.,u.y);float o=.055*uB/uA;
        vec3 v=vec3(band(p-vec2(o,0),vec2(2.2,0)),band(p,vec2(2.2,0)),band(p+vec2(o,0),vec2(2.2,0)));
        return vec3(pal(v.r).r,pal(v.g).g,pal(v.b).b);}` },

  { id: 'overflow', name: 'Overflow', tag: 'Color', colors: ['#0a2a4a', '#2a78b0', '#7fc0e0', '#eef4f2'], glow: .05,
    params: [['Flake size', .4, 2.5, 1], ['Direction', 0, 180, 40], ['Movement', 0, 2, 1]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Many torn, wet flakes of color, one over the other like scales.
      float S=.40*uA,aa=PX/S;vec2 p=u*rot(radians(-uB))/S;vec3 col=c0;
      for(float l=0.;l<6.;l++){
        vec2 v=p*vec2(.62,1.)+vec2(l*3.7,l*5.3)+uC*vec2(.42*wav(.5,l*.17),.10*wav(1.,l*.23)),i=floor(v);float sh=0.,m=0.;vec3 k=vec3(0);
        for(float y=-1.;y<2.;y++)for(float x=-1.;x<2.;x++){
          vec2 o=i+vec2(x,y);vec3 r=h3(vec3(o,60.+l)),s=h3(vec3(o,70.+l));if(r.z<.20)continue;
          vec2 d=(v-o-.5-(r.xy-.5)*.7)/vec2(1.,1.)*vec2(1.4,1.);
          float e=length(d/vec2(1.05,.60+.18*s.x))-.80;if(e>.75)continue;
          vec2 g=v*3.1+r.xy*40.;e+=.17*n2(g*.55,l)+.085*n2(g*1.6,l+9.)+.030*n2(g*4.6,l+18.);
          sh=max(sh,ss(.34,-.15,e+.10*(d.x*.4+d.y)));float in_=ss(aa,-aa,e*.7);
          if(in_>0.){float t=.12+.78*s.y,wash=.5+.5*n2(g*.8+3.,l+5.),rim=ss(-.16,-.01,e);
            k=pal(clamp(t+.20*(wash-.5)+.12*d.x,0.,1.))*(.88+.20*wash)*(1.-.22*rim+.16*ss(-.05,-.005,e));m=in_;}
        }
        col=mix(col*(1.-.42*sh),k,m);
      }
      return col;}` },

  { id: 'turrell', name: 'Inner Room', tag: 'Light', colors: ['#0a1470', '#1f5fae', '#3fb8b0', '#c8f4e4'], glow: .25, vignette: .1,
    params: [['Steps', 4, 24, 13], ['Depth', .05, .6, .22], ['Shine', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      // A corridor of frames; color travels through it from the far end to the viewer.
      vec2 p=u/vec2(EX,EY),a=abs(p);float m=max(a.x,a.y),t=clamp((1.-m)/(1.-uB),0.,1.),k=t*uA,i=floor(k),f=k-i;
      bool side=a.x>a.y;float along=side?p.y:p.x,wall=side?.72:(p.y<0.?1.12:.52);
      if(m<uB){float g=length(p/uB);return mix(c0*.75,mix(c1,c2,.35),.35*ss(1.3,0.,g)*(.7+.3*wav(1.,0.)));}
      float z=(i+.5)/uA,w=.5+.5*sin(TAU*(z*.85-uP*cyc(.6))),w2=.5+.5*sin(TAU*(z*1.7-uP*cyc(1.1)+.3));
      vec3 c=mix(mix(c0,c1,ss(.0,.55,z+.25*w)),c2,clamp(w*.75*ss(.05,.7,z)+.25*z,0.,1.));
      c=mix(c,c3,uC*.38*w2*w*(side?.55:1.)*(1.-.5*z));
      float px=PX*uA/(1.-uB)*1.2;
      return c*wall*(1.-.30*along*along)*(.82+.26*f)*(1.-.34*ss(.16+px,0.,f))+c3*uC*.10*ss(px*1.5,0.,abs(f-1.+px))*(.3+w);}` },

  { id: 'analogue', name: 'Analogue', tag: 'Shapes', colors: ['#020204', '#f0685c', '#5a86f0', '#f2d8ff'], glow: .4,
    params: [['Block size', .5, 2.5, 1], ['Screen lines', 0, 1, .5], ['Movement', 0, 2, 1]],
    frag: `vec3 layer(vec2 u,float l,vec3 tint,float dx){
        float H=(.20+.07*l)*uA,y=u.y/H+l*3.3,j=floor(y),fy=y-j-.5;vec3 q=h3(vec3(j,l,20));bool thin=q.x>.62;
        float P=(thin?.95:.62)*uA*(1.+.5*q.y),x=(u.x+dx+uC*(.22*wav(.5+q.z,q.y)+.05*wav(3.,q.x)))/P+q.z*9.,i=floor(x),fx=x-i-.5;vec3 r=h3(vec3(i,j,30.+l));
        if(r.x<.46)return vec3(0);
        vec2 b=vec2(P*(thin?.36:.30)*(.6+.4*r.y),thin?.014*uA:H*(.30+.17*r.z)),d=vec2(fx*P-(r.y-.5)*.12*P,(fy-(r.z-.5)*.1)*H);
        float e=box(d,b-.012*uA)-.012*uA,lines=1.-uB*(.5+.5*cos(TAU*u.y*62./uA))*ss(1.,.4,PX*62./uA);
        return tint*(ss(PX*1.5,-PX*1.5,e)*lines*(.62+.38*ss(-b.x,b.x,d.x))*(.8+.2*wav(4.,r.y))+.05*exp(-max(e,0.)*22.)*ss(.5,.36,abs(fx))*ss(.5,.36,abs(fy)));}
      vec3 scene(vec2 u){
        u.x+=.006*uC*sin(u.y*40.+TAU*uP*cyc(6.))*ss(.93,1.,wav(3.,.1));vec3 c=c0;
        for(float l=0.;l<3.;l++){vec3 t=l<1.?c1:l<2.?c2:mix(c1,c3,.55);c+=layer(u,l,t*vec3(1.,.55,.55),.007)+layer(u,l,t*vec3(0.,.45,.45),-.007);}
        return c*.85;}` },

  { id: 'bigsnow', name: 'Paper Snow', tag: 'Shapes', colors: ['#08080a', '#2c2c30', '#9c9ca2', '#f4f4f6'], glow: .1,
    params: [['Size', .4, 2, 1], ['Blur', 0, 2, 1], ['Turning', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.2);vec3 col=mix(c0,c1*1.25,ss(-.25,.75,gn(vec3(u*.55,uP*n),n)+.15));
      for(float i=0.;i<30.;i++){
        float z=(i+.5)/30.;vec3 r=h3(vec3(i,1,51)),q=h3(vec3(i,2,51)),s=h3(vec3(i,3,51));
        float R=mix(.10,.36,z*z)*(.75+.5*r.z)*uA,bl=PX+uB*(.006+.17*R/uA*sq(z-.55)*3.2),l=fract(r.y+uP*cyc(.3+.5*z));
        vec2 p=u-vec2((fract(i*.618+r.x*.2)*2.-1.)*EX*1.08+.07*wav(1.,q.x),mix(1.,-1.,l)*(EY+R+.1));if(length(p)>R*1.2+bl)continue;
        p=p*rot(q.y*6.+uC*.7*wav(.5,q.z));p.x/=1.-.35*uC*(.5+.5*wav(1.,s.x));
        // Six arms: fold the plane onto one of them.
        float a=abs(mod(atan(p.y,p.x)+PI6,2.*PI6)-PI6),d=length(p);vec2 v=d*vec2(cos(a),sin(a));float e=max(v.y-R*.135,v.x-R);
        float k=ss(bl,-bl,e);vec3 c=s.y>.8?c0*.7:mix(c1,mix(c2,c3,s.z),.25+.75*z);
        col=mix(col,col*.72,ss(bl+.05,-bl,e-.01)*.35);col=mix(col,c*(.86+.18*p.y/R),k*(s.y>.8?.8:.95));
      }
      return col;}`.replaceAll('PI6', '.5235988') },

  { id: 'glowarch', name: 'Warm Arch', tag: 'Color', colors: ['#050203', '#4a1a08', '#d98a4c', '#fff2da'], glow: .3,
    params: [['Width', .3, 1.8, .95], ['Height', .2, 1.8, 1.2], ['Softness', .2, 2.5, 1]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.2);vec2 p=vec2(u.x/uA,(u.y+EY)/uB);float b=1.+.03*wav(1.,0.);
      float d=pow(pow(abs(p.x),2.35)+pow(max(p.y,0.),2.35),1./2.35)/b-1.+.045*gn(vec3(u*.8,uP*n),n);
      float g=1./(1.+exp(d*7.5/uC)),in_=ss(1.1,-.9,d);
      return c0+pal(clamp(g*(.70+.32*in_),0.,1.))*ss(0.,.16,g)*(.92+.08*wav(1.,.2))+c1*.35*exp(-max(d,0.)*3./uC);}` },

  { id: 'hilltiles', name: 'Meadow Mosaic', tag: 'Nature', colors: ['#050a02', '#2f5218', '#4f9ae0', '#b9cf52'], glow: .1,
    params: [['Columns', 2, 14, 8], ['Contrast', 0, 1, .65], ['Flowers', 0, 1, .5]],
    frag: HILLS + `vec3 scene(vec2 u){
      // Pieces of the same meadow, laid out like a quilt; light moves from piece to piece.
      wind(.6);float S=2.*EX/uA;vec2 g=(u+vec2(EX,EY))/S,i=floor(g);vec3 r=h3(vec3(i,12));vec2 big=floor(i*.5);vec3 q=h3(vec3(big,13));
      if(q.z>.72){i=big;r=q;}
      vec2 v=u*1.05+vec2((r.x-.5)*1.1,(r.y-.5)*.62+.02);
      vec3 c=meadow(v,blueSky(v),uC);
      return c*mix(1.,.45+.75*ss(-.75,.85,wav(.7,r.z)+.35*(r.x-.5)),uB);}` },

  { id: 'gloria', name: 'Gloria', tag: 'Cross', colors: ['#4a0a08', '#a8261c', '#e0a050', '#fff0cc'], glow: .2, vignette: .3,
    params: [['Star size', .1, .8, .34], ['Rays', .3, 2, 1], ['Movement', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float r=length(u),n=cells(1.2),a=atan(u.x,u.y)/TAU,g=.5+.5*fbm(u*3.,3.,5);
      vec3 col=mix(c1,c0,ss(.2,2.1,r))*(.90+.16*g);float gold=0.;
      // Engraved rays: thin strokes with tapered ends, in rings around the star.
      for(float l=0.;l<3.;l++){
        float N=floor(44.*uB)*(1.+l),x=(a+.5)*N+l*.5,i=floor(x),f=(x-i-.5)/N*TAU*r;vec3 q=h3(vec3(i,l,14)),s=h3(vec3(i,l,15));
        float k=uA*1.25+.10,A=k+l*.24+.20*q.x,L=.22+.62*q.y,b=clamp((r-A-uC*.035*wav(1.,q.z))/L,0.,1.),w=(.0042+.0035*s.x)*sin(3.1416*pow(b,.6));
        gold=max(gold,ss(PX,-PX,abs(f)-w)*step(.02,b)*step(b,.98)*(.65+.35*wav(2.,s.y)*min(uC,1.)));
        float dots=length(vec2(f,r-A-L-.05-.05*s.z))-.0055;gold=max(gold,ss(PX,-PX,dots)*.9);}
      col=mix(col,mix(c2,c3,.25+.35*g),gold);
      // The star: eight points, each split into a light and a dark side.
      vec2 p=u/uA;float t=atan(p.x,p.y),z=.7853982,h=mod(t+z*.5,z)-z*.5,id=floor(mod(t+z*.5,TAU)/z),big=mod(id,2.)<.5?1.:.62;vec2 v=length(p)*vec2(cos(h),abs(sin(h)));
      float e=(v.y*big+(v.x-big)*.17)*.98,in_=ss(PX/uA,-PX/uA,e),side=step(0.,h),hat=.5+.5*cos((v.x*3.+v.y*9.)*26.);
      col+=c2*.55*exp(-max(e,0.)*7.)*(.85+.15*wav(1.,0.));
      return mix(col,mix(c3*1.05,mix(c0,c1,.35)*.8,side)*(1.+.35*hat*side)*(.92+.1*ss(1.,0.,v.x)),in_);}` },

  { id: 'hymnal', name: 'Hymn Sheets', tag: 'Words', colors: ['#030201', '#3a1d08', '#d08a3c', '#ffe9c4'], glow: .5, words: 'Holy, holy, holy! Lord God Almighty! Early in the morning our song shall rise to Thee; Holy, holy, holy, merciful and mighty! God in three Persons, blessed Trinity!', wordsLabel: 'Words of the hymn', font: 'Georgia',
    tex: s => [paintHymn(s)],
    params: [['Page size', .5, 2.5, 1], ['Light', 0, 2, 1], ['Movement', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      // Columns of music slide slowly past each other; a warm light reads along.
      float W=1.12*uA,x=u.x/W+.5,i=floor(x),f=x-i,n=cells(1.3);vec3 r=h3(vec3(i,2,16));
      float sp=mod(i,2.)<.5?1.:-1.,y=u.y/(W*2.)+r.x+uP*sp*cyc(.18)*step(.01,uC);
      float ink=textureLod(uT,vec2(f*1.06-.03,y),log2(max(1.,1024.*PX*.5/W))).r*step(.03,f)*step(f,.97);
      float l=ss(-.55,.95,gn(vec3(u*vec2(.8,1.1),uP*n),n)+.35*wav(1.,u.x*.18)),d=mix(.6,1.,ss(.05,.35,l));
      vec3 c=mix(c2,c3,l)*ink*(.38+1.75*l*l*uB)*d;
      return c0+c1*.42*l*uB+c+c1*.5*ss(.012,.0,min(f,1.-f)*W)*.3;}` },

  { id: 'atmos', name: 'Deep Waters', tag: 'Nature', colors: ['#020410', '#17305e', '#7f9fd0', '#f4f8ff'], glow: .3,
    params: [['Detail', .4, 2.5, 1], ['Storm', .2, 2, 1], ['Light', .3, 2, 1]],
    frag: FLOW + `float foam(vec2 p,float k,float t){
        // Long torn crests of a stormy sea, seen from far above.
        vec2 w=vec2(n2(p*.6,k),n2(p*.6+7.,k));p+=w*.55*uB;float s=0.,a=.55;
        for(int i=0;i<7;i++){float n=1.-abs(n2(p*vec2(1.,1.5),k))*2.;s+=a*n*n*sign(n);p=mat2(1.75,.75,-.75,1.75)*p+vec2(5.1,2.3)+t*.35;a*=.56;}
        return s;}
      vec3 scene(vec2 u){
        wind(.6);vec2 p=u*vec2(.72,1.45)*uA+2.,v=vec2(.85,.10);
        float a=both(foam(p-v*tw.x,tk.x,tw.x)-.42,foam(p-v*tw.y,tk.y,tw.y)-.42),big=gust(u*.6+5.,vec2(.6,.1),3);
        float t=a*.95+big*.45,c=ss(-.35,.95,t);
        return c0+pal(clamp(c*.95,0.,1.))*(.25+.85*c)*uC+c3*uC*.55*pow(ss(.45,1.25,t),2.);}` },

  { id: 'threecrosses', name: 'Three Crosses', tag: 'Cross', colors: ['#0a0408', '#7a2418', '#ee8a3e', '#ffe6b8'], glow: .35,
    params: [['Cross size', .4, 1.8, 1], ['Sun', .3, 2, 1], ['Clouds', 0, 1, .55]],
    frag: FLOW + `vec3 scene(vec2 u){
      wind(.45);float n=cells(1.3);vec2 s=u-vec2(0.,-.18);float r=length(s*vec2(.72,1.));
      vec3 col=pal(clamp(.10+.78*exp(-r*1.35/uB)+.10*ss(1.2,-.6,u.y),0.,1.));
      vec2 q=vec2(u.x*.55,u.y*1.9)+3.,c=clouds(q,vec2(.8,.02),6);float k=ss(-.25,.75,c.x+(uC-.62)*1.6)*ss(-.65,.0,u.y)*uC*1.25;
      col=mix(col,mix(c0*1.4+c1*.30,mix(c2,c3,exp(-r*1.4)),clamp(.32+c.y*.9+.45*exp(-r*1.5),0.,1.)),clamp(k,0.,1.)*.85);
      vec2 d=normalize(s+1e-4);float ray=ss(.0,1.1,.45+.85*gn(vec3(d*2.6,uP*n),n)+.4*gn(vec3(d*8.,uP*n),n));
      col+=mix(c2,c3,.4)*ray*.42*exp(-r*1.1)*uB*ss(-.5,.1,u.y)+c3*(.85*exp(-r*r*14./uB)+.25*exp(-r*3.2));
      // Hill, wet with light along its edge.
      float hill=-.52-.17*u.x*u.x+.035*sin(u.x*2.3+1.)+.012*sin(u.x*7.)+.006*n2(vec2(u.x*22.,1.),3.),dh=hill-u.y,dd=9.;
      for(float i=-1.;i<2.;i++){float S=(i==0.?.62:.44)*uA,x=i*.78*max(1.,uA*.8),b=-.52-.17*x*x-.05;vec2 p=u-vec2(x,b);p=p*rot(-i*.035);
        float up=box(p-vec2(0,S*.62),vec2(S*.042,S*.62)),ac=box(p-vec2(0,S*.90),vec2(S*.30,S*.040));dd=min(dd,min(up,ac));}
      float m=min(dd,-dh),rim=exp(-max(-m,0.)*70.)*exp(-r*1.6);
      vec3 dark=c0*.55+c2*.55*rim*(dd<-dh?1.:.8)+c1*.10*ss(.5,.0,dh)*(.5+.5*n2(u*vec2(9.,22.),5.));
      return mix(col,dark,ss(PX,-PX,m));}` },

  { id: 'cloudglass', name: 'Clouds in Glass', tag: 'Color', colors: ['#050a5a', '#1f63c0', '#7fc4ec', '#ffffff'], glow: .12, vignette: .1,
    params: [['Ribs', 8, 90, 42], ['Bend', 0, 2, 1], ['Clouds', 0, 1, .5]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Clouds behind a sheet of ribbed, wavy glass.
      wind(.55);float bendx=uB*(.10*sin(u.y*2.6+TAU*uP*cyc(.5))+.045*sin(u.y*5.9-TAU*uP*cyc(1.))),k=uA/(2.*EX),x=(u.x+bendx)*k,f=fract(x)-.5;
      vec2 p=vec2(u.x+bendx-f/k*2.1,u.y+.10*f*uB+.035*sin(x*TAU));
      vec2 c=clouds(p*vec2(.62,.75)+3.,vec2(1.1,.1),6);float d=ss(-.45,.75,c.x+(uC-.5)*1.4+.22*u.x*-1.);
      vec3 col=pal(clamp(.06+.95*d+.20*c.y*d,0.,1.));float aa=PX*k;
      return col*(.86+.26*sin((f+.12)*3.1416))*(1.-.20*ss(.40,.5,abs(f)))+c3*.12*ss(.10+aa,.0,abs(f+.24))*(.25+d);}` },

  { id: 'waves', name: 'Light Waves', tag: 'Light', colors: ['#010208', '#0a2a78', '#3f8cff', '#e8f6ff'], glow: .55,
    params: [['Lines', 6, 48, 28], ['Wave height', 0, 2.5, 1], ['Line width', .4, 3, 1]],
    frag: FLOW + `vec3 scene(vec2 u){
      wind(.6);vec3 c=c0;float N=uA;
      for(float i=0.;i<48.;i++){if(i>=N)break;
        vec3 r=h3(vec3(i,1,17)),q=h3(vec3(i,2,17));float t=(i+.5)/N,y=(t*2.-1.)*EY*1.05,a=uB*(.035+.05*r.x);
        // Three waves per line: a shared swell and two of its own.
        float s1=u.x*1.15+y*1.4-TAU*uP*cyc(.8),s2=u.x*2.1+r.y*6.3-TAU*uP*cyc(1.2+q.x),s3=u.x*4.3+r.z*6.3+TAU*uP*cyc(1.+q.y);
        float h=y+uB*.13*sin(s1)+a*sin(s2)+a*.35*sin(s3),dh=uB*.13*1.15*cos(s1)+a*2.1*cos(s2)+a*.35*4.3*cos(s3),d=abs(u.y-h)/sqrt(1.+dh*dh);
        float g=n2(vec2(u.x*.75+r.x*40.-1.6*tw.x,i),tk.x)*tw.z+n2(vec2(u.x*.75+r.x*40.-1.6*tw.y,i),tk.y)*(1.-tw.z),b=ss(-.10,.55,g*1.35+.05),w=max(.0022*uC*(.4+b),PX*.8);
        c+=mix(c2,c3,b*b)*b*(1.35*exp(-d*d/(w*w))+.10*exp(-d*38./uC))+c1*b*.10*exp(-d*9.);}
      return c;}` },

  { id: 'autumn', name: 'Falling Leaves', tag: 'Nature', colors: ['#1a0a04', '#a8401a', '#e89a2c', '#ffe9b8'], glow: .3,
    params: [['Leaf size', .4, 2, 1], ['Wind', 0, 2, 1], ['Blur', 0, 2, .8]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Low sun behind trees far out of focus.
      vec2 sun=vec2(-.55*EX,.62*EY);float sd=length((u-sun)*vec2(.8,1.));
      vec3 col=mix(c0*1.2,c1*.42,ss(-1.,.9,u.y+.2*n2(u*1.1,3.)))+mix(c2,c3,.5)*(.55*exp(-sd*1.7)+.5*exp(-sd*sd*9.));
      for(float i=0.;i<18.;i++){vec3 r=h3(vec3(i,1,18)),q=h3(vec3(i,2,18));float R=.06+.15*r.z;vec2 o=vec2((r.x*2.-1.)*EX,mix(-.5,1.,q.x)*EY)+vec2(.02*wav(1.,r.y),.012*wav(1.,q.y));
        float d=length(u-o);col+=mix(c1,mix(c2,c3,.3),q.z)*.13*ss(R,R*.88,d)*(.6+.4*ss(R*.4,R,d))*(.75+.25*wav(1.,r.x));}
      for(float i=0.;i<30.;i++){
        float z=(i+.5)/30.;vec3 r=h3(vec3(i,3,18)),q=h3(vec3(i,4,18)),s=h3(vec3(i,5,18));
        float R=mix(.055,.20,z*z)*(.8+.4*r.z)*uA,l=fract(r.y+uP*cyc(.45+.35*z+.3*q.x)),ph=l*(2.+2.*q.y)+q.z; // glides from side to side while it falls
        vec2 o=vec2((fract(i*.618034+.2*r.x)*2.-1.)*EX*1.05+uB*(.16*sin(TAU*ph)+.35*(l-.5)),mix(1.,-1.,l)*(EY+R*1.3)+uB*.035*cos(TAU*ph*2.)),p=u-o;
        float bl=PX+.003+.10*uC*R/uA*sq(z-.6)*6.;if(length(p)>R*1.25+bl)continue;
        p=p*rot(s.x*6.3+uB*.95*cos(TAU*ph));float flip=cos(TAU*(ph*.5+s.y));p.y/=mix(.30,1.,abs(flip));p/=R;
        float t=clamp(p.x*.5+.5,0.,1.),lobes=.07*sin(t*27.)*ss(.05,.3,t)*ss(1.,.7,t),w=.52*sin(3.1416*pow(t,.80))*(1.-.18*t)+lobes,b=bl/R;
        float e=max(abs(p.y)-w,abs(p.x)-1.),stem=max(abs(p.y+.05*(p.x+1.))-.022,abs(p.x+1.12)-.20),k=ss(b,-b,min(e,stem));
        float rib=ss(.030+b,.0,abs(p.y)),v=abs(fract((p.x-abs(p.y)*.95)*4.2)-.5),vein=ss(.09+b*2.,.0,v)*ss(b*3.,-.12,e)*.5;
        vec3 c=mix(mix(c1,c2,s.z),mix(c2,c3,.35),ss(.55,1.,q.x)*.8);float light=.50+.32*flip+.30*exp(-length(o-sun)*.9)+.12*p.y;
        c=c*light*(.88+.20*n2(p*4.+i,6.))*(1.+.30*max(rib,vein))+c3*.10*ss(-.12,0.,e);
        col=mix(col,c*mix(.55,1.05,z),k*mix(.85,1.,z));
      }
      return col;}` },

  { id: 'garden', name: 'The Garden', tag: 'Nature', colors: ['#0a1206', '#4a6a22', '#d8301c', '#fff0e0'], glow: .12,
    params: [['Flowers', .1, 1, .62], ['Flower size', .5, 2, 1], ['Wind', 0, 2, 1]],
    frag: FLOW + `vec3 scene(vec2 u){
      // A hillside full of blossoms; nearer rows are larger and cover the ones behind.
      wind(.6);vec3 col=c0;float Y=u.y/EY;
      for(float j=0.;j<17.;j++){
        float z=j/16.,S=mix(.028,.135,z*z)*uB,base=mix(1.04,-1.16,pow(z,.82))*EY+.045*n2(vec2(u.x*1.3,j*.7),4.)-.05*sin(u.x*.9+1.);
        float d=base+S*1.5-u.y;if(d<-.02||d>S*9.+.1)continue;
        float g=gust(vec2(u.x*.9,base*1.2),vec2(2.0,-.2),2),sh=ss(-.45,.35,gust(vec2(u.x*.40+3.,base*.6),vec2(.9,0.),2)+.08);
        // Leaves of this row.
        vec2 q=vec2((u.x-uC*g*S*.8*ss(S*4.,0.,d))/S,(u.y-base)/S);float bl=vn2(vec2(q.x*2.6+j*9.,q.y*.75+j)),tip=S*(1.0*vn2(vec2(q.x*2.2,j*3.))+.55*vn2(vec2(q.x*5.1,j*5.)))-S*.2;
        float in_=ss(PX*1.5,-PX*1.5,u.y-base-tip);vec3 leaf=mix(c0*1.6,c1,clamp(.15+.75*bl-.10*max(-q.y,0.)+.25*g*uC,0.,1.))*mix(.62,1.05,z);
        col=mix(col,leaf*mix(.45,1.08,sh),in_);
        // Its blossoms, in patches of one color.
        for(float k=0.;k<2.;k++){
          vec2 v=vec2(q.x*(.88+.2*k)+j*7.3+k*3.1,q.y*.95+.6+k*.45),i=floor(v);
          for(float y=-1.;y<1.;y++)for(float x=-1.;x<2.;x++){
            vec2 o=i+vec2(x,y);if(o.y<-1.||o.y>0.)continue;vec3 r=h3(vec3(o,j*2.+k+40.)),s=h3(vec3(o,j*2.+k+90.));
            float patch_=vn2(vec2((o.x/(.88+.2*k)-j*7.3)*S*1.1+3.,j*.45)),kind=fract(patch_*2.7+.25*s.x);
            if(r.z>uA*(.45+.9*vn2(vec2((o.x-j*7.3)*S*1.7,j*.6+9.))))continue;
            vec2 e=v-o-.5-(r.xy-.5)*.75;e.y/=.72;float a=atan(e.y,e.x)+s.y*6.,R=.30+.20*s.z,pt=R*(.80+.20*cos(a*5.)),f=length(e),aa=PX/S*1.4;
            vec3 c=kind<.30?c2:kind<.52?mix(c2,vec3(.42,.16,.72),.78):kind<.72?c3:kind<.88?vec3(1.,.66,.10):mix(c2,c3,.55);
            c=mix(c*(.50+.60*ss(0.,R,f)+.18*e.y/R),kind>.52&&kind<.72?vec3(.95,.65,.10):c*.25,ss(R*.30+aa,R*.30-aa,f));
            col=mix(col,c*mix(.58,1.08,z)*mix(.45,1.1,sh),ss(aa,-aa,f-pt));}}
      }
      return mix(col,mix(c1,c3,.45)*.75,.30*ss(.25,1.05,Y));}` },

  { id: 'dawn', name: 'Dawn Cross', tag: 'Cross', colors: ['#6a2632', '#b85650', '#dc8f86', '#dcd2b4'], glow: .15, vignette: .1,
    params: [['Cross size', .3, 1.4, .8], ['Softness', .2, 2.5, 1], ['Horizon', -1, .2, -.62]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.2),w=gn(vec3(u*vec2(.55,.8),uP*n),n),r=length((u-vec2(0,.95*EY))*vec2(.62,1.));
      vec3 col=mix(c3,c1,ss(.10,1.25,r+.10*w));col=mix(col,c0,.30*ss(.55,1.0,r)*ss(1.75,1.1,r));
      float g=length((u-vec2(0,uC-2.9))*vec2(.55,1.))-2.9;
      vec2 p=u-vec2(0,uC+uA*.98+.012*wav(1.,0.));float b=uB*(.028+.05*ss(.5,-1.1,p.y/uA)),d=crossSd(p,uA*.92,.105);
      col=mix(col,c0*.92+c1*.10,ss(b,-b,d)*(.80+.10*w)*ss(-.02,.16,g+.04));
      float light=.5+.5*wav(1.,.25);vec3 floor_=mix(c2,mix(c1,c2,.4),ss(0.,-.7,g));
      col=mix(col,floor_,ss(.10,-.10,g));
      // The cross mirrors in the ground as a pale path.
      float path=exp(-sq(u.x/(.07+.30*max(-g,0.))/uA))*ss(.04,-.10,g)*exp(g*1.4);
      return mix(col,mix(c2,c3,.55),path*.50*(.8+.2*light))+c3*.05*exp(-g*g*30.);}` },

  { id: 'sanctuary', name: 'Sanctuary', tag: 'Light', colors: ['#2a2218', '#8a7a5e', '#d8c8a4', '#fff6e0'], glow: .15, vignette: .15,
    params: [['Sun height', .2, 1.2, .55], ['Sun movement', 0, 2, 1], ['View', -.6, .6, 0]],
    frag: FLOW + `float bx(vec3 p,vec3 c,vec3 b){vec3 d=abs(p-c)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
      float map(vec3 p){
        // Plain walls with tall openings, like a small chapel of clay.
        float f=p.y,back=max(bx(p,vec3(0,2.,6.2),vec3(9.,2.6,.35)),-bx(p,vec3(1.15,1.2,6.2),vec3(.62,1.62,2.)));
        float left=max(bx(p,vec3(-2.7,2.,3.),vec3(.35,2.6,4.2)),-min(bx(p,vec3(-2.7,1.4,1.4),vec3(2.,1.5,.55)),bx(p,vec3(-2.7,1.4,3.7),vec3(2.,1.5,.55))));
        float wall=bx(p,vec3(3.35,2.,3.4),vec3(.95,2.6,.30)),step_=min(bx(p,vec3(1.15,.10,5.35),vec3(1.05,.10,.55)),bx(p,vec3(1.15,.24,5.65),vec3(.85,.12,.30)));
        return min(min(f,back),min(min(left,wall),min(step_,bx(p,vec3(-.95,.30,4.7),vec3(.62,.30,.28)))));}
      vec3 scene(vec2 u){
        wind(.6);vec3 ro=vec3(.10+uC*.8,1.25,-2.3),rd=normalize(vec3(u.x+.05-uC*.25,u.y*.95+.05,1.75));float t=.1;
        for(int i=0;i<64;i++){float d=map(ro+rd*t);if(d<.0008*t)break;t+=d;if(t>30.)break;}
        vec3 L=normalize(vec3(-1.15,uA*1.05,-.10+.38*uB*wav(.5,0.)));
        if(t>30.)return mix(c2,c3,.75)*1.05;
        vec3 p=ro+rd*t;vec2 e=vec2(.0015,0);float m=map(p);vec3 N=normalize(vec3(map(p+e.xyy),map(p+e.yxy),map(p+e.yyx))-m);
        float s=1.,l=.02;for(int i=0;i<44;i++){float d=map(p+N*.004+L*l);s=min(s,11.*d/l);l+=clamp(d,.02,.35);if(s<.002||l>9.)break;}
        s=clamp(s,0.,1.);s=s*s*(3.-2.*s);
        float ao=0.;for(float i=1.;i<5.;i++)ao+=(i*.13-map(p+N*i*.13))/i;ao=clamp(1.-ao*.75,0.,1.);
        // Leaves outside move in the sunlight; plaster keeps a fine grain.
        vec3 w=p+L*2.;float leaf=ss(-.30,.18,gust(vec2(w.z*1.5+w.x,w.y*1.5),vec2(.30,.12),3)+.10),gr=n2(p.xy*5.+p.z*4.,3.)*.5+n2(p.zy*17.+p.x*9.,4.)*.35;
        float sun=max(dot(N,L),0.)*s*mix(.45,1.,leaf),sky=.5+.5*N.y,bounce=max(dot(N,normalize(vec3(.8,.1,-.3))),0.);
        vec3 a=mix(c1,c2,.45+.10*gr);
        return a*(sun*2.9*c3+ao*(.40*sky+.20+.34*bounce)*mix(c2,vec3(.75,.85,1.),.35)*(1.+.05*wav(1.,.2)))+c3*.02;}` },

  { id: 'strips', name: 'Over Everything', tag: 'Nature', colors: ['#06101c', '#2a5a78', '#d89a5c', '#f6f2e8'], glow: .2,
    params: [['Gap', 0, .1, .012], ['Movement', 0, 2, 1], ['Shade', 0, 1, .3]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Six windows onto creation: cloud, mountain night, dunes, storm, forest hills and water.
      wind(.6);float x=(u.x/EX*.5+.5)*6.,i=floor(clamp(x,0.,5.99)),f=x-i,w=EX/3.;vec2 p=vec2((f-.5)*w,u.y);
      float e=min(f,1.-f)*w,sl=.05*uB*wav(.5,i*.17);p.y+=sl;vec3 c;
      if(i<1.){vec2 k=clouds(p*vec2(1.1,1.3)+3.,vec2(.9,.12),6);c=mix(mix(vec3(.30,.55,.85),vec3(.07,.22,.55),ss(-1.,1.,p.y)),mix(vec3(.5,.57,.68),vec3(1.),clamp(.62+k.y*.9,0.,1.)),ss(-.05,.35,k.x+.12));}
      else if(i<2.){float h=.02-.75*abs(p.x-.08)+.30*f2(vec2(p.x*3.+4.,2.),5.,6),h2=-.42+.22*f2(vec2(p.x*2.6+9.,6.),8.,5);
        c=mix(vec3(.05,.17,.24),vec3(.01,.03,.07),ss(-.3,1.,p.y))+c3*stars(p+i,.16)*ss(-.1,.4,p.y);float n=f2(vec2(p.x*9.+p.y*5.,p.y*9.),3.,5);
        c=mix(c,mix(vec3(.03,.08,.12),vec3(.55,.68,.75),ss(-.05,.30,n+.55*(p.y+.15)+.5*(p.x-.08)))*.75,ss(PX,-PX,p.y-h));c=mix(c,vec3(.008,.025,.035),ss(PX,-PX,p.y-h2-.02*vn2(vec2(p.x*90.,1.))));c+=vec3(.10,.20,.24)*.5*ss(.35,.9,.5+gust(p*vec2(1.,3.)+5.,vec2(.8,0.),4))*ss(.3,-.5,p.y);}
      else if(i<3.){c=mix(mix(c2,c3,.62),mix(c2,c1,.35),ss(-.1,1.1,p.y));
        for(float j=0.;j<4.;j++){float X=p.x*1.3+j*1.7,h=.26-j*.36+.20*sin(X*2.1+j)+.05*sin(X*5.+j*2.),d=h-p.y,s=cos(X*2.1+j);
          vec3 k=mix(c2*.52,mix(c2,c3,.40),ss(-.75,.75,s+.35*sin(X*9.+p.y*8.)*.15))*(.94+.05*sin((p.y+.22*sin(X*3.))*110.+3.*n2(p*5.,2.))*ss(.025,.006,PX));k=mix(k,mix(c2,c3,.6),.45-.13*j);c=mix(c,k*(.72+.10*j),ss(PX,-PX,-d));}
        c+=c3*.06*ss(.45,.9,.5+gust(p*vec2(1.5,5.),vec2(1.6,0.),3));}
      else if(i<4.){vec2 k=clouds(p*vec2(.9,1.2)+7.,vec2(1.2,.05),6);float ph=fract(uP*cyc(1.1)+.3),fl=ss(0.,.004,ph)*exp(-ph*16.)+.6*exp(-sq((ph-.12)*40.));
        c=mix(vec3(.03,.04,.12),vec3(.34,.40,.68),clamp(.45+.5*k.x+.6*k.y,0.,1.))*(.55+1.6*fl);
        float y=p.y,b=.10*sin(y*3.+1.)+.11*(abs(fract(y*2.3)-.5)*2.-.5)+.05*(abs(fract(y*5.9+.2)-.5)*2.-.5)+.02*(abs(fract(y*14.)-.5)*2.-.5),d=abs(p.x-b)*.75;c+=vec3(.85,.9,1.)*fl*(1.6*exp(-d*d/(.004*.004))+.009/(d+.012))*step(-.62,y);
        c=mix(c,vec3(.012,.014,.03),ss(PX,-PX,p.y+.66+.04*sin(p.x*7.)-.015*vn2(vec2(p.x*60.,2.))));}
      else if(i<5.){c=mix(vec3(.72,.80,.72),vec3(.45,.62,.70),ss(0.,1.,p.y));
        for(float j=0.;j<6.;j++){float h=.55-j*.27+.16*sin(p.x*3.+j*2.1)+.05*sin(p.x*8.+j),t=.045+.02*j,q=p.x/t+j*5.,a=floor(q),b=h3(vec3(a,j,23)).x,tree=t*(1.6*b+.6)*(1.-abs(fract(q)-.5)*2.);
          float d=h+tree*.9-p.y,g=n2(p*vec2(26.,34.)/(1.+j*.25)+j*3.,3.),sw=gust(vec2(p.x*1.4+j,p.y),vec2(1.6*uB,0.),2);
          vec3 k=mix(vec3(.05,.13,.03),vec3(.42,.52,.10),clamp(.36+.45*g-.9*max(d,0.)+.30*sw+.34*(.5-abs(fract(q)-.35)*1.8),0.,1.));k=mix(k,vec3(.70,.78,.68),.60*exp(-j*.62));c=mix(c,k,ss(PX,-PX,-d));}}
      else{vec2 q=p*vec2(2.1,2.6)+2.;float h=sea(q,.7,2.4,1.9,14,.6),o=.01;vec2 g=vec2(sea(q+vec2(o,0),.7,2.4,1.9,14,.6)-h,sea(q+vec2(0,o),.7,2.4,1.9,14,.6)-h)/o;vec3 N=normalize(vec3(-g*.6,1.));
        c=mix(vec3(.02,.20,.30),vec3(.20,.62,.70),clamp(.5+.55*dot(N,normalize(vec3(-.5,.8,.3)))-.2,0.,1.))*(.7+.6*h)+vec3(1.,.97,.9)*pow(max(dot(N,normalize(vec3(-.3,.42,.86))),0.),120.)*1.5;}
      c*=1.-uC*.8*ss(.25,1.1,abs(u.y)/EY)*.8;
      return mix(vec3(0),c,ss(uA*.5-PX,uA*.5+PX,e));}` },

  { id: 'beautiful', name: 'Beautiful Name', tag: 'Words', colors: ['#02030c', '#123a9a', '#3f8cf0', '#ff5a44'], glow: .3, text: 'JESUS', font: 'Arial Black',
    tex: s => [paintBigWord(s)],
    params: [['Streak length', .3, 3, 1], ['Word strength', 0, 2, 1], ['Softness', 0, 1, .25]],
    frag: FLOW + `float word(vec2 u,float l){vec2 q=u/vec2(3.4,1.7)+.5;return textureLod(uT,q,l).r*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);}
      vec3 light(vec2 u){ // long exposure of passing lights
        vec2 q=vec2(u.x*.42/uA,u.y*2.3),v=vec2(1.5,.05);float a=gust(q,v,2),b=gust(q*vec2(1.3,2.7)+7.,v*1.6,2),c=gust(q*vec2(.9,1.2)+15.,-v,2);
        vec3 k=mix(c0,c1,ss(-.35,.55,a+.4*b));k=mix(k,c2,ss(.05,.75,a+.55*b));return mix(k,c3,ss(.02,.55,c+.25*b))*(.62+.55*ss(-.3,.6,b));}
      vec3 scene(vec2 u){
        wind(.7);float l=1.+uC*5.;vec2 w=u+vec2(.05*wav(1.,0.),0.);
        float m=word(w,l),e=m-word(w+vec2(-.012,.016),l+1.),s=word(w+vec2(.035,.05),4.5);
        vec3 bg=light(u),in_=light(vec2(u.x*.8+2.6,u.y*.55+.9));
        bg*=1.-.55*s*min(uB,1.);
        return mix(bg,in_*(.55+.5*uB)+c0*.2,m*min(uB*1.2,1.)*.92)+mix(c2,c3,.5)*max(e,0.)*.5*uB;}` },

  { id: 'motionlines', name: 'Motion Lines', tag: 'Color', colors: ['#0b1a2c', '#c8582c', '#5fa0d8', '#efe8e2'], glow: .1,
    params: [['Columns', 4, 40, 14], ['Length', .3, 3, 1], ['Movement', 0, 2, 1]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Upright strips of film; every strip runs at its own speed.
      wind(.6);float k=uA/(2.*EX),x=(u.x+EX)*k,i=floor(x),f=x-i,s=0.;vec3 c=vec3(0);
      for(float j=-1.;j<2.;j++){
        float n=i+j,w=ss(-.5,.5,.5-abs(f-.5-j)+PX*k)*step(abs(f-.5-j),1.);if(j!=0.)w*=.06;vec3 r=h3(vec3(n,2,24));
        float y=u.y*.62/uB+r.x*9.,v=uC*(r.y>.5?1.:-1.)*(.9+1.3*r.z),t=both(n2(vec2(n*3.7,y-v*tw.x),tk.x),n2(vec2(n*3.7,y-v*tw.y),tk.y)),q=both(n2(vec2(n*3.7+50.,y*1.7-v*1.4*tw.x),tk.x),n2(vec2(n*3.7+50.,y*1.7-v*1.4*tw.y),tk.y));
        c+=pal(clamp(.5+.80*t+.35*q,0.,1.))*w;s+=w;}
      return c/s*(.92+.12*ss(0.,.5,f)*ss(1.,.5,f));}` },

  { id: 'painting', name: 'Oil Painting', tag: 'Color', colors: ['#08142e', '#1f4f94', '#8fc0de', '#f8f2e2'], glow: .05, vignette: .15,
    params: [['Brush size', .5, 2.5, 1], ['Relief', 0, 2, 1], ['Contrast', .3, 2, 1]],
    frag: FLOW + `float tone(vec2 p){return clamp(.46+uC*(.85*gust(p*.85+3.,vec2(.75,.12),2)+.18*n2(p*2.6,9.)),0.,1.);}
      vec3 scene(vec2 u){
        // Three coats of paint. Each stroke has one color, follows the flow and keeps the grooves of the brush.
        wind(.5);vec3 col=pal(tone(u))*.7;float hgt=0.;
        for(float l=0.;l<3.;l++){
          float S=uA*(.30-.085*l);vec2 g=u/S,i=floor(g);
          for(float y=-1.;y<2.;y++)for(float x=-1.;x<2.;x++){
            vec2 o=i+vec2(x,y);vec3 r=h3(vec3(o,24.+l)),q=h3(vec3(o,34.+l));vec2 m=o+.5+(r.xy-.5)*.9,P=m*S;
            float a=2.6*n2(P*.75+l*3.,6.)+.9*(q.x-.5)+.10*wav(1.,r.z);vec2 d=(g-m);d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a));d.y+=.22*d.x*d.x*(q.y-.5);
            float br=vn2(vec2(d.x*2.2+r.x*50.,d.y*34.+r.y*90.)),e=max(abs(d.x)-1.02-.30*(br-.5),abs(d.y)-.27-.05*br-.06*q.z);if(e>.02)continue;
            float k=ss(.02,-.03,e)*ss(1.25,.5,d.x+.55*(1.-br))*mix(1.,.93,l*.5);
            float t=tone(P+.18*vec2(q.y-.5,q.z-.5))+.16*(q.x-.5);vec3 c=pal(clamp(t,0.,1.));
            float ridge=(vn2(vec2(d.x*2.2+r.x*50.,d.y*34.+1.1+r.y*90.))-br)*.85+ss(-.09,-.01,abs(d.y)-.30)*sign(d.y)*.55;
            col=mix(col,c*(1.+uB*.26*ridge)*(.95+.10*br),k);}
        }
        return col;}` },

  { id: 'summer', name: 'Summer Paint', tag: 'Color', colors: ['#101c3c', '#1f7a44', '#d8482a', '#f2c25a'], glow: .08,
    params: [['Zoom', .4, 2.5, 1], ['Swirl', 0, 2, 1], ['Fine strands', 0, 2, 1]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Wet colors, pulled through each other.
      wind(.6);vec2 p=u/uA*.95+vec2(.3,.7);float t=TAU*uP*cyc(.5),a=1.;
      for(float i=1.;i<6.;i++){p+=uB*a*.42*vec2(sin(p.y*(1.1+i*.55)+i*1.9+t),cos(p.x*(1.2+i*.5)+i*2.7-t));a*=.72;p=p*rot(.55);}
      float s=f2(p*vec2(1.1,7.5),3.,4),b=n2(p*1.15+4.,6.),c=n2(p*1.35+11.,7.),d=f2(p*vec2(2.,17.)+5.,8.,2);
      vec3 col=mix(c0,c1,ss(-.35,.35,b+uC*.32*s));col=mix(col,c2,ss(-.02,.40,c+uC*.34*s-.05*d));col=mix(col,c3,ss(.22,.62,b*.6-c*.5+uC*(.40*s+.12*d)));
      return col*(1.+uC*(.42*s+.34*d))*(.92+.10*ss(-.5,.5,b));}` },

  { id: 'softflowers', name: 'Soft Blossoms', tag: 'Nature', colors: ['#0a1440', '#2a4aa8', '#f0a878', '#fff0ea'], glow: .3,
    params: [['Flower size', .4, 2, 1], ['Blur', .2, 2, 1], ['Wind', 0, 2, 1]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Petals so close to the lens that only light and color are left of them.
      float n=cells(1.2);vec3 col=mix(c0,c1,ss(-.5,.7,gn(vec3(u*.6,uP*n),n)+.35*u.y));
      for(float i=0.;i<22.;i++){
        float z=(i+.5)/22.;vec3 r=h3(vec3(i,1,25)),q=h3(vec3(i,2,25)),s=h3(vec3(i,3,25));float R=mix(.16,.62,z*z)*(.75+.5*r.z)*uA,bl=uB*(.03+.30*sq(z-.52)*2.2)+PX/R;
        vec2 o=vec2((fract(i*.618034+.15*r.x)*2.-1.)*EX*1.05,(r.y*1.75-1.1)*EY)+uC*vec2(.055*wav(.5,q.x)+.02*wav(1.,q.y),.022*wav(1.,q.x)),p=(u-o)/R;if(length(p)>1.5+bl)continue;
        p.y/=.62+.38*q.z;p=p*rot(q.y*6.3+uC*.10*wav(1.,s.x));vec3 tint=mix(c2,c3,.25+.75*s.y);if(s.z>.78)tint=mix(c1,c3,.45);
        float A=0.;vec3 k=vec3(0);
        for(float j=0.;j<6.;j++){
          float a=j*1.0472+.25*(h3(vec3(i,j,26)).x-.5);vec2 v=vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a));
          float w=.30*sin(3.1416*pow(clamp(v.x,0.,1.),.72))+.02,e=max(abs(v.y)-w,abs(v.x-.5)-.5),m=ss(bl,-bl,e)*.80;
          vec3 c=tint*(.50+.62*ss(0.,.9,v.x)+.20*v.y/max(w,.05))+c3*.16*ss(.10+bl,0.,abs(e+.05));k=mix(k,c,m);A=max(A,m);}
        float hd=length(p);k=mix(k,mix(c2,vec3(1.,.75,.2),.6)*.85,ss(.17+bl*.6,.10-bl*.4,hd));
        col=mix(col,k*mix(.55,1.05,z)/max(A,.02)*min(A,1.),A*mix(.75,.92,z));
      }
      for(float i=0.;i<9.;i++){vec3 r=h3(vec3(i,4,25));float R=.05+.11*r.z;vec2 o=vec2((r.x*2.-1.)*EX,(r.y*2.-1.)*EY)+.03*vec2(wav(1.,r.y),wav(.5,r.x));float d=length(u-o);col+=mix(c1,c3,.6)*.10*ss(R,R*.86,d)*(.55+.45*ss(R*.4,R,d));}
      return col;}` },

  { id: 'breaking', name: 'Breaking Light', tag: 'Light', colors: ['#030203', '#4a2410', '#d8a868', '#fff6e8'], glow: .5,
    params: [['Shape size', .4, 2, 1], ['Color fringe', 0, 2, 1], ['Brightness', .3, 2, 1]],
    frag: FLOW + `vec3 scene(vec2 u){
      // Sunlight through a thick piece of glass: soft patches with bright, colored edges.
      float n=cells(1.2);vec3 c=vec3(0);vec2 w=u+.16*vec2(gn(vec3(u*.9,uP*n),n),gn(vec3(u*.9+7.,uP*n),n));
      for(float i=0.;i<11.;i++){
        vec3 r=h3(vec3(i,1,27)),q=h3(vec3(i,2,27));vec2 o=vec2((r.x*2.-1.)*EX*.85,(r.y*2.-1.)*EY*.9)+vec2(.24*wav(.5,q.x),.16*wav(.5,q.y)),p=(w-o)*rot(r.z*6.3+.35*wav(.5,q.z));p.x*=.42+.35*q.y;
        float R=(.30+.38*q.z)*uA,a=atan(p.y,p.x),d=length(p)/R+.13*sin(a*2.+r.x*6.+TAU*uP*cyc(.5))+.06*sin(a*3.-r.y*6.),s=.09+.16*q.x,f=.055*uB;
        vec3 D=vec3(d-f,d,d+f),in_=smoothstep(vec3(1.+s),vec3(1.-s*2.2),D),rim=exp(-sq2((D-1.+s*.8)/(s*.62)));
        c+=(in_*.16+rim*.34*(.55+.45*sin(a+q.x*6.)))*(.45+.55*r.z)*(.75+.25*wav(1.,r.y));}
      vec3 l=c*uC;return c0+mix(c1,c2,clamp(l.g*1.3,0.,1.))*l*1.7+c3*l*l*.9;}`.replace('vec3 scene', 'vec3 sq2(vec3 x){return x*x;}\n      vec3 scene') },

  { id: 'aurora', name: 'Northern Lights', tag: 'Nature', colors: ['#020510', '#6a3aa8', '#28d088', '#d8fff0'], glow: .35,
    params: [['Strength', .2, 2, 1], ['Curtain size', .4, 2, 1], ['Horizon', -.8, .1, -.38]],
    frag: FLOW + `vec3 curtain(vec2 u){
        // Looks up through many thin layers of glowing air. Ribbons are the ridges of a slow noise.
        vec3 s=vec3(0);float up=u.y+.10;if(up<.0)return s;
        float j=h3(vec3(gl_FragCoord.xy,33.)).x*.35; // hides the steps between the layers
        for(float i=0.;i<26.;i++){
          float f=(i+j)/26.,h=1.+f*f*.55+f*.35;vec2 p=vec2(u.x,1.25)*h/(up*.95+.30)*.62/uB;
          vec2 q=p+.22*vec2(n2(p*1.6,31.),n2(p*1.6,32.));
          float a=both(n2(q*vec2(.55,1.05)-vec2(.55,.12)*tw.x,tk.x),n2(q*vec2(.55,1.05)-vec2(.55,.12)*tw.y,tk.y)),r=exp(-abs(a)*(17.+10.*f));if(r<.02)continue;
          r*=.45+.75*ss(-.4,.5,both(n2(q*vec2(5.5,1.)-vec2(1.6,0.)*tw.x,tk.x+3.),n2(q*vec2(5.5,1.)-vec2(1.6,0.)*tw.y,tk.y+3.)));
          s+=mix(mix(c3,c2,ss(0.,.16,f)),c1,ss(.22,.95,f))*r*pow(1.-f,1.35);}
        return s*.215*uA*ss(0.,.30,up)*ss(1.75,.55,up);}
      vec3 night(vec2 u){vec3 c=mix(c0+c2*.055,c0,ss(-.1,1.,u.y));return c+c3*stars(u*.9+3.,.18)*.8*ss(0.,.3,u.y)+curtain(u);}
      vec3 scene(vec2 u){
        wind(.7);float y=u.y-uC;vec2 p=vec2(u.x,y);bool lake=y<0.;
        if(lake){float k=1./(.06-y);p.y=-y*1.05+.010*k*.05;p.x+=.035*n2(vec2(u.x*3.+uP*0.,k*2.2),2.)+.012*sin(k*5.+u.x*3.+TAU*uP*cyc(2.));p.y+=.03*n2(vec2(u.x*5.,k*3.),4.);}
        vec3 c=night(p);
        float m1=.13+.20*f2(vec2(p.x*1.15+2.,4.),5.,6),m2=.055+.12*f2(vec2(p.x*1.9+9.,8.),6.,6)+.014*vn2(vec2(p.x*85.,3.));
        float snow=ss(.02,.22,f2(vec2(p.x*6.+p.y*4.,p.y*7.),7.,4)+(p.y-.07)*1.6);
        c=mix(c,mix(c0*1.5+c2*.035,mix(c2,c3,.5)*.17,snow),ss(PX,-PX,p.y-m1));c=mix(c,c0*.55,ss(PX,-PX,p.y-m2));
        if(lake)c=c*mix(.42,.72,ss(0.,-.7,y))+c2*.012;
        return c+c2*.05*exp(-abs(y)*28.);}` },
);
