// Page blocks (shared): the pieces of a page that animate in and out one by one.
// Direct children of <main class="dashboard">; wrapper divs hand over their own children instead.
// Dialogs, popovers, hidden and toast elements never animate.
(function () {
  var NAV = (window.CPMS_NAV = window.CPMS_NAV || {});
  var WRAP = '.sched,.bud,.order,.rep,.punch,.report,.rfi,.notes,.msgs';
  var SKIP = 'dialog,[popover],[hidden],.toast';
  NAV.pageBlocks = function () {
    var main = document.querySelector('main.dashboard'), out = [];
    if (!main) return out;
    [].forEach.call(main.children, function (c) {
      if (c.matches(SKIP)) return;
      if (c.matches(WRAP)) { [].forEach.call(c.children, function (k) { if (!k.matches(SKIP)) out.push(k); }); }
      else out.push(c);
    });
    return out.filter(function (el) { return el.getClientRects().length > 0; });
  };
})();

// Opens/closes the sidebar drawer on phones.
(function () {
  var body = document.body;
  var app = document.querySelector('.app');
  var scrim = document.querySelector('.scrim');
  var NAV = (window.CPMS_NAV = window.CPMS_NAV || {});

  function setOpen(open) {
    app.classList.toggle('menu-open', open);
    body.classList.toggle('menu-open', open);
    document.querySelectorAll('[data-menu-toggle]').forEach(function (t) { t.setAttribute('aria-expanded', open ? 'true' : 'false'); });
  }
  NAV.closeMenu = function () { setOpen(false); };

  // The menu button lives inside the page content, so listen on the document
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-menu-toggle]')) setOpen(!app.classList.contains('menu-open'));
  });
  if (scrim) scrim.addEventListener('click', function () { setOpen(false); });
  // keep the page behind the open menu still, without changing its layout
  if (scrim) ['wheel', 'touchmove'].forEach(function (t) { scrim.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1024) setOpen(false); });
})();

// Light / Dark mode. Saved in the browser so every page uses the same mode.
(function () {
  var root = document.documentElement;
  function current() {
    try { return localStorage.getItem('cpms-theme') || 'light'; } catch (e) { return root.getAttribute('data-theme') || 'light'; }
  }
  function apply(mode) {
    root.setAttribute('data-theme', mode);
    try { localStorage.setItem('cpms-theme', mode); } catch (e) {}
  }
  apply(current());

  // Settings page radios: <input type="radio" name="mode" value="light|dark">
  function bindRadios() {
    document.querySelectorAll('input[name="mode"]').forEach(function (r) {
      r.checked = (r.value === current());
      r.addEventListener('change', function () { if (r.checked) apply(r.value); });
    });
  }
  bindRadios();
  (window.CPMS_NAV = window.CPMS_NAV || {}).bindTheme = bindRadios;
})();

