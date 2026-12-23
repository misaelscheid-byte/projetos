// Pontilhismo em WebGL. Um contexto só desenha tudo e o resultado é copiado para o <canvas> de cada tatuagem ou palavra.
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D t;uniform vec2 r;uniform float g;uniform float k;uniform float s;uniform float fim;
uniform vec4 cx;uniform vec3 cor;uniform float tipo;uniform vec4 od;uniform float alc;uniform float prop;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float dens(vec2 u){vec2 q=mix(cx.xy,cx.zw,u);return texture2D(t,q).r;}
void main(){
  vec2 px=v*r,c=floor(px/g);float a=0.;
  if(s<1.){
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 q=c+vec2(float(i),float(j));float h1=h(q),h2=h(q+71.7);
      vec2 o=(q+.5+(vec2(h1,h2)-.5)*.86)*g,u=o/r;
      if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;
      float n=dens(u);if(n<.05)continue;
      vec2 w=mix(cx.xy,cx.zw,u)-od.xy;w.y*=prop;
      float f=tipo>.5?length(w)/alc:dot(w,vec2(od.z,od.w))/alc;
      float l=clamp((k*1.42-clamp(f,0.,1.)-h(q+13.1)*.24)/.17,0.,1.);if(l<=0.)continue;
      float m=l-1.;float e=1.+2.4*m*m*m+1.4*m*m;
      float raio=g*(.2+.62*n)*e;
      a=max(a,smoothstep(raio+.75,raio-.75,distance(px,o)));
    }
  }
  float liso=smoothstep(.06,.86,dens(v));
  a=mix(a,liso,s)*fim;
  gl_FragColor=vec4(cor*a,a);
}`;
let gl, tela, u, morto = false;

function monta() {
  tela = document.createElement('canvas');
  const op = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
  gl = tela.getContext('webgl2', op) || tela.getContext('webgl', op);
  if (!gl) { morto = true; return; }
  tela.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); morto = true; dispatchEvent(new Event('tinta-acabou')); });
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  try {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['t', 'r', 'g', 'k', 's', 'fim', 'cx', 'cor', 'tipo', 'od', 'alc', 'prop']) u[n] = gl.getUniformLocation(p, n);
    gl.disable(gl.BLEND);
  } catch (e) { morto = true; }
}
export function haTinta() { if (gl === undefined && !morto) monta(); return !morto; }

export function textura(fonte) {
  if (!haTinta()) return null;
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return t;
}
export function solta(t) { if (t && gl && !morto) gl.deleteTexture(t); }

/** o = {tex, grade, k, solido, fim, caixa[4] 0..1, cor[3], tipo, od[4], alcance, prop} */
export function pinta(ctx, w, h, o) {
  if (morto || !o.tex) return false;
  if (tela.width < w || tela.height < h) { tela.width = Math.max(tela.width, w); tela.height = Math.max(tela.height, h); }
  gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, o.tex);
  gl.uniform2f(u.r, w, h); gl.uniform1f(u.g, o.grade); gl.uniform1f(u.k, o.k); gl.uniform1f(u.s, o.solido); gl.uniform1f(u.fim, o.fim);
  gl.uniform4fv(u.cx, o.caixa); gl.uniform3fv(u.cor, o.cor); gl.uniform1f(u.tipo, o.tipo); gl.uniform4fv(u.od, o.od); gl.uniform1f(u.alc, o.alcance); gl.uniform1f(u.prop, o.prop);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.clearRect(0, 0, w, h); ctx.drawImage(tela, 0, tela.height - h, w, h, 0, 0, w, h);
  return true;
}
