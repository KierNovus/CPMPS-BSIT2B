// Budget page. Amounts, names and dates come from budget-data.js (window.CPMS_BUD).
(function () {
  var B = window.CPMS_BUD;
  var d = B.build(new Date());
  var COL = { paid: '#2e8b57', pending: '#c9820a', upcoming: '#0088ff' };
  var LBL = { paid: 'Paid', pending: 'Pending', upcoming: 'Upcoming' };

  function $(id) { return document.getElementById(id); }

  // ---------- Summary ----------
  $('sumAmount').textContent = B.peso(d.revised);
  $('sumSub').textContent = 'Original contract ' + B.peso(d.original) + ', approved change orders ' + B.signed(d.approved);
  $('pfill').style.width = d.pctPaid + '%';
  $('pbar').setAttribute('aria-valuenow', d.pctPaid);
  $('stPaid').textContent = B.peso(d.paid);
  $('stRem').textContent = B.peso(d.remaining);
  $('stPct').textContent = d.pctPaid + '%';
  $('stNext').textContent = d.next ? B.peso(d.next.amount) : 'None';
  $('stNextSub').textContent = d.next ? d.next.title + ' \u00B7 ' + B.when(d.next.days) : 'All payments completed';

  // ---------- Payment schedule ----------
  $('plist').innerHTML = d.milestones.map(function (m, i) {
    var sub = m.pct + '% of contract \u00B7 ' +
      (m.status === 'paid' ? 'Paid ' + B.date(m.due)
        : 'Due ' + B.date(m.due) + (m.status === 'pending' ? ' \u00B7 ' + B.when(m.days) : ''));
    return '<li style="--c:' + COL[m.status] + ';--i:' + i + '">' +
      '<span><b>' + m.title + '</b><small>' + sub + '</small></span>' +
      '<span class="right"><span class="amt">' + B.peso(m.amount) + '</span><span class="spill">' + LBL[m.status] + '</span></span></li>';
  }).join('');

  // ---------- Change order impact ----------
  $('cgOrig').textContent = B.peso(d.original);
  $('cgAppr').textContent = B.signed(d.approved);
  $('cgRev').textContent = B.peso(d.revised);
  $('clist').innerHTML = d.changes.map(function (c, i) {
    return '<li style="--c:' + (c.amount > 0 ? '#c9820a' : '#2e8b57') + ';--i:' + i + '">' +
      '<span>Change Order #' + String(c.no).padStart(3, '0') + ': ' + c.title + '<small>Approved ' + B.date(c.d) + '</small></span>' +
      '<b>' + B.signed(c.amount) + '</b></li>';
  }).join('');
  var p = d.pending[0];
  $('pending').style.display = p ? '' : 'none';
  if (p) {
    var n = Math.round((p.due - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 864e5);
    $('pending').innerHTML = '<span><b>Pending: Change Order #' + String(p.no).padStart(3, '0') + '</b>' + p.title +
      '. Approval due ' + B.when(n) + '. Not yet included in the revised contract.</span>' +
      '<span class="spill" style="--c:#c9820a">' + B.signed(p.amount) + '</span>';
  }

  // ---------- Payment history ----------
  $('hlist').innerHTML = d.history.map(function (h, i) {
    return '<li style="--c:' + COL.paid + ';--i:' + i + '">' +
      '<span><b>' + h.title + '</b><small>' + B.date(h.d) + ' \u00B7 ' + h.route + '</small></span>' +
      '<span class="right"><span class="amt">' + B.peso(h.amount) + '</span></span></li>';
  }).join('');

  // ---------- Quick buttons (Camera / AI / Chat): tuck away and bring back (same as Calendar) ----------
  (function () {
    var f = document.querySelector('.floating'), b = $('fabToggle');
    if (!f || !b) return;
    function set(tucked) {
      f.classList.toggle('is-tucked', tucked);
      b.setAttribute('aria-expanded', String(!tucked));
      b.setAttribute('aria-label', tucked ? 'Show quick buttons' : 'Hide quick buttons');
      try { localStorage.setItem('cpms-fab', tucked ? '1' : '0'); } catch (e) {}
    }
    var saved = false;
    try { saved = localStorage.getItem('cpms-fab') === '1'; } catch (e) {}
    if (saved) { f.style.transition = 'none'; set(true); void f.offsetWidth; f.style.transition = ''; } // no slide on page load
    b.addEventListener('click', function () { set(!f.classList.contains('is-tucked')); });
  })();
})();
