// Roda antes de a página aparecer: avisa o CSS que há JavaScript. Se o resto não carregar em 5 s, volta à página simples.
(function (h) {
  h.classList.add('js');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) h.classList.add('quieto');
  setTimeout(function () { if (!h.classList.contains('pronto')) h.classList.remove('js'); }, 5000);
})(document.documentElement);
