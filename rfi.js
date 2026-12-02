// RFI page. The chain (send, approve, forward, return) lives in flow.js and is shared with Change Orders and Issues.
(function () {
  var F = window.CPMS_FLOW, sel = null, esc = F.esc;
  var rows = document.getElementById('rfiRows'), det = document.getElementById('rfiDetail');

  function draw() {
    var l = F.items().filter(function (i) { return i.kind === 'rfi'; });
    if (!F.get(sel) || F.get(sel).kind !== 'rfi') sel = l[0] && l[0].id;
    rows.innerHTML = l.map(function (i) {
      var c = i.done ? '#2e8b57' : '#c9820a';
      return '<li data-id="' + i.id + '" tabindex="0" role="button" style="--c:' + c + ';cursor:pointer' + (i.id === sel ? ';background:var(--hover)' : '') + '"><b>' + esc(i.title) + '</b><small>From ' + esc(F.who(i.path[0]).name) +
        '</small><span class="pill" style="--c:' + c + '">' + esc(F.status(i)) + '</span></li>';
    }).join('');
    var it = F.get(sel);
    if (!it) { det.innerHTML = '<h2 class="card__heading">No RFIs yet</h2><p class="card__text">Tap the pencil to write one.</p>'; return; }
    det.innerHTML = '<h2 class="card__heading">' + esc(it.title) + '</h2><div class="rfi__meta"><span>From ' + esc(F.who(it.log[0].by).email) + '</span><span>To ' + esc(F.who(it.log[0].to).email) + '</span></div>' +
      '<div class="rfi__body">' + esc(it.body) + '</div><div data-flow="' + it.id + '"></div>';
    F.mount(det.querySelector('[data-flow]'));
  }
  F.hooks.length = 0; F.hooks.push(draw);
  function pick(e) { var li = e.target.closest('[data-id]'); if (li) { sel = li.dataset.id; draw(); } }
  rows.addEventListener('click', pick);
  rows.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });

  // ---- compose box (open / close) ----
  var ov = document.getElementById('formCard'), closing = false;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  function open() {
    closing = false; ov.classList.remove('is-closing');
    document.getElementById('form').reset();
    var d = new Date(), h = d.getHours();
    document.getElementById('fFrom').textContent = 'From ' + F.who(F.me()).email;
    document.getElementById('fDate').textContent = 'Composed: ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (h < 12 ? ' am' : ' pm');
    if (ov.showModal) ov.showModal(); else { ov.setAttribute('open', ''); ov.classList.add('is-fb'); }
    if (!touch) document.getElementById('fSub').focus({ preventScroll: true });
  }
  function done() { closing = false; ov.classList.remove('is-closing'); if (ov.close) ov.close(); else { ov.removeAttribute('open'); ov.classList.remove('is-fb'); } }
  function close() { if (closing || !ov.hasAttribute('open')) return; if (RM) return done(); closing = true; ov.classList.add('is-closing'); setTimeout(done, 240); }

  document.getElementById('newBtn').addEventListener('click', open);
  document.getElementById('fClose').addEventListener('click', close);
  document.getElementById('fCancel').addEventListener('click', close);
  document.getElementById('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var files = [].map.call(document.getElementById('fFiles').files || [], function (f) { return f.name; });
    sel = F.create('rfi', 'RFI: ' + (document.getElementById('fSub').value.trim() || 'Untitled'), document.getElementById('fDet').value.trim() || 'No details.', document.getElementById('fTo').value, files);
    close();
  });
  ov.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  ['wheel', 'touchmove'].forEach(function (t) {
    ov.addEventListener(t, function (e) { if (!e.target.closest('.rfi-modal__body')) e.preventDefault(); }, { passive: false });
  });
  draw();
})();
