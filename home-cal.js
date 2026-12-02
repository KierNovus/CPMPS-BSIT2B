// Home page: short summary inside the Calendar card. Uses the shared data in calendar-data.js.
(function () {
  var C = window.CPMS_CAL;
  if (!C) return;
  var now = new Date(), TODAY = C.iso(now), list = C.events(now);

  function $(id) { return document.getElementById(id); }

  function renderToday() {
    var items = C.dayEvents(list, TODAY).filter(function (e) { return !e.quiet; });
    $('csLabel').textContent = items.length
      ? 'Today · ' + items.length + (items.length === 1 ? ' item' : ' items')
      : 'Today · nothing scheduled';
    $('csList').innerHTML = items.length
      ? items.slice(0, 3).map(function (e) {
          return '<li style="--c:' + C.TYPES[e.type][1] + '"><span class="t">' + e.time + '</span><span>' + e.title + '</span></li>';
        }).join('') + (items.length > 3 ? '<li class="none">+ ' + (items.length - 3) + ' more</li>' : '')
      : '<li class="none">Daily activity report due at 5:00 pm.</li>';
  }

  function renderNext() {
    var next = list.filter(function (e) { return e.type === 'deadline' && e.d >= TODAY; })[0];
    if (!next) { $('csNext').textContent = ''; return; }
    var n = Math.round((C.parse(next.d) - C.parse(TODAY)) / 864e5);
    var when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days';
    $('csNext').innerHTML = 'Next deadline: <b>' + next.title + '</b> · <span class="' + (n <= 1 ? 'soon' : '') + '">' + when + '</span>';
  }

  function renderWx(W, failed) {
    var box = $('csWx'), w = C.wxDay(W, TODAY);
    if (!W || !w) {
      box.innerHTML = C.svg('cloud') + '<span>' + (failed ? 'Weather unavailable right now.' : 'Loading weather…') + '</span>';
      return;
    }
    var head = w.label + ', ' + Math.round(w.max) + '° / ' + Math.round(w.min) + '°', icon = w.icon;
    if (W.current) { var c = C.wcode(W.current.weather_code); head = 'Now ' + Math.round(W.current.temperature_2m) + '°C, ' + c[0]; icon = c[1]; }
    box.innerHTML = C.svg(icon) + '<span><b>' + head + '</b>' + Math.round(w.pop) + '% rain · ' + C.advice(w.code, w.pop, w.wind) + '</span>';
  }

  renderToday(); renderNext(); renderWx(null, false);
  var last = null;
  C.loadWeather(function (data, failed) { if (data) last = data; renderWx(last, failed && !last); });
})();
