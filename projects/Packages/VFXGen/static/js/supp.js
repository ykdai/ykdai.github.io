// Supplementary page behavior: videos that play while visible, synchronized restarts,
// sideways video rows, the case picker of the visual comparison, and the back-to-top button.
// Plain script (no modules or fetch) so the page also works when opened from disk.
(function () {
  'use strict';

  var REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function play(video) {
    var promise = video.play();
    if (promise && promise.catch) promise.catch(function () {});
  }

  // Long pages stay light when only the visible videos decode.
  function setupVideos() {
    var videos = document.querySelectorAll('video[data-autoplay]');
    if (!('IntersectionObserver' in window)) {
      videos.forEach(play);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.toggleAttribute('data-visible', entry.isIntersecting);
        if (entry.isIntersecting) play(entry.target);
        else entry.target.pause();
      });
    }, { threshold: 0.25 });
    videos.forEach(function (video) { observer.observe(video); });
  }

  // Restart every video of one comparison at the same frame; videos scrolled out of view stay paused.
  function setupRestart() {
    var observed = 'IntersectionObserver' in window;
    document.querySelectorAll('[data-restart]').forEach(function (button) {
      button.addEventListener('click', function () {
        var group = document.getElementById(button.getAttribute('data-restart'));
        group.querySelectorAll('video').forEach(function (video) {
          video.currentTime = 0;
          if (!observed || video.hasAttribute('data-visible')) play(video);
        });
      });
    });
  }

  // A row of cards that scrolls sideways. Each arrow moves one card, and past either end it wraps
  // around to the other end; both arrows hide when every card fits.
  function setupCarousels() {
    document.querySelectorAll('[data-carousel]').forEach(function (root) {
      var strip = root.querySelector('.video-strip');
      var arrows = root.querySelectorAll('[data-carousel-step]');

      function update() {
        var overflow = strip.scrollWidth - strip.clientWidth > 1;
        arrows.forEach(function (arrow) { arrow.hidden = !overflow; });
      }

      arrows.forEach(function (arrow) {
        arrow.addEventListener('click', function () {
          var card = strip.querySelector('.video-card');
          var gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
          var direction = Number(arrow.getAttribute('data-carousel-step'));
          var max = strip.scrollWidth - strip.clientWidth;
          var left = strip.scrollLeft + direction * (card.offsetWidth + gap);
          if (direction > 0 && strip.scrollLeft >= max - 1) left = 0;
          else if (direction < 0 && strip.scrollLeft <= 1) left = max;
          strip.scrollTo({ left: left, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
        });
      });
      window.addEventListener('resize', update);
      update();
    });
  }

  // Visual comparison: the strip of reference images picks the case shown below. A method without a
  // video for the case shows a pending box instead.
  function setupComparison() {
    var cases = window.VFX_COMPARISON || [];
    var picker = document.getElementById('comparison-picker');
    var grid = document.getElementById('comparison-videos');
    if (!picker || !grid || !cases.length) return;
    var section = picker.closest('section');
    var reference = section.querySelector('.compare-ref');
    var title = section.querySelector('.compare-title');
    var prompt = section.querySelector('.compare-prompt');
    var slots = grid.querySelectorAll('[data-method]');
    var buttons = [];

    function select(index) {
      var item = cases[index];
      buttons.forEach(function (button, i) { button.setAttribute('aria-pressed', String(i === index)); });
      reference.src = item.image;
      reference.alt = 'Reference image for ' + item.title;
      title.textContent = item.title;
      prompt.textContent = item.prompt;
      slots.forEach(function (slot) {
        var video = slot.querySelector('video');
        var src = item.videos[slot.getAttribute('data-method')];
        video.hidden = !src;
        slot.querySelector('.compare-pending').hidden = Boolean(src);
        if (src) {
          video.src = src;
          if (video.hasAttribute('data-visible')) play(video);
        } else {
          video.removeAttribute('src');
          video.load();
        }
      });
    }

    cases.forEach(function (item, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'case-thumb';
      button.title = item.title;
      button.setAttribute('aria-label', item.title);
      var image = document.createElement('img');
      image.src = item.image;
      image.alt = '';
      button.appendChild(image);
      button.addEventListener('click', function () { select(i); });
      picker.appendChild(button);
      buttons.push(button);
    });
    select(0);
  }

  function setupToTop() {
    var button = document.querySelector('.to-top');
    if (!button) return;
    var update = function () { button.classList.toggle('is-visible', window.scrollY > 900); };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  document.addEventListener('DOMContentLoaded', function () {
    setupComparison();
    setupVideos();
    setupRestart();
    setupCarousels();
    setupToTop();
  });
})();
