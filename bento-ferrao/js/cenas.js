// Cada tatuagem nasce em pontos no fundo da página e só depois o corpo aparece em volta dela. Tatuagem não volta atrás: feita uma vez, fica.
import { haTinta, textura, solta, pinta } from './tinta.js';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const cenas = [];
const COR = [.045, .03, .025];

export function preparaCenas(quieto) {
  if (quieto || !haTinta()) return;
  document.querySelectorAll('.cena[data-tinta]').forEach((el) => {
    const n = el.dataset.frente.split(' ').map(Number), cx = el.dataset.caixa.split(' ').map((v) => v / 100);
    el.classList.add('por-nascer');
    cenas.push({ el, cv: el.querySelector('.pontos'), img: el.querySelector('.foto img'), frente: n, cx, p: 0, estado: 0, alvo: 0, calma: 0 });
  });
}
function mede(c) {
  const r = c.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), teto = innerWidth < 760 ? 760e3 : 1500e3;
  const e = Math.min(d, Math.sqrt(teto / Math.max(1, r.width * r.height)));
  c.w = Math.max(2, Math.round(r.width * e)); c.h = Math.max(2, Math.round(r.height * e)); c.cv.width = c.w; c.cv.height = c.h; c.e = e; c.ctx = c.cv.getContext('2d');
}
function acaba(c) {
  c.estado = 3; c.el.classList.remove('por-nascer', 'nascendo'); c.el.style.removeProperty('--corpo'); solta(c.tex); c.tex = null; c.cv.width = c.cv.height = 1;
}
export function passaCenas(dt, vh) {
  let ativo = false;
  for (const c of cenas) {
    if (c.estado === 3) continue;
    const R = c.el.getBoundingClientRect();
    if (R.top > vh * 2.2) continue;
    if (c.estado === 0) {                        // chegando perto: baixa o mapa de tinta
      c.estado = 1; const i = new Image(); i.decoding = 'async'; i.src = c.el.dataset.tinta;
      i.decode().then(() => { c.tex = textura(i); if (!c.tex) return acaba(c); c.prop = i.naturalHeight / i.naturalWidth; c.estado = 2; dispatchEvent(new Event('acorda')); }).catch(() => acaba(c));
      continue;
    }
    if (c.estado !== 2) continue;
    const y0 = R.top + R.height * c.cx[1], y1 = R.top + R.height * c.cx[3], meio = (y1 - y0) / 2;
    if (y1 < -vh * .4) { acaba(c); continue; }
    let alvo = lim((vh * .93 - y0) / (vh * .3 + Math.min(meio, vh * .5) * .9));
    if (alvo <= 0 && c.p === 0) continue;
    if (alvo > .55 && Math.abs(alvo - c.alvo) < .002) c.calma += dt; else c.calma = 0;       // a pessoa parou de rolar: termina a tatuagem
    c.alvo = alvo; if (c.calma > .6) alvo = 1;
    if (c.p === 0) { c.el.classList.add('nascendo'); mede(c); }
    const pronta = c.img.complete && c.img.naturalWidth > 0, freio = pronta ? 1 : .5;
    let v = (Math.min(alvo, freio) - c.p) * (1 - Math.exp(-dt * 3.6)); v = lim(v, 0, dt * .8);
    const antes = c.p; c.p = Math.min(1, c.p + v);
    if (alvo > .985 && freio === 1 && c.p > .985) { acaba(c); continue; }
    if (v > 1e-5 || !pronta || alvo > .55) ativo = true;
    if (c.p - antes < 1e-6 && c.desenhada) continue;
    const corpo = suave(.44, .98, c.p); c.el.style.setProperty('--corpo', corpo.toFixed(4)); c.desenhada = true;
    pinta(c.ctx, c.w, c.h, { tex: c.tex, grade: (innerWidth < 760 ? 2.7 : 3.5) * c.e, k: lim(c.p / .7), solido: suave(.42, .74, c.p), fim: 1 - suave(.9, 1, c.p), caixa: c.cx, cor: COR, tipo: c.frente[0], od: c.frente.slice(1, 5), alcance: c.frente[5], prop: c.prop });
  }
  return ativo;
}
export function remedeCenas() { cenas.forEach((c) => { if (c.estado === 2 && c.p > 0) { mede(c); c.desenhada = false; c.p = Math.max(0, c.p - 1e-4); } }); }
export function acabaCenas() { cenas.forEach((c) => c.estado !== 3 && acaba(c)); }
