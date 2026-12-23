// Letra gótica que nasce ponto por ponto. O texto verdadeiro continua no HTML; o canvas só cobre a palavra enquanto ela é "tatuada".
import { haTinta, textura, solta, pinta } from './tinta.js';
const ALTO = .9167, TOTAL = 1.2;                 // medidas da fonte gótica, em partes do corpo da letra
const lista = [];
const cor = (c) => (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((v) => v / 255);

export function preparaEscrita(raiz = document) {
  if (!haTinta()) return;
  raiz.querySelectorAll('[data-escrita]').forEach((el) => { const c = cor(getComputedStyle(el).color); el.classList.add('por-escrever'); lista.push({ el, cor: c, t: -1, atraso: 0 }); });
}
function comeca(o, origem) {
  const { el } = o, cs = getComputedStyle(el), f = parseFloat(cs.fontSize), d = Math.min(devicePixelRatio || 1, f > 150 ? 1.5 : 2);
  const L = cs.lineHeight === 'normal' ? TOTAL * f : parseFloat(cs.lineHeight), base = (L - TOTAL * f) / 2 + ALTO * f;
  const p = f * .1, larg = el.offsetWidth, w = Math.ceil((larg + p * 2) * d), h = Math.ceil(f * 1.06 * d), cima = f * .78;
  const m = document.createElement('canvas'); m.width = w; m.height = h;
  const c = m.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.scale(d, d); c.font = `${f}px Gotica`; c.fillStyle = '#fff'; c.fillText(el.textContent, p, cima);
  const v = document.createElement('canvas'); v.width = w; v.height = h; v.setAttribute('aria-hidden', 'true');
  v.style.cssText = `left:${-p}px;top:${base - cima}px;width:${w / d}px;height:${h / d}px`;
  o.tex = textura(m); if (!o.tex) { termina(o); return; }
  o.v = v; o.ctx = v.getContext('2d'); o.w = w; o.h = h; o.grade = Math.max(2.3, Math.min(4.4, f * .021)) * d; o.prop = h / w;
  const r = origem ? origem(el, f) : null;
  if (r) { o.tipo = 1; o.od = [(r.x + p) / (larg + p * 2), (r.y - (base - cima)) / (h / d), 0, 0]; o.alcance = Math.max(o.od[0], 1 - o.od[0], .3) * 1.05; } else { o.tipo = 0; o.od = [0, .5, 1, 0]; o.alcance = 1; }
  o.dura = Math.max(.75, Math.min(1.7, larg / 520)); el.append(v); o.t = 0;
}
function termina(o) { o.el.classList.remove('por-escrever', 'escrevendo'); o.v?.remove(); solta(o.tex); o.pronto = true; }

/** Chamada a cada quadro. Devolve true enquanto houver palavra sendo escrita. */
export function escreve(dt, vh, origem) {
  let ativo = false, vez = 0;
  for (const o of lista) {
    if (o.pronto) continue;
    if (o.t < 0) {
      if (vez > 1) continue;
      const r = o.el.getBoundingClientRect();
      if (r.width === 0 || r.top > vh * .9 || r.bottom < -vh * .5) { if (r.width && r.bottom < -vh * .5) termina(o); continue; }
      vez++; o.el.classList.add('escrevendo'); comeca(o, o.el.dataset.escrita === 'agulha' ? origem : null); if (o.pronto) continue;
    }
    o.t = Math.min(1, o.t + dt / o.dura); ativo = true;
    const s = o.t < .62 ? 0 : (o.t - .62) / .38;
    if (!pinta(o.ctx, o.w, o.h, { tex: o.tex, grade: o.grade, k: Math.min(1, o.t / .74), solido: s * s * (3 - 2 * s), fim: 1, caixa: [0, 0, 1, 1], cor: o.cor, tipo: o.tipo, od: o.od, alcance: o.alcance, prop: o.prop }) || o.t >= 1) termina(o);
  }
  return ativo;
}
export function escreveTudo() { lista.forEach((o) => { if (!o.pronto) termina(o); }); }
