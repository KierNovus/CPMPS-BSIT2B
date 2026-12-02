// Project assistant: ONE overlay shared by every page (window.CPMS_AI). Loaded by nav.js.
// It lives on <body>, outside .app, so page changes (nav.js swaps only <main>) never redraw it.
// It never changes the page layout behind it:
//   - position: fixed, animated with transform and opacity only
//   - no scroll lock, no body class, no padding or width changes (nothing behind it moves)
//   - the page behind is kept still by blocking wheel and touch on the dim area
// It answers from the project's own demo data (budget-data.js, calendar-data.js, flow.js),
// loading those files on demand when the current page does not already have them.
(function () {
  'use strict';
  if (window.CPMS_AI) return;

  var KEY = 'cpms-ai-v1', MAX = 40;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  // ---------- Styles (injected, so page changes never remove them) ----------
  var CSS = `
.aia-root, .aia-root * { box-sizing: border-box; }
.aia-root {
  position: fixed; left: 0; right: 0; top: var(--aia-top, 0px); height: var(--aia-vh, 100dvh); z-index: 120;
  visibility: hidden; pointer-events: none; transition: visibility 0s linear .35s;
}
.aia-root.is-open { visibility: visible; pointer-events: auto; transition-delay: 0s; }
.aia-back { position: absolute; inset: 0; background: rgba(20, 30, 50, .28); opacity: 0; transition: opacity .3s ease; touch-action: none; }
.aia-root.is-open .aia-back { opacity: 1; }

.aia {
  position: absolute; right: 24px; bottom: 24px; display: flex; flex-direction: column;
  width: min(420px, calc(100% - 48px)); height: min(640px, calc(100% - 48px)); overflow: hidden;
  border-radius: 28px; background: var(--surface); color: var(--text); outline: none;
  box-shadow: 0 30px 70px -24px rgba(0, 0, 0, .45), 0 0 0 1px var(--border-color);
  opacity: 0; transform: translateY(24px) scale(.96); transform-origin: 100% 100%;
  transition: opacity .22s ease, transform .25s cubic-bezier(.4, 0, 1, 1);
  will-change: transform, opacity;
}
.aia-root.is-open .aia { opacity: 1; transform: none; transition: opacity .3s ease, transform .45s var(--ease-spring); }

.aia button { border: 0; background: none; padding: 0; font: inherit; color: inherit; cursor: pointer; }
.aia__head {
  display: flex; align-items: center; gap: 12px; flex: none; padding: 14px 12px 12px 16px; color: var(--on-accent);
  background: linear-gradient(135deg, var(--light-blue), var(--accent-deep));
}
.aia__ico { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 14px; background: color-mix(in srgb, var(--surface) 55%, transparent); }
.aia__ico svg { width: 22px; height: 22px; }
.aia__who { min-width: 0; flex: 1; }
.aia__who b { display: block; font-size: 17px; line-height: 1.2; font-weight: 700; letter-spacing: -.02em; }
.aia__who small { display: block; margin-top: 1px; font-size: 12px; color: var(--on-accent-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.aia__btn { display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 50%; background: color-mix(in srgb, var(--surface) 55%, transparent); transition: transform .25s var(--ease-spring); }
.aia__btn:hover { transform: scale(1.08); } .aia__btn:active { transform: scale(.92); }
.aia__btn svg { width: 18px; height: 18px; }

.aia__log {
  flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
  display: flex; flex-direction: column; gap: 10px; padding: 16px; scrollbar-width: none;
}
.aia__log::-webkit-scrollbar { display: none; }
.aia-m { display: flex; flex-direction: column; gap: 3px; align-self: flex-start; max-width: 90%; animation: aiaIn .4s var(--ease-out) both; }
.aia-m p { padding: 10px 14px; border-radius: 18px 18px 18px 6px; font-size: 14.5px; line-height: 1.4; overflow-wrap: anywhere; background: color-mix(in srgb, var(--text) 6%, var(--surface)); }
.aia-m small { margin: 0 4px; font-size: 11px; color: var(--text-secondary); }
.aia-m.is-me { align-self: flex-end; align-items: flex-end; }
.aia-m.is-me p { border-radius: 18px 18px 6px 18px; color: var(--on-accent); background: linear-gradient(135deg, var(--light-blue), var(--accent-deep)); }
.aia-ln, .aia-li { display: block; }
.aia-ln:empty { height: .6em; }
.aia-li { padding-left: .95em; text-indent: -.95em; margin-top: 3px; }
.aia-acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.aia-act { padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border-color); background: var(--surface); font-size: 13px; font-weight: 600; color: var(--accent-blue); transition: transform .2s ease, background-color .2s ease; }
.aia-act:hover { background: var(--hover); } .aia-act:active { transform: scale(.95); }
.aia-typing p { display: inline-flex; gap: 4px; padding: 14px 16px; }
.aia-typing i { width: 7px; height: 7px; border-radius: 50%; background: var(--text-secondary); animation: aiaBlink 1s ease-in-out infinite; }
.aia-typing i:nth-child(2) { animation-delay: .15s; } .aia-typing i:nth-child(3) { animation-delay: .3s; }
@keyframes aiaIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes aiaBlink { 0%, 80%, 100% { opacity: .3; } 40% { opacity: 1; } }

.aia__chips { display: flex; gap: 6px; flex: none; overflow-x: auto; padding: 2px 14px 10px; scrollbar-width: none; overscroll-behavior-x: contain; }
.aia__chips::-webkit-scrollbar { display: none; }
.aia-chip { flex: none; height: 34px; padding: 0 14px; white-space: nowrap; border: 1px solid var(--border-color) !important; border-radius: 999px; background: color-mix(in srgb, var(--text) 4%, var(--surface)) !important; font-size: 13px; font-weight: 500; transition: transform .25s var(--ease-spring); }
.aia-chip:hover { transform: translateY(-1px); } .aia-chip:active { transform: scale(.96); }

.aia__send { display: flex; gap: 8px; flex: none; padding: 10px 14px 14px; border-top: 1px solid var(--border-color); }
.aia__in {
  flex: 1; min-width: 0; height: 46px; padding: 0 18px; border: 1px solid var(--border-color); border-radius: 999px;
  background: color-mix(in srgb, var(--text) 4%, var(--surface)); color: var(--text); font: inherit; font-size: 16px; -webkit-appearance: none; appearance: none;
}
.aia__in:focus { outline: none; border-color: var(--accent-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 24%, transparent); }
.aia__go { display: grid; place-items: center; flex: none; width: 46px; height: 46px; border-radius: 50%; color: var(--on-accent); background: linear-gradient(135deg, var(--light-blue), var(--accent-deep)) !important; transition: transform .25s var(--ease-spring), opacity .2s ease; }
.aia__go:hover:not(:disabled) { transform: translateY(-2px); } .aia__go:active:not(:disabled) { transform: scale(.94); }
.aia__go:disabled { opacity: .45; cursor: not-allowed; }
.aia__go svg { width: 20px; height: 20px; }

/* Phones: a bottom sheet that slides up (transform only) */
@media (max-width: 767px) {
  .aia { left: 0; right: 0; bottom: 0; width: auto; height: min(680px, calc(100% - 12px)); border-radius: 28px 28px 0 0; opacity: 1; transform: translateY(100%); transform-origin: 50% 100%; transition: transform .3s cubic-bezier(.45, 0, .25, 1); }
  .aia-root.is-open .aia { opacity: 1; transform: none; transition: transform .5s cubic-bezier(.22, 1, .36, 1); }
  .aia__send { padding-bottom: calc(14px + env(safe-area-inset-bottom, 0px)); }
}
`;

  // ---------- Small helpers ----------
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dec(s) { return String(s == null ? '' : s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(ts) { var d = new Date(ts), x = d.getHours(); return (x % 12 || 12) + ':' + pad(d.getMinutes()) + (x < 12 ? ' am' : ' pm'); }
  function fmt(t) {
    return String(t).split('\n').map(function (l) {
      var b = esc(l).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      return '<span class="' + (l.indexOf('• ') === 0 ? 'aia-li' : 'aia-ln') + '">' + b + '</span>';
    }).join('');
  }
  function file() { return location.pathname.split('/').pop() || 'user.html'; }
  function pageName() {
    var t = document.querySelector('.home-nav__title');
    var n = t && (t.getAttribute('data-text') || t.textContent);
    return (n || document.title.split(' · ')[0] || 'this page').trim();
  }
  function done(x) { return Promise.resolve(x); }
  function store(k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); if (v) return v; } catch (e) {} return def; }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // Load a data script only when the page does not already have it
  var loading = {};
  function ensure(name, src) {
    if (window[name]) return Promise.resolve(window[name]);
    if (!loading[name]) loading[name] = new Promise(function (res) {
      var s = document.createElement('script'); s.src = src;
      s.onload = function () { res(window[name] || null); };
      s.onerror = function () { delete loading[name]; res(null); };
      document.head.appendChild(s);
    });
    return loading[name];
  }
  function getBud() { return ensure('CPMS_BUD', 'budget-data.js').then(function (B) { return B ? { B: B, d: B.build(new Date()) } : null; }); }
  function getCal() { return ensure('CPMS_CAL', 'calendar-data.js'); }
  function getFlow() { return ensure('CPMS_FLOW', 'flow.js'); }
  function noData(what) { return { t: 'I could not load the ' + what + ' data just now. Reload the page and ask again.' }; }

  // ---------- Pages the assistant can open ----------
  var PAGES = [
    [/budget report/, 'bud_report.html', 'Budget report'],
    [/progress report/, 'prog_report.html', 'Progress report'],
    [/hand ?over/, 'hand_over.html', 'Hand over'],
    [/(project )?reports?/, 'project_report.html', 'Project reports'],
    [/change orders?|\bcos?\b/, 'order.html', 'Change Orders'],
    [/punch ?list|punch/, 'punchlist.html', 'Punch list'],
    [/rfis?/, 'rfi.html', 'RFIs'],
    [/issues?/, 'report.html', 'Issues'],
    [/file ?manager|files?|documents?|drawings?/, 'file.html', 'File Manager'],
    [/gallery|photos?|pictures?/, 'gallery.html', 'Gallery'],
    [/notes?/, 'notes.html', 'Notes'],
    [/calendar|schedule|agenda/, 'schedule.html', 'Calendar'],
    [/budget|payments?|contract/, 'budget.html', 'Budget'],
    [/camera/, 'camera.html', 'Camera'],
    [/messages?|chat/, 'message.html', 'Messages'],
    [/settings?/, 'setting.html', 'Settings'],
    [/notifications?|alerts?/, 'notification.html', 'Notifications'],
    [/home|dashboard|main/, 'user.html', 'Home']
  ];
  function findPage(s) { for (var i = 0; i < PAGES.length; i++) if (PAGES[i][0].test(s)) return PAGES[i]; return null; }

  // ---------- Date and time reading for "add meeting tomorrow 2pm" ----------
  var MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  var WD = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function parseWhen(text, now, C) {
    var out = { d: null, t24: null, rest: text }, m, base = new Date(now.getFullYear(), now.getMonth(), now.getDate()), s = text.toLowerCase();
    function cut(src, pre) { out.rest = out.rest.replace(new RegExp('(?:\\b(?:' + pre + ')\\s+)?' + reEsc(src), 'i'), ' '); }
    if ((m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(s))) { out.d = m[0]; cut(m[0], 'on|by|for'); }
    else if ((m = /\b(today|tonight)\b/.exec(s))) { out.d = C.iso(base); cut(m[0], 'for|on'); }
    else if ((m = /\b(tomorrow|tmrw|tmr)\b/.exec(s))) { out.d = C.iso(C.addDays(base, 1)); cut(m[0], 'for|on'); }
    else if ((m = /\bin\s+(\d{1,2})\s+days?\b/.exec(s))) { out.d = C.iso(C.addDays(base, +m[1])); cut(m[0], 'for|on'); }
    else if ((m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/.exec(s))) {
      var dt = new Date(now.getFullYear(), MON.indexOf(m[1].slice(0, 3)), +m[2]);
      if (dt < base) dt = new Date(now.getFullYear() + 1, dt.getMonth(), dt.getDate());
      out.d = C.iso(dt); cut(m[0], 'on|by|for');
    }
    else if ((m = /\b(?:next\s+|this\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)\b/.exec(s))) {
      var diff = (WD[m[1].slice(0, 3)] - base.getDay() + 7) % 7; if (diff === 0) diff = 7;
      out.d = C.iso(C.addDays(base, diff)); cut(m[0], 'on|by|for');
    }
    if ((m = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/.exec(s))) {
      var hh = +m[1] % 12 + (m[3] === 'pm' ? 12 : 0); out.t24 = pad(hh) + ':' + (m[2] || '00'); cut(m[0], 'at|by|around');
    } else if ((m = /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(s))) {
      out.t24 = pad(+m[1]) + ':' + m[2]; cut(m[0], 'at|by|around');
    } else if ((m = /\b(noon|midday)\b/.exec(s))) {
      out.t24 = '12:00'; cut(m[0], 'at|by|around');
    } else if ((m = /\bat\s+(\d{1,2})\b/.exec(s))) {
      var n = +m[1]; out.t24 = pad(n >= 1 && n <= 6 ? n + 12 : n === 12 ? 12 : n) + ':00'; cut(m[0], '');
    }
    return out;
  }
  function cleanTitle(rest, fallback) {
    var t = rest
      .replace(/^\s*(?:please\s+)?(?:can you\s+|could you\s+)?(?:add|schedule|create|set up|set|book|put|make|remind me(?: to)?)\s+(?:an?\s+|the\s+|me\s+)?/i, '')
      .replace(/\b(?:to|in|on)\s+(?:the|my)\s+calendar\b/ig, ' ')
      .replace(/\b(?:called|titled|named)\b/ig, ' ')
      .replace(/\s{2,}/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
      .replace(/^(?:event|reminder)\s+(?=\S)/i, '')
      .replace(/^(?:for|about|of)\s+/i, '').replace(/\s+(?:on|at|by|for|to)$/i, '').trim();
    if (!t) t = fallback;
    t = t.charAt(0).toUpperCase() + t.slice(1);
    return t.length > 80 ? t.slice(0, 80) : t;
  }

  // ---------- Answers ----------
  function help() {
    return { t: 'I\'m your project assistant. I work from this project\'s own data and can:\n' +
      '• Show **what needs your attention** and the **project status**\n' +
      '• Answer budget questions: next payment, balance, change orders\n' +
      '• Read your schedule, deadlines and the site weather\n' +
      '• Summarize RFIs, issues, change orders and punch items\n' +
      '• Add calendar events: "add meeting tomorrow 2pm with Santos Plumbing"\n' +
      '• Save a daily report: "daily report: poured Level 3 columns"\n' +
      '• Open any page ("open punch list") or switch dark / light mode' };
  }
  function whenLabel(C, s) { var d = C.parse(s); return C.DN[d.getDay()].slice(0, 3) + ', ' + C.MN[d.getMonth()].slice(0, 3) + ' ' + d.getDate(); }
  function key24(C, e) { return e.t24 || C.to24(e.time); }

  function aBudget(kind) {
    return getBud().then(function (r) {
      if (!r) return noData('budget');
      var B = r.B, d = r.d, t, acts = [{ l: 'Open Budget', h: 'budget.html' }];
      if (kind === 'next') {
        t = d.next ? 'Next payment: **' + d.next.title + '**, ' + B.peso(d.next.amount) + ' (' + d.next.pct + '% of the contract). Due ' + B.date(d.next.due) + ', ' + B.when(d.next.days) + '.' : 'All payments are completed.';
      } else if (kind === 'remaining') {
        t = 'Remaining balance: **' + B.peso(d.remaining) + '** of ' + B.peso(d.revised) + '.\nPaid so far: ' + B.peso(d.paid) + ' (' + d.pctPaid + '%).';
      } else {
        t = 'Contract amount: **' + B.peso(d.revised) + '** (original ' + B.peso(d.original) + ', approved change orders ' + B.signed(d.approved) + ').\n' +
          '• Paid: ' + B.peso(d.paid) + ' (' + d.pctPaid + '%)\n• Remaining: ' + B.peso(d.remaining) + '\n' +
          (d.next ? '• Next payment: ' + d.next.title + ', ' + B.peso(d.next.amount) + ', ' + B.when(d.next.days) : '• All payments completed');
      }
      return { t: t, a: acts };
    });
  }
  function aChanges() {
    return getBud().then(function (r) {
      if (!r) return noData('budget');
      var B = r.B, d = r.d, t = 'Revised contract: **' + B.peso(d.revised) + '** (original ' + B.peso(d.original) + ', approved ' + B.signed(d.approved) + ').\nApproved:';
      d.changes.forEach(function (c) { t += '\n• CO #' + pad(c.no) + ' ' + c.title + ': ' + B.signed(c.amount); });
      var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      d.pending.forEach(function (p) {
        t += '\nPending:\n• CO #' + pad(p.no) + ' ' + p.title + ': ' + B.signed(p.amount) + ', approval due ' + B.when(Math.round((p.due - today) / 864e5)) + ' (not in the revised contract yet).';
      });
      return { t: t, a: [{ l: 'Open Change Orders', h: 'order.html' }] };
    });
  }
  function aDay(off, week) {
    return getCal().then(function (C) {
      if (!C) return noData('calendar');
      var now = new Date(), t, list;
      if (week) {
        var lines = [];
        for (var i = 0; i < 7 && lines.length < 10; i++) {
          var s = C.iso(C.addDays(now, i));
          C.dayEvents(C.events(now), s).filter(function (e) { return !e.quiet; }).sort(function (a, b) { return key24(C, a) < key24(C, b) ? -1 : 1; }).forEach(function (e) {
            if (lines.length < 10) lines.push('• ' + (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : whenLabel(C, s)) + ', ' + e.time + ': ' + dec(e.title));
          });
        }
        t = lines.length ? 'Next 7 days:\n' + lines.join('\n') : 'Nothing is scheduled in the next 7 days.';
      } else {
        var s2 = C.iso(C.addDays(now, off));
        list = C.dayEvents(C.events(now), s2).sort(function (a, b) { return key24(C, a) < key24(C, b) ? -1 : 1; });
        var name = off === 0 ? 'Today' : off === 1 ? 'Tomorrow' : whenLabel(C, s2);
        t = list.length ? name + ' (' + whenLabel(C, s2) + '):\n' + list.map(function (e) { return '• ' + e.time + ': ' + dec(e.title); }).join('\n') : 'Nothing is scheduled for ' + name.toLowerCase() + '.';
      }
      return { t: t, a: [{ l: 'Open Calendar', h: 'schedule.html' }] };
    });
  }
  function aDeadlines() {
    return getCal().then(function (C) {
      if (!C) return noData('calendar');
      var now = new Date(), today = C.iso(now);
      var list = C.events(now).filter(function (e) { return e.type === 'deadline' && e.d >= today; }).slice(0, 5);
      if (!list.length) return { t: 'No upcoming deadlines.' };
      return { t: 'Upcoming deadlines:\n' + list.map(function (e) {
        var n = Math.round((C.parse(e.d) - C.parse(today)) / 864e5);
        return '• ' + whenLabel(C, e.d) + ', ' + e.time + ': ' + dec(e.title) + ' (' + (n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days') + ')';
      }).join('\n'), a: [{ l: 'Open Calendar', h: 'schedule.html' }] };
    });
  }
  function aWeather(off) {
    return getCal().then(function (C) {
      if (!C) return noData('calendar');
      if (off > C.FORECAST_DAYS) return { t: 'I only have the forecast for today and the next ' + C.FORECAST_DAYS + ' days.' };
      return new Promise(function (res) {
        var fin = false;
        C.loadWeather(function (data, failed) { if (!fin && (data || failed)) { fin = true; res({ data: data, failed: failed }); } });
      }).then(function (r) {
        if (!r.data) return { t: 'Weather is unavailable right now. Check your internet connection.' };
        var w = C.wxDay(r.data, C.iso(C.addDays(new Date(), off)));
        if (!w) return { t: 'No forecast found for that day.' };
        return { t: (off === 0 ? 'Today' : off === 1 ? 'Tomorrow' : 'In ' + off + ' days') + ' at ' + C.SITE.name + ': **' + w.label + '**, high ' + Math.round(w.max) + '° / low ' + Math.round(w.min) +
          '°, ' + Math.round(w.pop) + '% chance of rain, wind ' + Math.round(w.wind) + ' km/h.\n' + C.advice(w.code, w.pop, w.wind), a: [{ l: 'Open Calendar', h: 'schedule.html' }] };
      });
    });
  }
  var KIND_PAGE = { rfi: ['RFIs', 'rfi.html'], co: ['Change Orders', 'order.html'], issue: ['Issues', 'report.html'], punch: ['Punch list', 'punchlist.html'] };
  function aRequests(kinds, mineOnly) {
    return getFlow().then(function (F) {
      if (!F) return noData('requests');
      var me = F.me(), all = F.items().filter(function (i) { return !kinds || kinds.indexOf(i.kind) > -1; });
      var open = all.filter(function (i) { return !i.done; });
      if (mineOnly) open = open.filter(function (i) { return i.path[i.path.length - 1] === me; });
      var t = mineOnly ? 'Acting as **' + F.who(me).name + '**. ' : '';
      if (!open.length) t += mineOnly ? 'Nothing is waiting on you right now.' : 'No open items. ' + all.filter(function (i) { return i.done; }).length + ' completed.';
      else t += open.length + (open.length === 1 ? ' item is' : ' items are') + (mineOnly ? ' waiting on you:' : ' open:') + '\n' + open.slice(0, 6).map(function (i) {
        var mine = i.path[i.path.length - 1] === me;
        return '• ' + i.title + ': ' + F.status(i) + (mine && !mineOnly ? ' (your turn)' : '');
      }).join('\n');
      var seen = {}, acts = [];
      (open.length ? open : all).forEach(function (i) { if (!seen[i.kind] && KIND_PAGE[i.kind] && acts.length < 3) { seen[i.kind] = 1; acts.push({ l: 'Open ' + KIND_PAGE[i.kind][0], h: KIND_PAGE[i.kind][1] }); } });
      return { t: t, a: acts };
    });
  }
  function aAttention() {
    return Promise.all([getFlow(), getBud(), getCal()]).then(function (r) {
      var F = r[0], b = r[1], C = r[2], lines = [], acts = [];
      if (F) {
        var me = F.me(), mine = F.items().filter(function (i) { return !i.done && i.path[i.path.length - 1] === me; });
        mine.slice(0, 4).forEach(function (i) { lines.push('• Waiting on you: ' + i.title); });
        if (mine.length) acts.push({ l: 'Open RFIs', h: 'rfi.html' });
      }
      if (b && b.d.pending.length) {
        var p = b.d.pending[0], today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        lines.push('• Change Order #' + pad(p.no) + ' needs approval ' + b.B.when(Math.round((p.due - today) / 864e5)) + ' (' + b.B.signed(p.amount) + ')');
        acts.push({ l: 'Open Change Orders', h: 'order.html' });
      }
      if (C) {
        var now = new Date();
        [0, 1].forEach(function (o) {
          C.dayEvents(C.events(now), C.iso(C.addDays(now, o))).filter(function (e) { return e.type === 'deadline'; }).forEach(function (e) {
            lines.push('• ' + (o ? 'Tomorrow' : 'Today') + ', ' + e.time + ': ' + dec(e.title));
          });
        });
      }
      if (b && b.d.next && b.d.next.days <= 14) lines.push('• Payment coming up: ' + b.d.next.title + ', ' + b.B.peso(b.d.next.amount) + ', ' + b.B.when(b.d.next.days));
      return { t: lines.length ? 'Here is what needs attention:\n' + lines.slice(0, 8).join('\n') : 'Nothing urgent right now.', a: acts.slice(0, 3) };
    });
  }
  var HANDOVER = ['As-built drawings submitted', 'Punch list cleared', 'Warranties and manuals handed to the client'];
  function aHandover() {
    var c = store('cpms-handover-v1', [true, false, false]);
    return done({ t: 'Hand over: **' + c.filter(Boolean).length + ' of ' + HANDOVER.length + '** items ready.\n' + HANDOVER.map(function (x, i) { return '• ' + (c[i] ? 'Done: ' : 'To do: ') + x; }).join('\n'), a: [{ l: 'Open Hand over', h: 'hand_over.html' }] });
  }
  function aOverview() {
    return Promise.all([getBud(), getFlow()]).then(function (r) {
      var b = r[0], F = r[1];
      if (!b) return noData('budget');
      var B = b.B, d = b.d, used = Math.max(0, Math.min(100, Math.round((d.duration - d.daysLeft) / d.duration * 100)));
      var c = store('cpms-handover-v1', [true, false, false]);
      var t = '**' + d.project + '**, ' + d.location + '\n• Time: ' + used + '% used, ' + d.daysLeft + ' days left (target ' + B.date(d.end) + ')\n' +
        '• Budget: ' + B.peso(d.revised) + ', ' + d.pctPaid + '% paid, ' + B.peso(d.remaining) + ' remaining\n' +
        (d.next ? '• Next payment: ' + d.next.title + ', ' + B.when(d.next.days) + '\n' : '');
      if (F) t += '• Open requests: ' + F.items().filter(function (i) { return !i.done; }).length + '\n';
      t += '• Hand over: ' + c.filter(Boolean).length + ' of ' + HANDOVER.length + ' ready';
      return { t: t, a: [{ l: 'Project reports', h: 'project_report.html' }] };
    });
  }
  function aPage() {
    var hs = [].map.call(document.querySelectorAll('main.dashboard h2'), function (x) { return x.textContent.trim(); }).filter(Boolean);
    var t = 'You are on **' + pageName() + '**.';
    if (hs.length) t += ' It has:\n' + hs.slice(0, 8).map(function (x) { return '• ' + x; }).join('\n');
    return done({ t: t });
  }
  function aAddEvent(q, s) {
    return getCal().then(function (C) {
      if (!C) return noData('calendar');
      var now = new Date(), type = /inspection/.test(s) ? 'inspection' : /delivery/.test(s) ? 'delivery' : /deadline|remind/.test(s) ? 'deadline' : /milestone/.test(s) ? 'milestone' : 'meeting';
      var w = parseWhen(q, now, C), d = w.d || C.iso(now), t24 = w.t24 || '09:00';
      var title = cleanTitle(w.rest, C.TYPES[type][0].replace(/ies$/, 'y').replace(/s$/, ''));
      var clash = C.events(now).filter(function (e) { return !e.quiet && e.d === d && e.t24 === t24; });
      C.saveEvent({ id: null, d: d, title: title, type: type, t24: t24, note: '', who: [], by: C.me() });
      var onCal = /(schedule|user)\.html$/.test(file());
      return { t: 'Added **' + title + '** to the calendar: ' + whenLabel(C, d) + ' at ' + C.fmt12(t24) + ' (' + C.TYPES[type][0] + ').' +
        (clash.length ? '\nHeads up: same time as ' + clash.map(function (e) { return dec(e.title); }).join(', ') + '.' : '') +
        (w.d ? '' : '\nNo date given, so I used today.'),
        a: [onCal ? { l: 'Refresh this page', h: location.href, reload: true } : { l: 'Open Calendar', h: 'schedule.html' }] };
    });
  }
  function aDaily(text) {
    var list = store('cpms-daily-v1', [
      { ts: Date.now() - 864e5, text: 'Level 2 slab curing. Rebar for Level 3 delivered and checked. 24 workers on site.' },
      { ts: Date.now() - 2 * 864e5, text: 'Formwork for Level 2 columns completed. Toolbox talk held at 7:30 am.' }
    ]);
    list.unshift({ ts: Date.now(), text: text });
    put('cpms-daily-v1', list);
    return done({ t: 'Daily activity report saved.', a: [{ l: 'Open Project reports', h: 'project_report.html' }] });
  }
  function setTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    try { localStorage.setItem('cpms-theme', mode); } catch (e) {}
    [].forEach.call(document.querySelectorAll('input[name="mode"]'), function (r) { r.checked = r.value === mode; });
  }

  // ---------- Understanding the question ----------
  function answer(q) {
    var s = q.toLowerCase().replace(/[’]/g, '\'').trim(), m;
    if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(s)) return done({ t: 'Hi! Ask me about the budget, schedule, requests or weather, or tell me to open a page.\n\nTry "What needs my attention?"' });
    if (/^(thanks|thank you|ty|salamat)\b/.test(s)) return done({ t: 'You\'re welcome!' });
    if (/\b(help|what can you do|features|commands)\b/.test(s)) return done(help());

    if ((m = /^(?:save|submit|log|add|write)?\s*(?:a\s+|my\s+)?daily(?: activity)? report\s*[:\-]\s*([\s\S]+)$/i.exec(q.trim()))) return aDaily(m[1].trim());
    if (/^(?:please |can you |could you |pls )?(add|schedule|create|set up|set|book|put|make)\b/.test(s) && /\b(meeting|inspection|delivery|deadline|milestone|event|reminder|call|walk-?through)\b/.test(s) || /^remind me\b/.test(s)) return aAddEvent(q, s);

    if ((m = /\b(dark|light)\s*(?:mode|theme)\b/.exec(s)) || /\b(switch|change|toggle)\b.*\b(theme|appearance)\b/.test(s)) {
      var mode = m ? m[1] : (document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      setTheme(mode); return done({ t: 'Switched to ' + mode + ' mode.' });
    }
    if ((m = /^(?:please\s+)?(?:open|go to|goto|take me to|navigate to|launch|switch to)\s+(?:the\s+|my\s+)?(.+?)\s*(?:page|tab|screen)?$/.exec(s))) {
      var pg = findPage(m[1]);
      if (!pg) return done({ t: 'I could not find a page called "' + m[1] + '". Pages: Home, File Manager, Gallery, RFIs, Issues, Change Orders, Punch list, Notes, Project reports, Calendar, Budget, Camera, Messages, Settings.' });
      if (file() === pg[1]) return done({ t: 'You are already on **' + pg[2] + '**.' });
      return done({ t: 'Opening **' + pg[2] + '**…', go: pg[1] });
    }

    if (/(this page|on this page|what('s| is) here|summari[sz]e (this|the) page)/.test(s)) return aPage();
    if (/(attention|my turn|waiting (on|for) me|\bto-?do\b|urgent|priorit|what (should|do) i (do|work on))/.test(s)) return aAttention();
    if (/(\bstatus\b|overview|how('s| is) (the )?project|project summary|\bsummary\b)/.test(s)) return aOverview();
    if (/(weather|rain|forecast|storm|temperature|pour concrete|can we pour)/.test(s)) return aWeather(/tomorrow/.test(s) ? 1 : (m = /in (\d) days?/.exec(s)) ? +m[1] : 0);
    if (/(change orders?|variation|\bco\s*#?\d+)/.test(s)) return aChanges();
    if (/((next|upcoming) payment|payment due|due payment|when.*(pay|payment))/.test(s)) return aBudget('next');
    if (/(remaining|balance|left to pay|outstanding|how much (is )?left)/.test(s)) return aBudget('remaining');
    if (/(budget|contract|payment|paid|cost|money|how much)/.test(s)) return aBudget('summary');
    if (/(hand ?over|ready for hand)/.test(s)) return aHandover();
    if (/daily report/.test(s)) return done({ t: 'Write it like this and I will save it:\n"daily report: poured Level 3 columns, 20 workers on site"', a: [{ l: 'Open Project reports', h: 'project_report.html' }] });
    if (/\b(deadlines?|due)\b/.test(s)) return aDeadlines();
    if (/(\brfis?\b|issues?|punch|requests?|approval|pending|open items)/.test(s)) {
      var kinds = /\brfis?\b/.test(s) ? ['rfi'] : /issue/.test(s) ? ['issue'] : /punch/.test(s) ? ['punch'] : null;
      return aRequests(kinds, false);
    }
    if (/(this week|next 7|upcoming|next week)/.test(s) && /(schedule|calendar|meeting|event|what|have|happening|agenda)/.test(s)) return aDay(0, true);
    if (/(today|tomorrow|schedule|agenda|calendar|meeting|inspection|delivery|what's on|whats on)/.test(s)) return aDay(/tomorrow/.test(s) ? 1 : 0, false);

    return done({ t: 'I\'m not sure about that one. I can help with the budget, schedule, deadlines, weather, RFIs, issues, change orders and punch items, add calendar events, or open a page.\n\nType "help" to see everything.' });
  }

  // ---------- Overlay ----------
  var msgs = store(KEY, []).slice(-MAX), busy = false, trigger = null, isOpen = false;
  var st = document.createElement('style'); st.id = 'aia-style'; st.textContent = CSS; document.head.appendChild(st);

  var root = document.createElement('div');
  root.className = 'aia-root';
  root.innerHTML =
    '<div class="aia-back"></div>' +
    '<section class="aia" role="dialog" aria-modal="true" aria-labelledby="aiaT" tabindex="-1">' +
      '<header class="aia__head">' +
        '<span class="aia__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg></span>' +
        '<div class="aia__who"><b id="aiaT">Project assistant</b><small id="aiaCtx"></small></div>' +
        '<button class="aia__btn" type="button" id="aiaClear" aria-label="Clear chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button>' +
        '<button class="aia__btn" type="button" id="aiaX" aria-label="Close assistant"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '</header>' +
      '<div class="aia__log" id="aiaLog" role="log" aria-live="polite"></div>' +
      '<div class="aia__chips" id="aiaChips" role="group" aria-label="Suggestions"></div>' +
      '<form class="aia__send" id="aiaForm" autocomplete="off">' +
        '<input class="aia__in" id="aiaIn" placeholder="Ask about the project" aria-label="Ask the project assistant" autocomplete="off">' +
        '<button class="aia__go" id="aiaGo" type="submit" aria-label="Send" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 3.5 3.5 10.6l6.6 2.8 2.8 6.6z"/><path d="m10.1 13.4 4.2-4.2"/></svg></button>' +
      '</form>' +
    '</section>';
  document.body.appendChild(root);

  function $(id) { return document.getElementById(id); }
  var panel = root.querySelector('.aia'), log = $('aiaLog'), input = $('aiaIn'), go = $('aiaGo');

  function scrollEnd() { log.scrollTop = log.scrollHeight; }
  function bubble(m) {
    var w = h('div', 'aia-m' + (m.r === 'u' ? ' is-me' : ''));
    var p = h('p'); p.innerHTML = fmt(m.t); w.appendChild(p);
    if (m.a && m.a.length) {
      var box = h('div', 'aia-acts');
      m.a.forEach(function (a) {
        var l = h('a', 'aia-act', a.l); l.href = a.h; if (a.reload) l.setAttribute('data-reload', '');
        box.appendChild(l);
      });
      w.appendChild(box);
    }
    w.appendChild(h('small', '', clock(m.ts)));
    return w;
  }
  function push(m) {
    msgs.push(m); msgs = msgs.slice(-MAX);
    put(KEY, msgs.map(function (x) { return { r: x.r, t: x.t, a: x.a, ts: x.ts }; }));
    log.appendChild(bubble(m)); scrollEnd();
  }
  function drawAll() {
    log.textContent = '';
    if (!msgs.length) { var w = help(); w.r = 'b'; w.ts = Date.now(); log.appendChild(bubble(w)); }
    else msgs.forEach(function (m) { log.appendChild(bubble(m)); });
    scrollEnd();
  }
  function typing() {
    var w = h('div', 'aia-m aia-typing'), p = h('p'); p.appendChild(h('i')); p.appendChild(h('i')); p.appendChild(h('i'));
    w.appendChild(p); log.appendChild(w); scrollEnd(); return w;
  }

  var BY_PAGE = {
    'budget.html': ['Next payment', 'Remaining balance', 'Change orders'],
    'order.html': ['Change orders', 'Next payment'],
    'schedule.html': ['Upcoming deadlines', 'Weather tomorrow', 'Add meeting tomorrow 2pm'],
    'rfi.html': ['Open RFIs', 'What needs my attention?'],
    'report.html': ['Open issues', 'What needs my attention?'],
    'punchlist.html': ['Open punch items', 'Hand over status'],
    'project_report.html': ['Hand over status', 'Project status'],
    'hand_over.html': ['Hand over status', 'Open punch items']
  };
  function chips() {
    var base = ['What needs my attention?', 'Project status', 'Today\'s schedule', 'Next payment', 'Weather today'];
    var list = (BY_PAGE[file()] || []).concat(base).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6);
    var box = $('aiaChips'); box.textContent = '';
    list.forEach(function (t) { var b = h('button', 'aia-chip', t); b.type = 'button'; box.appendChild(b); });
  }

  function ask(q) {
    q = (q || '').trim();
    if (!q || busy) return;
    busy = true; input.value = ''; go.disabled = true;
    push({ r: 'u', t: q, ts: Date.now() });
    var tp = typing(), t0 = Date.now();
    answer(q).catch(function () { return { t: 'Something went wrong while reading the project data. Please try again.' }; }).then(function (res) {
      setTimeout(function () {
        if (tp.parentNode) tp.parentNode.removeChild(tp);
        push({ r: 'b', t: res.t, a: res.a, ts: Date.now() });
        busy = false;
        if (res.go) setTimeout(function () { navigate(res.go); }, 500);
      }, Math.max(0, 450 - (Date.now() - t0)));
    });
  }
  function navigate(href) {
    close();
    setTimeout(function () {
      var a = document.createElement('a'); a.href = href; a.style.display = 'none';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }, RM ? 0 : 260);
  }

  // Keyboard on phones: follow the visible area so the input never hides behind the keyboard (the page behind is untouched)
  function fit() {
    var v = window.visualViewport;
    if (v && window.innerWidth < 768) { root.style.setProperty('--aia-vh', v.height + 'px'); root.style.setProperty('--aia-top', v.offsetTop + 'px'); }
    else { root.style.removeProperty('--aia-vh'); root.style.removeProperty('--aia-top'); }
  }

  function open(from) {
    if (isOpen) return;
    isOpen = true; trigger = from || null;
    $('aiaCtx').textContent = 'You are on ' + pageName();
    drawAll(); chips(); fit();
    if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
    root.classList.add('is-open');
    if (touch) panel.focus({ preventScroll: true }); else input.focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; root.classList.remove('is-open');
    if (window.visualViewport) { visualViewport.removeEventListener('resize', fit); visualViewport.removeEventListener('scroll', fit); }
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    if (trigger && trigger.focus && document.contains(trigger)) trigger.focus({ preventScroll: true });
    setTimeout(function () { if (!isOpen) fit(); }, 400);
  }
  function toggle(from) { if (isOpen) close(); else open(from); }

  // ---------- Events ----------
  $('aiaX').addEventListener('click', close);
  root.querySelector('.aia-back').addEventListener('click', close);
  $('aiaClear').addEventListener('click', function () { if (busy) return; msgs = []; put(KEY, []); drawAll(); });
  $('aiaForm').addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
  input.addEventListener('input', function () { go.disabled = !input.value.trim() || busy; });
  $('aiaChips').addEventListener('click', function (e) { var b = e.target.closest('.aia-chip'); if (b) ask(b.textContent); });
  root.addEventListener('click', function (e) {
    var a = e.target.closest('.aia-act'); if (!a) return;
    if (a.hasAttribute('data-reload')) { e.preventDefault(); close(); setTimeout(function () { location.reload(); }, 300); return; }
    close();
  });
  // Keep the page behind still: ignore wheel and touch on the dim area and the header
  ['wheel', 'touchmove'].forEach(function (t) {
    root.addEventListener(t, function (e) { if (!e.target.closest('.aia__log, .aia__chips')) e.preventDefault(); }, { passive: false });
  });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = [].filter.call(panel.querySelectorAll('button, a[href], input'), function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.addEventListener('resize', function () { if (isOpen) fit(); });

  // The floating "AI" button (on every page) opens the overlay instead of a new page.
  // Capture phase: runs before nav.js's page-change code.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="ai.html"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (window.CPMS_NAV && CPMS_NAV.closeMenu) CPMS_NAV.closeMenu();
    toggle(a);
  }, true);

  window.CPMS_AI = { open: open, close: close, toggle: toggle, ask: ask, _t: { parseWhen: parseWhen, cleanTitle: cleanTitle } };

  // Opened straight on ai.html: show the assistant right away
  if (/(^|\/)ai\.html$/.test(location.pathname)) setTimeout(function () { open(null); }, 250);
})();
