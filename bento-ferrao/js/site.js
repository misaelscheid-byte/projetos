import Lenis from './lenis.mjs';
import { preparaEscrita, escreve, escreveTudo } from './escrita.js';
import { preparaCenas, passaCenas, remedeCenas, acabaCenas } from './cenas.js';
import { preparaBraco } from './braco.js';
import { preparaCaderno } from './caderno.js';

const H = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
// se este arquivo demorou mais de 5 s (internet ruim), o cedo.js já entregou a página simples: ela fica como está, sem pular na mão de quem lê
const simples = !H.classList.contains('js'); if (!simples) H.classList.add('pronto');
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let t0 = performance.now(), vh = innerHeight, vw = innerWidth, ate = 0, rodando = false, antes = 0;
const acorda = () => { if (simples) return; ate = performance.now() + 900; if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };

/* rolagem com peso, só com mouse; no toque fica a do aparelho */
let lenis = null;
if (!quieto && !simples && matchMedia('(hover: hover) and (pointer: fine)').matches) lenis = new Lenis({ lerp: .08, wheelMultiplier: .95, anchors: true, prevent: (n) => n.closest?.('[data-lenis-prevent]') });

/* topo: some ao descer, volta ao subir, e troca de cor conforme o fundo */
const topo = $('.topo'), temas = $$('main [data-tema]'); let yAntes = scrollY, dono = null, tomTopo = '#000';
function cuidaTopo() {
  const y = scrollY; if (Math.abs(y - yAntes) > 6) { topo.classList.toggle('some', y > yAntes && y > vh * .5 && !H.classList.contains('menu-aberto')); yAntes = y; }
  let s = null; for (const e of temas) if (e.getBoundingClientRect().top <= 34) s = e; if (!s) return;          // na passagem entre dois tons vale o de cima
  topo.dataset.tema = s.dataset.tema; topo.classList.toggle('cheio', y > vh * .4);
  if (s !== dono) { dono = s; tomTopo = getComputedStyle(s).getPropertyValue('--tom').trim() || '#000'; } topo.style.setProperty('--fundo', s.style.backgroundColor || tomTopo);
}

/* menu do celular */
const botao = $('.abre-menu'), menu = $('#menu'), fora = $$('main, .rodape, .pular');
function abre(sim) {
  H.classList.toggle('menu-aberto', sim); botao.setAttribute('aria-expanded', sim); botao.textContent = sim ? 'Fechar' : 'Menu'; fora.forEach((e) => { e.inert = sim; });
  document.body.style.overflow = sim ? 'hidden' : ''; sim ? lenis?.stop() : lenis?.start(); if (sim) $('a', menu).focus({ preventScroll: true });
}
botao.addEventListener('click', () => abre(!H.classList.contains('menu-aberto')));
menu.addEventListener('click', (e) => { if (e.target.closest('a') && H.classList.contains('menu-aberto')) abre(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && H.classList.contains('menu-aberto')) { abre(false); botao.focus(); } });
matchMedia('(min-width: 761px)').addEventListener('change', () => H.classList.contains('menu-aberto') && abre(false));

