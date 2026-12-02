// Shared by user.html (Home calendar box) and schedule.html (Calendar page).
// Edit the demo events and the project site here, and both pages update.
(function () {
  // Change this to your real project site.
  var SITE = { name: 'Balamban, Cebu', lat: 10.4667, lon: 123.7167 };
  var FORECAST_DAYS = 3; // days after today

  var MN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var DN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var TYPES = {
    meeting:    ['Meetings',    '#0088ff'],
    inspection: ['Inspections', '#1f7a8c'],
    deadline:   ['Deadlines',   '#d64545'],
    delivery:   ['Deliveries',  '#c9820a'],
    milestone:  ['Milestones',  '#2e8b57']
  };
  var P = {
    sun:  '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    part: '<circle cx="8" cy="8" r="3"/><path d="M8 2v1M2 8h1M3.8 3.8l.7.7M12.2 3.8l-.7.7"/><path d="M8 21a3.5 3.5 0 0 1-.4-7A5 5 0 0 1 17 15a3.3 3.3 0 0 1 0 6Z"/>',
    cloud:'<path d="M7 19a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 9.5 4.8 4.8 0 0 1 17 19Z"/>',
    rain: '<path d="M7 14a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 4.5 4.8 4.8 0 0 1 17 14Z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
    bolt: '<path d="M7 13a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 3.5 4.8 4.8 0 0 1 17 13Z"/><path d="m12 13-2 4h3l-2 4"/>'
  };

  var UKEY = 'cpms-cal-v1', ME = 'cpms-me';
  // Same people as the approval chain (flow.js), so the same names appear everywhere
  var PEOPLE = [
    { id: 'sub',    name: 'Santos Plumbing', role: 'Subcontractor' },
    { id: 'gc',     name: 'Engr. Dela Cruz', role: 'General contractor' },
    { id: 'client', name: 'Mr. Reyes',       role: 'Client' },
    { id: 'cons',   name: 'Engr. Lim',       role: 'Consultant (Structural)' },
    { id: 'safety', name: 'Safety officer',  role: 'Safety' }
  ];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function who(id) { for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].id === id) return PEOPLE[i]; return null; }
  function me() { var v = null; try { v = localStorage.getItem(ME); } catch (e) {} return who(v) ? v : 'gc'; }
  function to24(t) { var m = /(\d+):(\d+)\s*(am|pm)/i.exec(t || ''); if (!m) return '00:00'; var h = +m[1] % 12 + (m[3].toLowerCase() === 'pm' ? 12 : 0); return (h < 10 ? '0' : '') + h + ':' + m[2]; }
  function fmt12(t) { var p = (t || '09:00').split(':'), h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h < 12 ? ' am' : ' pm'); }
  function userEvents() { try { var a = JSON.parse(localStorage.getItem(UKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function putUser(a) { try { localStorage.setItem(UKEY, JSON.stringify(a)); } catch (e) {} }
  function saveEvent(o) {
    var a = userEvents(), i = -1;
    if (o.id) a.forEach(function (x, k) { if (x.id === o.id) i = k; });
    if (i > -1) a[i] = o; else { o.id = 'u' + Date.now().toString(36); a.push(o); }
    putUser(a); return o;
  }
  function removeEvent(id) { putUser(userEvents().filter(function (x) { return x.id !== id; })); }

  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function svg(k) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[k] + '</svg>';
  }

  // ---------- Demo schedule (dates are relative to today, so it always looks current) ----------
  function events(now) {
    var list = [];
    function add(o, title, type, time, note) { list.push({ d: iso(addDays(now, o)), title: title, type: type, time: time, t24: to24(time), note: note || '' }); }
    add(-2, 'Concrete pour: Level 2 slab', 'milestone', '7:00 am', 'Curing starts, no loads for 7 days');
    add(0,  'Toolbox talk and safety briefing', 'meeting', '7:30 am', 'All crews, site office');
    add(0,  'RFI #014 response due: beam detail', 'deadline', '5:00 pm', 'Waiting on consultant');
    add(1,  'Rebar delivery: Level 3', 'delivery', '8:00 am', 'Check tags against the delivery receipt');
    add(1,  'Electrical rough-in inspection', 'inspection', '10:00 am', 'Subcontractor and consultant present');
    add(2,  'Weekly progress meeting with client', 'meeting', '2:00 pm', 'Review progress report and budget');
    add(3,  'Change Order #006 approval deadline', 'deadline', '5:00 pm', 'Client sign-off needed');
    add(5,  'Plumbing subcontractor coordination', 'meeting', '9:00 am', 'Pipe routing and sleeves');
    add(6,  'Structural inspection: Level 2 columns', 'inspection', '10:30 am', 'Consultant site visit');
    add(8,  'Progress payment submission', 'deadline', '4:00 pm', 'Attach accomplishment report');
    add(10, 'Masonry wall works start', 'milestone', '7:00 am', 'Level 1 to 2');
    add(12, 'Window frames delivery', 'delivery', '9:00 am', 'Storage area B');
    add(14, 'RFI #017 response due: stair railing', 'deadline', '5:00 pm');
    add(16, 'Client site walk-through', 'meeting', '3:00 pm', 'Bring punch list');
    add(21, 'Roofing works milestone', 'milestone', '8:00 am');
    add(28, 'Pre-handover inspection', 'inspection', '9:00 am', 'Client, consultant and general contractor');
    // events the users composed (saved in this browser). Text is escaped here because other pages insert it as HTML.
    userEvents().forEach(function (u) {
      list.push({ id: u.id, mine: true, d: u.d, type: u.type, t24: u.t24, time: fmt12(u.t24), title: esc(u.title), note: esc(u.note),
                  who: u.who || [], by: u.by });
    });
    list.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.t24 < b.t24 ? -1 : a.t24 > b.t24 ? 1 : 0; });
    return list;
  }
  // Everything on one date, including the weekday daily report (flagged quiet: not drawn as a label in the grid)
  function dayEvents(list, s) {
    var out = list.filter(function (e) { return e.d === s; });
    var dow = parse(s).getDay();
    if (dow > 0 && dow < 6) out.push({ d: s, title: 'Daily activity report due', type: 'deadline', time: '5:00 pm', note: 'Submit in Project reports', quiet: true });
    return out;
  }

  // ---------- Weather ----------
  function wcode(c) {
    if (c === 0) return ['Clear sky', 'sun'];
    if (c <= 2) return ['Partly cloudy', 'part'];
    if (c === 3) return ['Overcast', 'cloud'];
    if (c <= 48) return ['Foggy', 'cloud'];
    if (c <= 57) return ['Drizzle', 'rain'];
    if (c <= 67) return ['Rain', 'rain'];
    if (c <= 77) return ['Snow', 'cloud'];
    if (c <= 82) return ['Rain showers', 'rain'];
    return ['Thunderstorm', 'bolt'];
  }
  function advice(code, pop, wind) {
    if (code >= 95) return 'Thunderstorm risk. Keep crews off elevated work and hold crane lifts.';
    if (pop >= 70) return 'Heavy rain likely. Consider rescheduling concrete pours and exterior finishing.';
    if (pop >= 40) return 'Rain possible. Cover materials and check the sky before pouring concrete.';
    if (wind >= 30) return 'Windy. Take extra care with lifting and scaffold work.';
    return 'Good conditions for outdoor work.';
  }
  // Daily forecast for one date, only for today and the next 3 days
  function wxDay(W, s) {
    if (!W) return null;
    var n = Math.round((parse(s) - parse(iso(new Date()))) / 864e5);
    if (n < 0 || n > FORECAST_DAYS) return null;
    var D = W.daily, i = D.time.indexOf(s);
    if (i < 0) return null;
    var c = wcode(D.weather_code[i]);
    return { label: c[0], icon: c[1], code: D.weather_code[i], max: D.temperature_2m_max[i], min: D.temperature_2m_min[i],
             pop: D.precipitation_probability_max[i] || 0, wind: D.wind_speed_10m_max[i] };
  }
  // cb(data, failed): called with saved data right away (if any), then again with fresh data or failed = true
  function loadWeather(cb) {
    var today = iso(new Date());
    try {
      var c = JSON.parse(localStorage.getItem('cpms-wx') || 'null');
      if (c && c.site === SITE.name && c.daily && c.daily.time.indexOf(today) > -1) cb(c, false);
    } catch (e) {}
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + SITE.lat + '&longitude=' + SITE.lon +
      '&current=temperature_2m,weather_code,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max' +
      '&timezone=auto&forecast_days=' + (FORECAST_DAYS + 1);
    fetch(url).then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function (j) {
        j.at = Date.now(); j.site = SITE.name;
        try { localStorage.setItem('cpms-wx', JSON.stringify(j)); } catch (e) {}
        cb(j, false);
      })
      .catch(function () { cb(null, true); });
  }

  window.CPMS_CAL = {
    SITE: SITE, FORECAST_DAYS: FORECAST_DAYS, MN: MN, DN: DN, TYPES: TYPES,
    pad: pad, iso: iso, parse: parse, addDays: addDays, svg: svg,
    events: events, dayEvents: dayEvents,
    PEOPLE: PEOPLE, who: who, me: me, esc: esc, fmt12: fmt12, to24: to24,
    userEvents: userEvents, saveEvent: saveEvent, removeEvent: removeEvent,
    wcode: wcode, advice: advice, wxDay: wxDay, loadWeather: loadWeather
  };
})();
