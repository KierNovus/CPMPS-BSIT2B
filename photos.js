// Photo storage shared by Camera and Gallery (window.CPMS_PHOTOS). Photos are kept in this browser (IndexedDB).
(function () {
  var DB = 'cpms-photos', S = 'p', db;
  function open() {
    return db || (db = new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(S, { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    }));
  }
  function tx(mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(S, mode), o = fn(t.objectStore(S));
        t.oncomplete = function () { res(o && o.result); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  // Shrink big phone photos (max 1600 px) so many fit on the device
  function shrink(file) {
    return new Promise(function (res) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () {
        var k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas');
        c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob(function (b) { res(b || file); }, 'image/jpeg', 0.82);
      };
      i.onerror = function () { URL.revokeObjectURL(u); res(file); };
      i.src = u;
    });
  }
  window.CPMS_PHOTOS = {
    add: function (file) {
      return shrink(file).then(function (b) {
        var p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), blob: b, name: file.name || 'photo.jpg', ts: Date.now() };
        return tx('readwrite', function (s) { return s.put(p); }).then(function () { return p; });
      });
    },
    all: function () {
      return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return y.ts - x.ts; }); });
    },
    remove: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); }
  };
})();