// Sliding menu highlight ("pill") for the sidebar and the phone tab bar.
// One highlight layer covers the whole menu and is clipped to the selected item.
// Inside it sits a copy of the menu in the "selected" colours, so as the clip
// travels, the background AND the text colour travel together.
// It stretches across both items mid-way, then settles on the new one.
// The pill also remembers the last page, so it glides from there when a new page opens.
(function () {
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // How long the colour travel AND the page content take to appear (ms).
  // Both use this same number, so they finish at exactly the same time.
  // Bigger = slower (500 quick, 700 middle, 950 slow).
  var DURATION = 700;
  var STAGGER = 35;     // small delay between page blocks; the last one still ends on time

  // Styles for the travelling colour (added here so no extra CSS file is needed)
  if (!document.getElementById('navpill-style')) {
    var st = document.createElement('style');
    st.id = 'navpill-style';
    st.textContent = [
      ':root{--pill-tab-bg:#ededed}',
      ':root[data-theme="dark"]{--pill-tab-bg:#2b2b55}',
      '.sidebar__nav,.tab-bar__pill{position:relative}',
      '.navpill{position:absolute;inset:0;pointer-events:none;opacity:0;clip-path:inset(50% round 12px);will-change:clip-path;z-index:2}',
      '.navpill--side{display:none;background:var(--light-blue)}',
      '@media (min-width:1024px){.navpill--side{display:block}}',
      '.navpill--tabs{background:var(--pill-tab-bg)}',
      '.navpill__copy{position:absolute;inset:0;box-sizing:border-box}',
      '.side-item.is-ghost{color:var(--on-accent);font-weight:600}',
      '.side-item.is-ghost::before{display:none}',
      '.tab.is-ghost .tab__label{color:var(--accent-blue)}',
      '.tab.is-ghost .icon-slot{transform:none}',
      '.navpill__copy>*{transition:none!important;animation:none!important}',
      /* The real selected item no longer paints its own highlight: only the
         travelling colour shows it. transition:none stops the old
         background from fading out (that fade looked like a jump). */
      '@media (min-width:1024px){',
      '.has-navpill .side-item[aria-current="page"]{background:transparent!important;color:inherit!important;font-weight:inherit!important;transition:none!important}',
      '.has-navpill .side-item[aria-current="page"],.has-navpill .side-item[aria-current="page"]:hover{padding-left:12px}',
      '.has-navpill .side-item[aria-current="page"]::before{transform:scaleY(0)}',
      '.has-navpill .navpill-here .side-item[aria-current="page"]::before{transform:scaleY(1)}',
      '}',
      '.has-navpill .tab--selected{background:transparent!important;transition:none!important}',
      '.has-navpill .tab--selected .tab__label{color:inherit!important}',
      '.has-navpill .tab--selected .icon-slot{transform:none!important}',
      /* The bottom tab bar must stand still: no press-in, no spring bounce, no icon motion.
         Only the travelling pill moves. */
      '.has-navpill .tab,.has-navpill .tab:active,.has-navpill .tab:hover{transform:none!important;transition:none!important}',
      '.has-navpill .tab .icon-slot,.has-navpill .tab:active .icon-slot{transform:none!important;transition:none!important}',
      '.has-navpill .tab-bar,.has-navpill .tab-bar__pill{transition:none!important;animation:none!important}',
      /* The bar is centred on the screen. Home is tall (scrollbar) and Camera is short (no scrollbar),
         so the screen width changed by the scrollbar width and the bar shifted sideways.
         Scrollbar is now the same on every page (hidden, scrolling still works), so the bar never shifts. */
      'html{overflow-y:scroll!important;scrollbar-width:none!important;-ms-overflow-style:none!important}',
      'html::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } // smooth start and end

  var NAVS = [
    {
      name: 'side', nav: '.sidebar__nav', item: '.side-item',
      isOn: function (el) { return el.getAttribute('aria-current') === 'page'; },
      select: function (items, el) {
        items.forEach(function (i) { i.removeAttribute('aria-current'); });
        if (el) el.setAttribute('aria-current', 'page');
      }
    },
    {
      name: 'tabs', nav: '.tab-bar__pill', item: '.tab',
      isOn: function (el) { return el.classList.contains('tab--selected'); },
      select: function (items, el) {
        items.forEach(function (i) { i.classList.remove('tab--selected'); i.removeAttribute('aria-current'); });
        if (el) { el.classList.add('tab--selected'); el.setAttribute('aria-current', 'page'); }
      }
    }
  ];

  var NAV_API = [];
  (window.CPMS_NAV = window.CPMS_NAV || {}).navs = NAV_API;
  document.documentElement.classList.add('has-navpill');
  // Everything below starts in the same moment: the colour travel in each menu
  // and the page content. Same start + same duration = same finish.
  NAVS.forEach(setup);
  window.addEventListener('pageshow', function (e) { if (e.persisted) enterPage(); });

  // Page content fades and rises in. Blocks are slightly staggered, but each
  // one is shortened by its delay, so every block finishes together with the colour.
  function enterPage() {
    if (RM || !document.body.animate) return;
    if (window.CPMS_NAV && window.CPMS_NAV.stepTitle) window.CPMS_NAV.stepTitle();
    ((window.CPMS_NAV && window.CPMS_NAV.pageBlocks) ? window.CPMS_NAV.pageBlocks() : []).forEach(function (el, i) {
      el.getAnimations().forEach(function (a) { a.cancel(); });
      el.animate([
        { opacity: 0, transform: 'translateY(22px) scale(.985)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 600, delay: 60 + i * 75, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    });
  }

  function setup(cfg) {
    var nav = document.querySelector(cfg.nav);
    if (!nav) return;
    var items = [].slice.call(nav.querySelectorAll(cfg.item));
    if (!items.length) return;
    var KEY = 'cpms-pill-' + cfg.name;

    // Build the pill and the coloured copy of the menu inside it
    var pill = document.createElement('span');
    pill.className = 'navpill navpill--' + cfg.name;
    pill.setAttribute('aria-hidden', 'true');
    var copy = document.createElement('span');
    copy.className = 'navpill__copy';
    items.forEach(function (it) {
      var g = it.cloneNode(true);
      g.setAttribute('data-href', it.getAttribute('href') || '');
      ['href', 'id', 'aria-current', 'aria-label'].forEach(function (a) { g.removeAttribute(a); });
      g.classList.remove('tab--selected');
      g.classList.add('is-ghost');
      g.setAttribute('tabindex', '-1');
      copy.appendChild(g);
    });
    pill.appendChild(copy);
    nav.appendChild(pill);

    // The copy must line up exactly with the real menu
    function syncLayout() {
      var cs = getComputedStyle(nav);
      ['display', 'flexDirection', 'alignItems', 'justifyContent', 'rowGap', 'columnGap',
       'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].forEach(function (p) { copy.style[p] = cs[p]; });
    }

    function visible() { return nav.offsetWidth > 0 && nav.offsetHeight > 0; }
    function rectOf(el) {
      var a = nav.getBoundingClientRect(), b = el.getBoundingClientRect();
      return { t: b.top - a.top, l: b.left - a.left, r: a.right - b.right, b: a.bottom - b.bottom,
               w: b.width, h: b.height, rad: getComputedStyle(el).borderTopLeftRadius || '12px' };
    }
    function clip(x, r) {
      return 'inset(' + x.t + 'px ' + x.r + 'px ' + x.b + 'px ' + x.l + 'px round ' + (r != null ? r + 'px' : x.rad) + ')';
    }
    function shrink(x) { // a small dot in the middle of the item, for "appear" animations
      return { t: x.t + x.h * 0.35, b: x.b + x.h * 0.35, l: x.l + x.w * 0.3, r: x.r + x.w * 0.3, rad: x.rad };
    }

    var cur = null, anim = null;

    // "arrived" = the colour is resting on this page's own item
    function setArrived(on) { nav.classList.toggle('navpill-here', !!on); }

    function place(el) {
      if (anim) { anim.cancel(); anim = null; }
      cur = el;
      setArrived(el && el === home);
      if (!el || !visible()) { pill.style.opacity = el ? '' : '0'; return; }
      pill.style.opacity = '1';
      pill.style.clipPath = clip(rectOf(el));
    }

    function move(from, to, done) {
      if (!to || !visible() || RM || !pill.animate || from === to) { place(to); if (done) done(); return; }
      var b = rectOf(to);
      var a = from ? rectOf(from) : shrink(b);
      // Smooth "drop of colour". Half-way the pill covers BOTH items (the classic stretch):
      // the front edge reaches the new item at 50%, the back edge leaves the old item gently
      // from the start (never frozen) and then catches up, so the shape stretches, then settles.
      // The corners also get rounder the farther it travels, then relax to normal on arrival.
      var base = parseFloat(b.rad) || 12;
      var steps = Math.max(Math.abs(a.t - b.t) / b.h, Math.abs(a.l - b.l) / b.w); // distance in "items"
      var bulge = Math.min(base + steps * 10, 64);                                // tweak 10 and 64 to taste
      var LEAD = 0.5;    // front edge arrives at this part of the time (0.5 = covers both items half-way)
      var N = 32;        // number of sampled frames (more = smoother)
      var frames = [];
      for (var k = 0; k <= N; k++) {
        var p = k / N;
        var lead = easeInOut(Math.min(1, p / LEAD));
        var e = easeInOut(p);
        var trail = 0.2 * e + 0.8 * e * e;   // back edge: gentle start, then catches up
        function edge(from, to) { return from + (to - from) * (to < from ? lead : trail); } // grows outward = leading
        var f = { t: edge(a.t, b.t), r: edge(a.r, b.r), b: edge(a.b, b.b), l: edge(a.l, b.l) };
        frames.push({
          clipPath: clip(f, base + (bulge - base) * Math.sin(Math.PI * p)),
          opacity: from ? 1 : Math.min(1, p * 3)
        });
      }
      place(to);
      setArrived(false);
      anim = pill.animate(frames, { duration: DURATION, easing: 'linear' });
      anim.onfinish = function () { anim = null; setArrived(to === home); if (done) done(); };
    }

    function save(el) {
      try {
        var i = items.indexOf(el);
        if (i > -1) sessionStorage.setItem(KEY, String(i)); else sessionStorage.removeItem(KEY);
      } catch (e) {}
    }

    // ---- Start: glide from the previous page's item to this page's item ----
    var home = items.filter(cfg.isOn)[0] || null;
    var stored = null;
    try { stored = sessionStorage.getItem(KEY); } catch (e) {}
    var from = stored !== null ? items[+stored] || null : null;

    // The page opens straight away when a menu item is tapped (no waiting).
    // On the new page the colour starts on the previous page's item and
    // travels to this page's item while the page is already showing.
    function arrive(fromEl) {
      syncLayout();
      if (home && fromEl !== home) {
        // glide from the previous item, or grow in when the last page had none selected
        move(fromEl, home);
      } else if (!home && fromEl && visible() && !RM && pill.animate) {
        // this page has no item in this menu: fade the colour out where it was (no sudden disappearing)
        cur = fromEl; pill.style.opacity = '1'; pill.style.clipPath = clip(rectOf(fromEl));
        anim = pill.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DURATION * 0.6, easing: 'ease-out' });
        anim.onfinish = function () { anim = null; place(null); };
      } else {
        place(home);
      }
      save(home);
    }
    arrive(from);

    // Page change without a reload: copy which item the new page has selected, then glide there
    NAV_API.push({
      sync: function (nDoc) {
        var nItems = [].slice.call(nDoc.querySelectorAll(cfg.nav + ' ' + cfg.item));
        if (nItems.length !== items.length) return false;
        items.forEach(function (it, i) {
          var n = nItems[i];
          if (n.getAttribute('aria-current') === 'page') it.setAttribute('aria-current', 'page'); else it.removeAttribute('aria-current');
          if (cfg.name === 'tabs') it.classList.toggle('tab--selected', n.classList.contains('tab--selected'));
        });
        home = items.filter(cfg.isOn)[0] || null;
        arrive(cur);
        return true;
      },
      // glide to the item that opens a panel (no page change)
      preview: function (href) {
        var el = items.filter(function (i) { return i.getAttribute('href') === href; })[0];
        if (el && visible()) move(cur, el);
      },
      // glide back to this page's own item
      restore: function () { arrive(cur); }
    });

    // Coming back with the browser Back/Forward button: travel again
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      var s = null;
      try { s = sessionStorage.getItem(KEY); } catch (err) {}
      arrive(s !== null ? items[+s] || null : null);
    });

    // Screen size changes (rotate phone, resize window, tab bar shows/hides)
    function refresh() { syncLayout(); if (!anim) place(cur); }
    if (window.ResizeObserver) new ResizeObserver(refresh).observe(nav);
    window.addEventListener('resize', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  }
})();

// Page name "step in": the letters of the title come in one by one.
(function () {
  var NAV = (window.CPMS_NAV = window.CPMS_NAV || {});
  NAV.stepTitle = function (el) {
    el = el || document.querySelector('.home-nav__title');
    if (!el) return;
    var text = el.getAttribute('data-text') || el.textContent;
    el.setAttribute('data-text', text);
    el.setAttribute('aria-label', text);
    el.textContent = '';
    var gap = Math.min(30, Math.floor(320 / Math.max(text.length, 1))); // whole name steps in within about 0.3s
    el.style.setProperty('--gap', gap + 'ms');
    for (var i = 0; i < text.length; i++) {
      var c = document.createElement('span');
      c.className = 'ch';
      c.setAttribute('aria-hidden', 'true');
      c.style.setProperty('--i', i);
      c.textContent = text.charAt(i);
      el.appendChild(c);
    }
    el.classList.add('is-split');
  };
  NAV.stepTitle();
})();

// Page changes without reloading the whole page.
// The sidebar, bottom tab bar, Settings / Notifications buttons and floating Camera / AI / Chat
// buttons stay in place and are never redrawn. Only the page title and the content are replaced.
// If anything goes wrong (or the files are opened straight from a folder), it falls back to a normal page load.
(function () {
  if (location.protocol === 'file:' || !window.fetch || !window.DOMParser || !history.pushState || !window.Promise) return;
  var NAV = window.CPMS_NAV || {};
  var app = document.querySelector('.app');
  if (!app) return;

  var current = location.href, busy = 0, cache = {};

  function key(u) { var a = new URL(u, location.href); return a.origin + a.pathname + a.search; }
  function eligible(a) {
    if (!a || !a.href || (a.target && a.target !== '_self') || a.hasAttribute('download')) return false;
    var raw = a.getAttribute('href') || '';
    if (raw.charAt(0) === '#' || a.origin !== location.origin) return false;
    return /\.html?$/.test(a.pathname) && !/signin\.html?$/.test(a.pathname);
  }
  function load(u) {
    var k = key(u);
    if (!cache[k]) {
      cache[k] = fetch(u, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('bad');
        return r.text();
      });
      cache[k].catch(function () { delete cache[k]; });
    }
    return cache[k];
  }

  // Start fetching a page as soon as the pointer is over a link or a finger touches it
  function warm(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (eligible(a) && key(a.href) !== key(current)) load(a.href).catch(function () {});
  }
  document.addEventListener('mouseover', warm, { passive: true });
  document.addEventListener('touchstart', warm, { passive: true });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!eligible(a)) return;
    e.preventDefault();
    if (NAV.closeMenu) NAV.closeMenu();
    if (key(a.href) === key(current)) return;
    go(a.href, true);
  });
  window.addEventListener('popstate', function () {
    if (key(location.href) === key(current)) { current = location.href; return; }
    go(location.href, false);
  });

  // Leaving the page: every block moves up and fades out, one after another (the next page is loading meanwhile)
  var RMO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animateOut() {
    var list = NAV.pageBlocks ? NAV.pageBlocks() : [];
    if (RMO || !list.length || !list[0].animate) return Promise.resolve();
    var step = Math.min(40, 200 / Math.max(list.length - 1, 1));
    return Promise.all(list.map(function (el, i) {
      return el.animate([
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateY(-14px) scale(.985)' }
      ], { duration: 240, delay: i * step, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.catch(function () {});
    }));
  }

  function go(url, push) {
    var token = ++busy, outP = animateOut();
    Promise.all([load(url), outP]).then(function (r) {
      var html = r[0];
      if (token !== busy) return;
      var doc = new DOMParser().parseFromString(html, 'text/html');
      if (!doc.querySelector('.app') || !doc.querySelector('main.dashboard')) throw new Error('no app');
      return prepare(doc, url).then(function (prep) {
        if (token !== busy) return;
        swap(doc, url, push, prep);
        delete cache[key(url)];
      });
    }).catch(function () { if (token === busy) location.href = url; });
  }

  // Get everything the new page needs (its stylesheets and scripts) BEFORE touching the screen
  function prepare(doc, url) {
    var want = [].slice.call(doc.querySelectorAll('link[rel="stylesheet"]')).map(function (l) { return new URL(l.getAttribute('href'), url).href; });
    var have = {};
    [].forEach.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) { have[l.href] = l; });
    var added = [];
    var cssReady = want.filter(function (h) { return !have[h]; }).map(function (h) {
      return new Promise(function (res) {
        var l = document.createElement('link');
        l.rel = 'stylesheet'; l.href = h; l.media = 'not all'; // loads, but does not apply yet
        l.onload = l.onerror = function () { res(); };
        document.head.appendChild(l); added.push(l);
      });
    });
    var scripts = [].slice.call(doc.querySelectorAll('body script')).filter(function (s) { return !/(^|\/)nav\.js$/.test(s.getAttribute('src') || ''); });
    var jsReady = scripts.map(function (s) {
      var src = s.getAttribute('src');
      if (!src) return Promise.resolve(s.textContent);
      return fetch(new URL(src, url).href, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('bad');
        return r.text();
      });
    });
    return Promise.all([Promise.all(cssReady), Promise.all(jsReady)]).then(function (r) {
      return { want: want, added: added, code: r[1] };
    });
  }

  function mirrorCurrent(from, to) {
    [].forEach.call(from.querySelectorAll('a[href]'), function (el) {
      var n = to.querySelector('a[href="' + el.getAttribute('href') + '"]');
      if (n && n.getAttribute('aria-current') === 'page') el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
  }

  function swap(doc, url, push, prep) {
    // apply new styles, drop the ones the new page does not use
    prep.added.forEach(function (l) { l.media = ''; });
    [].slice.call(document.querySelectorAll('link[rel="stylesheet"]')).forEach(function (l) {
      if (prep.want.indexOf(l.href) < 0) l.parentNode.removeChild(l);
    });
    if (push) history.pushState(null, '', url);
    current = location.href;
    document.title = doc.title;

    // soft glow behind the page
    var glow = '.bud-bg,.sched-bg,.msgs-bg,.signin-bg';
    [].forEach.call(document.querySelectorAll(glow), function (g) { g.parentNode.removeChild(g); });
    [].forEach.call(doc.querySelectorAll(glow), function (g) { app.parentNode.insertBefore(document.importNode(g, true), app); });

    // top bar: only the title and the Back button change. Settings / Notifications stay.
    var bar = document.querySelector('.home-nav'), nBar = doc.querySelector('.home-nav');
    if (bar && nBar) {
      var oldBack = bar.querySelector('.back-btn'); if (oldBack) bar.removeChild(oldBack);
      var nBack = nBar.querySelector('.back-btn'); if (nBack) bar.insertBefore(document.importNode(nBack, true), bar.firstChild);
      var t = bar.querySelector('.home-nav__title'), nt = nBar.querySelector('.home-nav__title');
      if (t && nt) { var nn = document.importNode(nt, true); bar.replaceChild(nn, t); if (NAV.stepTitle) NAV.stepTitle(nn); }
      mirrorCurrent(bar, nBar);
    }

    // floating buttons: stay put (the hide/show handle too). Only the highlighted one changes.
    var fl = document.querySelector('.floating'), nFl = doc.querySelector('.floating');
    if (fl && nFl) mirrorCurrent(fl, nFl);

    // the page itself
    var oldMain = document.querySelector('main.dashboard');
    oldMain.parentNode.replaceChild(document.importNode(doc.querySelector('main.dashboard'), true), oldMain);

    // sidebar and tab bar: same elements, the colour glides to the new item
    var ok = (NAV.navs || []).every(function (n) { return n.sync(doc); });
    if (!ok) { location.href = url; return; }

    // run the new page's own scripts (the same files, so it behaves like a normal load)
    [].forEach.call(document.querySelectorAll('script[data-pjax]'), function (s) { s.parentNode.removeChild(s); });
    prep.code.forEach(function (code) {
      var s = document.createElement('script');
      s.setAttribute('data-pjax', '');
      s.textContent = code;
      document.body.appendChild(s);
    });
    if (NAV.bindTheme) NAV.bindTheme();
    if (window.scrollY) window.scrollTo(0, 0); // only when needed, so the phone's browser bar does not resize and nudge the fixed tab bar
  }
})();

// Notifications: the bell opens a small scrollable panel over the current page instead of opening a new page.
// Tablet and desktop: a dropdown under the bell. Phone: a sheet above the bottom tab bar.
// Works on every page because it listens on the whole document. Demo content only.
(function () {
  var KEY = 'cpms-notif-read-v1', LINK = 'a[href="notification.html"]';
  var ITEMS = [
    { id: 'rfi',   t: 'RFI #017 is waiting for a reply', s: 'From Santos Plumbing · 5 hours ago', href: 'rfi.html' },
    { id: 'co',    t: 'Change Order #003 needs client approval', s: 'Due Dec 4 · Engr. Dela Cruz · 1 day ago', href: 'order.html' },
    { id: 'issue', t: 'Issue #003 is overdue', s: 'Scaffold missing toe boards · 2 days ago', href: 'report.html' },
    { id: 'deliv', t: 'Rebar delivery tomorrow, 8:00 am', s: 'Level 3 · check the tags against the receipt', href: 'schedule.html' },
    { id: 'meet',  t: 'Weekly progress meeting with client', s: 'In 2 days, 2:00 pm', href: 'schedule.html' }
  ];
  var read = [];
  try { read = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(read)); } catch (e) {} }
  function unread() { return ITEMS.filter(function (i) { return read.indexOf(i.id) < 0; }).length; }

  var st = document.createElement('style');
  st.textContent = [
    '.notif-has::before{content:"";position:absolute;top:9px;right:10px;width:10px;height:10px;border-radius:50%;background:#d64545;box-shadow:0 0 0 2px var(--surface);z-index:2}',
    '.tab.notif-has::before{display:none}',
    '.tab.notif-has .icon-slot{position:relative}',
    '.tab.notif-has .icon-slot::after{content:"";position:absolute;top:-2px;right:-4px;width:9px;height:9px;border-radius:50%;background:#d64545;box-shadow:0 0 0 2px var(--glass-strong)}',
    '.notif-back{position:fixed;inset:0;z-index:99;background:transparent}',
    '@media (max-width:767px){.notif-back{background:rgba(0,0,0,0);transition:background-color .35s ease}.notif-back.is-in{background:rgba(0,0,0,.18)}}',
    '.notif{position:fixed;z-index:100;display:flex;flex-direction:column;width:min(360px,calc(100% - 32px));max-height:min(70dvh,420px);overflow:hidden;border-radius:24px;background:var(--surface);color:var(--text);box-shadow:0 24px 60px -20px rgba(0,0,0,.35),0 0 0 1px var(--border-color);transform-origin:var(--ox,100%) var(--oy,0)}',
    '.notif[hidden],.notif-back[hidden]{display:none}',
    '.notif.is-open{animation:notifIn .38s var(--ease-spring,cubic-bezier(.34,1.56,.64,1)) both}',
    '.notif.is-closing{animation:notifOut .18s cubic-bezier(.4,0,1,1) forwards}',
    '@keyframes notifIn{from{opacity:0;transform:translateY(var(--dy,-10px)) scale(.9)}to{opacity:1;transform:none}}',
    '@keyframes notifOut{to{opacity:0;transform:translateY(var(--dy,-10px)) scale(.94)}}',
    '@keyframes notifRow{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '.notif__head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none;padding:14px 16px 10px 20px;border-bottom:1px solid var(--border-color)}',
    '.notif__head h2{font-size:17px;font-weight:600}',
    '.notif__read{padding:6px 12px;border-radius:999px;font-size:13px;font-weight:600;color:var(--accent-blue)}',
    '.notif__read:hover{background:var(--hover)}',
    '.notif__list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;margin:0;padding:6px;list-style:none}',
    '.notif.is-open .notif__list li{animation:notifRow .4s var(--ease-out,ease-out) both;animation-delay:calc(var(--i)*45ms + 120ms)}',
    '.notif__item{display:grid;grid-template-columns:10px minmax(0,1fr);gap:12px;align-items:start;padding:12px 12px;border-radius:16px;transition:background-color .2s ease}',
    '.notif__item:hover{background:var(--hover)}',
    '.notif__item i{width:10px;height:10px;margin-top:5px;border-radius:50%;background:transparent}',
    '.notif__item.is-new i{background:var(--accent-blue)}',
    '.notif__item b{display:block;font-size:14.5px;line-height:1.3;font-weight:500}',
    '.notif__item.is-new b{font-weight:700}',
    '.notif__item small{display:block;margin-top:2px;font-size:12.5px;line-height:1.35;color:var(--text-secondary)}',
    '@keyframes notifUp{from{opacity:0;transform:translateY(60px)}to{opacity:1;transform:none}}',
    '@keyframes notifDown{from{opacity:1;transform:none}to{opacity:0;transform:translateY(70px)}}',
    '@media (max-width:767px){.notif.is-open{animation:notifUp .5s cubic-bezier(.22,1,.36,1) both}.notif.is-closing{animation:notifDown .36s cubic-bezier(.45,0,.25,1) .04s forwards}}',
    '@media (max-width:767px){.notif{left:16px;right:16px;width:auto;bottom:calc(86px + env(safe-area-inset-bottom,0px));top:auto;--dy:16px;--oy:100%;--ox:50%}}'
  ].join('\n');
  document.head.appendChild(st);

  var back = document.createElement('div'); back.className = 'notif-back'; back.hidden = true;
  var box = document.createElement('section'); box.className = 'notif'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Notifications'); box.tabIndex = -1;
  document.body.appendChild(back); document.body.appendChild(box);

  var trigger = null, closing = false;
  function pill(on) {
    ((window.CPMS_NAV && CPMS_NAV.navs) || []).forEach(function (n) {
      if (on) { if (n.preview) n.preview('notification.html'); } else if (n.restore) n.restore();
    });
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function dots() {
    var n = unread();
    [].forEach.call(document.querySelectorAll(LINK + ',[data-href="notification.html"]'), function (a) { a.classList.toggle('notif-has', n > 0); });
  }
  function draw() {
    box.innerHTML = '<header class="notif__head"><h2>Notifications</h2><button class="notif__read" type="button">Mark all read</button></header><ul class="notif__list">' +
      ITEMS.map(function (i, k) {
        return '<li style="--i:' + k + '"><a class="notif__item' + (read.indexOf(i.id) < 0 ? ' is-new' : '') + '" href="' + i.href + '" data-id="' + i.id + '"><i></i><span><b>' + esc(i.t) + '</b><small>' + esc(i.s) + '</small></span></a></li>';
      }).join('') + '</ul>';
    box.querySelector('.notif__read').hidden = unread() === 0;
  }
  function place(el) {
    if (window.innerWidth < 768 || !el) return;
    var r = el.getBoundingClientRect();
    box.style.top = (r.bottom + 10) + 'px'; box.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
    box.style.left = 'auto'; box.style.bottom = 'auto';
    box.style.setProperty('--ox', '100%'); box.style.setProperty('--oy', '0');
  }
  function ring(el) {
    var ic = el && el.querySelector('.icon-slot');
    if (ic && ic.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      ic.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(0)' }], { duration: 520, easing: 'ease-in-out' });
    }
  }
  function open(el) {
    trigger = el; closing = false; draw();
    box.style.top = box.style.right = box.style.left = box.style.bottom = '';
    place(el);
    back.hidden = false; box.hidden = false; box.classList.remove('is-closing');
    void box.offsetWidth; box.classList.add('is-open'); back.classList.add('is-in');
    ring(el); box.focus({ preventScroll: true });
    pill(true);
  }
  function close() {
    if (box.hidden || closing) return;
    pill(false);
    var phone = window.innerWidth < 768;
    closing = true; box.classList.remove('is-open'); box.classList.add('is-closing'); back.classList.remove('is-in');
    setTimeout(function () { box.hidden = true; back.hidden = true; box.classList.remove('is-closing'); closing = false; if (trigger && trigger.focus) trigger.focus({ preventScroll: true }); }, phone ? 420 : 180);
  }

  // Capture phase: runs before the page-change code in this file, so the bell never opens a new page
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest(LINK);
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (window.CPMS_NAV && CPMS_NAV.closeMenu) CPMS_NAV.closeMenu();
    if (!box.hidden && !closing) close(); else open(a);
  }, true);
  back.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.addEventListener('resize', function () { if (!box.hidden) { pill(false); box.hidden = true; back.hidden = true; box.classList.remove('is-open', 'is-closing'); back.classList.remove('is-in'); closing = false; } });
  box.addEventListener('click', function (e) {
    if (e.target.closest('.notif__read')) { ITEMS.forEach(function (i) { if (read.indexOf(i.id) < 0) read.push(i.id); }); save(); draw(); dots(); return; }
    var a = e.target.closest('.notif__item');
    if (a) { if (read.indexOf(a.dataset.id) < 0) read.push(a.dataset.id); save(); dots(); close(); }
  });
  dots();
})();

