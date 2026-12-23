// O caderno: a lista rola de verdade (dedo, roda, teclado) e o WebGL só desenha as folhas curvas no lugar das imagens.
const VERT = `attribute vec2 p;uniform vec2 tela;uniform vec4 f;uniform float raio;uniform float vel;uniform float D;uniform float pe;uniform float sombra;varying vec2 uv;varying float luz;
vec3 dobra(vec2 q){float x=f.x+q.x*f.z,y=f.y+q.y*f.w;float t=x/raio;vec3 r=vec3(raio*sin(t),y,raio*(1.-cos(t)));
  float b=sin((q.y+.5)*3.1416);r.z+=vel*f.z*.5*(q.x*b+.35*sin(q.x*3.1416));r.z+=f.z*.05*pow(abs(q.x*2.),3.)*(.4+.6*q.y+pe);return r;}
void main(){uv=p+.5;vec3 r=dobra(p);vec3 dx=dobra(p+vec2(.02,0.))-r,dy=dobra(p+vec2(0.,.02))-r;vec3 n=normalize(cross(dy,dx));luz=dot(n,normalize(vec3(-.45,-.55,-1.)));
  if(sombra>.5){r.xy+=vec2(.03,.05)*f.w+(p*vec2(f.z,f.w))*.06;r.z-=20.;}
  float e=D/(D-r.z);gl_Position=vec4(r.x*e/(tela.x*.5),-r.y*e/(tela.y*.5),0.,1.);}`;
const FRAG = `precision highp float;uniform sampler2D t;uniform float sombra;uniform float ver;varying vec2 uv;varying float luz;
void main(){if(sombra>.5){vec2 q=abs(uv-.5)*2.;float a=(1.-smoothstep(.78,1.,q.x))*(1.-smoothstep(.8,1.,q.y))*.3*ver;gl_FragColor=vec4(vec3(.16,.07,.02)*a,a);return;}
  vec3 c=texture2D(t,uv).rgb;float l=clamp(.42+abs(luz)*.72,.5,1.12);gl_FragColor=vec4(c*l*ver,ver);}`;
export function preparaCaderno(quieto, acorda) {
  const cx = document.querySelector('.caderno'); if (!cx || quieto) return null;
  const rol = cx.querySelector('.folhas'), cv = cx.querySelector('.caderno-tela'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
  const NX = 28, NY = 10, v = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = i / NX - .5, b = (i + 1) / NX - .5, c = j / NY - .5, e = (j + 1) / NY - .5; v.push(a, c, b, c, a, e, a, e, b, c, b, e); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const n of ['tela', 'f', 'raio', 'vel', 'D', 'pe', 'sombra', 'ver', 't']) u[n] = gl.getUniformLocation(p, n);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const folhas = [...rol.querySelectorAll('.folha')].map((el, i) => ({ el, img: el.querySelector('img'), tex: null, ver: 0, pe: (i * .37) % 1 - .5 }));
  let W = 0, H = 0, d = 1, vel = 0, antes = null, perto = false, inercia = 0, morto = false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); morto = true; cx.classList.remove('curvo'); });
  const carrega = (o) => { if (o.tex || !o.img.complete || !o.img.naturalWidth) return; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, o.img); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); o.tex = t; };
  rol.addEventListener('scroll', acorda, { passive: true });
  // arrastar com o mouse (no toque, a rolagem já é do próprio aparelho)
  let peg = null;
  rol.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; peg = { x: e.clientX, s: rol.scrollLeft, v: 0, u: e.clientX }; inercia = 0; });
  addEventListener('pointermove', (e) => { if (!peg) return; if (Math.abs(e.clientX - peg.x) > 4) { rol.classList.add('arrasta'); } peg.v = peg.v * .6 + (e.clientX - peg.u) * .4; peg.u = e.clientX; rol.scrollLeft = peg.s - (e.clientX - peg.x); acorda(); });
  const larga = () => { if (!peg) return; inercia = -peg.v; peg = null; rol.classList.remove('arrasta'); acorda(); };
  addEventListener('pointerup', larga); addEventListener('pointercancel', larga); addEventListener('blur', larga);
  return {
    mede() { W = 0; },
    passo(dt, vh) {
      if (morto) return false;
      const r = cx.getBoundingClientRect(); if (r.top > vh * 1.8 || r.bottom < -vh * .3) return false;
      if (!perto) { perto = true; folhas.forEach((o) => { o.img.loading = 'eager'; }); }
      if (!W) { W = r.width; H = r.height; d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / Math.max(1, W * H))); cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      folhas.forEach(carrega); if (!folhas.some((o) => o.tex)) return !folhas.every((o) => o.img.complete);
      cx.classList.add('curvo');
      if (Math.abs(inercia) > .15) { rol.scrollLeft += inercia * dt * 60; inercia *= Math.exp(-dt * 3.2); } else inercia = 0;
      const s = rol.scrollLeft; if (antes === null) antes = s; const vs = Math.max(-1, Math.min(1, (s - antes) / Math.max(dt, .004) / 2600)); antes = s; vel += (vs - vel) * (1 - Math.exp(-dt * 7));
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.tela, W, H); gl.uniform1f(u.raio, Math.max(W * .92, 620)); gl.uniform1f(u.D, Math.max(W, 700) * 1.25); gl.uniform1f(u.vel, vel);
      let ainda = Math.abs(vel) > .002 || inercia !== 0;
      const na = folhas.map((o) => ({ o, q: o.el.getBoundingClientRect() })).filter(({ q }) => q.right > -W * .5 && q.left < W * 1.5);
      for (const fase of [1, 0]) for (const { o, q } of na) {
        if (!o.tex) { ainda = true; continue; }
        if (fase && r.top < vh * .9) { if (o.ver < 1) { o.ver = Math.min(1, o.ver + dt * 1.6); ainda = true; } }
        const e = o.ver * o.ver * (3 - 2 * o.ver);
        gl.uniform4f(u.f, q.left + q.width / 2 - r.left - W / 2, q.top + q.height / 2 - r.top - H / 2 + (1 - e) * 60, q.width, q.height); gl.uniform1f(u.pe, o.pe); gl.uniform1f(u.ver, e); gl.uniform1f(u.sombra, fase); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.drawArrays(gl.TRIANGLES, 0, NX * NY * 6);
      }
      return ainda;
    },
  };
}
