// Gallery: every photo taken with the Camera page, newest first.
(function () {
  var P = window.CPMS_PHOTOS, g = document.getElementById('galGrid'), v = document.getElementById('galView');
  if (!P || !g) return;
  var urls = [], cur = null, armed = false;
  function $(id) { return document.getElementById(id); }
  function when(ts) { return new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }

  function draw() {
    P.all().then(function (list) {
      urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; g.textContent = '';
      list.forEach(function (p) {
        var u = URL.createObjectURL(p.blob); urls.push(u);
        var b = document.createElement('button'), i = new Image();
        b.type = 'button'; b.className = 'gal__tile'; b.setAttribute('aria-label', 'Open photo taken ' + when(p.ts));
        i.src = u; i.alt = ''; b.appendChild(i);
        b.addEventListener('click', function () { show(p, u); });
        g.appendChild(b);
      });
      $('galCount').textContent = list.length ? list.length + (list.length === 1 ? ' photo' : ' photos') : '';
      $('galEmpty').hidden = list.length > 0;
    }).catch(function () { $('galEmpty').hidden = false; $('galEmpty').textContent = 'Photos cannot be stored in this browser.'; });
  }
  function show(p, u) {
    cur = p; armed = false; $('gvDel').textContent = 'Delete';
    $('gvImg').src = u; $('gvInfo').textContent = when(p.ts);
    $('gvSave').href = u; $('gvSave').download = p.name || 'site-photo.jpg';
    if (v.showModal) v.showModal(); else v.setAttribute('open', '');
  }
  function close() { if (v.close) v.close(); else v.removeAttribute('open'); }
  $('gvClose').addEventListener('click', close);
  v.addEventListener('click', function (e) { if (e.target === v) close(); });
  $('gvDel').addEventListener('click', function () {
    if (!armed) { armed = true; this.textContent = 'Tap again to delete'; return; }
    P.remove(cur.id).then(function () { close(); draw(); });
  });
  draw();
})();