// Project assistant overlay. Loaded once; it lives on <body>, so page changes never redraw it
// and opening or closing it never moves anything behind it.
(function () {
  if (window.CPMS_AI || document.getElementById('aia-loader')) return;
  var s = document.createElement('script');
  s.id = 'aia-loader'; s.src = 'ai-assistant.js'; s.defer = true;
  document.head.appendChild(s);
})();

// Settings: the gear button opens a small scrollable panel over the current page, exactly like Notifications.
// Tablet and desktop: a card under the gear, on the right. Phone: full width above the bottom tab bar, with a gap at the top.
// Holds Appearance (Light / Dark), Account (title or skill, name, Gmail, role) and Log out. Demo content only.
(function () {
  var LINK = 'a[href="setting.html"]', ACC = 'cpms-account', SESSION = 'cpms-session';
  var ROLES = { 'general-contractor': 'General Contractor', 'subcontractor': 'Subcontractor', 'client': 'Client', 'consultant': 'Consultant' };

  var st = document.createElement('style');
  st.textContent = [
    '.setp-back{position:fixed;inset:0;z-index:99;background:transparent}',
    '@media (max-width:767px){.setp-back{background:rgba(0,0,0,0);transition:background-color .35s ease}.setp-back.is-in{background:rgba(0,0,0,.18)}}',
    '.setp{position:fixed;z-index:100;display:flex;flex-direction:column;width:min(400px,calc(100% - 32px));max-height:min(82dvh,660px);overflow:hidden;border-radius:24px;background:var(--surface);color:var(--text);box-shadow:0 24px 60px -20px rgba(0,0,0,.35),0 0 0 1px var(--border-color);transform-origin:var(--ox,100%) var(--oy,0)}',
    '.setp[hidden],.setp-back[hidden]{display:none}',
    '.setp.is-open{animation:setIn .38s var(--ease-spring,cubic-bezier(.34,1.56,.64,1)) both}',
    '.setp.is-closing{animation:setOut .18s cubic-bezier(.4,0,1,1) forwards}',
    '@keyframes setIn{from{opacity:0;transform:translateY(var(--dy,-10px)) scale(.9)}to{opacity:1;transform:none}}',
    '@keyframes setOut{to{opacity:0;transform:translateY(var(--dy,-10px)) scale(.94)}}',
    '@keyframes setRow{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '.setp__head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none;padding:14px 12px 10px 20px;border-bottom:1px solid var(--border-color)}',
    '.setp__head h2{font-size:17px;font-weight:600}',
    '.setp__x{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;color:var(--text-secondary);transition:background-color .2s ease}',
    '.setp__x:hover{background:var(--hover)}.setp__x svg{width:18px;height:18px}',
    '.setp__body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:6px 18px calc(18px + env(safe-area-inset-bottom,0px))}',
    '.setp.is-open .setp__a{animation:setRow .4s var(--ease-out,ease-out) both;animation-delay:calc(var(--i)*45ms + 120ms)}',
    '.setp__h{margin-top:16px;font-size:13px;font-weight:600;color:var(--text-secondary)}',
    '.setp .segmented{margin-top:8px}',
    '.setp__me{display:flex;align-items:center;gap:12px;margin-top:8px;padding:12px;border-radius:18px;border:1px solid var(--border-color);background:color-mix(in srgb,var(--text) 4%,var(--surface))}',
    '.setp__av{display:grid;place-items:center;flex:none;width:48px;height:48px;border-radius:50%;font-size:16px;font-weight:700;color:var(--on-accent);background:linear-gradient(135deg,var(--light-blue),var(--accent-deep))}',
    '.setp__who{display:grid;gap:1px;min-width:0}.setp__who b{font-size:15.5px;line-height:1.25;overflow-wrap:anywhere}.setp__who small{font-size:12.5px;color:var(--text-secondary);overflow-wrap:anywhere}',
    '.setp__form{display:grid;gap:10px;margin-top:12px}',
    '.setp__row{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}',
    '@media (min-width:400px){.setp__row{grid-template-columns:minmax(0,1fr) minmax(0,1.5fr)}}',
    '.setp__f{display:grid;gap:4px;font-size:12.5px;color:var(--text-secondary)}',
    '.setp__f input,.setp__f select{width:100%;height:44px;padding:0 14px;border:1px solid var(--border-color);border-radius:14px;background:var(--bg);color:var(--text);font:inherit;font-size:16px}',
    '.setp__f input:focus,.setp__f select:focus{outline:none;border-color:var(--accent-blue);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent-blue) 24%,transparent)}',
    '.setp__f .is-bad{border-color:#d64545}',
    '.setp__msg{min-height:16px;font-size:12.5px;color:var(--text-secondary)}.setp__msg.is-bad{color:#d64545}.setp__msg.is-ok{color:#2e8b57}',
    '.setp__acts{display:flex;flex-wrap:wrap;gap:8px}',
    '.setp__out{margin-left:auto;color:#d64545;border-color:color-mix(in srgb,#d64545 40%,var(--border-color))}',
    '.setp__out.is-armed{background:#d64545;border-color:#d64545;color:#fff}',
    '.setp__out,.setp__out:hover,.setp__out:active{transform:none!important}',
    '@media (hover:hover){.setp__out:hover{background:#d64545;border-color:#d64545;color:#fff}}',
    '@keyframes setUp{from{opacity:0;transform:translateY(60px)}to{opacity:1;transform:none}}',
    '@keyframes setDown{from{opacity:1;transform:none}to{opacity:0;transform:translateY(70px)}}',
    '@media (max-width:767px){.setp.is-open{animation:setUp .5s cubic-bezier(.22,1,.36,1) both}.setp.is-closing{animation:setDown .36s cubic-bezier(.45,0,.25,1) .04s forwards}}',
    '@media (max-width:767px){.setp{left:16px;right:16px;width:auto;top:calc(env(safe-area-inset-top,0px) + 72px);bottom:calc(86px + env(safe-area-inset-bottom,0px));max-height:none;--dy:16px;--oy:100%;--ox:50%}}'
  ].join('\n');
  document.head.appendChild(st);

  var back = document.createElement('div'); back.className = 'setp-back'; back.hidden = true;
  var box = document.createElement('section'); box.className = 'setp'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Settings'); box.tabIndex = -1;
  document.body.appendChild(back); document.body.appendChild(box);

  var trigger = null, closing = false, armed = false, armTimer;
  function $(id) { return document.getElementById(id); }
  function load() { try { return JSON.parse(localStorage.getItem(ACC) || 'null') || {}; } catch (e) { return {}; } }
  function save(a) { try { localStorage.setItem(ACC, JSON.stringify(a)); } catch (e) {} }
  function initials(a) {
    var src = a.name || (a.email || '').split('@')[0];
    var p = src.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return (p.length ? p.slice(0, 2).map(function (w) { return w.charAt(0); }).join('') : '?').toUpperCase();
  }
  function say(t, cls) { var m = $('stMsg'); if (m) { m.textContent = t; m.className = 'setp__msg' + (cls ? ' ' + cls : ''); } }

  function summary() {
    var a = load();
    $('stName').textContent = [a.title, a.name].filter(Boolean).join(' ') || 'Your name';
    $('stRole').textContent = ROLES[a.role] || 'Professional role not set';
    $('stMail').textContent = a.email || 'Gmail not set';
    $('stAv').textContent = initials(a);
  }
  function draw() {
    var mode = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', a = load(), k = 0;
    function i() { return ' setp__a" style="--i:' + (k++); }
    box.innerHTML =
      '<header class="setp__head"><h2>Settings</h2><button class="setp__x" type="button" id="stX" aria-label="Close settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
      '<div class="setp__body">' +
        '<p class="setp__h' + i() + '">Appearance</p>' +
        '<div class="segmented' + i() + '" role="radiogroup" aria-label="Appearance"><label><input type="radio" name="set-mode" value="light"' + (mode === 'light' ? ' checked' : '') + '><span>Light Mode</span></label><label><input type="radio" name="set-mode" value="dark"' + (mode === 'dark' ? ' checked' : '') + '><span>Dark Mode</span></label></div>' +
        '<p class="setp__h' + i() + '">Account</p>' +
        '<div class="setp__me' + i() + '"><span class="setp__av" id="stAv" aria-hidden="true">?</span><div class="setp__who"><b id="stName"></b><small id="stRole"></small><small id="stMail"></small></div></div>' +
        '<form class="setp__form" id="stForm" novalidate>' +
          '<div class="setp__row' + i() + '"><label class="setp__f">Title or skill<select id="stTitle"><option value="">None</option><option>Engr.</option><option>Arch.</option><option>Foreman</option><option>Electrician</option><option>Plumber</option><option>Mason</option><option>Carpenter</option><option>Surveyor</option><option>Safety Officer</option><option>Mr.</option><option>Ms.</option><option>Mrs.</option></select></label>' +
          '<label class="setp__f">Name<input id="stNameIn" type="text" autocomplete="name" placeholder="e.g. Dela Cruz"></label></div>' +
          '<label class="setp__f' + i() + '">Gmail<input id="stEmail" type="email" autocomplete="email" inputmode="email" placeholder="name@gmail.com"></label>' +
          '<label class="setp__f' + i() + '">Professional role<select id="stRoleIn"><option value="">Select professional role</option><option value="general-contractor">General Contractor</option><option value="subcontractor">Subcontractor</option><option value="client">Client</option><option value="consultant">Consultant</option></select></label>' +
          '<p class="setp__msg" id="stMsg" role="status" aria-live="polite"></p>' +
          '<div class="setp__acts' + i() + '"><button class="btn btn--primary" type="submit">Save changes</button><button class="btn setp__out" type="button" id="stOut">Log out</button></div>' +
        '</form>' +
      '</div>';
    $('stTitle').value = a.title || ''; $('stNameIn').value = a.name || ''; $('stEmail').value = a.email || ''; $('stRoleIn').value = a.role || '';
    summary(); armed = false; clearTimeout(armTimer);
  }
  function place(el) {
    if (window.innerWidth < 768 || !el) return;
    var r = el.getBoundingClientRect();
    box.style.top = (r.bottom + 10) + 'px'; box.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
    box.style.left = 'auto'; box.style.bottom = 'auto';
    box.style.setProperty('--ox', '100%'); box.style.setProperty('--oy', '0');
  }
  function turn(el) { // the gear turns when the panel opens
    var ic = el && el.querySelector('.icon-slot');
    if (ic && ic.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      ic.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(120deg)' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  }
  function open(el) {
    trigger = el || null; closing = false; draw();
    box.style.top = box.style.right = box.style.left = box.style.bottom = '';
    if (!el) { box.style.top = '84px'; box.style.right = '24px'; } else place(el);
    back.hidden = false; box.hidden = false; box.classList.remove('is-closing');
    void box.offsetWidth; box.classList.add('is-open'); back.classList.add('is-in');
    turn(el); box.focus({ preventScroll: true });
  }
  function close() {
    if (box.hidden || closing) return;
    var phone = window.innerWidth < 768;
    closing = true; box.classList.remove('is-open'); box.classList.add('is-closing'); back.classList.remove('is-in');
    setTimeout(function () { box.hidden = true; back.hidden = true; box.classList.remove('is-closing'); closing = false; if (trigger && trigger.focus && document.contains(trigger)) trigger.focus({ preventScroll: true }); }, phone ? 420 : 180);
  }

  // Capture phase: runs before the page-change code in this file, so the gear never opens a new page
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest(LINK);
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (window.CPMS_NAV && CPMS_NAV.closeMenu) CPMS_NAV.closeMenu();
    if (!box.hidden && !closing) close(); else open(a);
  }, true);
  back.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.addEventListener('resize', function () { if (!box.hidden) { box.hidden = true; back.hidden = true; box.classList.remove('is-open', 'is-closing'); back.classList.remove('is-in'); closing = false; } });
  ['wheel', 'touchmove'].forEach(function (t) {
    back.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });

  box.addEventListener('click', function (e) {
    if (e.target.closest('#stX')) { close(); return; }
    var out = e.target.closest('#stOut'); if (!out) return;
    try { localStorage.removeItem(SESSION); } catch (err) {}
    location.href = 'signin.html'; // full page load: sign-in is outside the page-change system
  });
  box.addEventListener('change', function (e) {
    var r = e.target.closest && e.target.closest('input[name="set-mode"]');
    if (!r || !r.checked) return;
    document.documentElement.setAttribute('data-theme', r.value);
    try { localStorage.setItem('cpms-theme', r.value); } catch (err) {}
    [].forEach.call(document.querySelectorAll('input[name="mode"]'), function (x) { x.checked = x.value === r.value; });
  });
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('stEmail').value.trim(), bad = null;
    [].forEach.call(box.querySelectorAll('.is-bad'), function (x) { x.classList.remove('is-bad'); });
    if (!$('stNameIn').value.trim()) bad = [$('stNameIn'), 'Enter your name.'];
    else if (!/^[^\s@]+@gmail\.com$/i.test(email)) bad = [$('stEmail'), 'Enter a Gmail address, like name@gmail.com.'];
    else if (!$('stRoleIn').value) bad = [$('stRoleIn'), 'Select your professional role.'];
    if (bad) { bad[0].classList.add('is-bad'); bad[0].focus(); say(bad[1], 'is-bad'); return; }
    save({ title: $('stTitle').value, name: $('stNameIn').value.trim(), email: email, role: $('stRoleIn').value });
    summary(); say('Changes saved.', 'is-ok');
  });

  window.CPMS_SETTINGS = { open: open, close: close };
  // Opened straight on setting.html: show the panel under the gear right away
  if (/(^|\/)setting\.html$/.test(location.pathname)) setTimeout(function () { open(document.querySelector(LINK)); }, 250);
})();