/* vídeos: só tocam à vista, e param de vez se a pessoa pausar */
let pausado = quieto;
const videos = $$('video[data-largo]').map((v) => ({ v, dentro: false }));
const fonte = (v) => { const s = vw / vh < .8 ? v.dataset.alto : v.dataset.largo; if (v.dataset.atual !== s) { v.dataset.atual = s; v.src = s; } };
function toca(o, sim) {
  const { v } = o; if (sim && !pausado) { fonte(v); if (v.paused) v.play().then(() => v.classList.add('vai')).catch(() => {}); } else if (!v.paused) v.pause();
}
const pausas = $$('.pausa'), mostraPausa = () => { H.classList.toggle('parado', pausado); pausas.forEach((b) => { b.textContent = pausado ? 'Tocar vídeo' : 'Pausar vídeo'; }); };
mostraPausa(); pausas.forEach((b) => b.addEventListener('click', () => { pausado = !pausado; mostraPausa(); acorda(); cuidaVideos(); }));
const trilho = $('.trilho'), cenaAb = $('.abertura-cena'), sPonto = $('.ponto');
function cuidaVideos() {
  for (const o of videos) { const sec = o.v.closest('.trilho, .ponto'), r = sec.getBoundingClientRect(); toca(o, r.bottom > vh * .12 && r.top < vh * .9); }
}
function cuidaAbertura() {
  if (!trilho || quieto) return; const r = trilho.getBoundingClientRect(); if (r.bottom < 0) return;
  const t = lim(-r.top / Math.max(1, r.height - vh)), z = t * t * (3 - 2 * t); cenaAb.style.transform = `scale(${(1 + z * .62).toFixed(4)})`; cenaAb.parentNode.style.setProperty('--letra', (1 - suave(.1, .56, t)).toFixed(3));
}
/** Onde está a ponta da agulha, para o nome nascer a partir dela. */
function agulha(el) {
  const s = $('.abertura'), a = s.getBoundingClientRect(), r = el.getBoundingClientRect(), alto = vw / vh <= .8; let x, y;
  if (alto) { const L = Math.max(vw, vh * .5625), A = L * 1.7778; x = vw * .5 + L * .028; y = a.height - A * .5; } else { const L = Math.max(vw * 1.09, vh * 1.7778), A = L * .5625; x = vw * .455 + L * .045; y = a.height - A * .5; }
  return { x: x - (r.left - a.left), y: y - (r.top - a.top) };
}

