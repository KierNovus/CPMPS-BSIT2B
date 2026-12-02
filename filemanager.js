// File Manager demo: folders and files kept in this browser. Select, open, New, Copy, Paste, Delete.
(function () {
  'use strict';
  var root = document.getElementById('fm');
  if (!root) return;

  var KEY = 'cpms-files-v1';
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var ICON = {
    folder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l4 4 10-10"/></svg>',
    go: '<svg class="fm-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
  };

  function $(id) { return document.getElementById(id); }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ago(n) { return Date.now() - n * 864e5; }
  var seq = 0;
  function nid() { return 'n' + Date.now().toString(36) + (seq++); }
  function dateText(ts) { var d = new Date(ts); return MN[d.getMonth()] + ' ' + d.getDate(); }

  function seed() {
    var f = function (id, parent, name, n) { return { id: id, parent: parent, type: 'folder', name: name, ts: ago(n) }; };
    var x = function (id, parent, name, size, n) { return { id: id, parent: parent, type: 'file', name: name, size: size, ts: ago(n) }; };
    return [
      f('dr', null, 'Drawings', 30), f('ar', 'dr', 'Architectural', 28), f('st', 'dr', 'Structural', 21), f('me', 'dr', 'MEP', 14),
      f('co', null, 'Contracts', 140), f('pe', null, 'Permits', 150), f('ph', null, 'Site photos', 2), f('re', null, 'Reports', 1),
      x('a1', 'ar', 'Floor plans.pdf', '4.2 MB', 28), x('a2', 'st', 'Column schedule.xlsx', '220 KB', 20),
      x('a3', 'co', 'Main contract.pdf', '1.8 MB', 140), x('a4', 'pe', 'Building permit.pdf', '640 KB', 150),
      x('a5', 're', 'Daily report.docx', '96 KB', 1), x('a6', 'ph', 'Level 2 pour.jpg', '3.1 MB', 2)
    ];
  }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(d) && d.length) return d; } catch (e) {}
    return null;
  }
  var nodes = load() || seed();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(nodes)); } catch (e) {} }

  var cwd = null, sel = {}, clip = [], confirming = false, naming = false, note = '';

  function get(id) { for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) return nodes[i]; return null; }
  function kids(id) { return nodes.filter(function (n) { return n.parent === id; }); }
  function inside(id, ancestor) { while (id) { if (id === ancestor) return true; var n = get(id); id = n ? n.parent : null; } return false; }
  function selected() { return Object.keys(sel).filter(function (k) { return sel[k] && get(k); }); }
  function uniq(name, parent, isFile) {
    var names = kids(parent).map(function (n) { return n.name; });
    if (names.indexOf(name) < 0) return name;
    var dot = isFile ? name.lastIndexOf('.') : -1, base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
    var i = 2, out = base + ' copy' + ext;
    while (names.indexOf(out) > -1) out = base + ' copy ' + (i++) + ext;
    return out;
  }
  function say(t) { note = t; renderStatus(); }

  // ---------- Render ----------
  function renderCrumbs() {
    var box = $('fmCrumbs'), path = [], id = cwd;
    while (id) { var n = get(id); if (!n) break; path.unshift(n); id = n.parent; }
    box.textContent = '';
    var items = [{ id: null, name: 'Files' }].concat(path);
    items.forEach(function (p, i) {
      if (i) box.appendChild(h('i', '', '/'));
      var b = h('button', '', p.name); b.type = 'button';
      if (i === items.length - 1) b.setAttribute('aria-current', 'location');
      b.addEventListener('click', function () { cwd = p.id; sel = {}; confirming = false; note = ''; render(); });
      box.appendChild(b);
    });
  }

  function renderList() {
    var list = $('fmList'), rows = kids(cwd).sort(function (a, b) {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
    });
    list.textContent = '';
    rows.forEach(function (n) {
      var li = h('li', 'fm-row' + (sel[n.id] ? ' is-sel' : ''));
      var chk = h('button', 'fm-check'); chk.type = 'button';
      chk.setAttribute('aria-pressed', sel[n.id] ? 'true' : 'false'); chk.setAttribute('aria-label', 'Select ' + n.name);
      chk.innerHTML = '<span>' + ICON.check + '</span>';
      chk.addEventListener('click', function () { toggle(n.id); });

      var main = h('button', 'fm-main'); main.type = 'button';
      var ico = h('span', 'fm-ico fm-ico--' + n.type); ico.innerHTML = ICON[n.type];
      var txt = h('span', 'fm-txt');
      txt.appendChild(h('b', '', n.name));
      var meta = n.type === 'folder' ? (function (c) { return c + (c === 1 ? ' item' : ' items'); })(kids(n.id).length) : n.size;
      txt.appendChild(h('small', '', meta + ' \u00B7 ' + dateText(n.ts)));
      main.appendChild(ico); main.appendChild(txt);
      if (n.type === 'folder') {
        main.insertAdjacentHTML('beforeend', ICON.go);
        main.setAttribute('aria-label', 'Open folder ' + n.name);
        main.addEventListener('click', function () { cwd = n.id; sel = {}; confirming = false; note = ''; render(); });
      } else {
        main.addEventListener('click', function () { toggle(n.id); });
      }
      li.appendChild(chk); li.appendChild(main); list.appendChild(li);
    });
    $('fmEmpty').hidden = rows.length > 0;
  }

  function renderStatus() {
    var box = $('fmStatus'), n = selected().length;
    box.textContent = '';
    if (confirming && n) {
      box.appendChild(h('span', '', 'Delete ' + n + (n === 1 ? ' item' : ' items') + '? This cannot be undone.'));
      var yes = h('button', 'btn btn--danger', 'Delete'); yes.type = 'button';
      var no = h('button', 'btn', 'Cancel'); no.type = 'button';
      yes.addEventListener('click', doDelete);
      no.addEventListener('click', function () { confirming = false; renderStatus(); renderTools(); });
      box.appendChild(yes); box.appendChild(no);
      return;
    }
    box.textContent = note || (n ? n + (n === 1 ? ' item selected' : ' items selected') : kids(cwd).length + ' items');
  }

  function renderTools() {
    var n = selected().length;
    $('fmCopy').disabled = !n;
    $('fmDelete').disabled = !n;
    $('fmPaste').disabled = !clip.length;
    $('fmPaste').textContent = clip.length ? 'Paste (' + clip.length + ')' : 'Paste';
  }

  function render() { renderCrumbs(); renderList(); renderStatus(); renderTools(); }
  function toggle(id) { sel[id] = !sel[id]; confirming = false; note = ''; renderList(); renderStatus(); renderTools(); }

  // ---------- Actions ----------
  function showNew(on) {
    naming = on; var f = $('fmNewForm'); f.hidden = !on;
    if (on) { var i = $('fmNewName'); i.value = ''; i.focus(); }
  }
  $('fmNew').addEventListener('click', function () { confirming = false; showNew(!naming); renderStatus(); renderTools(); });
  $('fmNewCancel').addEventListener('click', function () { showNew(false); });
  $('fmNewForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('fmNewName').value.trim() || 'New folder';
    name = uniqFolder(name, cwd);
    nodes.push({ id: nid(), parent: cwd, type: 'folder', name: name, ts: Date.now() });
    save(); showNew(false); say('Created folder \u201C' + name + '\u201D'); render();
  });
  function uniqFolder(name, parent) {
    var names = kids(parent).map(function (n) { return n.name; });
    if (names.indexOf(name) < 0) return name;
    var i = 2; while (names.indexOf(name + ' ' + i) > -1) i++;
    return name + ' ' + i;
  }

  $('fmCopy').addEventListener('click', function () {
    clip = selected(); confirming = false;
    say('Copied ' + clip.length + (clip.length === 1 ? ' item' : ' items')); renderTools();
  });

  function cloneInto(srcId, parentId) {
    var s = get(srcId), ks = kids(srcId);
    var c = { id: nid(), parent: parentId, type: s.type, name: uniq(s.name, parentId, s.type === 'file'), ts: Date.now() };
    if (s.size) c.size = s.size;
    nodes.push(c);
    ks.forEach(function (k) { cloneInto(k.id, c.id); });
  }
  $('fmPaste').addEventListener('click', function () {
    var ok = clip.filter(function (id) { var n = get(id); return n && !(n.type === 'folder' && inside(cwd, id)); });
    if (!ok.length) { say('A folder cannot be pasted into itself.'); return; }
    ok.forEach(function (id) { cloneInto(id, cwd); });
    var skipped = clip.length - ok.length;
    save(); sel = {}; confirming = false;
    say('Pasted ' + ok.length + (ok.length === 1 ? ' item' : ' items') + (skipped ? ' (' + skipped + ' skipped: folder into itself)' : '')); render();
  });

  $('fmDelete').addEventListener('click', function () { if (selected().length) { confirming = true; showNew(false); renderStatus(); renderTools(); } });
  function removeTree(id) { kids(id).forEach(function (k) { removeTree(k.id); }); nodes = nodes.filter(function (n) { return n.id !== id; }); }
  function doDelete() {
    var ids = selected(), n = ids.length;
    ids.forEach(function (id) { if (get(id)) removeTree(id); });
    clip = clip.filter(function (id) { return get(id); });
    save(); sel = {}; confirming = false;
    say('Deleted ' + n + (n === 1 ? ' item' : ' items')); render();
  }

  render();
})();