// Quick buttons (Camera / AI / Chat): a small handle tucks them away and brings them back, on every page.
// The handle is added here, so no page needs its own copy. The choice is remembered across pages.
(function () {
  var f = document.querySelector('.floating');
  if (!f) return;
  var stack = f.querySelector('.floating__stack');
  if (stack && !stack.id) stack.id = 'fabs';
  var b = document.getElementById('fabToggle');
  if (!b) {
    b = document.createElement('button');
    b.type = 'button'; b.id = 'fabToggle'; b.className = 'fab-toggle';
    b.setAttribute('aria-controls', 'fabs');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
    f.insertBefore(b, f.firstChild);
  }
  function set(tucked) {
    f.classList.toggle('is-tucked', tucked);
    b.setAttribute('aria-expanded', String(!tucked));
    b.setAttribute('aria-label', tucked ? 'Show quick buttons' : 'Hide quick buttons');
    try { localStorage.setItem('cpms-fab', tucked ? '1' : '0'); } catch (e) {}
  }
  var saved = false;
  try { saved = localStorage.getItem('cpms-fab') === '1'; } catch (e) {}
  set(saved);
  if (saved) { f.style.transition = 'none'; void f.offsetWidth; f.style.transition = ''; } // no slide on page load
  b.addEventListener('click', function () { set(!f.classList.contains('is-tucked')); });
})();
