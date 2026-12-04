/*
  Opening sequence for the home page.
  - Plays once per browser tab session, skipped for visitors who prefer reduced motion.
  - Default: the vertical dunk clip (videos/intro.mp4), then the page slides in.
  - If the video can't play, falls back to a quick photo montage from the portfolio.
  - Video is muted and inline, which is what iPhone needs for autoplay.
*/
(function () {
  var INTRO_VIDEO = './videos/intro.mp4';
  var INTRO_POSTER = './videos/intro-poster.jpg';
  var PHOTOS = [
    './images/Freethrow.webp',
    './images/Crossover.webp',
    './images/control.webp',
    './images/Layingdown.webp'
  ];
  var FRAME_MS = 750;
  var MAX_MS = 9000;
  var STORAGE_KEY = 'jdud-intro-seen';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { /* storage blocked: just play it */ }
  var conn = navigator.connection || {};
  var slow = conn.saveData || /2g/.test(conn.effectiveType || '');
  if (reduce || seen || slow) return;

  var root = document.createElement('div');
  root.setAttribute('aria-hidden', 'true');
  root.style.cssText = 'position:fixed;inset:0;z-index:100;background:#0B0E13;overflow:hidden;';
  document.body.appendChild(root);
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';

  var done = false;
  var safety = setTimeout(finish, MAX_MS);

  function finish() {
    if (done) return;
    done = true;
    clearTimeout(safety);
    try { sessionStorage.setItem(STORAGE_KEY, '1'); } catch (e) { /* ignore */ }
    var out = root.animate(
      [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }],
      { duration: 700, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }
    );
    out.onfinish = function () {
      root.remove();
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }

  // Skip button, always available (tap or click).
  var skip = document.createElement('button');
  skip.type = 'button';
  skip.textContent = 'Skip intro';
  skip.style.cssText = 'position:absolute;z-index:3;right:20px;bottom:calc(20px + env(safe-area-inset-bottom));background:transparent;border:1px solid rgba(255,255,255,.45);color:#fff;padding:10px 16px;font:600 13px/1 Barlow,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;';
  skip.addEventListener('click', finish);
  root.appendChild(skip);

  function fullCover(el) {
    el.style.cssText += ';position:absolute;inset:0;width:100%;height:100%;object-fit:cover;';
    return el;
  }

  // Logo card. Returns the title element so it can be animated.
  function addLogo() {
    var logo = document.createElement('div');
    logo.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 16px;';
    logo.innerHTML = '<h2 style="margin:0;color:#F3F2EE;text-transform:uppercase;text-align:center;font:italic 800 clamp(56px,14vw,160px)/0.9 \'Barlow Condensed\',Impact,sans-serif;opacity:0;">JDUD<span style="color:#2D5BE3">.</span>MEDIA</h2>';
    root.appendChild(logo);
    return logo.firstChild;
  }

  function revealLogo() {
    var title = addLogo();
    return title.animate(
      [
        { opacity: 0, transform: 'translateY(40px)', letterSpacing: '0.3em' },
        { opacity: 1, transform: 'translateY(0)', letterSpacing: '0.01em' }
      ],
      { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }
    ).finished;
  }

  function playPhotos() {
    var frames = PHOTOS.map(function (src) {
      var im = fullCover(document.createElement('img'));
      im.src = src;
      im.alt = '';
      im.style.opacity = '0';
      root.appendChild(im);
      return im;
    });

    var shade = document.createElement('div');
    shade.style.cssText = 'position:absolute;inset:0;background:linear-gradient(to top,#0B0E13 0%,rgba(11,14,19,.45) 55%,rgba(11,14,19,.7) 100%);';
    root.appendChild(shade);

    frames.reduce(function (prev, im) {
      return prev.then(function () {
        return im.animate(
          [
            { opacity: 0, clipPath: 'inset(100% 0 0 0)', transform: 'scale(1.12)' },
            { opacity: 1, clipPath: 'inset(0% 0 0 0)', transform: 'scale(1)' }
          ],
          { duration: FRAME_MS, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }
        ).finished;
      });
    }, Promise.resolve())
      .then(revealLogo)
      .then(function () { setTimeout(finish, 600); });
  }

  function playVideo() {
    var v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.preload = 'auto';
    v.poster = INTRO_POSTER;
    v.src = INTRO_VIDEO;
    // Phone-shaped column: fills the screen on iPhone, sits centered on desktop.
    v.style.cssText = 'position:absolute;top:0;left:50%;height:100%;aspect-ratio:9/16;max-width:100%;object-fit:cover;transform:translateX(-50%);';
    v.addEventListener('ended', finish);
    v.addEventListener('error', function () {
      if (done) return;
      v.remove();
      playPhotos();
    });
    root.insertBefore(v, skip);
    var p = v.play();
    if (p && p.catch) {
      p.catch(function () {
        if (done) return;
        v.remove();
        playPhotos();
      });
    }
  }

  // Wait for the first photo so the opening frame never pops in late.
  if (INTRO_VIDEO) {
    playVideo();
  } else {
    var first = new Image();
    var started = false;
    var go = function () { if (!started && !done) { started = true; playPhotos(); } };
    first.onload = go;
    first.onerror = go;
    first.src = PHOTOS[0];
    setTimeout(go, 1500);
  }
})();
