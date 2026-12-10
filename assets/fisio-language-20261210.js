(function () {
  'use strict';
  var key = 'aql-commercial-language';
  var preferred;
  try { preferred = window.localStorage.getItem(key); } catch (_) {}
  document.querySelectorAll('[data-aql-language]').forEach(function (link) {
    link.addEventListener('click', function () {
      try { window.localStorage.setItem(key, link.dataset.aqlLanguage); } catch (_) {}
    });
  });
  // Only a clean visit to the PT homepage can get the browser's Spain default.
  // Never infer geography from IP, override an explicit choice, or redirect deep links.
  if (location.pathname === '/' && !location.search && !location.hash) {
    var browser = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (preferred === 'es' || (!preferred && /^es-ES$/i.test(browser))) {
      location.replace('/es/');
      return;
    }
  }
  document.querySelectorAll('[data-aql-carousel]').forEach(function (deck) {
    var slides = Array.from(deck.querySelectorAll('[data-aql-slide]'));
    var controls = deck.querySelector('[data-aql-carousel-controls]');
    if (slides.length < 2 || !controls) return;
    var current = 0;
    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (slide, position) { slide.hidden = position !== current; });
    }
    deck.querySelector('[data-aql-prev]').addEventListener('click', function () { show(current - 1); });
    deck.querySelector('[data-aql-next]').addEventListener('click', function () { show(current + 1); });
    show(0);
    controls.hidden = false;
  });
}());
