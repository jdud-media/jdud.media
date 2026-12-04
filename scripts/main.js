document.getElementById('year').textContent = new Date().getFullYear();

(function () {
  var u = 'jdud.media';
  var d = 'gmail.com';
  var a = u + '@' + d;
  var link = document.getElementById('email-link');
  if (link) link.href = 'mailto:' + a;
  var text = document.getElementById('email-text');
  if (text) text.textContent = a;
})();

function toggleMobileMenu() {
  var menu = document.getElementById('mobile-menu');
  menu.classList.toggle('hidden');
}

/* Motion: scroll reveals and in-view video playback. Skipped for reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = 'IntersectionObserver' in window;

  // Scroll reveal: elements with data-reveal fade and rise when they enter view.
  var revealEls = document.querySelectorAll('[data-reveal]');
  if (!reduce && canObserve && revealEls.length) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    Array.prototype.forEach.call(revealEls, function (el) {
      el.classList.add('reveal');
      revealIO.observe(el);
    });
  }

  // Videos: play when on screen, pause when scrolled away. Reduced motion keeps the poster still.
  var constrained = window.matchMedia && window.matchMedia('(hover: none), (max-width: 767px)').matches;
  var videos = Array.prototype.filter.call(document.querySelectorAll('video[data-autoplay]'), function (v) {
    if (constrained && v.hasAttribute('data-preview')) {
      v.removeAttribute('autoplay');
      v.pause();
      v.preload = 'none';
      return false;
    }
    return true;
  });
  if (reduce) {
    Array.prototype.forEach.call(videos, function (v) { v.removeAttribute('autoplay'); v.pause(); });
  } else if (canObserve && videos.length) {
    var videoIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          var p = v.play();
          if (p && p.catch) p.catch(function () { /* autoplay blocked: poster stays */ });
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.35 });

    Array.prototype.forEach.call(videos, function (v) { videoIO.observe(v); });
  }

  // Film viewer: tapping a [data-lightbox] tile opens its clip full screen with sound and controls.
  var tiles = document.querySelectorAll('[data-lightbox]');
  Array.prototype.forEach.call(tiles, function (tile) {
    tile.addEventListener('click', function () {
      var overlay = document.createElement('div');
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.className = 'fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4';

      var v = document.createElement('video');
      v.src = tile.getAttribute('data-lightbox');
      v.controls = true;
      v.autoplay = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.className = 'max-h-full max-w-full';

      var close = document.createElement('button');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close video');
      close.textContent = '×';
      close.className = 'absolute right-4 top-4 flex h-11 w-11 items-center justify-center border border-white/30 font-display text-3xl text-white transition hover:border-accent hover:text-accent';

      function shut() {
        document.removeEventListener('keydown', onKey);
        v.pause();
        overlay.remove();
        document.body.style.overflow = '';
      }
      function onKey(e) { if (e.key === 'Escape') shut(); }

      close.addEventListener('click', shut);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) shut(); });
      document.addEventListener('keydown', onKey);

      overlay.appendChild(v);
      overlay.appendChild(close);
      document.body.appendChild(overlay);
      document.body.style.overflow = 'hidden';
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* user can press play */ });
    });
  });
})();


/* Page transitions: the page softens and zooms back as you leave; the next page
   comes in blurred and snaps into focus (see pageIn in src/input.css). */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LEAVE_MS = 460;

  function stage() {
    var main = document.querySelector('main');
    if (main) return [main];
    return Array.prototype.filter.call(document.body.children, function (el) {
      return /^(SECTION|FOOTER)$/.test(el.tagName);
    });
  }

  function isInternal(a) {
    if (!a || !a.getAttribute('href')) return false;
    var href = a.getAttribute('href');
    if (href.charAt(0) === '#' || a.target === '_blank' || a.hasAttribute('download')) return false;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return false;
    return true;
  }

  document.addEventListener('click', function (e) {
    if (reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!isInternal(a) || a.hasAttribute('data-gallery-item')) return;
    e.preventDefault();
    var dest = a.href;
    var els = stage();
    var pending = els.length;
    if (!pending) { location.href = dest; return; }
    var done = false;
    function go() { if (!done) { done = true; location.href = dest; } }
    setTimeout(go, LEAVE_MS + 120); // never leave the visitor waiting
    els.forEach(function (el) {
      el.style.animation = 'none';
      el.animate(
        [
          { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' },
          { opacity: 0, filter: 'blur(14px)', transform: 'scale(1.035)' }
        ],
        { duration: LEAVE_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }
      ).onfinish = function () { if (--pending === 0) go(); };
    });
  });

  // Returning with the back button restores the page from the cache: clear the leave state.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    stage().forEach(function (el) {
      el.getAnimations().forEach(function (a) { a.cancel(); });
      el.style.animation = '';
    });
  });
})();

