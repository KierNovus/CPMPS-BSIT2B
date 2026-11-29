// Opens/closes the sidebar drawer on phones.
(function () {
  var body = document.body;
  var app = document.querySelector('.app');
  var toggles = document.querySelectorAll('[data-menu-toggle]');
  var scrim = document.querySelector('.scrim');

  function setOpen(open) {
    app.classList.toggle('menu-open', open);
    body.classList.toggle('menu-open', open);
    toggles.forEach(function (t) { t.setAttribute('aria-expanded', open ? 'true' : 'false'); });
  }

  toggles.forEach(function (t) {
    t.addEventListener('click', function () {
      setOpen(!app.classList.contains('menu-open'));
    });
  });
  if (scrim) scrim.addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 768) setOpen(false); });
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
  var radios = document.querySelectorAll('input[name="mode"]');
  radios.forEach(function (r) {
    r.checked = (r.value === current());
    r.addEventListener('change', function () { if (r.checked) apply(r.value); });
  });
})();