/* de perto, tudo é ponto */
function cuidaPonto() {
  if (!sPonto || quieto) return; const r = sPonto.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return;
  const t = lim(-r.top / (r.height - vh)), q = suave(.06, .7, t), cena = $('.ponto-cena', sPonto), d = $('.ponto-fim', sPonto).getBoundingClientRect(), b = cena.getBoundingClientRect();
  const x = d.left + d.width / 2 - b.left, y = d.top + d.height / 2 - b.top, r0 = Math.max(2, d.width / 2), R = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y)) * 1.03, raio = r0 * Math.pow(R / r0, q);
  cena.style.clipPath = t <= .005 ? 'circle(0 at 50% 50%)' : q >= 1 ? 'none' : `circle(${raio.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
  const alto = vw / vh < .8, tx = b.width * (alto ? .62 : .575), ty = b.height * .47, k = Math.pow(1 - q, 1.4), m = `translate3d(${((x - tx) * k).toFixed(1)}px,${((y - ty) * k).toFixed(1)}px,0) scale(${(1 + .25 * (1 - q)).toFixed(3)})`;
  $$('img, video', cena).forEach((e) => { e.style.transformOrigin = `${tx}px ${ty}px`; e.style.transform = m; });
  $('.ponto-texto', sPonto).style.opacity = suave(.74, .86, t);
}

/* o #trecho do endereço vale só enquanto a pessoa está nele: senão o "voltar" do navegador cai no lugar errado */
function cuidaEndereco() {
  if (location.hash.length < 2 || t0 > performance.now() - 4000) return; let e = null; try { e = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { } if (!e) return;
  const r = e.getBoundingClientRect(); if (r.top > vh * 1.5 || r.bottom < -vh * .5) history.replaceState(history.state, '', location.pathname + location.search);
}

/* fotos grandes andam um pouco mais devagar que a página */
const janelas = $$('.janela');
function cuidaJanelas() {
  if (quieto) return; for (const j of janelas) { const r = j.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) continue; const t = lim((vh - r.top) / (vh + r.height)); j.style.setProperty('--paralaxe', `${(-t * r.height * .1).toFixed(1)}px`); }
}

/* índice: a página troca de pele conforme o nome que a pessoa olha */
const indice = $('.indice');
if (indice && matchMedia('(min-width: 761px)').matches) {
  const elos = $$('li a', indice), tom0 = getComputedStyle(indice).backgroundColor; let agora = null;
  const olha = (a) => {
    if (a === agora) return; agora = a; elos.forEach((e) => e.classList.toggle('vai', e === a)); indice.classList.toggle('olhando', !!a);
    $$('.indice-foto', indice).forEach((f) => { const e = a && f.classList.contains('f-' + a.dataset.obra); f.classList.toggle('vai', !!e); if (e) $('img', f).loading = 'eager'; });
    indice.style.backgroundColor = a ? TONS[a.dataset.obra] : tom0; const letra = a ? a.dataset.letra : 'claro'; indice.classList.toggle('escuro', letra === 'escuro'); indice.classList.toggle('claro', letra !== 'escuro'); indice.dataset.tema = letra; acorda();
  };
  const TONS = {}; elos.forEach((a) => { const d = document.createElement('i'); d.className = 't-' + a.dataset.obra; indice.append(d); TONS[a.dataset.obra] = getComputedStyle(d).getPropertyValue('--tom').trim(); d.remove(); });
  elos.forEach((a) => { a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && olha(a)); a.addEventListener('focus', () => olha(a)); });
  indice.addEventListener('focusout', (e) => !indice.contains(e.relatedTarget) && olha(null));
  // sem mouse por cima, vale o nome que está no meio da tela
  let mouse = false; const rol = $('ul', indice); rol.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'mouse'; }); rol.addEventListener('pointerleave', () => { mouse = false; acorda(); });
  indice.meio = () => { const r = indice.getBoundingClientRect(); if (r.top > vh * .55 || r.bottom < vh * .5) { if (!indice.contains(document.activeElement)) olha(null); return; } if (mouse || indice.contains(document.activeElement)) return; let m = null, d = 1e9; for (const a of elos) { const q = a.getBoundingClientRect(), k = Math.abs(q.top + q.height / 2 - vh * .5); if (k < d) { d = k; m = a; } } olha(m); };
}

/* liga tudo */
let braco = null, caderno = null;
function quadro(t) {
  const dt = Math.min(.05, Math.max(.001, (t - antes) / 1000)); antes = t; lenis?.raf(t);
  cuidaTopo(); cuidaEndereco(); cuidaAbertura(); cuidaVideos(); cuidaPonto(); cuidaJanelas(); indice?.meio?.();
  let mais = passaCenas(dt, vh); mais = escreve(dt, vh, agulha) || mais; braco?.passo(vh); mais = caderno?.passo(dt, vh) || mais;
  if (mais || t < ate || lenis?.isScrolling) requestAnimationFrame(quadro); else rodando = false;
}
const mede = () => { const w = innerWidth, h = innerHeight, largura = w !== vw; vw = w; vh = h; if (largura || !('ontouchstart' in window)) { braco?.mede(); caderno?.mede(); remedeCenas(); } acorda(); };
addEventListener('scroll', acorda, { passive: true }); addEventListener('wheel', acorda, { passive: true }); addEventListener('touchmove', acorda, { passive: true });
addEventListener('resize', mede); addEventListener('acorda', acorda); addEventListener('tinta-acabou', () => { acabaCenas(); escreveTudo(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) videos.forEach((o) => o.v.pause()); else acorda(); });
addEventListener('pageshow', acorda); addEventListener('hashchange', () => { t0 = performance.now(); acorda(); });

async function comeca() {
  if (simples) return;
  preparaCenas(quieto);
  if (!quieto) { preparaEscrita(); await Promise.race([document.fonts.load('40px Gotica'), new Promise((r) => setTimeout(r, 1800))]).catch(() => {}); if (!document.fonts.check('40px Gotica')) escreveTudo(); }
  braco = preparaBraco(quieto); caderno = preparaCaderno(quieto, acorda); braco?.mede();
  acorda();
}
comeca();
