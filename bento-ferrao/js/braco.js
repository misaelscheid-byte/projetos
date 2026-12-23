// "Aí, a pele": o mesmo braço em cinco etapas. A frente anda do cotovelo para a mão e troca uma foto pela outra em pontilhado.
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D a;uniform sampler2D b;uniform vec2 r;uniform vec4 q;uniform float gira;uniform float f;uniform float m;uniform float g;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 im(vec2 px){vec2 n=(px-q.xy)/q.zw;return gira>.5?vec2(1.-n.y,n.x):n;}
float rampa(float x,float w){float t=clamp(x/w,0.,1.);return t*t*(3.-2.*t);}
void main(){vec2 px=v*r,u=im(px);
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){gl_FragColor=vec4(0.);return;}
  vec2 c=floor(px/g);float k=0.;
  if(m<0.){for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=c+vec2(float(i),float(j));vec2 o=(e+.5+(vec2(h(e),h(e+71.7))-.5)*.8)*g;
    float l=clamp((im(o).x-f+(h(e+13.1)-.5)*.11)/.05,0.,1.);float raio=g*.95*l;k=max(k,smoothstep(raio+.7,raio-.7,distance(px,o))*step(.001,l));}}
  else k=m;
  vec3 s=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,k);
  float al=rampa(u.x,.05)*rampa(u.y,.08)*rampa(1.-u.y,.08);
  gl_FragColor=vec4(s*al,al);}`;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const NOMES = ['pele', 'decalque', 'linha', 'sombra', 'anos'];
const TROCAS = [[.11, .30], [.35, .54], [.59, .78], [.86, .96]];          // quando cada etapa troca, em partes da rolagem
const EIXO = [[0, .63], [.15, .61], [.3, .57], [.45, .565], [.6, .56], [.75, .55], [.85, .52], [.93, .46], [1, .42]];   // meio do braço na foto
const meio = (u) => { for (let i = 1; i < EIXO.length; i++) if (u <= EIXO[i][0]) { const [a, b] = [EIXO[i - 1], EIXO[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); } return .42; };

export function preparaBraco(quieto) {
  const sec = document.querySelector('.ato-pele'); if (!sec || quieto) return null;
  const cv = sec.querySelector('.braco'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const n of ['a', 'b', 'r', 'q', 'gira', 'f', 'm', 'g']) u[n] = gl.getUniformLocation(p, n);
  gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1);
  document.documentElement.classList.add('fixo');
  const passos = [...sec.querySelectorAll('.passo')], lupa = sec.querySelector('.lupa'), videos = [...lupa.querySelectorAll('video')], tex = [];
  let W = 0, H = 0, d = 1, ret, piso = 0, gira = false, ultimo = -9, ativo = -1, pedido = false, perdido = false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdido = true; document.documentElement.classList.remove('fixo'); });

  function mede() {
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height; d = Math.min(devicePixelRatio || 1, Math.sqrt(2.1e6 / Math.max(1, W * H)), 2); cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    gira = W / H < .9;
    if (gira) { piso = passos[0].parentElement.offsetTop; const L = Math.min(H * .84, W * 1.86, (piso - 4) / .9), lar = L * 2 / 3; ret = [W * .2 - lar * .42, -L * .03, lar, L]; } // braço de pé: entra pelo alto, à esquerda, e a mão cai no meio
    else { const lar = Math.max(W, H * 1.12), alt = lar * 2 / 3; ret = [W - lar, H * (H < 480 ? .76 : .62) - alt * .56, lar, alt]; }
    ultimo = -9;
  }
  function pede() {
    pedido = true; const larg = (gira ? H : W) * d > 1250 ? 2000 : 1200;
    NOMES.forEach((n, i) => { const im = new Image(), src = (e) => `${sec.querySelector('.passo img').src.replace(/img\/.*/, '')}img/braco-${n}-${e === 'avif' ? larg : 1200}.${e}`; im.decoding = 'async';
      const pronto = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); tex[i] = t; ultimo = -9; dispatchEvent(new Event('acorda')); };
      im.onload = pronto; im.onerror = () => { if (im.src.endsWith('.avif')) im.src = src('webp'); else { perdido = true; document.documentElement.classList.remove('fixo'); } }; im.src = src('avif'); });
  }
  return {
    mede,
    passo(vh) {
      if (perdido) return false;
      const r = sec.getBoundingClientRect(); if (r.top > vh * 2.5 || r.bottom < -vh) { if (ativo >= 0) { videos.forEach((v) => v.pause()); } return false; }
      if (!W) mede(); if (!pedido) pede();
      if (r.top > vh || r.bottom < 0) return false;
      const t = lim(-r.top / Math.max(1, r.height - vh)); if (Math.abs(t - ultimo) < 1e-5 && !videos.some((v) => !v.paused && document.documentElement.classList.contains('parado'))) return false;
      let et = 0, f = -1, m = -1, k = 0;
      TROCAS.forEach(([a, b], i) => { if (t >= a) { et = i; k = lim((t - a) / (b - a)); } });
      const A = t < TROCAS[0][0] ? 0 : et, B = Math.min(A + 1, 4);
      if (et === 3) m = suave(0, 1, k); else f = t < TROCAS[0][0] ? 1.2 : 1.09 - k * 1.2;
      const faltam = !tex[A] || !tex[B]; if (!faltam) {
        ultimo = t; gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[A]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[B]);
        gl.uniform2f(u.r, cv.width, cv.height); gl.uniform4f(u.q, ret[0] * d, ret[1] * d, ret[2] * d, ret[3] * d); gl.uniform1f(u.gira, gira ? 1 : 0); gl.uniform1f(u.f, f); gl.uniform1f(u.m, m); gl.uniform1f(u.g, 5 * d); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const passoAgora = t < TROCAS[0][0] * .8 ? 0 : t < TROCAS[1][0] - .01 ? 1 : t < TROCAS[2][0] - .01 ? 2 : t < TROCAS[3][0] - .01 ? 3 : 4;
      if (passoAgora !== ativo) { ativo = passoAgora; passos.forEach((e, i) => e.classList.toggle('ativo', i === ativo)); }
      const vis = !document.documentElement.classList.contains('parado') && et < 3 && f > -.2 && f < 1.1 && t >= TROCAS[0][0] ? suave(.02, .14, k) * (1 - suave(.86, .97, k)) : 0;
      const uu = lim(f, 0, 1), vv = meio(uu), x = gira ? ret[0] + vv * ret[2] : ret[0] + uu * ret[2], o = lupa.offsetWidth / 2, y = gira ? Math.min(ret[1] + (1 - uu) * ret[3], piso - o - 10) : ret[1] + vv * ret[3];
      lupa.style.opacity = vis; lupa.style.transform = `translate3d(${(x - o).toFixed(1)}px,${(y - o).toFixed(1)}px,0) scale(${(.4 + vis * .6).toFixed(3)})`;
      const nome = vis > 0 ? NOMES[et + 1] : ''; videos.forEach((v) => { const e = v.dataset.passo === nome; if (e && !v.src) v.src = v.dataset.src; v.classList.toggle('vai', e || (!nome && v.classList.contains('vai'))); if (e && v.paused) v.play().catch(() => {}); if (!e && !v.paused) v.pause(); });
      return false;
    },
  };
}
