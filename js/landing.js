/* Landing page behavior: mode switch, menu, scroll, reveal, sample audio. */
(function () {
  var root = document.documentElement;
  function setMode(m) { root.className = (root.className.replace(/\bmode-\w+/g, '') + ' mode-' + m).trim(); try { sessionStorage.setItem('cz-mode', m); } catch (e) {} window.scrollTo(0, 0); }
  window.addEventListener('cz-home', function () { setMode('home'); });
  window.addEventListener('cz-learn', function () { setMode('learn'); });
  var menu = document.getElementById('lx-menu'), burger = document.getElementById('lx-burger');
  function closeMenu() { if (menu) menu.hidden = true; if (burger) burger.setAttribute('aria-expanded', 'false'); }
  if (burger) burger.addEventListener('click', function () { var open = menu.hidden; menu.hidden = !open; burger.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-go],[data-open],[data-scroll],[data-top]');
    if (!el) { if (menu && !menu.hidden && !e.target.closest('#lx-nav')) closeMenu(); return; }
    closeMenu();
    if (el.hasAttribute('data-open')) { var t = el.getAttribute('data-open'); setMode('learn'); setTimeout(function () { window.dispatchEvent(new CustomEvent('cz-open', { detail: t })); }, 30); }
    else if (el.hasAttribute('data-go')) setMode('learn');
    else if (el.hasAttribute('data-scroll')) { var s = document.getElementById(el.getAttribute('data-scroll')); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (el.hasAttribute('data-top')) window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  try {
    var links = [].slice.call(document.querySelectorAll('.lx-links [data-scroll]'));
    var secs = links.map(function (l) { return document.getElementById(l.getAttribute('data-scroll')); });
    if ('IntersectionObserver' in window) {
      var so = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { links.forEach(function (l) { l.classList.toggle('on', e.target.id !== 'lx-top' && l.getAttribute('data-scroll') === e.target.id); }); } }); }, { rootMargin: '-40% 0px -55% 0px' });
      secs.forEach(function (x) { if (x) so.observe(x); });
      var topEl = document.getElementById('lx-top'); if (topEl) so.observe(topEl);
    }
  } catch (err) {}
  try {
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window && !calm) {
      var els = [].slice.call(document.querySelectorAll('#landing .rv'));
      els.forEach(function (el) { el.style.setProperty('--d', ([].indexOf.call(el.parentNode.children, el) % 6) * 0.07 + 's'); });
      root.classList.add('rv-on');
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var t = e.target; t.classList.add('in'); io.unobserve(t); setTimeout(function () { t.classList.remove('rv', 'in'); t.style.removeProperty('--d'); }, 1100); } }); }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
      els.forEach(function (el) { io.observe(el); });
    }
  } catch (err) {}
  var play = document.getElementById('lp-play');
  if (play) play.addEventListener('click', function () {
    var beats = document.querySelectorAll('.lp-beat');
    function pulse() { beats.forEach(function (b, i) { setTimeout(function () { b.classList.add('on'); setTimeout(function () { b.classList.remove('on'); }, 380); }, i * 380); }); }
    try {
      if (!('speechSynthesis' in window)) { pulse(); return; }
      var u = new SpeechSynthesisUtterance('agenda'); u.lang = 'en-US'; u.rate = .8; var started = false;
      u.onstart = function () { started = true; pulse(); };
      speechSynthesis.cancel(); speechSynthesis.speak(u);
      setTimeout(function () { if (!started) pulse(); }, 700);
    } catch (err) { pulse(); }
  });
})();
