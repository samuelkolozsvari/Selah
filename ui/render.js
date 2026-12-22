// WebGL2 renderer: scene + particles -> HDR buffer -> bloom -> final grade.
const FULL_VERT = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`;
const BLUR_FRAG = `#version 300 es
precision highp float;uniform sampler2D uT;uniform vec2 uR,uPx;uniform float uUp;out vec4 o;
void main(){vec2 v=gl_FragCoord.xy/uR;vec3 c;
  if(uUp<.5){c=texture(uT,v).rgb*4.;for(int i=0;i<4;i++)c+=texture(uT,v+(vec2(i&1,i>>1)*2.-1.)*uPx).rgb;c/=8.;}
  else{c=vec3(0);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uT,v+d*uPx).rgb*2.;
    c+=texture(uT,v+(i<2?vec2(d.x,0):vec2(0,d.x))*2.*uPx).rgb;}c/=12.;}
  o=vec4(c,1);}`;
const TITLE_FRAG = `#version 300 es
precision highp float;uniform sampler2D uT;uniform vec2 uR;out vec4 o;void main(){o=texture(uT,gl_FragCoord.xy/uR);}`;
const FINAL_FRAG = COMMON + `
uniform float uBright,uGlow,uVig,uGrain;out vec4 o;
void main(){
  vec2 v=gl_FragCoord.xy/uR,q=v*2.-1.;
  vec3 c=texture(uT,v).rgb+texture(uT2,v).rgb*uGlow*.75;
  c*=uBright*(1.-uVig*smoothstep(.25,1.9,dot(q,q)));
  float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(m),.55*smoothstep(1.,7.,m));
  c=mix(c,.55+.45*tanh((c-.55)/.45),step(.55,c));
  c=pow(max(c,0.),vec3(1./2.2));
  float f=floor(fract(uP)*997.);
  vec3 g=h3(vec3(floor(gl_FragCoord.xy/max(1.,uR.y/1080.)),f));
  c+=(g.x+g.y-1.)*uGrain*.16*(.25+sqrt(m/(1.+m)));
  o=vec4(c+(h3(vec3(gl_FragCoord.xy,f+1000.))-.5)/255.,1);
}`;

const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

function createRenderer() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('This browser cannot run WebGL 2. Please use a current Safari, Chrome or Edge.');
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.bindVertexArray(gl.createVertexArray());
  gl.blendEquation(gl.FUNC_ADD);

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Shader link: ' + gl.getProgramInfoLog(p));
    const loc = {};
    return (values) => {
      gl.useProgram(p);
      for (const k in values) {
        const v = values[k], l = k in loc ? loc[k] : (loc[k] = gl.getUniformLocation(p, k)); // arrays are found by their plain name
        if (!l) continue;
        if (k === 'uMove') gl.uniform4fv(l, v);
        else if (k === 'uGrab') gl.uniform1fv(l, v);
        else if (k === 'uT' || k === 'uT2') gl.uniform1i(l, k === 'uT' ? 0 : 1);
        else if (typeof v === 'number') gl.uniform1f(l, v);
        else gl['uniform' + v.length + 'f'](l, ...v);
      }
    };
  }
  const blur = program(FULL_VERT, BLUR_FRAG), final = program(FULL_VERT, FINAL_FRAG), titleProg = program(FULL_VERT, TITLE_FRAG);
  gl.getExtension('EXT_float_blend');
  const programs = {}, targets = new Map(), textures = {};

  function sceneProgram(sc, rebuilt) {
    return programs[sc.id + (rebuilt ? '+' : '')] ??= {
      back: program(FULL_VERT, COMMON + FRAG_HELPERS + ((rebuilt ? sc.shapes : sc.frag) || 'vec3 scene(vec2 u){return c0;}') +
        `\nvoid main(){vec3 c=scene((gl_FragCoord.xy*2.-uR)/(uR.y*uZoom));if(any(isnan(c)))c=vec3(0);o=vec4(clamp(c,0.,40.),1);}`),
      part: sc.part && program(COMMON + PART_VERT + sc.part + PART_MAIN, PART_FRAG),
    };
  }
  function target(w, h, format = gl.RGBA16F, filter = gl.LINEAR, levels = 1) {
    const tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }
  // Bloom levels have fixed heights, so glow looks the same in preview and in 4K export.
  function chain(w, h) {
    const key = w + 'x' + h;
    if (targets.has(key)) return targets.get(key);
    if (targets.size > 2) {
      const [old, list] = targets.entries().next().value;
      for (const t of [...list.all, list.sum, list.raw].filter(Boolean)) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
      targets.delete(old);
    }
    const all = [target(w, h)]; let hh = h;
    while (hh > 540) { hh = Math.ceil(hh / 2); all.push(target(Math.round(w * hh / h), hh)); }
    const first = all.length;
    for (hh = 270; hh > 7; hh = Math.floor(hh / 2)) all.push(target(Math.max(1, Math.round(w * hh / h)), hh));
    const c = { all, first }; targets.set(key, c); return c;
  }
  function texture(key, slot, source, repeat) {
    gl.activeTexture(gl.TEXTURE0 + slot);
    let t = textures[key];
    if (!t) t = textures[key] = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (source) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    }
  }
  const painted = {};
  function textTextures(sc, s) {
    if (!sc.tex) return;
    const key = JSON.stringify([s.text, s.words, s.font, s.image, s.flow, s.image in PICTURES]), fresh = painted[sc.id] !== key;
    const maps = fresh ? sc.tex(s) : [];
    texture(sc.id + 0, 0, maps[0], true);
    if (fresh ? maps[1] : textures[sc.id + 1]) texture(sc.id + 1, 1, maps[1], false);
    painted[sc.id] = key;
  }
  function paintTitle(d, w, h) {
    const key = JSON.stringify([d.title, d.titleSize, d.titleY, d.titleFont, w, h]);
    if (painted.title === key) return texture('title', 0);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), lines = d.title.split('\n');
    let size = h * d.titleSize;
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `bold ${size}px ${fontOf(d.titleFont)}`;
    size *= Math.min(1, w * .92 / Math.max(1, ...lines.map(l => x.measureText(l).width)));
    x.font = `bold ${size}px ${fontOf(d.titleFont)}`;
    lines.forEach((l, i) => x.fillText(l, w / 2, h * (1 - d.titleY) + (i - (lines.length - 1) / 2) * size * 1.15));
    texture('title', 0, c, false); painted.title = key;
  }
  // Adds up all shapes of a rebuilt picture; returns the sums, which its scene shader divides.
  function sumShapes(d, u, c, w, h) {
    const pic = PICTURES[d.image], list = pic.shapes, n = list.length / 9;
    shapesProg ??= program(SHAPES_VERT, SHAPES_FRAG);
    texture('shapes', 0);
    if (painted.shapes !== d.image) {
      const rows = Math.ceil(n / 1024), data = new Float32Array(rows * 3072 * 4);
      // Numbers 10 and 11: the start time and speed of the light this shape belongs to; -1 = background.
      const lights = pic.lights = looseLights(pic.lum), { w: lw, h: lh } = pic.lum;
      for (let i = 0; i < n; i++) {
        const s = list.subarray(i * 9, i * 9 + 9), x = Math.min(lw - 1, Math.max(0, s[0] * lw | 0)), y = Math.min(lh - 1, Math.max(0, (1 - s[1]) * lh | 0));
        const light = lights?.[y * lw + x] || 0;
        data.set(s, i * 12); data[i * 12 + 9] = light ? light * .618034 % 1 : -1; data[i * 12 + 10] = light * .754878 % 1;
      }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3072, rows, 0, gl.RGBA, gl.FLOAT, data);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      painted.shapes = d.image;
    }
    const move = new Float32Array(32), grab = new Float32Array(8);
    d.moves.forEach(([x, y, dx, dy, r], i) => { move.set([x, y, dx, dy], i * 4); grab[i] = r; });
    c.sum ??= target(w, h, gl.RGBA32F, gl.NEAREST);
    into(c.sum); texture('shapes', 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    shapesProg({ ...u, uImg: pic.image.width / pic.image.height, uLights: +(!!pic.lights && d.flow === 'auto'), uSharp: d.p[5], uSize: d.p[6], uMove: move, uGrab: grab });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n * 2);
    gl.disable(gl.BLEND); bind(0, c.sum);
  }
  let shapesProg, modProg;
  const bind = (slot, t) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t.tex); };
  const into = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  // d: design (see defaults() in app.js). phase 0..1. exact: canvas becomes exactly w x h.
  function render(d, phase, w, h, exact) {
    if (exact ? canvas.width !== w || canvas.height !== h : canvas.width < w || canvas.height < h) {
      canvas.width = exact ? w : Math.max(w, canvas.width); canvas.height = exact ? h : Math.max(h, canvas.height);
    }
    const sc = SCENES.find(x => x.id === d.scene), rebuilt = !!sc.shapes && d.style === 'code' && !!PICTURES[d.image]?.shapes, prog = sceneProgram(sc, rebuilt), levels = chain(w, h), { all, first } = levels;
    const u = { uR: [w, h], uP: phase, uK: d.dur / 10, uSeed: d.seed, uZoom: d.zoom, uA: d.p[0] ?? 0, uB: d.p[1] ?? 0, uC: d.p[2] ?? 0, uD: d.p[3] ?? 0, uE: d.p[4] ?? 0, uT: 0, uT2: 1 };
    d.colors.forEach((c, i) => u['c' + i] = linear(c));
    gl.disable(gl.BLEND);
    textTextures(sc, d);
    if (rebuilt) sumShapes(d, u, levels, w, h);
    // With modifiers the visual goes to a picture of its own first; its smaller copies serve the blurs.
    const modified = Object.keys(d.mods).length > 0;
    if (modified) levels.raw ??= target(w, h, gl.RGBA16F, gl.LINEAR, Math.floor(Math.log2(Math.max(w, h))) + 1);
    into(modified ? levels.raw : all[0]);
    prog.back(u); tri();
    if (prog.part) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      prog.part(u);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(sc.count * d.amount * Math.max(1, w / h / (16 / 9))));
    }
    if (modified) {
      gl.disable(gl.BLEND); into(all[0]); bind(0, levels.raw); gl.generateMipmap(gl.TEXTURE_2D);
      modProg ??= program(FULL_VERT, MOD_FRAG);
      modProg({ ...u, ...modUniforms(d.mods) }); tri();
    }
    if (d.title.trim()) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      paintTitle(d, w, h); titleProg({ uT: 0, uR: [w, h] }); tri();
    }
    gl.disable(gl.BLEND);
    const step = (from, to, up) => { bind(0, from); into(to); blur({ uT: 0, uR: [to.w, to.h], uPx: up ? [.5 / from.w, .5 / from.h] : [.5 / to.w, .5 / to.h], uUp: up }); tri(); };
    for (let i = 1; i < all.length; i++) step(all[i - 1], all[i], 0);
    gl.enable(gl.BLEND); gl.blendColor(.62, .62, .62, 1); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE);
    for (let i = all.length - 1; i > first; i--) step(all[i], all[i - 1], 1);
    gl.disable(gl.BLEND);
    bind(0, all[0]); bind(1, all[first]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    final({ ...u, uBright: d.bright, uGlow: d.glow, uVig: d.vignette, uGrain: d.grain }); tri();
  }
  function drawTo(ctx, d, phase, w, h) {
    render(d, phase, w, h);
    ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  return { gl, canvas, render, drawTo };
}
