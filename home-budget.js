// Home page: short summary inside the Budget card. Uses the shared data in budget-data.js.
(function () {
  var B = window.CPMS_BUD;
  if (!B) return;
  var d = B.build(new Date());

  function $(id) { return document.getElementById(id); }

  $('bsAmount').textContent = B.peso(d.revised);
  $('bsFill').style.width = d.pctPaid + '%';
  $('bsBar').setAttribute('aria-valuenow', d.pctPaid);
  $('bsPaid').textContent = d.pctPaid + '% paid \u00B7 ' + B.peso(d.remaining) + ' remaining';
  $('bsNext').innerHTML = d.next
    ? 'Next payment: <b>' + d.next.title + '</b> \u00B7 ' + B.when(d.next.days)
    : 'All payments completed';

  // ---- Contract details: opens when the project name is tapped ----
  var dlg = $('contractDlg'), btn = $('contractBtn'), closing = false;
  if (dlg && btn) {
    function kv(rows) { return rows.map(function (r) { return '<div class="cd-a"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join(''); }
    function ini(n) { return n.replace(/^(Mr|Mrs|Ms|Engr)\.?\s+/, '').split(' ').map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase(); }
    var used = Math.max(0, Math.min(100, Math.round((d.duration - d.daysLeft) / d.duration * 100)));
    $('cdNo').textContent = d.contractNo;
    $('cdHero').innerHTML = '<div class="cd-hero cd-a"><div class="cd-hero__row"><span><small>Time used</small><b>' + used + '%</b></span>' +
      '<span class="r"><small>Time remaining</small><b>' + d.daysLeft + ' days</b></span></div><div class="cd-hero__bar"><span style="width:' + used + '%"></span></div></div>';
    $('kvMain').innerHTML = kv([
      ['Project', d.project], ['Location', d.location],
      ['Start date', B.date(d.start)], ['Target completion', B.date(d.end)], ['Duration', d.duration + ' days']
    ]);
    $('kvParties').innerHTML = d.parties.map(function (p) {
      return '<div class="cd-party cd-a"><i>' + ini(p[1]) + '</i><span><small>' + p[0] + '</small><b>' + p[1] + '</b></span></div>';
    }).join('');
    var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var open = function () {
      closing = false; dlg.classList.remove('is-closing');
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      btn.setAttribute('aria-expanded', 'true');
      // grow out of the project button, then let the content rise in one by one
      var br = btn.getBoundingClientRect(), dr = dlg.getBoundingClientRect();
      dlg.style.setProperty('--ox', (br.left + br.width / 2 - dr.left) + 'px');
      dlg.style.setProperty('--oy', (br.top + br.height / 2 - dr.top) + 'px');
      [].forEach.call(dlg.querySelectorAll('.cd-a'), function (el, i) { el.style.setProperty('--k', Math.min(i, 9)); });
    };
    var done = function () {
      closing = false; dlg.classList.remove('is-closing');
      if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
      btn.setAttribute('aria-expanded', 'false');
    };
    var close = function () {
      if (closing || !dlg.hasAttribute('open')) return;
      if (RM) return done();
      closing = true; dlg.classList.add('is-closing'); setTimeout(done, window.innerWidth < 768 ? 320 : 240);
    };
    btn.addEventListener('click', open);
    $('cdClose').addEventListener('click', close);
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  }
})();
