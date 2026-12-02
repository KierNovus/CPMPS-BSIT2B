// Calendar page. Events, weather and helpers come from calendar-data.js (window.CPMS_CAL).
(function () {
  var C = window.CPMS_CAL;
  var SITE = C.SITE, MN = C.MN, DN = C.DN, TYPES = C.TYPES;
  var pad = C.pad, iso = C.iso, parse = C.parse, addDays = C.addDays, svg = C.svg;
  var EASE = 'cubic-bezier(.22,1,.36,1)';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }

  var now = new Date(), TODAY = iso(now), sel = TODAY;
  var y = now.getFullYear(), m = now.getMonth(), filter = 'all', W = null, failed = false;
  var BASE = C.events(now), lastId = null;
  function reload() { BASE = C.events(now); }
  var esc = C.esc;

  // ---------- Animation helpers ----------
  function slide(dir) {
    var g = $('mgrid');
    if (RM || !g.animate) return;
    g.animate([{ opacity: 0, transform: 'translateX(' + (dir > 0 ? 32 : -32) + 'px) scale(.985)' }, { opacity: 1, transform: 'none' }],
      { duration: 450, easing: EASE });
  }
  function rise(el, delay) {
    if (RM || !el || !el.animate) return;
    el.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
      { duration: 420, delay: delay || 0, easing: EASE, fill: 'backwards' });
  }
  function animAgenda() {
    ['ag-dow', 'ag-day', 'ag-wx'].forEach(function (id, i) { rise($(id), i * 50); });
    Array.prototype.forEach.call($('alist').children, function (li, i) { rise(li, 150 + i * 70); });
  }

  // ---------- Data helpers ----------
  function on(s) {
    return C.dayEvents(BASE, s).filter(function (e) { return filter === 'all' || e.type === filter; });
  }
  function wxDay(s) { return C.wxDay(W, s); }

  function renderNote() {
    var n = $('wxnote');
    if (!W) { n.innerHTML = svg('cloud') + '<span>' + (failed ? 'Weather unavailable. Check your internet connection.' : 'Loading weather…') + '</span>'; return; }
    var u = new Date(W.at);
    n.innerHTML = svg('part') + '<span>Weather for today and the next 3 days · ' + SITE.name + ' · updated ' +
      (u.getHours() % 12 || 12) + ':' + pad(u.getMinutes()) + (u.getHours() < 12 ? ' am' : ' pm') +
      (failed ? ' (offline, last saved forecast)' : '') + '</span>';
  }

  // ---------- Month grid ----------
  function renderGrid(pulse) {
    $('cal-label').textContent = MN[m] + ' ' + y;
    var start = new Date(y, m, 1 - new Date(y, m, 1).getDay()), h = '';
    for (var i = 0; i < 42; i++) {
      var d = addDays(start, i), s = iso(d), all = on(s), w = wxDay(s);
      var ev = all.filter(function (e) { return !e.quiet; });
      h += '<button class="day' + (d.getMonth() !== m ? ' day--out' : '') + (s === TODAY ? ' day--today' : '') + (w ? ' day--wx' : '') +
        (pulse && s === (typeof pulse === 'string' ? pulse : TODAY) ? ' pulse' : '') + '" type="button" data-d="' + s + '" aria-pressed="' + (s === sel) +
        '" aria-label="' + DN[d.getDay()] + ', ' + MN[d.getMonth()] + ' ' + d.getDate() + ', ' + all.length + (all.length === 1 ? ' item' : ' items') +
        (w ? ', ' + w.label + ' ' + Math.round(w.max) + ' degrees' : '') + '">' +
        '<span class="day__top"><span class="day__n">' + d.getDate() + '</span>' +
        (w ? '<span class="day__wx" title="' + w.label + '">' + svg(w.icon) + '<i>' + Math.round(w.max) + '°</i></span>' : '') + '</span>' +
        '<span class="dots">' + ev.map(function (e) { return '<i style="--c:' + TYPES[e.type][1] + '"></i>'; }).join('') + '</span>' +
        ev.slice(0, 2).map(function (e) { return '<span class="evt" style="--c:' + TYPES[e.type][1] + '">' + e.title + '</span>'; }).join('') +
        '</button>';
    }
    $('mgrid').innerHTML = h;
  }

  function renderChips() {
    var h = '<button class="fchip" type="button" data-f="all" aria-pressed="' + (filter === 'all') + '">All</button>';
    Object.keys(TYPES).forEach(function (k) {
      h += '<button class="fchip" type="button" data-f="' + k + '" aria-pressed="' + (filter === k) + '">' + TYPES[k][0] + '</button>';
    });
    $('chips').innerHTML = h;
  }

  function renderTodayBadge() {
    var n = on(TODAY).length, b = $('today-n');
    b.textContent = n; b.hidden = n === 0;
  }

  // ---------- Agenda ----------
  function agendaWeather() {
    if (!W) return svg('cloud') + '<span>' + (failed ? 'Weather is unavailable right now.' : 'Loading weather…') + '</span>';
    var w = wxDay(sel);
    if (!w) return svg('cloud') + '<span>Weather is shown for today and the next 3 days.</span>';
    var head = w.label + ', ' + Math.round(w.max) + '° / ' + Math.round(w.min) + '°', icon = w.icon;
    if (sel === TODAY && W.current) {
      var c = C.wcode(W.current.weather_code);
      head = 'Now ' + Math.round(W.current.temperature_2m) + '°C, ' + c[0]; icon = c[1];
    }
    return svg(icon) + '<span><b>' + head + '</b>High ' + Math.round(w.max) + '° / low ' + Math.round(w.min) + '° · ' +
      Math.round(w.pop) + '% rain · wind ' + Math.round(w.wind) + ' km/h. ' + C.advice(w.code, w.pop, w.wind) + '</span>';
  }
  function sing(t) { return t.replace(/ies$/, 'y').replace(/s$/, ''); }
  function ini(n) { return n.replace(/^(Mr|Mrs|Ms|Engr)\.?\s+/, '').split(' ').map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase(); }
  function renderAgenda() {
    var d = parse(sel), list = on(sel);
    $('ag-dow').textContent = DN[d.getDay()] + (sel === TODAY ? ' · Today' : '');
    $('ag-day').textContent = MN[d.getMonth()] + ' ' + d.getDate();
    $('ag-wx').innerHTML = agendaWeather();
    $('alist').innerHTML = list.map(function (e) {
      var names = (e.who || []).map(function (id) { var p = C.who(id); return p ? p.name : ''; }).filter(Boolean);
      var people = names.length ? '<span class="who">' + (e.who || []).map(function (id) {
        var p = C.who(id); return p ? '<i title="' + esc(p.name) + '">' + ini(p.name) + '</i>' : '';
      }).join('') + '<small>With ' + esc(names.join(', ')) + '</small></span>' : '';
      var by = e.mine && C.who(e.by) ? '<small>Organized by ' + esc(C.who(e.by).name) + '</small>' : '';
      var acts = e.mine ? '<span class="acts"><button type="button" data-edit="' + e.id + '">Edit</button><button type="button" class="danger" data-del="' + e.id + '">Delete</button></span>' : '';
      return '<li' + (e.id && e.id === lastId ? ' class="is-new"' : '') + ' style="--c:' + TYPES[e.type][1] + '"><span class="t">' + e.time + '</span><span><b>' + e.title + '</b>' +
        (e.note ? '<small class="note">' + e.note + '</small>' : '') + people + by + '<em>' + sing(TYPES[e.type][0]) + '</em>' + acts + '</span></li>';
    }).join('');
    $('ag-empty').hidden = list.length > 0;
  }

  // ---------- Deadlines ----------
  function renderDue() {
    var list = BASE.filter(function (e) { return e.type === 'deadline' && e.d >= TODAY; }).slice(0, 5);
    $('dlist').innerHTML = list.map(function (e) {
      var n = Math.round((parse(e.d) - parse(TODAY)) / 864e5), d = parse(e.d);
      var label = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days';
      return '<li><button type="button" data-g="' + e.d + '"><span class="dpill' + (n <= 1 ? ' soon' : '') + '">' + label + '</span>' +
        '<span><b>' + e.title + '</b><small>' + DN[d.getDay()].slice(0, 3) + ', ' + MN[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ' · ' + e.time + '</small></span></button></li>';
    }).join('');
  }

  function refresh(pulse) { renderNote(); renderGrid(pulse); renderAgenda(); renderTodayBadge(); }
  function go(s, o) {
    o = o || {};
    var before = y * 12 + m, d = parse(s);
    sel = s; y = d.getFullYear(); m = d.getMonth();
    var dir = (y * 12 + m) - before;
    refresh(o.pulse);
    if (dir) slide(dir);
    animAgenda();
  }

  // ---------- Events ----------
  $('mgrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (b) go(b.dataset.d);
  });
  $('dlist').addEventListener('click', function (e) {
    var b = e.target.closest('[data-g]'); if (b) go(b.dataset.g);
  });
  $('chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f; renderChips(); renderGrid(); renderAgenda(); renderTodayBadge();
  });
  function step(n) { m += n; if (m > 11) { m = 0; y++; } if (m < 0) { m = 11; y--; } renderGrid(); slide(n); }
  $('prev').onclick = function () { step(-1); };
  $('next').onclick = function () { step(1); };
  $('today').onclick = function () {
    if (filter !== 'all') { filter = 'all'; renderChips(); }
    go(TODAY, { pulse: true });
  };

  // ---------- Quick buttons (Camera / AI / Chat): tuck away and bring back ----------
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


  // ---------- Compose / edit an event ----------
  var dlg = $('evDlg'), form = $('evForm'), editing = null, trig = null, closing = false, curType = 'meeting', picked = {}, armed = null;
  var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  function toast(t) {
    var el = $('toast'); el.textContent = t; el.classList.add('is-on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }
  function others() { return C.PEOPLE.filter(function (p) { return p.id !== C.me(); }); }
  function drawTypes() {
    $('evTypes').innerHTML = Object.keys(TYPES).map(function (k) {
      return '<button type="button" class="ev-type" role="radio" data-k="' + k + '" style="--c:' + TYPES[k][1] + '" aria-checked="' + (k === curType) + '"><i></i>' + sing(TYPES[k][0]) + '</button>';
    }).join('');
    dlg.style.setProperty('--evc', TYPES[curType][1]);
  }
  function drawWho() {
    var all = others().every(function (p) { return picked[p.id]; });
    $('evWho').innerHTML = '<button type="button" class="ev-p ev-p--all" data-all aria-pressed="' + all + '"><i>&#10003;</i><span><b>Everyone</b></span></button>' +
      others().map(function (p) {
        return '<button type="button" class="ev-p" data-p="' + p.id + '" aria-pressed="' + !!picked[p.id] + '"><i>' + ini(p.name) + '</i><span><b>' + esc(p.name) + '</b><small>' + esc(p.role) + '</small></span></button>';
      }).join('');
  }
  function warn() {
    var d = $('evD').value, t = $('evTm').value, w = $('evWarn');
    var hit = d && t ? BASE.filter(function (e) { return !e.quiet && e.d === d && e.t24 === t && (!editing || e.id !== editing.id); }) : [];
    w.hidden = !hit.length;
    if (hit.length) w.innerHTML = 'Same time as: ' + hit.map(function (e) { return e.title; }).join(', ') + '. You can still save it.';
  }
  function origin(el) {
    var r = dlg.getBoundingClientRect(), b = (el || $('newEv')).getBoundingClientRect();
    dlg.style.setProperty('--ox', (b.left + b.width / 2 - r.left) + 'px'); dlg.style.setProperty('--oy', (b.top + b.height / 2 - r.top) + 'px');
  }
  function openCompose(dateStr, ev, el) {
    closing = false; armed = null; trig = el || $('newEv'); dlg.classList.remove('is-closing');
    editing = ev || null;
    curType = ev ? ev.type : 'meeting';
    picked = {}; (ev ? ev.who || [] : []).forEach(function (id) { picked[id] = true; });
    $('evEye').textContent = ev ? 'Edit event' : 'New event';
    $('ev-h').textContent = ev ? 'Change the details' : 'Add to calendar';
    $('evSave').textContent = ev ? 'Save changes' : 'Save event';
    $('evDel').hidden = !ev; $('evDel').textContent = 'Delete';
    $('evT').value = ev ? ev.title : ''; $('evN').value = ev ? ev.note : '';
    $('evD').value = ev ? ev.d : dateStr; $('evTm').value = ev ? ev.t24 : '09:00';
    $('evBy').textContent = 'Organized by ' + C.who(ev && C.who(ev.by) ? ev.by : C.me()).name + ' (change "Acting as" on RFIs, Issues or Change Orders to test as someone else)';
    drawTypes(); drawWho(); warn();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    origin(trig);
    [].forEach.call(dlg.querySelectorAll('.ev-a'), function (n, i) { n.style.setProperty('--k', Math.min(i, 7)); });
    if (!touch) $('evT').focus({ preventScroll: true });
  }
  function doneClose() { closing = false; dlg.classList.remove('is-closing'); if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  function closeCompose(after) {
    if (closing || !dlg.hasAttribute('open')) return;
    if (RM) { doneClose(); if (after) after(); return; }
    closing = true; dlg.classList.add('is-closing');
    setTimeout(function () { doneClose(); if (after) after(); }, window.innerWidth < 768 ? 300 : 260);
  }
  function shake(el) { if (el.animate && !RM) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 320 }); el.focus(); }
  function afterChange(dateStr, msg) {
    reload();
    if (filter !== 'all') { filter = 'all'; renderChips(); }
    go(dateStr, { pulse: dateStr }); renderDue(); toast(msg);
    lastId = null;
  }

  $('newEv').addEventListener('click', function () { openCompose(sel, null, this); });
  $('agAdd').addEventListener('click', function () { openCompose(sel, null, this); });
  $('evX').addEventListener('click', function () { closeCompose(); });
  $('evCancel').addEventListener('click', function () { closeCompose(); });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeCompose(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeCompose(); });
  $('evD').addEventListener('input', warn); $('evTm').addEventListener('input', warn);
  $('evTypes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]'); if (!b) return; curType = b.dataset.k; drawTypes();
  });
  $('evWho').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-all')) { var on = !others().every(function (p) { return picked[p.id]; }); others().forEach(function (p) { picked[p.id] = on; }); }
    else picked[b.dataset.p] = !picked[b.dataset.p];
    drawWho();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = $('evT').value.trim(), d = $('evD').value;
    if (!title) { shake($('evT')); return; }
    if (!d) { shake($('evD')); return; }
    var o = C.saveEvent({ id: editing ? editing.id : null, d: d, title: title, type: curType, t24: $('evTm').value || '09:00',
      note: $('evN').value.trim(), who: Object.keys(picked).filter(function (k) { return picked[k]; }), by: editing ? editing.by : C.me() });
    var msg = editing ? 'Event updated' : 'Event added to ' + MN[parse(d).getMonth()] + ' ' + parse(d).getDate();
    lastId = o.id;
    closeCompose(function () { afterChange(d, msg); });
  });
  $('evDel').addEventListener('click', function () {
    if (!editing) return;
    if (armed !== 'dlg') { armed = 'dlg'; this.textContent = 'Tap again to delete'; return; }
    var d = editing.d; C.removeEvent(editing.id);
    closeCompose(function () { afterChange(d, 'Event deleted'); });
  });
  $('alist').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
    if (ed) { var ev = C.userEvents().filter(function (x) { return x.id === ed.dataset.edit; })[0]; if (ev) openCompose(ev.d, ev, ed); return; }
    if (dl) {
      if (armed !== dl.dataset.del) { armed = dl.dataset.del; dl.textContent = 'Tap again'; dl.classList.add('is-armed'); return; }
      var x = C.userEvents().filter(function (z) { return z.id === dl.dataset.del; })[0];
      C.removeEvent(dl.dataset.del); armed = null; afterChange(x ? x.d : sel, 'Event deleted');
    }
  });

  // ---------- Start ----------
  renderChips(); renderDue(); refresh();
  C.loadWeather(function (data, fail) {
    if (data) W = data;
    failed = fail;
    refresh();
  });
})();
