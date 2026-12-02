// Project reports. Numbers come from budget-data.js (window.CPMS_BUD) so they match the Budget page. Demo content only.
(function () {
  var B = window.CPMS_BUD; if (!B) return;
  var d = B.build(new Date());
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); if (v) return v; } catch (e) {} return def; }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // Demo progress for each payment milestone (percent of the work finished)
  var PROG = [100, 100, 65, 0, 0, 0];
  var work = Math.round(d.milestones.reduce(function (s, m, i) { return s + m.pct * PROG[i] / 100; }, 0));
  var time = Math.round((d.duration - d.daysLeft) / d.duration * 100);
  var CHECKS = ['As-built drawings submitted', 'Punch list cleared', 'Warranties and manuals handed to the client'];
  var checks = store('cpms-handover-v1', [true, false, false]);
  var DAILY = [
    { ts: Date.now() - 864e5, text: 'Level 2 slab curing. Rebar for Level 3 delivered and checked. 24 workers on site.' },
    { ts: Date.now() - 2 * 864e5, text: 'Formwork for Level 2 columns completed. Toolbox talk held at 7:30 am.' }
  ];
  function day(ts) { return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }

  // ---- Project reports (hub) ----
  if ($('rpProg')) {
    $('rpProg').textContent = work + '% of the work done · ' + time + '% of the time used';
    $('rpBud').textContent = d.pctPaid + '% paid · ' + B.peso(d.remaining) + ' remaining';
    $('rpHand').textContent = checks.filter(Boolean).length + ' of ' + CHECKS.length + ' items ready';
    var daily = store('cpms-daily-v1', DAILY);
    var drawDaily = function () {
      $('dList').innerHTML = daily.slice(0, 3).map(function (r) {
        return '<li><span><b>' + day(r.ts) + '</b></span><p>' + esc(r.text) + '</p></li>';
      }).join('');
    };
    $('dSave').addEventListener('click', function () {
      var t = $('dText').value.trim(); if (!t) { $('dText').focus(); return; }
      daily.unshift({ ts: Date.now(), text: t }); put('cpms-daily-v1', daily); $('dText').value = ''; drawDaily();
    });
    drawDaily();
  }

  // ---- Progress report ----
  if ($('pgWork')) {
    $('pgWork').textContent = work + '%'; $('pgTime').textContent = time + '%'; $('pgLeft').textContent = d.daysLeft + ' days';
    $('pgNote').textContent = work >= time ? 'Work is ' + (work - time) + ' points ahead of the time used.' : 'Work is ' + (time - work) + ' points behind the time used.';
    $('pgPhases').innerHTML = [1, 2, 3].map(function (i) {
      var p = PROG[i], c = p === 100 ? '#2e8b57' : p > 0 ? '#c9820a' : '#8e8e93';
      return '<li style="--c:' + c + '"><span><b>' + d.milestones[i].title + '</b><small>' + (p === 100 ? 'Finished' : p > 0 ? 'In progress' : 'Not started') + '</small></span><b>' + p + '%</b><i class="rep-bar" style="--w:' + p + '%"></i></li>';
    }).join('');
  }

  // ---- Budget report ----
  if ($('brRows')) {
    $('brRows').innerHTML = '<div><span>Original contract</span><span>' + B.peso(d.original) + '</span></div><div><span>Approved change orders</span><span>' + B.signed(d.approved) + '</span></div><div><span>Revised contract</span><span>' + B.peso(d.revised) + '</span></div>';
    var by = { paid: 0, pending: 0, upcoming: 0 };
    d.milestones.forEach(function (m) { by[m.status] += m.amount; });
    var COL = { paid: '#2e8b57', pending: '#c9820a', upcoming: '#0088ff' }, LBL = { paid: 'Paid', pending: 'Pending', upcoming: 'Upcoming' };
    $('brStats').innerHTML = Object.keys(by).map(function (k) {
      return '<div class="rep-stat" style="--c:' + COL[k] + '"><small>' + LBL[k] + '</small><b>' + B.peso(by[k]) + '</b><em>' + Math.round(by[k] / d.revised * 100) + '% of contract</em></div>';
    }).join('');
    $('brCO').innerHTML = d.changes.slice().reverse().map(function (c) {
      return '<li style="--c:#2e8b57"><span><b>Change Order #' + c.no + ': ' + c.title + '</b><small>Approved ' + B.date(c.d) + '</small></span><b>' + B.signed(c.amount) + '</b></li>';
    }).concat(d.pending.map(function (c) {
      return '<li style="--c:#c9820a"><span><b>Change Order #' + c.no + ': ' + c.title + '</b><small>Pending client approval</small></span><b>' + B.signed(c.amount) + '</b></li>';
    })).join('');
  }

  // ---- Hand over ----
  if ($('hoList')) {
    var last = d.milestones[d.milestones.length - 1], insp = new Date(); insp.setDate(insp.getDate() + 28);
    var draw = function () {
      var n = checks.filter(Boolean).length;
      $('hoStat').textContent = n + ' of ' + CHECKS.length + ' ready'; $('hoStat').style.color = n === CHECKS.length ? '#2e8b57' : '';
    };
    $('hoList').innerHTML = CHECKS.map(function (t, i) {
      return '<li class="rep-check"><label style="display:contents"><input type="checkbox" data-i="' + i + '"' + (checks[i] ? ' checked' : '') + '><i>&#10003;</i><span><b>' + t + '</b></span></label></li>';
    }).join('');
    $('hoList').addEventListener('change', function (e) {
      var c = e.target.closest('[data-i]'); if (!c) return; checks[+c.dataset.i] = c.checked; put('cpms-handover-v1', checks); draw();
    });
    $('hoDates').innerHTML = '<div><span>Pre-handover inspection</span><span>' + B.date(insp) + '</span></div><div><span>Target completion</span><span>' + B.date(d.end) + '</span></div><div><span>Final payment (' + last.pct + '%)</span><span>' + B.peso(last.amount) + '</span></div>';
    draw();
  }
})();