/* Photo viewer: galleries open each photo full screen, with arrows, keys and swipe. */
(function () {
  var groups = document.querySelectorAll('[data-gallery]');
  if (!groups.length) return;

  Array.prototype.forEach.call(groups, function (group) {
    var items = Array.prototype.slice.call(group.querySelectorAll('a[data-gallery-item]'));
    items.forEach(function (item, i) {
      item.addEventListener('click', function (e) {
        e.preventDefault();
        open(items, i);
      });
    });
  });

  function btn(label, text, css) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.textContent = text;
    b.style.cssText = css;
    return b;
  }

  function open(items, start) {
    var index = start;
    var overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(11,14,19,.96);display:flex;align-items:center;justify-content:center;';

    var img = document.createElement('img');
    img.style.cssText = 'max-width:92vw;max-height:88vh;object-fit:contain;box-shadow:0 30px 80px rgba(0,0,0,.5);';

    var counter = document.createElement('p');
    counter.style.cssText = 'position:absolute;left:24px;bottom:20px;margin:0;font:600 14px/1 Barlow,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#F3F2EE;opacity:.8;';

    var base = 'position:absolute;border:1px solid rgba(243,242,238,.35);background:rgba(11,14,19,.6);color:#F3F2EE;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:border-color .3s,color .3s,background .3s;';
    var close = btn('Close photo', '×', base + 'right:20px;top:18px;width:46px;height:46px;font:300 34px/1 Barlow,system-ui,sans-serif;');
    var prev = btn('Previous photo', '←', base + 'left:16px;top:50%;transform:translateY(-50%);width:50px;height:50px;font:400 24px/1 Barlow,system-ui,sans-serif;');
    var next = btn('Next photo', '→', base + 'right:16px;top:50%;transform:translateY(-50%);width:50px;height:50px;font:400 24px/1 Barlow,system-ui,sans-serif;');

    function show(i, dir) {
      index = (i + items.length) % items.length;
      img.src = items[index].getAttribute('href');
      img.alt = items[index].querySelector('img') ? items[index].querySelector('img').alt : '';
      counter.textContent = (index + 1) + ' / ' + items.length;
      if (dir !== 0) {
        img.animate(
          [{ opacity: 0, transform: 'translateX(' + (dir * 30) + 'px)' }, { opacity: 1, transform: 'none' }],
          { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' }
        );
      }
    }

    function shut() {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      document.body.style.overflow = '';
    }
    function onKey(e) {
      if (e.key === 'Escape') shut();
      else if (e.key === 'ArrowRight') show(index + 1, 1);
      else if (e.key === 'ArrowLeft') show(index - 1, -1);
    }

    close.addEventListener('click', shut);
    prev.addEventListener('click', function (e) { e.stopPropagation(); show(index - 1, -1); });
    next.addEventListener('click', function (e) { e.stopPropagation(); show(index + 1, 1); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) shut(); });
    document.addEventListener('keydown', onKey);

    var tx = null;
    overlay.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx;
      tx = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });

    overlay.appendChild(img);
    overlay.appendChild(counter);
    overlay.appendChild(prev);
    overlay.appendChild(next);
    overlay.appendChild(close);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    show(index, 0);
  }
})();
