/* Jdud.Media plan builder. Prices and wording live in prices.js; you shouldn't need to edit this file. */
(function () {
  "use strict";

  var P = window.JDUD_PRICES;
  var mount = document.getElementById("jdud-pricing");
  if (!P || !mount) return;

  var C = P.coverage;
  var MAX_GAMES = 40;
  var MAX_MILES = 150;

  var money = function (n) {
    var r = Math.round(n * 100) / 100;
    return "$" + r.toLocaleString("en-US", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 });
  };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var plural = function (k, u) { return k + " " + u + (k === 1 ? "" : "s"); };
  var sum = function (arr) { return arr.reduce(function (s, l) { return s + l.amount; }, 0); };
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  var validEmail = function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim()); };

  var ROLES = [
    { id: "parent", label: "Parent or guardian", sub: "I want photos or video of my athlete" },
    { id: "coach", label: "Coach", sub: "I'm booking for my team" },
    { id: "booster", label: "Booster club or team parent", sub: "I'm handling media for the team" },
    { id: "school", label: "Athletic director or school staff", sub: "Booking for a program or event" },
    { id: "organizer", label: "League or event organizer", sub: "Tournaments, showcases, pro-ams" },
    { id: "athlete", label: "Athlete", sub: "I'm looking for content of myself" }
  ];

  var STEPS = ["Who you are", "Who it's for", "Coverage", "Games", "Location & extras", "Your details"];

  var state = {
    step: 0,
    role: null,
    subject: null,       // team | athlete
    sport: "basketball",
    sportOther: "",
    coverage: null,      // photos | combo | recap | cinematic | mediaday | workout | focused
    games: 1,
    athletes: C.focused.minAthletes,
    mix: false,
    mixCinematic: 1,
    miles: 25,
    trip: { flight: false, hotelNights: 0, mealDays: 0 },
    addOns: {},          // id -> qty
    name: "", phone: "", email: "", team: "", venue: "", player: "",
    dateValue: "", dates: "", notes: ""
  };

  /* ---------- pricing ---------- */

  var BREAKS = P.ladder.breaks;
  function tierIndex(n) { var i = 0; BREAKS.forEach(function (b, k) { if (n >= b) i = k; }); return i; }
  function isTiered(cov) { return !!(cov && C[cov] && C[cov].rates); }
  function halfOf(n) { return Math.max(1, Math.floor(n / 2)); }
  function athletesCount() { return Math.max(C.focused.minAthletes, Math.round(state.athletes) || C.focused.minAthletes); }
  function isTeam() { return state.subject === "team"; }
  function coverageOptions() {
    return isTeam()
      ? ["photos", "combo", "recap", "cinematic", "mediaday"]
      : ["photos", "combo", "recap", "cinematic", "mediaday", "workout", "focused"];
  }
  function mediaDayPrice() { return isTeam() ? C.mediaday.team : C.mediaday.individual; }
  function rateFor(cov, n) {
    if (isTiered(cov)) return C[cov].rates[tierIndex(n)];
    if (cov === "workout") return C.workout.rate;
    if (cov === "mediaday") return mediaDayPrice();
    if (cov === "focused") return C.focused.perAthlete * athletesCount();
    return 0;
  }
  function unitFor(cov) { return cov === "workout" ? "session" : cov === "mediaday" ? "event" : "game"; }
  function mixAllowed() { return state.coverage === P.bigGameMix.coverage && state.games >= P.bigGameMix.minGames; }
  function mixCount(n) { return clamp(state.mixCinematic, 1, Math.max(1, n - 1)); }
  function travelPerTrip() {
    var extra = Math.max(0, (Number(state.miles) || 0) - P.travel.freeMiles);
    return Math.round(extra * 2 * P.travel.perMile);
  }

  function calc() {
    var n = Math.max(1, Math.round(state.games) || 1);
    var cov = state.coverage;
    var mixOn = mixAllowed() && state.mix;
    var c = mixOn ? mixCount(n) : 0;
    var lines = [];
    var bonus = null;
    var hypeFree = false;

    if (mixOn) {
      var rr = rateFor("recap", n);
      lines.push({ label: "Short recaps", detail: plural(n, "game") + " × " + money(rr), amount: n * rr });
      lines.push({ label: "Big Game Mix upgrades", detail: plural(c, "game") + " × " + money(P.bigGameMix.upcharge), amount: c * P.bigGameMix.upcharge });
    } else if (cov) {
      var r = rateFor(cov, n);
      var detail = plural(n, unitFor(cov)) + " × " + money(r);
      if (cov === "focused") detail += " (" + plural(athletesCount(), "athlete") + ")";
      lines.push({ label: C[cov].label, detail: detail, amount: n * r });
    }

    // Savings vs booking each game on its own (tiered products only).
    var savings = (isTiered(cov) && !mixOn) ? n * C[cov].rates[0] - n * rateFor(cov, n) : 0;

    var tpt = travelPerTrip();
    if (tpt > 0) {
      lines.push({ label: "Travel", detail: plural(n, "trip") + " × " + money(tpt) + " (" + (state.miles - P.travel.freeMiles) + " mi past " + P.travel.freeMiles + ", both ways)", amount: n * tpt });
    }

    var o = P.outOfTown;
    if (state.trip.flight) lines.push({ label: o.flight.label, detail: "", amount: o.flight.price });
    if (state.trip.hotelNights > 0) lines.push({ label: o.hotel.label, detail: plural(state.trip.hotelNights, "night") + " × " + money(o.hotel.price), amount: state.trip.hotelNights * o.hotel.price });
    if (state.trip.mealDays > 0) lines.push({ label: o.meals.label, detail: plural(state.trip.mealDays, "day") + " × " + money(o.meals.price), amount: state.trip.mealDays * o.meals.price });

    if (cov === "cinematic" && !mixOn && n >= P.bonuses.cinematicSeason.minGames) {
      bonus = P.bonuses.cinematicSeason; hypeFree = true;
    } else if ((cov === "combo" || cov === "recap") && !mixOn && n >= P.bonuses.recapSeason.minGames) {
      bonus = P.bonuses.recapSeason;
    }

    P.addOns.forEach(function (a) {
      var q = state.addOns[a.id] || 0;
      if (!q) return;
      if (a.id === "hypeVideo" && hypeFree) return;
      lines.push({ label: a.label, detail: q > 1 || a.unit !== "once" ? q + " × " + money(a.price) : "", amount: q * a.price });
    });

    var subtotal = sum(lines);
    var total = subtotal;

    // Nudge toward the next ladder break (per-game products only).
    var nudge = null;
    if (isTiered(cov) && !mixOn) {
      var next = BREAKS.filter(function (b) { return b > n; })[0];
      if (next && next - n <= 3) {
        var nr = C[cov].rates[tierIndex(next)];
        nudge = { games: next, rate: nr, extra: next * nr - n * rateFor(cov, n), add: next - n };
      }
    }

    return {
      n: n, c: c, mixOn: mixOn, lines: lines, subtotal: subtotal, total: total,
      deposit: Math.round(total * P.depositRate * 100) / 100, savings: savings, bonus: bonus, nudge: nudge
    };
  }

  /* ---------- helpers ---------- */

  function firstName() { return (state.name || "").trim().split(/\s+/)[0] || ""; }
  function lastName() { var p = (state.name || "").trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : p[0] || ""; }
  function greeting() {
    if (!state.name.trim()) return "Here's your plan";
    if (state.role === "coach") return "Coach " + lastName() + ", here's your plan";
    return firstName() + ", here's your plan";
  }
  function roleLabel() { var x = ROLES.filter(function (r) { return r.id === state.role; })[0]; return x ? x.label : ""; }
  function sportLabel() {
    if (state.sport === "other") return state.sportOther.trim().toLowerCase();
    var s = P.sports.filter(function (x) { return x.id === state.sport; })[0];
    return s ? s.label.toLowerCase() : "";
  }
  function whoFor() {
    if (state.subject === "athlete") return state.player.trim() || (state.role === "athlete" ? "you" : "your athlete");
    var team = state.team.trim(), sport = sportLabel();
    if (team) return team + (sport ? " " + sport : "");
    return sport ? "your " + sport + " team" : "your team";
  }
  function extraWhat() { return P.extraGameWhat[state.coverage] || "photos"; }
  function summary(r) {
    var cov = state.coverage, n = r.n, what;
    var g = n === 1 ? "one game" : n + " games";
    if (r.mixOn) {
      what = "short recaps for " + g + ", with " + r.c + " big game" + (r.c > 1 ? "s" : "") + " upgraded to cinematic";
    } else {
      what = {
        photos: "full photo coverage at " + g,
        combo: "photos plus a short recap at " + g,
        recap: n === 1 ? "a short recap of one game" : "a short recap of each of " + g,
        cinematic: n === 1 ? "a cinematic film of one game" : "a cinematic film of each of " + g,
        mediaday: (isTeam() ? "a team" : "an individual") + " media day" + (n > 1 ? " (" + n + " days)" : ""),
        workout: n === 1 ? "photos from one workout session" : "photos from " + n + " workout sessions",
        focused: "focused photo coverage of " + plural(athletesCount(), "athlete") + " at " + g
      }[cov] || "";
    }
    return "Here's what I'd do for " + whoFor() + ": " + what + ".";
  }
  function canNext() {
    switch (state.step) {
      case 0: return !!state.role;
      case 1: return !!state.subject && (state.sport !== "other" || !!state.sportOther.trim());
      case 2: return !!state.coverage;
      case 3: return state.games >= 1 && (state.coverage !== "focused" || athletesCount() >= C.focused.minAthletes);
      case 4: return true;
      case 5: return !!state.name.trim() && !!state.phone.trim() && validEmail(state.email);
    }
    return true;
  }

  /* ---------- rendering ---------- */

  function choice(group, id, label, sub, selected) {
    return '<button type="button" class="jdp-choice' + (selected ? " is-on" : "") + '" data-group="' + group + '" data-val="' + id + '" aria-pressed="' + selected + '">' +
      '<span class="jdp-choice-t">' + esc(label) + "</span>" + (sub ? '<span class="jdp-choice-s">' + esc(sub) + "</span>" : "") + "</button>";
  }
  function field(id, label, type, req) {
    return '<label class="jdp-field"><span>' + esc(label) + (req ? " *" : "") + '</span><input type="' + type + '" data-field="' + id + '" value="' + esc(state[id]) + '"' + (req ? " required" : "") + "></label>";
  }
  function travelText() {
    var t = travelPerTrip();
    return t > 0 ? "Travel adds " + money(t) + " per trip (" + money(P.travel.perMile) + " per mile past " + P.travel.freeMiles + " miles, both ways)." : "No travel fee within " + P.travel.freeMiles + " miles of " + P.business.homeBase + ".";
  }
  function cardPrice(k) {
    var n = Math.max(1, Math.round(state.games) || 1);
    if (k === "workout") return money(C.workout.rate) + " / session";
    if (k === "mediaday") return money(mediaDayPrice()) + " / event";
    if (state.coverage === k) return money(rateFor(k, n)) + " / " + unitFor(k) + " at " + plural(n, unitFor(k));
    return "from " + money(rateFor(k, 1)) + " / " + unitFor(k);
  }
  function cardNote(k) {
    if (k === "mediaday") return "Or " + money(C.mediaday.perPlayer.price) + " per player, " + money(C.mediaday.perPlayer.minimum) + " minimum. " + C.mediaday.perPlayer.note;
    if (k === "focused") return money(C.focused.perAthlete) + " per athlete per game, " + C.focused.minAthletes + " athlete minimum.";
    return "";
  }
  function stepperHtml(cov) {
    var u = unitFor(cov), n = state.games;
    return '<div class="jdp-stepper"><button type="button" class="jdp-sbtn" data-act="dec" aria-label="Fewer">−</button>' +
      '<input type="number" min="1" max="' + MAX_GAMES + '" inputmode="numeric" class="jdp-num" data-field="games" value="' + n + '" aria-label="Number of ' + u + 's">' +
      '<button type="button" class="jdp-sbtn" data-act="inc" aria-label="More">+</button>' +
      '<span class="jdp-rate">' + money(rateFor(cov, n)) + " per " + u + "</span></div>";
  }
  function tiersHtml(cov) {
    var idx = tierIndex(state.games);
    return '<div class="jdp-tiers">' + P.ladder.labels.map(function (label, i) {
      var on = i === idx;
      return '<button type="button" class="jdp-tier' + (on ? " is-on" : "") + '" data-act="tier" data-games="' + BREAKS[i] + '" aria-pressed="' + on + '"><span>' + esc(label) + "</span><strong>" + money(C[cov].rates[i]) + "</strong></button>";
    }).join("") + "</div>";
  }
  function mixHtml(r) {
    var h = '<div class="jdp-mix"><p class="jdp-help">Big Game Mix: cinematic films for rivalry games, Senior Night and playoffs, short recaps for the rest. Each cinematic game is +' + money(P.bigGameMix.upcharge) + ".</p>";
    var ok = state.games >= P.bigGameMix.minGames;
    h += '<label class="jdp-check"><input type="checkbox" data-field="mix"' + (state.mix && ok ? " checked" : "") + (ok ? "" : " disabled") + "> Turn on Big Game Mix</label>";
    if (!ok) h += '<p class="jdp-help">Available on plans with 2 or more games.</p>';
    if (state.mix && ok) {
      h += '<label class="jdp-inline">Cinematic games <input type="number" class="jdp-num jdp-num-s" min="1" max="' + (state.games - 1) + '" data-field="mixCinematic" value="' + mixCount(state.games) + '"></label>';
    }
    return h + "</div>";
  }

  function stepHtml(r) {
    var s = state.step, h = "";
    if (s === 0) {
      h += '<h3 class="jdp-q">Who\'s reaching out?</h3><p class="jdp-help">Tell me a little about what you need and I\'ll build a plan around it. Takes about a minute.</p>';
      h += '<div class="jdp-grid">' + ROLES.map(function (x) { return choice("role", x.id, x.label, x.sub, state.role === x.id); }).join("") + "</div>";
    }
    if (s === 1) {
      h += '<h3 class="jdp-q">Who are we covering?</h3>';
      h += '<div class="jdp-grid jdp-grid-2">' +
        choice("subject", "team", "A whole team", "One gallery for the roster", state.subject === "team") +
        choice("subject", "athlete", "One athlete", "Coverage focused on a single player", state.subject === "athlete") + "</div>";
      if (!state.subject) h += '<p class="jdp-prompt">Choose one to continue.</p>';
      h += '<h4 class="jdp-sub">Sport</h4><div class="jdp-chips">' + P.sports.map(function (sp) {
        return '<button type="button" class="jdp-chip' + (state.sport === sp.id ? " is-on" : "") + '" data-group="sport" data-val="' + sp.id + '"' + (sp.enabled ? "" : " disabled") + ">" + esc(sp.label) + (sp.enabled ? "" : ' <small>' + esc(sp.offNote || "") + "</small>") + "</button>";
      }).join("") + "</div>";
      if (state.sport === "other") {
        h += '<label class="jdp-field jdp-field-w"><span>Name the sport or event *</span><input type="text" data-field="sportOther" value="' + esc(state.sportOther) + '" placeholder="e.g. volleyball, lacrosse, soccer"></label>';
      }
    }
    if (s === 2) {
      h += '<h3 class="jdp-q">What would you like?</h3><p class="jdp-help">Most people start with photos. You can always add video later.</p><div class="jdp-cov">';
      coverageOptions().forEach(function (k) {
        var cv = C[k], on = state.coverage === k, note = cardNote(k);
        h += '<button type="button" class="jdp-card' + (on ? " is-on" : "") + '" data-group="coverage" data-val="' + k + '" aria-pressed="' + on + '">' +
          (k === "photos" ? '<span class="jdp-tag">Start here</span>' : "") +
          '<span class="jdp-card-t">' + esc(cv.label) + '</span><span class="jdp-card-p">' + esc(cardPrice(k)) + "</span>" +
          (note ? '<span class="jdp-card-s">' + esc(note) + "</span>" : "") +
          '<span class="jdp-card-b">' + esc(cv.blurb) + "</span></button>";
      });
      h += "</div>";
    }
    if (s === 3) {
      var cov = state.coverage, u = unitFor(cov);
      h += '<h3 class="jdp-q">How many ' + (u === "session" ? "sessions" : u === "event" ? "events" : "games") + "?</h3>";
      h += '<p class="jdp-help">' + (isTiered(cov) ? "The more games you book, the lower the price per game." : cov === "focused" ? "Each athlete is priced per game. Athletes and games both set the total." : "Each " + u + " is priced the same.") + "</p>";
      if (cov === "focused") {
        h += '<div class="jdp-stepper jdp-athletes"><label class="jdp-field"><span>Athletes (minimum ' + C.focused.minAthletes + ')</span><input type="number" min="' + C.focused.minAthletes + '" max="' + MAX_GAMES + '" inputmode="numeric" data-field="athletes" value="' + athletesCount() + '"></label></div>';
      }
      h += stepperHtml(cov);
      if (isTiered(cov)) h += tiersHtml(cov);
      if (cov === P.bigGameMix.coverage) h += mixHtml(r);
    }
    if (s === 4) {
      h += '<h3 class="jdp-q">Where are the games?</h3>';
      h += '<div class="jdp-miles"><label class="jdp-range"><span>About <strong data-out="miles">' + state.miles + "</strong> miles from " + esc(P.business.homeBase) + ' (one way)</span><input type="range" min="0" max="' + MAX_MILES + '" step="1" data-field="miles" value="' + state.miles + '"></label>' +
        '<label class="jdp-field jdp-miles-n"><span>Miles, one way</span><input type="number" min="0" max="' + MAX_MILES + '" inputmode="numeric" data-field="miles" value="' + state.miles + '"></label></div>';
      h += '<p class="jdp-help" data-out="travel">' + travelText() + "</p>";
      var o = P.outOfTown, tr = state.trip;
      h += '<h4 class="jdp-sub">Out-of-town trip</h4><p class="jdp-help">Only if we are traveling for the games. Billed at the rates shown.</p>';
      h += '<div class="jdp-trip"><label class="jdp-check"><input type="checkbox" data-field="tripFlight"' + (tr.flight ? " checked" : "") + "> " + esc(o.flight.label) + " (" + money(o.flight.price) + ")</label>" +
        '<label class="jdp-field"><span>Hotel nights (' + money(o.hotel.price) + " each)</span><input type=\"number\" min=\"0\" max=\"60\" inputmode=\"numeric\" data-field=\"hotelNights\" value=\"" + tr.hotelNights + "\"></label>" +
        '<label class="jdp-field"><span>Meal days (' + money(o.meals.price) + " each)</span><input type=\"number\" min=\"0\" max=\"60\" inputmode=\"numeric\" data-field=\"mealDays\" value=\"" + tr.mealDays + "\"></label></div>";
      h += '<h4 class="jdp-sub">Extras</h4><div class="jdp-addons">';
      P.addOns.forEach(function (a) {
        var q = state.addOns[a.id] || 0, once = a.unit === "once";
        var blurb = a.blurb.replace("{what}", extraWhat());
        h += '<div class="jdp-addon"><div><span class="jdp-addon-t">' + esc(a.label) + " <em>" + money(a.price) + (once ? "" : " / " + a.unit) + '</em></span><span class="jdp-addon-n">' + esc(blurb) + "</span></div>";
        if (once) h += '<label class="jdp-toggle"><input type="checkbox" data-addon="' + a.id + '"' + (q ? " checked" : "") + '><span class="sr">Add ' + esc(a.label) + "</span></label>";
        else h += '<div class="jdp-mini"><button type="button" data-addon-dec="' + a.id + '" aria-label="Remove one">−</button><span>' + q + '</span><button type="button" data-addon-inc="' + a.id + '" aria-label="Add one">+</button></div>';
        h += "</div>";
      });
      h += "</div>";
    }
    if (s === 5) {
      h += '<h3 class="jdp-q">Last thing: who should I send this to?</h3><div class="jdp-form">';
      h += field("name", "Your name", "text", true);
      h += field("phone", "Phone", "tel", true);
      h += field("email", "Email", "email", true);
      if (state.subject === "athlete") h += field("player", state.role === "athlete" ? "Your name as it should appear" : "Athlete's name", "text");
      h += field("team", "School or team", "text");
      h += field("venue", "Game venue or address", "text");
      h += field("dateValue", "Game date", "date");
      h += field("dates", "Other dates or opponents (if you know them)", "text");
      h += '<label class="jdp-field jdp-field-w"><span>Anything else I should know?</span><textarea data-field="notes" rows="3">' + esc(state.notes) + "</textarea></label>";
      h += "</div>";
      h += summaryHtml(r);
    }
    return h;
  }

  function summaryHtml(r) {
    var cov = state.coverage, h = '<div class="jdp-sum"><h4 class="jdp-sub">Your plan so far</h4>';
    h += '<p class="jdp-res-sum">' + esc(summary(r)) + "</p>";
    h += '<ul class="jdp-sum-list">';
    h += "<li><span>Who</span>" + esc(roleLabel()) + "</li>";
    h += "<li><span>For</span>" + esc(whoFor()) + "</li>";
    h += "<li><span>Coverage</span>" + esc(C[cov] ? C[cov].label : "") + "</li>";
    h += "<li><span>Travel</span>" + esc(state.miles + " miles one way. " + travelText()) + "</li>";
    var extras = P.addOns.filter(function (a) { return state.addOns[a.id]; }).map(function (a) { return a.label + (a.unit === "once" ? "" : " × " + state.addOns[a.id]); });
    var tr = state.trip;
    if (tr.flight) extras.unshift(P.outOfTown.flight.label);
    if (tr.hotelNights > 0) extras.unshift(plural(tr.hotelNights, "hotel night"));
    if (tr.mealDays > 0) extras.unshift(plural(tr.mealDays, "meal day"));
    h += "<li><span>Extras</span>" + esc(extras.length ? extras.join(", ") : "None") + "</li>";
    h += "</ul>";
    h += '<table class="jdp-table"><tbody>';
    r.lines.forEach(function (l) { h += "<tr><th scope=\"row\">" + esc(l.label) + (l.detail ? "<small>" + esc(l.detail) + "</small>" : "") + "</th><td>" + money(l.amount) + "</td></tr>"; });
    if (r.bonus) h += '<tr><th scope="row">' + esc(r.bonus.label) + "<small>Included free</small></th><td>$0</td></tr>";
    h += '<tr class="jdp-sep"><th scope="row">Subtotal</th><td>' + money(r.subtotal) + "</td></tr>";
    h += '<tr class="jdp-total"><th scope="row">Estimated total <small>before deposit</small></th><td>' + money(r.total) + "</td></tr>";
    h += "</tbody></table>";
    h += '<p class="jdp-covers"><strong>What your price covers:</strong> ' + esc(P.coversText) + "</p>";
    h += termsHtml();
    return h + "</div>";
  }

  function termsHtml() {
    var p = P.policies;
    return '<div class="jdp-terms"><h4 class="jdp-sub">Booking terms</h4><ul>' +
      "<li>" + esc(p.deposit) + "</li>" +
      "<li>" + esc(p.travel) + "</li>" +
      "<li>" + esc(p.confirm) + "</li>" +
      "<li>Revisions: " + esc(p.revisions) + "</li>" +
      "<li>Cancellation: " + esc(p.cancellation) + "</li>" +
      "</ul></div>";
  }

  function plainPlan(r) {
    var L = [];
    L.push("Plan request - " + P.business.name);
    L.push("");
    L.push(summary(r));
    L.push("");
    r.lines.forEach(function (l) { L.push("- " + l.label + (l.detail ? " (" + l.detail + ")" : "") + ": " + money(l.amount)); });
    if (r.bonus) L.push("- Included free: " + r.bonus.label + " (" + money(r.bonus.value) + " value)");
    L.push("Subtotal: " + money(r.subtotal));
    L.push("Estimated total: " + money(r.total));
    L.push("Deposit to hold dates (" + P.depositRate * 100 + "%): " + money(r.deposit));
    L.push("");
    L.push("What your price covers: " + P.coversText);
    L.push("");
    L.push("Role: " + roleLabel());
    L.push("Name: " + state.name);
    L.push("Phone: " + state.phone);
    L.push("Reply to: " + state.email);
    if (state.team) L.push("School/team: " + state.team);
    if (state.player) L.push("Athlete: " + state.player);
    if (state.venue) L.push("Venue/address: " + state.venue);
    if (state.dateValue) L.push("Game date: " + state.dateValue);
    if (state.dates) L.push("Dates/opponents: " + state.dates);
    if (state.notes) L.push("Notes: " + state.notes);
    return L.join("\n");
  }

  function resultHtml(r) {
    var cov = C[state.coverage];
    var h = '<div class="jdp-result">';
    h += '<h3 class="jdp-res-h">' + esc(greeting()) + ".</h3>";
    h += '<p class="jdp-res-sum">' + esc(summary(r)) + "</p>";
    h += '<div class="jdp-res-grid"><div class="jdp-res-inc"><h4 class="jdp-sub">What you get</h4><ul>';
    if (cov) h += "<li>" + esc(cov.blurb) + "</li>";
    P.addOns.forEach(function (a) { if (state.addOns[a.id]) h += "<li>" + esc(a.label) + "</li>"; });
    if (r.bonus) h += '<li class="jdp-bonus">Free with ' + r.bonus.minGames + "+ games: " + esc(r.bonus.label) + " (" + money(r.bonus.value) + " value)</li>";
    h += "</ul>";
    if (r.savings > 0) h += '<p class="jdp-save">You\'re saving ' + money(r.savings) + " compared to booking each game on its own.</p>";
    if (r.nudge) h += '<p class="jdp-nudge">Add ' + r.nudge.add + " more game" + (r.nudge.add > 1 ? "s" : "") + " and every game drops to " + money(r.nudge.rate) + ". That's only " + money(r.nudge.extra) + ' more. <button type="button" class="jdp-link" data-act="nudge" data-games="' + r.nudge.games + '">Make it ' + r.nudge.games + "</button></p>";
    h += '</div><div class="jdp-res-price"><table class="jdp-table"><tbody>';
    r.lines.forEach(function (l) { h += "<tr><th scope=\"row\">" + esc(l.label) + (l.detail ? "<small>" + esc(l.detail) + "</small>" : "") + "</th><td>" + money(l.amount) + "</td></tr>"; });
    if (r.bonus) h += '<tr><th scope="row">' + esc(r.bonus.label) + "<small>Included</small></th><td>$0</td></tr>";
    h += '<tr class="jdp-sep"><th scope="row">Subtotal</th><td>' + money(r.subtotal) + "</td></tr>";
    h += '<tr class="jdp-total"><th scope="row">Estimated total</th><td>' + money(r.total) + "</td></tr>";
    h += '<tr><th scope="row">Deposit to hold your dates</th><td>' + money(r.deposit) + "</td></tr>";
    h += "</tbody></table></div></div>";
    h += '<p class="jdp-covers"><strong>What your price covers:</strong> ' + esc(P.coversText) + "</p>";
    h += termsHtml();

    var subj = encodeURIComponent(P.business.name + " plan request" + (state.team ? " - " + state.team : ""));
    var body = encodeURIComponent(plainPlan(r));
    h += '<div class="jdp-actions">';
    h += '<a class="jdp-btn" href="mailto:' + P.business.email + "?subject=" + subj + "&body=" + body + '">Send this plan to ' + esc(P.business.owner) + "</a>";
    h += '<button type="button" class="jdp-btn jdp-btn-2" data-act="copy">Copy plan</button>';
    h += '<button type="button" class="jdp-btn jdp-btn-3" data-act="edit">Change something</button></div>';
    h += '<p class="jdp-live" role="status" aria-live="polite"></p>';
    h += '<p class="jdp-fine">This is an estimate. I\'ll confirm the final price once I know your dates and venues, and I hold these prices for ' + P.priceHoldDays + " days.</p>";
    h += "</div>";
    return h;
  }

  // Keep hidden state consistent with what the visitor can see on screen.
  function normalize() {
    if (state.coverage && coverageOptions().indexOf(state.coverage) < 0) state.coverage = null;
    if (!mixAllowed()) state.mix = false;
    if (state.games < 1) state.games = 1;
  }

  // Changing the game count resets Big Game Mix and re-defaults its cinematic count.
  function setGames(v) {
    state.games = clamp(Math.round(v) || 1, 1, MAX_GAMES);
    state.mix = false;
    state.mixCinematic = halfOf(state.games);
  }

  function render(focusField) {
    normalize();
    var r = calc();
    var done = state.step >= STEPS.length;
    var h = '<div class="jdp-wrap">';
    h += '<div class="jdp-head"><p class="jdp-eyebrow">Build your plan</p><h2 class="jdp-title">Pricing made around what you need</h2></div>';
    if (!done) {
      h += '<ol class="jdp-progress" aria-label="Steps">' + STEPS.map(function (s, i) {
        return '<li class="' + (i < state.step ? "is-done" : i === state.step ? "is-now" : "") + '"' + (i === state.step ? ' aria-current="step"' : "") + "><span>" + esc(s) + "</span></li>";
      }).join("") + "</ol>";
      h += '<div class="jdp-body">' + stepHtml(r) + "</div>";
      if (state.coverage && state.step >= 2) {
        h += '<div class="jdp-sticky" role="status" aria-live="polite"><span>Running total</span><strong class="jdp-sticky-v">' + money(r.subtotal) + "</strong></div>";
      }
      h += '<div class="jdp-nav">' + (state.step > 0 ? '<button type="button" class="jdp-btn jdp-btn-3" data-act="back">Back</button>' : "<span></span>") +
        '<button type="button" class="jdp-btn" data-act="next"' + (canNext() ? "" : " disabled") + ">" + (state.step === STEPS.length - 1 ? "See my plan" : "Next") + "</button></div>";
    } else {
      h += resultHtml(r);
    }
    h += "</div>";
    mount.innerHTML = h;
    if (focusField) {
      var el = mount.querySelector('[data-field="' + focusField + '"]');
      if (el && el.focus) el.focus({ preventScroll: true });
    }
  }

  function refreshNav() {
    var b = mount.querySelector('[data-act="next"]');
    if (b) b.disabled = !canNext();
  }

  // Updates the miles controls and running total without re-rendering (keeps slider drags smooth).
  function syncMiles() {
    mount.querySelectorAll('[data-field="miles"]').forEach(function (el) {
      if (el !== document.activeElement) el.value = state.miles;
    });
    var o = mount.querySelector('[data-out="miles"]'); if (o) o.textContent = state.miles;
    var tr = mount.querySelector('[data-out="travel"]'); if (tr) tr.textContent = travelText();
    var sv = mount.querySelector(".jdp-sticky-v"); if (sv) sv.textContent = money(calc().subtotal);
  }

  /* ---------- events ---------- */

  mount.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t || t.disabled) return;
    var g = t.getAttribute("data-group"), v = t.getAttribute("data-val"), act = t.getAttribute("data-act");
    if (g) {
      state[g] = v;
      if (g === "role") {
        if (v === "parent" || v === "athlete") state.subject = "athlete";
        else if (v === "coach" || v === "booster") state.subject = "team";
      }
      if (g === "coverage") state.mix = false;
      render(); return;
    }
    var inc = t.getAttribute("data-addon-inc"), dec = t.getAttribute("data-addon-dec");
    if (inc) { state.addOns[inc] = (state.addOns[inc] || 0) + 1; render(); return; }
    if (dec) { state.addOns[dec] = Math.max(0, (state.addOns[dec] || 0) - 1); render(); return; }
    if (act === "inc") { setGames(state.games + 1); render(); return; }
    if (act === "dec") { setGames(state.games - 1); render(); return; }
    if (act === "next" && canNext()) { state.step++; render(); mount.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "back") { state.step = Math.max(0, state.step - 1); render(); return; }
    if (act === "edit") { state.step = 2; render(); return; }
    if (act === "tier") { setGames(Number(t.getAttribute("data-games"))); render(); return; }
    if (act === "nudge") { setGames(Number(t.getAttribute("data-games"))); render(); return; }
    if (act === "copy") {
      var txt = plainPlan(calc());
      var live = mount.querySelector(".jdp-live");
      var ok = function () { if (live) live.textContent = "Plan copied."; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { fallbackCopy(txt); ok(); });
      else { fallbackCopy(txt); ok(); }
    }
  });

  function fallbackCopy(txt) {
    var ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (err) { /* ignore */ }
    document.body.removeChild(ta);
  }

  mount.addEventListener("input", function (e) {
    var t = e.target, f = t.getAttribute("data-field");
    if (!f) return;
    if (f === "miles") {
      state.miles = clamp(Math.round(Number(t.value)) || 0, 0, MAX_MILES);
      syncMiles();
      return;
    }
    if (f === "hotelNights" || f === "mealDays") {
      state.trip[f] = clamp(Math.round(Number(t.value)) || 0, 0, 60);
      return;
    }
    if (t.type === "number") {
      var v = Math.round(Number(t.value));
      if (!v) return;   // ignore empty or zero while typing
      if (f === "games") setGames(v);
      else if (f === "athletes") state.athletes = clamp(v, C.focused.minAthletes, MAX_GAMES);
      else if (f === "mixCinematic") state.mixCinematic = clamp(v, 1, Math.max(1, state.games - 1));
      render(f);
      return;
    }
    if (t.type === "checkbox") return;
    state[f] = t.value;
    refreshNav();
  });

  mount.addEventListener("change", function (e) {
    var t = e.target, f = t.getAttribute("data-field"), a = t.getAttribute("data-addon");
    if (a) { state.addOns[a] = t.checked ? 1 : 0; render(); return; }
    if (!f || f === "miles") return;
    if (f === "tripFlight") { state.trip.flight = t.checked; render(); return; }
    if (t.type === "checkbox") {
      state[f] = t.checked;
      if (f === "mix" && t.checked) state.mixCinematic = halfOf(state.games);
      render(); return;
    }
    if (t.type === "number") render(f);
  });

  render();
})();
