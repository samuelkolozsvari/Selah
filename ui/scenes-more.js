// More visuals; same rules as scenes.js: whole cycles per loop, ss()/sq() instead of smoothstep/pow.
const ARCH = `
// Round arch: opening is 2 wide, straight sides down to -h.
float archSd(vec2 p,float h){return max(p.y>0.?length(p)-1.:abs(p.x)-1.,-p.y-h);}
`;

SCENES.push(
  { id: 'rings', name: 'Light Rings', tag: 'Light', colors: ['#00020c', '#062a8c', '#2f7bff', '#d8ebff'], glow: .3,
    params: [['Rings', 1, 9, 3.4], ['Center height', -1.4, 1, -.75], ['Softness', .3, 2, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 p=u-vec2(0,uB);float r=length(p),x=r*uA-uP*cyc(.5),f=fract(x),aa=PX*uA,n=cells(1.4);
      float a=atan(p.x,p.y),li=.55+.45*cos(a-.6*wav(1.,0.))+.35*gn(vec3(p*.8,uP*n),n);
      float v=pow(f,2.6/uC)*ss(1.,1.-max(.03,aa*2.),f)+.16*exp(-f*5.);
      return c0+pal(v*li*1.05)*(.25+.95*v)*ss(2.7,.5,r);}` },

  { id: 'frames', name: 'Glowing Frames', tag: 'Shapes', colors: ['#080200', '#4a1a04', '#d9762a', '#ffe2b0'], glow: .45,
    params: [['Frames', 3, 16, 8], ['Line width', .3, 2.5, 1], ['Light waves', 0, 1, .7]],
    frag: `vec3 scene(vec2 u){
      vec2 q=max(abs(u)-vec2(EX-EY*.94,.02),0.);float d=length(q)/(EY*.92),x=d*uA,i=floor(x),f=x-i-.5;
      if(i>=uA)return c0;
      float w=mix(1.,.5+.5*wav(1.,-i*.13)+.25*wav(2.,-i*.07+.3),uC),n=cells(1.2),aa=PX*uA*1.1;
      w*=.75+.6*gn(vec3(u*.7,uP*n),n);
      float s=.09*uB,e=exp(-sq(f/max(s,aa)))*min(1.,s/aa),in_=ss(.5,-.5,f);
      return c0+w*(c3*e*1.5+c2*(exp(-abs(f)*5./uB)*.75+.22*in_)+c1*.35);}` },

  { id: 'tubes', name: 'Light Tubes', tag: 'Shapes', colors: ['#000000', '#15161f', '#8f98c8', '#ffffff'], glow: .7,
    params: [['Tubes', 7, 61, 33], ['Height', .15, 1.1, .5], ['Wave length', .3, 4, 1.4]],
    frag: `vec3 scene(vec2 u){
      float k=floor(uA+.5)/(EX*1.84),x=u.x*k+.5*step(mod(floor(uA+.5),2.),.5),j=floor(x+.5);vec3 c=c0;
      for(float m=-3.;m<4.;m++){float i=j+m;if(abs(i/k)>EX*.93)continue;
        float s=(i/k)/EX*uC,b=.5+.5*wav(1.,s)*.7+.3*wav(2.,-s*.7+.2);b=.03+pow(clamp(b,0.,1.),2.2);
        vec2 p=vec2((x-i)/k,max(0.,abs(u.y)-uB));float d=length(p),w=max(.0065,PX);
        c+=b*(c3*1.6*exp(-d*d/(w*w))*.0065/w+c2*(.24*exp(-d*26.)+.05*exp(-d*7.)));}
      return c+c1*.25*exp(-sq(u.y/uB)*1.2)*exp(-sq(u.x/EX)*1.5);}` },

  { id: 'neon', name: 'Neon Cross', tag: 'Cross', colors: ['#000000', '#141428', '#8a8fe0', '#ffffff'], glow: .8,
    params: [['Cross size', .3, 1, .72], ['Thickness', .04, .3, .1], ['Moving light', 0, 1, .5]],
    frag: `vec3 scene(vec2 u){
      float d=abs(crossSd(u,uA,uB)-.012)-.004,n=cells(1.6),e=max(d,0.);
      float b=1.-uC*.75*(.5+.5*sin(atan(u.x,u.y-.2*uA)*2.+TAU*uP*cyc(1.))),w=max(.007,PX);
      float ms=.5+fbm(u*vec2(1.,1.5),n,4);
      return c0+b*(c3*1.7*exp(-e*e/(w*w))+c2*(.5*exp(-e*22.)+.16*exp(-e*5.)))+c1*ms*(.5*exp(-e*2.2)+.08);}` },

  { id: 'arches', name: 'Arch Corridor', tag: 'Shapes', colors: ['#0b0b0d', '#4b4b50', '#b4b4b8', '#ffffff'], glow: .3,
    params: [['Opening', .5, 1.6, .95], ['Wall depth', .1, .9, .45], ['Eye height', -.6, .4, -.18]],
    frag: ARCH + `vec3 scene(vec2 u){
      vec2 q=u-vec2(0,uC);float mv=fract(uP*cyc(.35)),n=cells(1.4),zf=q.y<0.?.9*uA/-q.y:1e3,xf=q.x*zf/uA;vec3 col=c3*1.35;
      if(q.y<0.){float gap=fract(zf-.55+mv),li=ss(uB,uB+.12,gap)*ss(1.,.88,gap);
        col=mix(col,pal(clamp(.3+.55*(1.-exp(-zf*.2))+li*.3*(1.-.25*xf)+.05*gn(vec3(q*1.5,uP*n),n),0.,1.)),ss(14.,8.,zf));}
      for(int i=13;i>=0;i--){
        float z=float(i)-mv+.55,s0=uA/z,s1=uA/(z+uB),far=ss(13.,8.,z),e=1.-exp(-z*.2);
        vec2 a=q/s0,b=q/s1;float d1=archSd(b-vec2(0,.35),99.)*s1,d0=archSd(a-vec2(0,.35),99.)*s0,fr=ss(zf+.02,zf-.02,z),rv=ss(1.,1.+PX*zf/uA*2.,abs(xf));if(q.y>=0.)rv=1.;
        vec2 N=normalize(vec2(b.x,max(b.y-.35,0.))+1e-4);
        float side=.42+.3*N.x-.12*N.y,sw=.06*gn(vec3(q*1.5,uP*n),n);
        col=mix(col,mix(c3*1.35,pal(clamp(side*.75+e*.55+sw,0.,1.)),far),ss(-PX,PX,d1)*rv);
        float fc=.16+e*.75+.07*q.x/max(s0,.3)+sw;fc*=1.-.35*exp(-max(d0,0.)*5./s0);
        col=mix(col,mix(c3*1.35,pal(clamp(fc,0.,1.)),far),ss(-PX,PX,d0)*ss(.55,.8,z)*fr);
      }
      return col;}` },

  { id: 'stairs', name: 'Stairway', tag: 'Shapes', colors: ['#000000', '#1c1a12', '#b9b08a', '#fffdf2'], glow: .55,
    params: [['Steps', 6, 30, 16], ['Width', .4, 1.6, 1], ['Light rays', 0, 2, 1]],
    frag: ARCH + `vec3 scene(vec2 u){
      float top=.16,n=cells(1.5),N=floor(uA+.5);vec3 col=c0;
      vec2 o=vec2(0,top+.2);float r=length(u-o),a=atan(u.x-o.x,u.y-o.y);
      col+=c2*uC*(.16*exp(-r*2.6)+.07*exp(-r*1.1)*(.5+gn(vec3(vec2(cos(a),sin(a))*5.,uP*n),n)));
      float t=(top-u.y)/(top+EY);
      if(t>0.){
        float k=N*pow(t,.62),i=floor(k),f=k-i,ti=pow((i+.45)/N,1.613),w=(.12+1.12*ti)*uB,aa=PX*3.*N*.62/pow(max(t,.004),.38)/(top+EY)*.5;
        float tread=ss(.46+aa,.46-aa,f)*ss(-aa,aa,f+.02),x=abs(u.x)/w,in_=ss(1.+PX*2./w,1.,x*(1.-.03*tread));
        float li=exp(-t*1.25)*(.75+.25*wav(1.,-i*.06))*(1.-.45*x*x);
        col=mix(col,c0+mix(c1*.35*li,mix(c2,c3,li)*li*1.05,tread),in_);
      }
      vec2 p=(u-vec2(0,top+.24))/.12/sqrt(uB);float d=archSd(p,2.)*.12;
      return mix(col,c3*1.8,ss(PX,-PX,d))+c3*.35*exp(-max(d,0.)*16.);}` },

  { id: 'panels', v: 2, name: 'Light Panels', tag: 'Shapes', colors: ['#080610', '#b4303c', '#5f9fd8', '#f3c6e0'], glow: .35,
    params: [['Columns', 2, 12, 5], ['Rows', 1, 8, 4], ['Changing', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 N=vec2(uA,uB),S=vec2(EX,EY)-.06,g=(u/S*.5+.5)*N,i=floor(g),f=g-i-.5,cell=2.*S/N;
      if(abs(u.x)>S.x||abs(u.y)>S.y)return c0*.6;
      vec3 r=h3(vec3(i,3)),q=h3(vec3(i,4));float t=.5+.5*wav(1.,r.x)*min(uC,1.),l=.62+.38*wav(2.,r.y)*min(uC,1.5)*.8,rd=.06*min(cell.x,cell.y);
      vec2 b=cell*.5-.014-rd;float d=box(f*cell,b)-rd;
      vec3 c=mix(mix(c1,c2,ss(.25,.75,fract(r.z+t*.55))),c3,ss(.62,1.,q.x)*.8);c=mix(c,c*c*.5,ss(.75,.95,q.y));
      float in_=ss(PX,-PX,d),glass=.70+.30*ss(-.30,0.,d)-.22*ss(-.05,-.012,d)+.35*ss(-.020,-.004,d);
      float shine=.12*ss(.1,.5,f.y+.25*f.x);
      return c0+c*in_*l*(glass+shine)*1.15+c*.10*exp(-max(d,0.)*30.)*l;}` },
  { id: 'ridges', name: 'Sound Ridges', tag: 'Light', colors: ['#020006', '#4a0a6e', '#f0284e', '#a9b4ff'], glow: .55,
    params: [['Height', .1, 1.6, .75], ['Lines', 10, 34, 24], ['Detail', 0, 2, 1]],
    frag: `float ht(float x,float j,float n){float e=.18+.95*exp(-sq(x*.95));
        return e*uA*(.32*max(0.,.35+gn(vec3(x*1.7,j*.32,uP*n),n)*1.3)+uC*.07*gn(vec3(x*7.,j*2.3,uP*n*2.),n*2.));}
      vec3 scene(vec2 u){
        float n=cells(1.8),N=floor(uB+.5);vec3 col=c0;
        for(float j=0.;j<N;j++){
          float t=j/(N-1.),b=mix(-1.08,.92,pow(t,.8)),k=mix(1.15,.55,t);
          if(u.y<b-.12*uA||u.y>b+.75*uA*k+.05)continue;
          float x=u.x*mix(.9,1.35,t),h=b+k*ht(x,j,n),s=k*(ht(x+.012,j,n)-ht(x-.012,j,n))/.024;
          float d=(u.y-h)/sqrt(1.+s*s),w=max(.0045,PX*.9),m=.5+.5*sin(u.x*2.+j*.4+TAU*uP*cyc(.7));
          col+=mix(c2,c3,m)*exp(-d*d/(w*w))*1.5*mix(1.,.55,t)+c1*.35*exp(-abs(d)*34.);
          if(u.y<h){col+=c1*.05*(1.-t);break;}
        }
        return col;}` },

  { id: 'stained', name: 'Stained Glass', tag: 'Shapes', colors: ['#020203', '#1f4fa8', '#e0521c', '#ffe08a'], glow: .4,
    params: [['Glass size', .4, 2.5, 1], ['Light', .3, 2, 1], ['Many colors', 0, 1, 1]],
    frag: `float goth(vec2 p,float w,float h){float c=w*.55;p.x=abs(p.x);return max(p.y>0.?length(p+vec2(c,0))-w-c:p.x-w,-p.y-h);}
      vec3 scene(vec2 u){
        float W=.36*EX/1.78,n=cells(1.4);vec2 q=u;float big=abs(u.x)<W*1.42?1.:0.;if(big<.5)q.x=abs(u.x)-W*2.62;
        q.y-=mix(.08,.24,big);float w=W*mix(.92,1.22,big),d=goth(q,w,mix(.92,1.08,big));
        if(d>0.)return c0+c2*.05*exp(-d*9.)*(.6+.4*wav(1.,0.));
        vec2 g=q*7.5/uA+vec2(big*31.+step(0.,u.x)*17.*(1.-big),0.),i=floor(g),f=g-i;float a=9.,b=9.;vec2 id=i;
        for(float y=-1.;y<2.;y++)for(float x=-1.;x<2.;x++){vec2 o=vec2(x,y);vec3 r=h3(vec3(i+o,5));float k=length(o+.1+.8*r.xy-f);if(k<a){b=a;a=k;id=i+o;}else if(k<b)b=k;}
        vec3 r=h3(vec3(id,6)),s=h3(vec3(id,7));
        vec3 k=r.x<.36?c1:r.x<.68?c2:c3;if(uC>.5&&r.y>.5)k=r.y>.78?k.brg:k.gbr;
        float li=uB*(.55+.55*gn(vec3(u*1.1,uP*n),n)*1.6+.35*ss(-.9,.9,u.y))*(.55+.75*s.x)*(.85+.15*wav(1.+2.*s.y,s.z));
        float tex=.85+.3*vn2(g*6.),px=PX*7.5/uA,ld=ss(.05,.05+px+.05,b-a);
        float bars=min(abs(q.x)/1.,min(abs(abs(q.x)-w*.5),abs(fract(q.y*2.6+.2)-.5)/2.6));
        ld*=ss(.007,.007+PX*1.5,bars)*ss(.018,.018+PX*2.,-d);
        return c0+k*max(li,.04)*tex*ld*1.25+c3*.05*li*ld;}` },

  { id: 'mosaic', name: 'Mosaic', tag: 'Shapes', colors: ['#7a1f0c', '#e2502a', '#f2a04a', '#f6e6c6'], glow: .05, vignette: .2,
    params: [['Tile size', .4, 2.5, 1], ['Color movement', 0, 1, .5], ['Joints', 0, 3, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 g=u/(.62*uA),lo=floor(g),sz=vec2(1),id=lo;float k=0.;
      for(float l=0.;l<5.;l++){vec3 r=h3(vec3(id*7.+k,l+11.));if(l>2.&&r.z<.35)break;
        bool v=sz.x*(.7+.6*r.x)>sz.y;float c=mix(.34,.66,r.y);
        if(v){float x=lo.x+sz.x*c;if(g.x<x){sz.x*=c;k=k*2.+1.;}else{lo.x=x;sz.x*=1.-c;k=k*2.+2.;}}
        else{float y=lo.y+sz.y*c;if(g.y<y){sz.y*=c;k=k*2.+1.;}else{lo.y=y;sz.y*=1.-c;k=k*2.+2.;}}}
      vec3 r=h3(vec3(id*13.+k,29)),s=h3(vec3(id*5.+k,31));vec2 e=min(g-lo,lo+sz-g)*.62*uA;float d=min(e.x,e.y),n=cells(1.2);
      float t=r.x+uB*.33*sin(TAU*(uP*cyc(.5+s.x)+s.y)),st=.9+.2*vn2(u*vec2(14.,3.)*rot(s.z*3.)+r.xy*40.)*.8+.06*vn2(u*70.);
      float li=.88+.35*gn(vec3(u*.8,uP*n),n);
      return pal(clamp(t,0.05,1.))*st*li*mix(1.,.82,exp(-d*60.))*mix(1.,ss(.003*uC,.003*uC+PX*1.5,d)*.93+.07,min(1.,uC*4.));}` },

  { id: 'rays', name: 'Light Rays', tag: 'Light', colors: ['#020402', '#20301a', '#8d9a68', '#fbfbe2'], glow: .35, count: 130,
    params: [['Source left/right', -1.6, 1.6, -1.1], ['Ray detail', .3, 3, 1], ['Strength', .2, 2, 1]],
    frag: `vec3 scene(vec2 u){
      vec2 S=vec2(uA*1.1,1.45),p=u-S;float r=length(p),n=cells(1.7);vec2 d=p/r;
      float a=.5+.95*gn(vec3(d*5.*uB,uP*n),n),b=.5+gn(vec3(d*15.*uB+3.,uP*n),n),c=.5+gn(vec3(d*42.*uB,uP*n),n);
      float ms=.7+.7*fbm(u*vec2(.8,.8)+orb(.1,0.),n,4),v=clamp(a*a*1.25*(.55+.6*b)*(.75+.4*c),0.,2.);
      float to=max(0.,dot(d,normalize(vec2(-S.x*.35,-.7)-S)));
      v*=ms*exp(-r*.5)*pow(to,5.)*uC*1.9;
      v*=.35+v;return c0+c1*(.12*ms+v*.8)+mix(c2,c3,clamp(v,0.,1.))*v*1.35;}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);float l=fract(r.y+uP*cyc(.3+.5*q.x)),z=mix(.002,.009,pow(q.y,4.));
      vec2 p=(r.xz*2.-1.)*vec2(EX,EY)+(l-.5)*.3*(s.xy-.5)+.03*vec2(wav(1.,q.z),wav(1.,s.z));
      col=c3*.55*s.x*ss(0.,.3,l)*ss(1.,.7,l);shp=vec3(0,.8,0);quad(p,vec2(1,0),vec2(z),c);}` },

  { id: 'vortex', name: 'Light Vortex', tag: 'Light', colors: ['#000004', '#0f2bb8', '#6f9cff', '#fff4ea'], glow: .4,
    params: [['Beams', .5, 4, 1.5], ['Color split', 0, 2, 1], ['Twist', -2, 2, 0]],
    frag: `vec3 scene(vec2 u){
      float r=length(u)+1e-3,n=cells(2.);vec3 v;
      for(int i=0;i<3;i++){float a=atan(u.y,u.x)+uC*log(r)*.6+(float(i)-1.)*.028*uB;vec2 d=vec2(cos(a),sin(a));
        float x=gn(vec3(d*2.2*uA,uP*n),n)+.55*gn(vec3(d*6.*uA+9.,uP*n),n)+.25*gn(vec3(d*17.*uA,uP*n),n);v[i]=ss(-.02,.75,x);}
      float m=(v.r+v.g+v.b)/3.,f=ss(.02,.5,r)*(.55+.45*ss(0.,1.6,r));
      vec3 k=mix(c1*2.,c3,m)*v*1.35+c2*m*.35;
      return c0+k*f*(.35+m)+mix(c2,c3,.6)*.9*exp(-r*11.);}` },

  { id: 'eclipse', name: 'Eclipse', tag: 'Light', colors: ['#000105', '#101a30', '#8fb0ea', '#ffffff'], glow: .7,
    params: [['Ring size', .25, .95, .7], ['Inner ring', 0, .9, .58], ['Flare', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float r=length(u),a=atan(u.y,u.x),n=cells(1.5);vec3 col=c0+c1*.9*exp(-dot(u-vec2(EX,1),u-vec2(EX,1))*.75)*(.8+.6*fbm(u*.8,n,4));
      for(int i=0;i<2;i++){float R=i==0?uA:uA*uB;if(R<.02)continue;float dr=i==0?1.:-1.,b=.5+.5*cos(a-dr*TAU*uP*cyc(.5)-(i==0?1.2:0.));
        float d=abs(r-R),w=max(.005,PX);b=.06+pow(b,i==0?1.6:3.);
        vec3 k=mix(c3,mix(c2,vec3(.9,.62,.25),.7),ss(.3,-.8,u.y/uA));
        col+=k*b*(1.5*exp(-d*d/(w*w))+.2*exp(-d*(r<R?16.:34.)));}
      float A=-TAU*uP*cyc(.5),R=uA*max(uB,.02);vec2 q=u-R*vec2(cos(A),sin(A));float z=uC*(1.+.12*wav(4.,0.));
      col+=c3*z*(.0028/(dot(q,q)+.0009)*exp(-length(q)*5.)+.0009/(abs(q.y)+.004)*exp(-abs(q.x)*12.)+.0009/(abs(q.x)+.004)*exp(-abs(q.y)*12.));
      return col;}` },

  { id: 'silk', v: 2, name: 'Silk Water', tag: 'Nature', colors: ['#010103', '#10152a', '#7d90c8', '#f2f6ff'], glow: .5,
    params: [['Line width', .3, 3, 1], ['Wave size', .4, 2.5, 1], ['Calm', 0, 1, .4]],
    frag: FLOW + `float hs(vec2 p,int n){return sea(p,1.1,1.25,2.1/uB,n,.55)*mix(.86,.34,uC)*uB;}
      vec3 scene(vec2 u){
        // A dark swell seen from low above it; only the crests catch light.
        vec3 ro=vec3(0,2.1*uB+.25,0),rd=normalize(vec3(u.x*.95,u.y*.62-1.02,1.55));float t=0.,l=0.,top=.8*uB;
        if(rd.y>-.02)return c0;
        t=l=(ro.y-top)/-rd.y;
        for(int i=0;i<20;i++){vec3 p=ro+rd*t;float d=p.y-hs(p.xz,8);if(d<0.)break;l=t;t+=max(.02+.02*t,d*.95);}
        for(int i=0;i<4;i++){float m=(l+t)*.5;vec3 p=ro+rd*m;if(p.y>hs(p.xz,8))l=m;else t=m;}
        vec3 p=ro+rd*t;float e=.012+.004*t,h=hs(p.xz,9);
        vec3 N=normalize(vec3(h-hs(p.xz+vec2(e,0),9),e,h-hs(p.xz+vec2(0,e),9)));
        float f=1.-max(dot(N,-rd),0.),fade=exp(-t*.06),crest=pow(ss(.30,.98,f),4.2/uA)*1.25,soft=pow(f,2.6)*.30;
        return c0+(c1*(soft*2.4+.10*h/uB)+mix(c2,c3,clamp(crest,0.,1.))*crest)*fade;}` },
  { id: 'sphere', name: 'Glow Sphere', tag: 'Color', colors: ['#0a1210', '#4a7a66', '#7a2840', '#f0b48a'], glow: .2,
    params: [['Size', .2, 1.1, .62], ['Edge softness', 0, 1, .12], ['Breathing', 0, 1, .4]],
    frag: `vec3 scene(vec2 u){
      float R=uA*(1.+.05*uC*wav(1.,0.)),r=length(u),n=cells(1.3),w=gn(vec3(u*.7,uP*n),n);
      vec3 bg=mix(c0,c1,clamp(.12+.8*ss(.2,1.9,length(u*vec2(.7,.9)+vec2(0,.15)))+.3+.22*u.y+.16*w,0.,1.));
      float s=max(uB*.55,PX),d=r-R,y=clamp(.5-u.y/R*.5+.14*w+.08*uC*wav(1.,.3),0.,1.);
      vec3 k=mix(mix(c0*.6+c2*.25,c2,ss(0.,.6,y)),c3,ss(.55,1.05,y));
      return mix(bg,k,ss(s,-s,d))+c3*.12*exp(-max(d,0.)*5.)*(.6+.4*wav(1.,.2));}` },

  { id: 'dusk', v: 2, name: 'Dusk', tag: 'Nature', colors: ['#140309', '#7a1c14', '#ef7a3a', '#ffe0ae'], glow: .3,
    params: [['Horizon height', -.8, .4, -.28], ['Sun size', .3, 2.5, 1], ['Waves', .2, 2, 1]],
    frag: FLOW + `vec3 glow(vec2 p){float r=length(p*vec2(.55,1.05)-vec2(0,.06))/uB;return pal(clamp(.07+.70*exp(-r*1.45)+.26*exp(-r*r*5.)+.16*exp(-max(p.y,0.)*2.2),0.,1.));}
      vec3 scene(vec2 u){
        wind(.4);float y=u.y-uA;
        vec3 far=glow(vec2(u.x,max(y,0.)));
        if(y>-.004){
          // Long clouds, lit from below.
          vec2 p=vec2(u.x*.55,(y+.05)*2.6)*(1.-.25*y)+2.;vec2 c=vec2(gust(p,vec2(.7,.03),6),gust(p-vec2(0.,.16),vec2(.7,.03),5));
          float k=ss(.0,.55,c.x+.12)*ss(.02,.35,y)*.75,l=clamp(.45+(c.x-c.y)*1.7,0.,1.),r=length(vec2(u.x,y-.06))/uB,sun=ss(.115,.108,r);
          vec3 s=mix(far+c3*sun*1.6,mix(c0*1.6+far*.25,mix(c2,c3,.35)*(.35+.9*exp(-r*.9)),l),k*(1.-.55*sun));
          return s;
        }
        // The sea: a flat plane with real waves, brighter where a wave mirrors the sun.
        vec3 rd=normalize(vec3(u.x,y,1.7));float t=.34/-y,z=t*1.7,e=.004+.0022*t;vec2 p=vec2(u.x*t,z)*1.35;
        float h=sea(p,1.45,1.1,2.1,20,.55);vec2 g=vec2(sea(p+vec2(e,0),1.45,1.1,2.1,20,.55)-h,sea(p+vec2(0,e),1.45,1.1,2.1,20,.55)-h)/e;
        g*=.30*uC/(1.+t*t*.010);vec3 N=normalize(vec3(-g.x,1.,-g.y)),R=reflect(rd,N);R.y=abs(R.y)+.015*min(t,6.);
        vec2 s=R.xy/max(R.z,.2)*1.7;float F=.10+.90*pow(1.-max(dot(N,-rd),0.),3.);
        float path=exp(-sq(s.x/(.13*uB+.05)))*exp(-sq((s.y-.06)/(.22*uB+.05)));
        vec3 col=glow(s*vec2(1.,1.1))*F*.95+c0*.7+c1*.05*h+c3*path*1.5*F;
        return mix(col,far*.72,exp(y*32.)*.75);}` },
  { id: 'thunder', v: 2, name: 'Rolling Thunder', tag: 'Nature', colors: ['#050a1c', '#1d4a94', '#7fa8d8', '#f4f9ff'], glow: .55,
    params: [['Lightning', 0, 2, 1], ['Clouds', .3, 2, 1], ['Flash light', 0, 2, 1]],
    frag: FLOW + `float zz(float t,float s){float i=floor(t);return mix(h3(vec3(i,s,7)).x,h3(vec3(i+1.,s,7)).x,t-i)-.5;}
      float way(float y,float s){return .42*zz(y*1.3,s)+.26*zz(y*3.1,s+1.)+.13*zz(y*7.7,s+2.)+.06*zz(y*18.,s+3.)+.026*zz(y*43.,s+4.);}
      // Distance to a bolt running downwards, corrected for its slope so the line keeps its width.
      vec2 bd(vec2 p,float x0,float tilt,float s){float e=.006,a=way(p.y,s)-tilt*p.y,b=way(p.y+e,s)-tilt*(p.y+e),k=(b-a)/e;float d=abs(p.x-x0-a);return vec2(d/sqrt(1.+k*k),d*.8);}
      vec3 scene(vec2 u){
        wind(.6);vec2 cl=clouds(u*vec2(.72,1.)+3.,vec2(1.5,.1),7);
        float d=.55+cl.x*.62*uB,fl=0.,B=0.;
        for(float i=0.;i<4.;i++){
          vec3 r=h3(vec3(i,3,1)),s=h3(vec3(i,4,1));float ph=fract(uP*cyc(.8+.7*r.x)+r.y),en=ss(0.,.004,ph)*exp(-ph*18.)*(.7+.3*sin(ph*60.))+.6*exp(-sq((ph-.1)*42.));
          if(en<.002)continue;
          float x0=((i+.5)/4.-.5)*EX*1.5+(s.x-.5)*.3,sd=i*20.+uSeed,w=max(.0034,PX*.8),v;vec2 k=bd(u,x0,0.,sd);v=1.6*exp(-k.x*k.x/(w*w))+.0045/(k.y+.012)*exp(-k.y*5.);
          for(float j=0.;j<3.;j++){vec3 a=h3(vec3(i,j,12)),c=h3(vec3(i,j,13));float ys=.85-j*.55-.35*a.x,dy=ys-u.y,L=.45+.5*a.y;if(dy<0.||dy>L)continue;
            float tl=(j==1.?-1.:1.)*(s.y>.5?1.:-1.)*(.45+.6*a.z),t=sd+30.+j*7.,xb=x0+way(ys,sd)-way(ys,t)+tl*ys,f=1.-dy/L,W=max(w*.62*f,PX*.7);vec2 kb=bd(u,xb,tl,t);
            v+=f*(.75*exp(-kb.x*kb.x/(W*W))+.0014/(kb.y+.01)*exp(-kb.y*8.));}
          B+=en*v;fl+=en*exp(-sq((u.x-x0)*.95));}
        float li=clamp(.56+cl.y*.85*uB,0.,1.);
        vec3 c=mix(c0,mix(c1,c2,li*li),ss(.2,.9,d))*(.45+.5*li);
        return c+mix(c1,c2,d)*fl*uC*.7*(.25+li)+uA*(c3*B+c2*B*.25);}` },
  { id: 'warp', name: 'Waving Words', tag: 'Words', colors: ['#000000', '#1a1a1c', '#ffffff', '#ffffff'], glow: .12, text: 'JESUS', font: 'Impact',
    tex: s => [paintWordTile(s)],
    params: [['Row height', .15, .9, .34], ['Bend', 0, 2, 1], ['Shading', 0, 1, .35]],
    frag: `vec3 scene(vec2 u){
      vec2 ts=vec2(textureSize(uT,0));float tw=ts.x/ts.y;
      float f=.16*uB*sin(u.x*1.9+TAU*uP*cyc(1.))+.07*uB*sin(u.x*3.7-TAU*uP*cyc(1.)+1.),x=u.x+.12*uB*sin(u.y*2.3+TAU*uP*cyc(1.));
      float st=1.+.32*uB*sin(u.x*1.3-TAU*uP*cyc(1.)+u.y),y=(u.y+f)/uA*st+.5,j=floor(y);
      vec2 q=vec2(x/uA/tw*1.05+j*.41+(mod(j,2.)<.5?1.:-1.)*uP*cyc(.3),(y-j-.5)*1.06+.5);
      float t=q.y<0.||q.y>1.?0.:textureLod(uT,q,log2(max(1.,ts.y*PX/uA))).r;
      float sh=1.-uC*(.5+.5*sin(u.x*1.9+TAU*uP*cyc(1.)+.8));
      return mix(c0,mix(c2,c3,sh)*sh,ss(.3,.7,t));}` },

  { id: 'checker', name: 'Checker Hall', tag: 'Shapes', colors: ['#050505', '#18181a', '#cfcfd2', '#ffffff'], glow: .2,
    params: [['Tile size', .3, 2.5, 1], ['Bend', 0, 2, .8], ['Fog', 0, 2, .7]],
    frag: `vec3 scene(vec2 u){
      float y=u.y*(1.+.22*uB*u.x*u.x)+.05*uB*wav(1.,u.x*.15),a=abs(y)+.012,z=.62/a;vec2 g=vec2(u.x*z*1.25,z*1.7+(y<0.?1.:-1.)*uP*2.*cyc(.7))/uA*1.6;
      g.y=(z*1.7*1.6/uA)-uP*2.*cyc(.7);
      vec2 w=vec2(z*1.25,z/a*1.7)*PX*1.6/uA,s=sin(g*3.14159265),k=clamp(s/(w*3.2+.02),-1.,1.);
      float c=.5+.5*k.x*k.y*ss(1.1,.35,max(w.x,w.y)),f=1.-exp(-z*.13*uC),n=cells(1.3);
      float li=.75+.5*gn(vec3(u*.8,uP*n),n);
      return mix(mix(c0,c2,c)*li,c3*.9*li,f*f*.8)*ss(0.,.1+.1*uC,a)*1.05;}` },

  { id: 'flakes', name: 'Snowflakes', tag: 'Particles', colors: ['#0c2f7a', '#2f66c0', '#a9c8f2', '#ffffff'], glow: .2, vignette: .2, count: 130,
    params: [['Flake size', .4, 2.5, 1], ['Blur', 0, 1, .35]],
    frag: `vec3 scene(vec2 u){float n=cells(1.2);return mix(c0,c1,clamp(.5+.42*u.y+.4*gn(vec3(u*.6,uP*n),n),0.,1.));}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);
      float z=mix(.018,.16,pow(q.y,4.))*uA,l=fract(r.y+uP*cyc(.35+.5*q.x+z*3.)),a=TAU*(r.z+uP*(q.z>.5?1.:-1.)*cyc(.3+.5*s.x));
      vec2 p=vec2((r.x*2.-1.)*EX*1.05+.07*wav(1.,q.z),mix(1.+z,-1.-z,l)*EY);
      float bl=.02+uC*.5*pow(abs(q.y-.55)*1.8,1.5);col=c3*mix(.25,.95,s.y)*(1.-.45*bl);shp=vec3(5,bl,0);
      quad(p,vec2(cos(a),sin(a)),vec2(z,z),c);}` },

  { id: 'prism', name: 'Prism Light', tag: 'Color', colors: ['#020101', '#4a1c08', '#e89a4c', '#fff6e2'], glow: .4,
    params: [['Color split', 0, 2, 1], ['Folds', .4, 2.5, 1], ['Brightness below', 0, 2, 1]],
    frag: `float F(vec2 p,float n){
        vec2 w=vec2(gn(vec3(p*.8,uP*n),n),gn(vec3(p*.8+13.,uP*n),n));p+=w*.75;
        float a=gn(vec3(p*vec2(1.5,.7),uP*n),n),b=gn(vec3(p*vec2(3.2,1.2)+w*2.+4.,uP*n),n);
        return exp(-sq(a*3.2))*.75+exp(-sq(b*4.2))*.4;}
      vec3 scene(vec2 u){
        float n=cells(1.5);vec2 p=u*uB*rot(.35),d=vec2(.075,.03)*uA;
        vec3 f=vec3(F(p-d,n),F(p,n),F(p+d,n));float lo=uC*exp(-sq((u.y+1.05)*1.05)-sq(u.x*.55)),k=.12+.88*ss(1.1,-.9,u.y+.5*gn(vec3(u*.6+3.,uP*n),n));
        f=f*f*k*.62;float m=(f.r+f.g+f.b)/3.;
        return c0+f*mix(c2,c3,clamp(m*1.3,0.,1.))*1.1+c1*m*.5+c3*lo*(.2+m)*.5;}` },

  { id: 'leaves', v: 2, name: 'Leaf Shadows', tag: 'Nature', colors: ['#1c0a04', '#5e2a10', '#c67a3a', '#ffd9a0'], glow: .12,
    params: [['Leaf size', .4, 2.5, 1], ['Wind', 0, 2, 1], ['Softness', .2, 3, 1]],
    frag: FLOW + `// Shadow of one twig that starts at o and grows along angle a. bl = blur.
      float twig(vec2 u,vec2 o,float a,float L,float id,float bl){
        vec3 r=h3(vec3(id,1,90)),q=h3(vec3(id,2,90));
        float sw=uB*(.55*wav(1.,r.x+o.x*.12)+.28*wav(2.,r.y+o.x*.12)+.12*wav(5.,r.z));a+=.055*sw;
        vec2 p=(u-o)*rot(-a);float x=p.x/L;float mg=bl*1.1/L;if(x<-.12-mg||x>1.45+mg||abs(p.y)>L*(.62+mg))return 0.;
        float cv=(q.x-.5)*.7+.11*sw;p.y-=cv*p.x*p.x/L;
        float s=ss(bl,-bl,abs(p.y)-.010*L*(1.1-x))*step(0.,x)*ss(1.03,.97,x)*.9,sp=.135*L;
        for(float sd=-1.;sd<2.;sd+=2.)for(float k=-4.;k<3.;k++){
          float i=floor(p.x/sp)+k;if(i<1.||i>7.)continue;vec3 e=h3(vec3(i+id*20.,sd,91));
          float at=(i+.25*sd)*sp,ln=L*(.37-.022*i)*(.75+.5*e.x),fl=uB*(.16*wav(3.,e.y+at)+.10*sw);
          vec2 v=(p-vec2(at,0.))*rot(-sd*(.78+.35*(e.z-.5)+fl)-fl*.4);float t=v.x/ln;
          float tt=clamp(t,0.,1.),w=ln*.235*sin(3.1416*pow(tt,.72))*(1.-.25*tt)*(.75+.25*cos(e.y*6.+fl*4.)),d=max(abs(v.y+.05*ln*sin(tt*3.))-w,max(-v.x,v.x-ln));
          s=max(s,ss(bl,-bl,d));}
        return s;}
      vec3 scene(vec2 u){
        wind(.6);vec2 p=u/uA;float v=1.,X=EX/uA,Y=EY/uA;
        // Light on the wall: soft patches that wander with the crowns above.
        float sun=ss(-.42,.40,gust(p*vec2(.7,1.1)*rot(.4)+2.,vec2(.35,.12)*uB,3)+.12),far=1.;
        for(float i=0.;i<15.;i++){
          float z=i/14.;vec3 r=h3(vec3(i,3,92)),q=h3(vec3(i,4,92));bool top=r.z>.42;
          vec2 o=top?vec2((r.x*2.-1.)*X*1.1,Y*(1.12-.25*q.z)):vec2((mod(i,2.)*2.-1.)*X*1.06,(r.x*2.-1.)*Y);
          float a=top?-1.57+(q.x-.5)*1.7:(mod(i,2.)>.5?3.14:0.)+(q.x-.5)*1.3,s=twig(p,o,a,mix(1.35,.85,z)*(.75+.5*q.y),i,mix(.13,.006,z)*uC/uA+PX);
          v*=1.-s*mix(.42,.80,z);}
        float l=sun*v,w=.5+.5*f2(p*vec2(3.,3.),7.,4);
        return pal(clamp(.10+.80*l+.05*(w-.5)*l,0.,1.))*(.42+.68*l)*(1.+.10*u.x*-.6);}` },
  { id: 'halo', v: 2, name: 'Circle of Words', tag: 'Words', colors: ['#060108', '#3a1240', '#a8629a', '#fff2f4'], glow: .5, text: 'Glory to God in the highest and on earth peace ·', font: 'Snell Roundhand',
    tex: s => [paintWordTile(s)],
    params: [['Circle size', .3, .9, .62], ['Letter size', .06, .4, .17], ['Light beams', 0, 2, 1]],
    frag: `vec3 scene(vec2 u){
      float r=length(u)+1e-4,a=atan(u.x,u.y),n=cells(1.4);vec2 d=u/r,ts=vec2(textureSize(uT,0));
      float b=.42+.8*gn(vec3(d*2.1,uP*n),n)+.5*gn(vec3(d*5.5+3.,uP*n),n)+.22*gn(vec3(d*15.+7.,uP*n),n);b=ss(.1,1.25,b);
      vec3 col=c0+c1*.5*exp(-r*1.1)+uC*ss(.03,.42,r)*mix(c1,c2,b)*b*(1.5*exp(-r*1.15)+.12);
      col+=(c3*1.7*exp(-r*r*130.)+mix(c2,c3,.55)*.55*exp(-r*7.)+c2*.2*exp(-r*2.6))*(.95+.05*wav(2.,0.));
      float h=uB,y=(r-uA)/h+.5,rep=max(1.,floor(TAU*uA/(h*ts.x/ts.y)+.5)),x=a/TAU*rep;
      float t=y<0.||y>1.?0.:textureLod(uT,vec2(x+uP*cyc(.3),y),log2(max(1.,ts.y*PX/h))).r;
      return col+c3*t*(.8+.4*b);}` },
  { id: 'border', name: 'Soft Border', tag: 'Color', colors: ['#030303', '#1e3f7a', '#6fa8e8', '#ffffff'], glow: .1, vignette: 0,
    params: [['Border size', .1, 1.4, .62], ['Movement', 0, 2, 1], ['Brightness', .2, 1.5, .85]],
    frag: `vec3 scene(vec2 u){
      float n=cells(1.7);vec2 e=vec2(EX,EY)-abs(u);float w=uB*(.24*gn(vec3(u*1.1,uP*n),n)+0.04*gn(vec3(u*2.4,uP*n),n));
      float d=-log(exp(-e.x*5.)+exp(-e.y*5.))/5.+w,v=ss(uA,-uA*.25,d);
      return mix(c0,pal(clamp(v*uC,0.,1.)),ss(0.,.35,v));}` },

  { id: 'startrails', name: 'Star Trails', tag: 'Particles', colors: ['#020100', '#1c0d02', '#c9822e', '#ffe9b8'], glow: .5, count: 420,
    params: [['Direction', 0, 180, 40], ['Trail length', .2, 3, 1], ['Thickness', .4, 3, 1]],
    frag: `vec3 scene(vec2 u){float n=cells(1.2);return c0+c1*.35*sq(.5+gn(vec3(u*.9,uP*n),n));}`,
    part: `void part(float id,vec2 c){
      vec3 r=R(id,1.),q=R(id,2.),s=R(id,3.);float a=radians(uA),l=fract(r.y+uP*cyc(.3+.9*q.x)),len=mix(.15,1.1,q.y*q.y)*uB;
      vec2 d=vec2(cos(a),sin(a)),m=vec2(-d.y,d.x);float X=length(vec2(EX,EY));
      vec2 p=m*(r.x*2.-1.)*X+d*mix(-X-len,X+len,l);
      col=mix(c2,c3,s.x*s.x)*mix(.08,1.7,pow(s.y,3.));shp=vec3(2,1.1,1.6);quad(p-d*len*.5,d,vec2(len*.5,mix(.0014,.0038,q.z*q.z)*uC),c);}` },
);
