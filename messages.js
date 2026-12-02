// Messages page: demo conversations (saved in this browser), search, filters, send, simulated replies.
(function () {
  'use strict';
  var KEY = 'cpms-msgs-v1';
  var COLORS = ['#0088ff', '#1f7a8c', '#2e8b57', '#c9820a', '#d64545'];
  var REPLIES = ['Received, thank you.', 'Okay, I will check and get back to you shortly.', 'Noted. Can we confirm this at the site meeting?',
    'Sounds good. Please send the updated drawing when ready.', 'Understood. I will inform the team.'];
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function $(id) { return document.getElementById(id); }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function mins(n) { return Date.now() + n * 60000; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(ts) { var d = new Date(ts), x = d.getHours(); return (x % 12 || 12) + ':' + pad(d.getMinutes()) + (x < 12 ? ' am' : ' pm'); }
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayName(ts, short) {
    if (dayKey(ts) === dayKey(Date.now())) return short ? clock(ts) : 'Today';
    if (dayKey(ts) === dayKey(Date.now() - 864e5)) return 'Yesterday';
    var d = new Date(ts); return MN[d.getMonth()] + ' ' + d.getDate();
  }

  function seed() {
    return [
      { id: 'site', name: 'Site team', ini: 'ST', role: 'Group', group: true, members: ['Engr. Dela Cruz', 'Maria Santos', 'Arjun Patel'], online: true, unread: 2, color: 0, msgs: [
        { from: 'Engr. Dela Cruz', text: 'Level 2 slab pour is confirmed for tomorrow, 7:00 am.', ts: mins(-240) },
        { from: 'You', text: 'Noted. I will check the rebar tags before the mixers arrive.', ts: mins(-228) },
        { from: 'Maria Santos', text: 'Please bring the delivery receipt for Level 3 rebar.', ts: mins(-41) },
        { from: 'Engr. Dela Cruz', text: 'Weather looks fine, but cover the exposed bars tonight.', ts: mins(-14) }] },
      { id: 'client', name: 'Mr. Reyes', ini: 'MR', role: 'Client', online: true, unread: 1, color: 1, msgs: [
        { from: 'Mr. Reyes', text: 'Good morning. Can we move the walk-through to 3:00 pm on Friday?', ts: mins(-300) },
        { from: 'You', text: 'Yes, 3:00 pm works. I will prepare the punch list.', ts: mins(-290) },
        { from: 'Mr. Reyes', text: 'Thank you. Please include the electrical rough-in photos.', ts: mins(-75) }] },
      { id: 'consultant', name: 'Engr. Lim', ini: 'EL', role: 'Structural consultant', online: false, unread: 0, color: 2, msgs: [
        { from: 'Engr. Lim', text: 'Column reinforcement for Level 2 passed review with two minor notes.', ts: mins(-1500) },
        { from: 'You', text: 'Thanks. I will address the notes before the pour.', ts: mins(-1480) }] },
      { id: 'plumbing', name: 'Santos Plumbing', ini: 'SP', role: 'Subcontractor', online: true, unread: 0, color: 3, msgs: [
        { from: 'You', text: 'Pipe sleeves for Level 3 need to be set before Monday.', ts: mins(-3000) },
        { from: 'Santos Plumbing', text: 'We will send a crew on Saturday morning.', ts: mins(-2950) }] }
    ];
  }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(d) && d.length) return d; } catch (e) {}
    return null;
  }
  var data = load() || seed();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

  var root = $('msgs'), list = $('tlist'), log = $('clog'), input = $('cin'), sendBtn = $('csb');
  var filter = 'all', active = null;
  var mq = window.matchMedia('(min-width: 768px)');

  function find(id) { for (var i = 0; i < data.length; i++) if (data[i].id === id) return data[i]; return null; }
  function last(t) { return t.msgs[t.msgs.length - 1] || { text: '', ts: 0, from: '' }; }
  function avatar(t) { var a = h('span', 'av', t.ini); a.style.setProperty('--c', COLORS[t.color % COLORS.length]); if (t.online) a.appendChild(h('i')); return a; }

  function updateUnread() {
    var n = data.reduce(function (s, t) { return s + t.unread; }, 0);
    $('unread').textContent = n ? n + ' unread' : 'All caught up';
  }

  function renderList() {
    var q = $('tq').value.trim().toLowerCase();
    var rows = data.filter(function (t) {
      if (filter === 'unread' && !t.unread) return false;
      if (filter === 'groups' && !t.group) return false;
      if (!q) return true;
      return t.name.toLowerCase().indexOf(q) > -1 || t.msgs.some(function (m) { return m.text.toLowerCase().indexOf(q) > -1; });
    }).sort(function (a, b) { return last(b).ts - last(a).ts; });

    list.textContent = '';
    rows.forEach(function (t, i) {
      var li = h('li'); li.style.setProperty('--i', i);
      var b = h('button', 'trow' + (t.id === active ? ' is-on' : '') + (t.unread ? ' is-unread' : ''));
      b.type = 'button';
      b.appendChild(avatar(t));
      var txt = h('span'); txt.style.minWidth = '0';
      var l1 = h('span', 'trow__line'); l1.appendChild(h('b', '', t.name)); l1.appendChild(h('small', '', dayName(last(t).ts, true)));
      var l2 = h('span', 'trow__line'); var lm = last(t);
      l2.appendChild(h('span', 'trow__last', (lm.from === 'You' ? 'You: ' : (t.group && lm.from ? lm.from.split(' ')[0] + ': ' : '')) + lm.text));
      if (t.unread) l2.appendChild(h('span', 'tbadge', t.unread));
      txt.appendChild(l1); txt.appendChild(l2); b.appendChild(txt);
      b.addEventListener('click', function () { openThread(t.id); });
      li.appendChild(b); list.appendChild(li);
    });
    $('tempty').hidden = rows.length > 0;
  }

  function bubble(t, m, cls) {
    var me = m.from === 'You';
    var w = h('div', 'msg' + (me ? ' is-me' : '') + (cls ? ' ' + cls : ''));
    if (!me && t.group) w.appendChild(h('small', 'msg__who', m.from));
    w.appendChild(h('p', '', m.text));
    w.appendChild(h('small', '', clock(m.ts)));
    return w;
  }
  function scrollEnd() { log.scrollTop = log.scrollHeight; }

  function renderConvo(t) {
    $('cname').textContent = t.name;
    $('csub').textContent = t.group ? t.members.join(', ') + ' and you' : t.role + ' · ' + (t.online ? 'Online' : 'Offline');
    var av = avatar(t); var old = $('cav'); av.id = 'cav'; av.setAttribute('aria-hidden', 'true'); old.parentNode.replaceChild(av, old);
    log.textContent = '';
    var prevDay = '', total = t.msgs.length;
    t.msgs.forEach(function (m, i) {
      var k = dayKey(m.ts);
      if (k !== prevDay) { log.appendChild(h('div', 'dsep', dayName(m.ts))); prevDay = k; }
      var b = bubble(t, m, i >= total - 8 ? 'is-enter' : '');
      b.style.setProperty('--i', i - Math.max(0, total - 8));
      log.appendChild(b);
    });
    log.style.scrollBehavior = 'auto'; scrollEnd(); log.style.scrollBehavior = '';
    log.classList.remove('swap'); void log.offsetWidth; log.classList.add('swap');
  }

  function openThread(id) {
    var t = find(id); if (!t) return;
    active = id; t.unread = 0; save();
    renderList(); renderConvo(t); updateUnread();
    root.dataset.view = 'chat';
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
  }

  function appendMsg(t, m) {
    var lastB = log.querySelector('.msg:not(.typing):last-of-type');
    var prev = t.msgs.length > 1 ? t.msgs[t.msgs.length - 2] : null;
    if (!prev || dayKey(prev.ts) !== dayKey(m.ts)) log.appendChild(h('div', 'dsep', dayName(m.ts)));
    log.appendChild(bubble(t, m, 'is-new'));
    scrollEnd();
  }

  function reply(t) {
    var typing = null;
    setTimeout(function () {
      if (active !== t.id) return;
      typing = h('div', 'msg typing'); typing.setAttribute('aria-label', t.name + ' is typing');
      var p = h('p'); p.appendChild(h('i')); p.appendChild(h('i')); p.appendChild(h('i')); typing.appendChild(p);
      log.appendChild(typing); scrollEnd();
    }, 350);
    setTimeout(function () {
      if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
      var who = t.group ? t.members[Math.floor(Math.random() * t.members.length)] : t.name;
      var m = { from: who, text: REPLIES[Math.floor(Math.random() * REPLIES.length)], ts: Date.now() };
      t.msgs.push(m);
      if (active === t.id) appendMsg(t, m); else t.unread++;
      save(); renderList(); updateUnread();
    }, 1300 + Math.random() * 900);
  }

  $('csend').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = find(active), v = input.value.trim();
    if (!t || !v) return;
    var m = { from: 'You', text: v, ts: Date.now() };
    t.msgs.push(m); save(); appendMsg(t, m); renderList();
    input.value = ''; sendBtn.disabled = true;
    reply(t);
  });
  input.addEventListener('input', function () { sendBtn.disabled = !input.value.trim(); });
  $('tq').addEventListener('input', renderList);
  $('tchips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f;
    [].forEach.call($('tchips').children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
    renderList();
  });
  $('cback').addEventListener('click', function () {
    root.dataset.view = 'list';
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  });
  mq.addEventListener && mq.addEventListener('change', function () { if (mq.matches && !active) openFirst(); });

  function openFirst() {
    var first = data.slice().sort(function (a, b) { return last(b).ts - last(a).ts; })[0];
    if (first) openThread(first.id);
  }

  renderList(); updateUnread();
  var want = location.hash.slice(1);
  if (want && find(want)) openThread(want);
  else if (mq.matches) openFirst();
})();
