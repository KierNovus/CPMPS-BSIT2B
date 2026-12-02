// Shared approval chain for RFIs, Change Orders and Issues (window.CPMS_FLOW).
// Rule: a request goes to one person. That person can approve it (it goes back to whoever sent it to them)
// or forward it to the person who handles it. The answer always returns through the same chain, one step at a time.
// Demo only: data is kept in this browser (localStorage).
(function () {
  'use strict';
  var KEY = 'cpms-flow-v2', ME = 'cpms-me';
  var PEOPLE = [
    { id: 'sub',    name: 'Santos Plumbing',  role: 'Subcontractor',          email: 'santos.plumbing@gmail.com' },
    { id: 'gc',     name: 'Engr. Dela Cruz',  role: 'General contractor',     email: 'delacruz.gc@gmail.com' },
    { id: 'client', name: 'Mr. Reyes',        role: 'Client',                 email: 'reyes.client@gmail.com' },
    { id: 'cons',   name: 'Engr. Lim',        role: 'Consultant (Structural)', email: 'lim.consultant@gmail.com' },
    { id: 'safety', name: 'Safety officer',   role: 'Safety',                 email: 'safety.officer@gmail.com' }
  ];
  var VERB = { rfi: 'reply', co: 'approval', issue: 'fix', punch: 'fix' };

  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function who(id) { for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].id === id) return PEOPLE[i]; return PEOPLE[0]; }
  function ago(m) { return Date.now() - m * 60000; }
  function stamp(t) {
    var d = new Date(t), h = d.getHours();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (h < 12 ? ' am' : ' pm');
  }

  function seed() {
    function it(id, kind, title, body, files, path, log, done) { return { id: id, kind: kind, title: title, body: body, files: files || [], path: path, log: log, done: !!done }; }
    return [
      it('rfi-017', 'rfi', 'RFI #017: Stair railing height at mezzanine', 'Please confirm the railing height. The plan says 1.0 m, the code note says 1.1 m.',
        ['stair-plan.pdf', 'mezzanine.jpg'], ['sub', 'gc'], [{ by: 'sub', act: 'sent', to: 'gc', ts: ago(300) }]),
      it('rfi-012', 'rfi', 'RFI #012: Sleeve size for drain pipe', 'Is a 100 mm sleeve acceptable for the drain pipe at Level 2?',
        ['fire-sleeve-detail.pdf', 'sleeve-photo.jpg'], ['sub'], [
          { by: 'sub', act: 'sent', to: 'gc', ts: ago(4000) },
          { by: 'gc', act: 'approved', to: 'sub', note: 'Yes, 100 mm is fine. Seal with a fire-rated sleeve.', ts: ago(3800) }], true),
      it('co-003', 'co', 'CO #003: Additional drainage at Level 1', 'Water pools near the loading bay after heavy rain. Cost +₱275,000, time +4 days.',
        ['drainage-plan.pdf', 'quotation.xlsx'], ['gc', 'client'], [{ by: 'gc', act: 'sent', to: 'client', note: 'Priced and ready for your review.', ts: ago(5000) }]),
      it('issue-003', 'issue', 'Issue #003: Scaffold missing toe boards', 'Toe boards are missing on two scaffold bays along the east wall (Level 3).',
        ['scaffold-east-1.jpg', 'scaffold-east-2.jpg'], ['safety', 'gc'], [{ by: 'safety', act: 'sent', to: 'gc', ts: ago(5400) }]),
      it('punch-003', 'punch', 'Punch #003: Water stain on ceiling', 'Stain near the pipe sleeve. Check for a leak, then repaint.',
        ['ceiling-stain.jpg'], ['gc', 'sub'], [{ by: 'gc', act: 'sent', to: 'sub', note: 'Please check for a leak first, then repaint.', ts: ago(1500) }])
    ];
  }

  var hooks = [], items;
  try { items = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!Array.isArray(items) || !items.length) items = seed();
  seed().forEach(function (d) { if (!items.some(function (i) { return i.id === d.id; })) items.push(d); }); // adds new demo items to saved data
  function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} }
  function get(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  function me() { var v = null; try { v = localStorage.getItem(ME); } catch (e) {} return v && who(v).id === v ? v : 'gc'; }
  function holder(it) { return it.path[it.path.length - 1]; }

  // ---- the rule ----
  function create(kind, title, body, to, files) {
    var id = 'new-' + Date.now().toString(36);
    items.unshift({ id: id, kind: kind, title: title, body: body, files: files || [], path: [me(), to], log: [{ by: me(), act: 'sent', to: to, ts: Date.now() }], done: false });
    save(); render(); return id;
  }
  function forward(id, to, note) {
    var it = get(id); if (!it || it.done || holder(it) !== me()) return;
    it.path.push(to); it.log.push({ by: me(), act: 'forwarded', to: to, note: note, ts: Date.now() });
    save(); render();
  }
  function approve(id, note) {
    var it = get(id); if (!it || it.done || holder(it) !== me()) return;
    it.path.pop(); var back = holder(it);
    it.log.push({ by: me(), act: 'approved', to: back, note: note, ts: Date.now() });
    if (it.path.length < 2) it.done = true;
    save(); render();
  }

  // ---- screen ----
  function status(it) {
    if (it.done) return 'Done, returned to ' + who(it.path[0]).name;
    return 'Under review by ' + who(holder(it)).name;
  }
  function panel(it) {
    var h = holder(it), mine = !it.done && h === me();
    var chain = it.path.map(function (p, i) {
      return (i ? '<i>›</i>' : '') + '<span class="' + (!it.done && i === it.path.length - 1 ? 'is-here' : '') + '">' + esc(who(p).name) + '</span>';
    }).join('');
    var log = it.log.map(function (l) {
      var t = l.act === 'sent' ? 'sent to' : l.act === 'forwarded' ? 'forwarded to' : 'approved and returned to';
      return '<li><b>' + esc(who(l.by).name) + '</b> ' + t + ' <b>' + esc(who(l.to).name) + '</b><small>' + stamp(l.ts) + '</small>' +
        (l.note ? '<p>' + esc(l.note) + '</p>' : '') + '</li>';
    }).join('');
    var act = '';
    if (mine) {
      var prev = who(it.path[it.path.length - 2]).name;
      var opts = PEOPLE.filter(function (p) { return it.path.indexOf(p.id) < 0; }).map(function (p) {
        return '<option value="' + p.id + '">' + esc(p.name) + ' · ' + esc(p.role) + '</option>';
      }).join('');
      act = '<div class="flow__act"><b>Your turn</b><textarea rows="2" placeholder="Write a note (optional)" aria-label="Note"></textarea>' +
        '<div class="flow__row"><button class="btn btn--primary" type="button" data-a="approve">Approve and return to ' + esc(prev) + '</button></div>' +
        (opts ? '<div class="flow__row"><select aria-label="Forward to">' + opts + '</select><button class="btn" type="button" data-a="forward">Forward</button></div>' : '') + '</div>';
    } else if (!it.done) {
      act = '<p class="flow__wait">Waiting for ' + esc(who(h).name) + '. Change “Acting as” above to test their view.</p>';
    }
    return '<p class="flow__status">' + esc(status(it)) + '</p><div class="flow__chain">' + chain + '</div>' +
      (it.files.length ? '<div class="flow__files">' + it.files.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
      '<ol class="flow__log">' + log + '</ol>' + act;
  }
  function mount(el) {
    var it = get(el.dataset.flow); if (!it) return;
    el.className = 'flow'; el.innerHTML = panel(it);
    var box = el.querySelector('.flow__act'); if (!box) return;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var note = box.querySelector('textarea').value.trim();
      if (b.dataset.a === 'approve') approve(it.id, note); else forward(it.id, box.querySelector('select').value, note);
    });
  }
  function fill(sel) {
    var keep = sel.value;
    sel.innerHTML = PEOPLE.filter(function (p) { return p.id !== me(); }).map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.name) + ' · ' + esc(p.role) + (sel.dataset.email ? ' · ' + esc(p.email) : '') + '</option>';
    }).join('');
    if (keep) sel.value = keep;
  }
  function render() {
    $$('[data-flow-as]').forEach(function (el) {
      el.className = 'flowas';
      el.innerHTML = '<label>Acting as <select aria-label="Acting as">' + PEOPLE.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === me() ? ' selected' : '') + '>' + esc(p.name) + ' · ' + esc(p.role) + '</option>';
      }).join('') + '</select></label><small>Demo switch: pick who is using the site.</small>';
      el.querySelector('select').onchange = function () { try { localStorage.setItem(ME, this.value); } catch (e) {} render(); };
    });
    $$('[data-flow-list]').forEach(function (ul) {
      var k = ul.dataset.flowList, all = items.filter(function (i) { return i.kind === k && (ul.hasAttribute('data-all') || i.id.indexOf('new-') === 0); });
      ul.innerHTML = all.map(function (i) {
        return '<li class="flowcard"><details><summary><b>' + esc(i.title) + '</b><small>' + esc(status(i)) + '</small></summary>' +
          '<p class="flow__body">' + esc(i.body) + '</p><div data-flow="' + i.id + '"></div></details></li>';
      }).join('');
      ul.hidden = !all.length;
    });
    $$('[data-flow]').forEach(mount);
    $$('[data-flow-people]').forEach(fill);
    hooks.forEach(function (f) { f(); });
  }

  window.CPMS_FLOW = { PEOPLE: PEOPLE, items: function () { return items; }, get: get, who: who, me: me, create: create, forward: forward, approve: approve, render: render, mount: mount, hooks: hooks, status: status, panel: panel, stamp: stamp, esc: esc };
  render();
})();
