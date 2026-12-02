// Shared by user.html (Home Budget box) and budget.html (Contract and payment details).
// Edit the demo amounts, names and dates here and both pages update.
// Dates are relative to today so the demo always looks current (same idea as calendar-data.js).
(function () {
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var PESO = '\u20B1', MINUS = '\u2212';

  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function daysBetween(a, b) { return Math.round((midnight(b) - midnight(a)) / 864e5); }
  function peso(n) { return PESO + Math.round(Math.abs(n)).toLocaleString('en-US'); }
  function signed(n) { return (n < 0 ? MINUS : '+') + peso(n); }
  function date(d) { return MN[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); }
  function when(n) { return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days'; }
  function sum(list, key) { return list.reduce(function (s, x) { return s + x[key]; }, 0); }

  function build(now) {
    var t = midnight(now);

    // ---- Contract ----
    var original = 48000000;
    var changes = [ // approved change orders (they change the contract amount)
      { no: 1, title: 'Added loading bay canopy',    amount: 250000, d: addDays(t, -130) },
      { no: 2, title: 'Opening for mezzanine stair', amount: 350000, d: addDays(t, -70) }
    ];
    var pending = [ // waiting for client approval, not yet part of the contract amount
      { no: 3, title: 'Additional drainage at Level 1', amount: 275000, due: addDays(t, 3) }
    ];
    var approved = sum(changes, 'amount');
    var revised = original + approved;

    // ---- Payment schedule: [name, % of revised contract, status, due/paid date (days from today)] ----
    var plan = [
      ['Down payment',               15, 'paid',     -140],
      ['Foundation',                 20, 'paid',      -95],
      ['Structural, Levels 1 to 2',  25, 'pending',     8],
      ['Roofing',                    15, 'upcoming',   66],
      ['Finishes and fixtures',      15, 'upcoming',  150],
      ['Final payment at handover',  10, 'upcoming',  215]
    ];
    var milestones = plan.map(function (p) {
      var due = addDays(t, p[3]);
      return { title: p[0], pct: p[1], status: p[2], due: due, days: daysBetween(t, due), amount: Math.round(revised * p[1] / 100) };
    });
    var paidList = milestones.filter(function (m) { return m.status === 'paid'; });
    var paid = sum(paidList, 'amount');
    var next = milestones.filter(function (m) { return m.status !== 'paid'; })[0] || null;

    var history = paidList.map(function (m) {
      return { d: m.due, title: m.title, amount: m.amount, route: 'Client to General contractor' };
    }).sort(function (a, b) { return b.d - a.d; });

    var start = addDays(t, -150), end = addDays(t, 210);

    return {
      contractNo: 'CPMS-2026-014',
      project: 'Commercial building',
      location: 'Balamban, Cebu',
      start: start, end: end,
      duration: daysBetween(start, end),
      daysLeft: daysBetween(t, end),
      // Main contract is between two sides only. Subcontractors and consultants have their own separate contracts.
      parties: [
        ['Client (owner)', 'Mr. Reyes'],
        ['General contractor', 'Engr. Dela Cruz']
      ],
      original: original, changes: changes, pending: pending, approved: approved, revised: revised,
      milestones: milestones, history: history,
      paid: paid, remaining: revised - paid, pctPaid: Math.round(paid / revised * 100),
      next: next
    };
  }

  window.CPMS_BUD = { build: build, peso: peso, signed: signed, date: date, when: when };
})();
