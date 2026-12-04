/* Jdud.Media plan builder. Prices live in prices.js; you shouldn't need to edit this file. */
(function () {
  "use strict";

  var P = window.JDUD_PRICES;
  var mount = document.getElementById("jdud-pricing");
  if (!P || !mount) return;

  var C = P.coverage;
  var money = function (n) {
    var r = Math.round(n * 100) / 100;
    return "$" + r.toLocaleString("en-US", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 });
  };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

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
    firstTime: true,
    coverage: null,      // photos | combo | recap | cinematic | workout
    games: 1,
    mix: false,
    mixCinematic: 2,
    miles: 25,
    addOns: {},          // id -> qty
    taxExempt: false,
    name: "", team: "", player: "", email: "", dates: "", notes: ""
  };

  /* ---------- pricing ---------- */

  function tierRate(tiers, n) {
    var r = tiers[0].rate;
    tiers.forEach(function (t) { if (n >= t.minGames) r = t.rate; });
    return r;
  }
  function photoSingle() {
    if (state.subject === "athlete") return C.photos.single.athlete;
    return state.firstTime ? C.photos.single.teamFirstTime : C.photos.single.team;
  }
  function rateFor(cov, n) {
    switch (cov) {
      case "photos": return n >= C.photos.season.minGames ? C.photos.season.rate : photoSingle();
      case "combo": return n >= C.combo.tiers[0].minGames ? tierRate(C.combo.tiers, n) : photoSingle() + C.combo.recapAddOn;
      case "recap": return tierRate(C.recap.tiers, n);
      case "cinematic": return tierRate(C.cinematic.tiers, n);
      case "workout": return C.workout.rate;
    }
    return 0;
  }
  function tiersFor(cov) {
    if (cov === "photos") return [{ minGames: 1 }, { minGames: C.photos.season.minGames }];
    if (cov === "combo") return [{ minGames: 1 }].concat(C.combo.tiers);
    if (cov === "recap" || cov === "cinematic") return C[cov].tiers;
    return [{ minGames: 1 }];
  }
  function mixAllowed() {
    return (state.coverage === "cinematic" || state.coverage === "recap") && state.games >= 2;
  }
  function travelPerTrip() {
    var extra = Math.max(0, (Number(state.miles) || 0) - P.travel.freeMiles);
    return Math.round(extra * 2 * P.travel.perMile);
  }

  function calc() {
    var n = Math.max(1, Math.round(state.games) || 1);
    var cov = state.coverage;
    var lines = [];
    var bonus = null;
    var unit = cov === "workout" ? "session" : "game";
    var plural = function (k, u) { return k + " " + u + (k === 1 ? "" : "s"); };

    if (mixAllowed() && state.mix) {
      var c = Math.min(Math.max(1, state.mixCinematic), n - 1);
      var cr = rateFor("cinematic", n), rr = rateFor("recap", n);
      lines.push({ label: "Cinematic films, big games", detail: plural(c, "game") + " × " + money(cr), amount: c * cr });
      lines.push({ label: "Short recaps, other games", detail: plural(n - c, "game") + " × " + money(rr), amount: (n - c) * rr });
    } else {
      var r = rateFor(cov, n);
      lines.push({ label: C[cov].label, detail: plural(n, unit) + " × " + money(r), amount: n * r });
    }

    // what the same games would cost at single-game rates
    var singleTotal = 0;
    if (mixAllowed() && state.mix) {
      var cc = Math.min(Math.max(1, state.mixCinematic), n - 1);
      singleTotal = cc * rateFor("cinematic", 1) + (n - cc) * rateFor("recap", 1);
    } else {
      singleTotal = n * rateFor(cov, 1);
    }
    var coverageTotal = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    var savings = singleTotal - coverageTotal;

    var tpt = travelPerTrip();
    if (tpt > 0) {
      lines.push({ label: "Travel", detail: plural(n, "trip") + " × " + money(tpt) + " (" + (state.miles - P.travel.freeMiles) + " mi past " + P.travel.freeMiles + ", both ways)", amount: n * tpt });
    }

    var hypeFree = false;
    if (cov === "cinematic" && !state.mix && n >= P.bonuses.cinematicSeason.minGames) {
      bonus = P.bonuses.cinematicSeason; hypeFree = true;
    } else if ((cov === "combo" || cov === "recap") && !state.mix && n >= P.bonuses.recapSeason.minGames) {
      bonus = P.bonuses.recapSeason;
    }

    P.addOns.forEach(function (a) {
      var q = state.addOns[a.id] || 0;
      if (!q) return;
      if (a.id === "hypeVideo" && hypeFree) return;
      lines.push({ label: a.label, detail: q > 1 || a.unit !== "once" ? q + " × " + money(a.price) : "", amount: q * a.price });
    });

    var subtotal = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    var tax = state.taxExempt ? 0 : Math.round(subtotal * P.salesTaxRate * 100) / 100;
    var total = subtotal + tax;

    // nudge toward the next tier
    var nudge = null;
    if (cov !== "workout" && !(state.mix && mixAllowed())) {
      var next = tiersFor(cov).filter(function (t) { return t.minGames > n; })[0];
      if (next) {
        var nr = rateFor(cov, next.minGames);
        var addCost = next.minGames * nr - n * rateFor(cov, n);
        if (next.minGames - n <= 3) nudge = { games: next.minGames, rate: nr, extra: addCost, add: next.minGames - n };
      }
    }

    return { n: n, lines: lines, subtotal: subtotal, tax: tax, total: total, deposit: Math.round(total * P.depositRate * 100) / 100, savings: savings, bonus: bonus, nudge: nudge, unit: unit };
  }

  /* ---------- helpers ---------- */

  function firstName() { return (state.name || "").trim().split(/\s+/)[0] || ""; }
  function lastName() { var p = (state.name || "").trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : p[0] || ""; }
  function greeting() {
    if (!state.name.trim()) return "Here's your plan";
    if (state.role === "coach") return "Coach " + lastName() + ", here's your plan";
    return firstName() + ", here's your plan";
  }
  function sportLabel() {
    var s = P.sports.filter(function (x) { return x.id === state.sport; })[0];
    return s && s.id !== "other" ? s.label.toLowerCase() : "";
  }
  function whoFor() {
    if (state.subject === "athlete") return state.player.trim() || (state.role === "athlete" ? "you" : "your athlete");
    return state.team.trim() ? state.team.trim() + (sportLabel() ? " " + sportLabel() : "") : "your team";
  }
  function summary(r) {
    var cov = state.coverage, n = r.n, what;
    if (state.mix && mixAllowed()) {
      var c = Math.min(Math.max(1, state.mixCinematic), n - 1);
      what = c + " cinematic film" + (c > 1 ? "s" : "") + " for the big nights and " + (n - c) + " short recap" + (n - c > 1 ? "s" : "") + " for the rest";
    } else if (cov === "workout") {
      what = n === 1 ? "photos from one workout session" : "photos from " + n + " workout sessions";
    } else {
      var g = n === 1 ? "one game" : n + " games";
      what = {
        photos: "full photo coverage at " + g,
        combo: "photos plus a short recap at " + g,
        recap: n === 1 ? "a short recap of one game" : "a short recap of each of " + g,
        cinematic: n === 1 ? "a cinematic film of one game" : "a cinematic film of each of " + g
      }[cov];
    }
    return "Here's what I'd do for " + whoFor() + ": " + what + ".";
  }
  function canNext() {
    switch (state.step) {
      case 0: return !!state.role;
      case 1: return !!state.subject;
      case 2: return !!state.coverage;
      case 3: return state.games >= 1;
      case 4: return true;
      case 5: return state.name.trim().length > 0;
    }
    return true;
  }

  /* ---------- rendering ---------- */

  function choice(group, id, label, sub, selected, extra) {
    return '<button type="button" class="jdp-choice' + (selected ? " is-on" : "") + '" data-group="' + group + '" data-val="' + id + '" aria-pressed="' + selected + '"' + (extra || "") + ">" +
      '<span class="jdp-choice-t">' + esc(label) + "</span>" + (sub ? '<span class="jdp-choice-s">' + esc(sub) + "</span>" : "") + "</button>";
  }

  function stepHtml() {
    var s = state.step, h = "";
    if (s === 0) {
      h += '<h3 class="jdp-q">Who\'s reaching out?</h3><p class="jdp-help">Tell me a little about what you need and I\'ll build a plan around it. Takes about a minute.</p>';
      h += '<div class="jdp-grid">' + ROLES.map(function (r) { return choice("role", r.id, r.label, r.sub, state.role === r.id); }).join("") + "</div>";
      if (state.role === "athlete") h += '<p class="jdp-note">Glad you\'re here. Go ahead and build your plan, then have a parent or your coach send it over so they can sign off on it.</p>';
    }
    if (s === 1) {
      h += '<h3 class="jdp-q">Who are we covering?</h3>';
      h += '<div class="jdp-grid jdp-grid-2">' +
        choice("subject", "team", "A whole team", "One gallery for the roster", state.subject === "team") +
        choice("subject", "athlete", "One athlete", "Coverage focused on a single player", state.subject === "athlete") + "</div>";
      h += '<h4 class="jdp-sub">Sport</h4><div class="jdp-chips">' + P.sports.map(function (sp) {
        return '<button type="button" class="jdp-chip' + (state.sport === sp.id ? " is-on" : "") + '" data-group="sport" data-val="' + sp.id + '"' + (sp.enabled ? "" : " disabled") + ">" + esc(sp.label) + (sp.enabled ? "" : ' <small>' + esc(sp.offNote || "") + "</small>") + "</button>";
      }).join("") + "</div>";
      if (state.subject === "team") {
        h += '<label class="jdp-check"><input type="checkbox" data-field="firstTime"' + (state.firstTime ? " checked" : "") + '> This is our first time booking ' + esc(P.business.name) + "</label>";
      }
    }
    if (s === 2) {
      h += '<h3 class="jdp-q">What would you like?</h3><p class="jdp-help">Most people start with photos. You can always add video later.</p><div class="jdp-cov">';
      var list = state.subject === "athlete" ? ["photos", "combo", "recap", "cinematic", "workout"] : ["photos", "combo", "recap", "cinematic"];
      list.forEach(function (k) {
        var cv = C[k], on = state.coverage === k;
        var from = k === "workout" ? money(cv.rate) + " / session" : "from " + money(Math.min(rateFor(k, 1), rateFor(k, 20))) + " / game";
        h += '<button type="button" class="jdp-card' + (on ? " is-on" : "") + '" data-group="coverage" data-val="' + k + '" aria-pressed="' + on + '">' +
          (k === "photos" ? '<span class="jdp-tag">Start here</span>' : "") +
          '<span class="jdp-card-t">' + esc(cv.label) + '</span><span class="jdp-card-p">' + from + "</span>" +
          '<span class="jdp-card-b">' + esc(cv.blurb) + "</span></button>";
      });
      h += "</div>";
    }
    if (s === 3) {
      var unit = state.coverage === "workout" ? "sessions" : "games";
      h += '<h3 class="jdp-q">How many ' + unit + "?</h3>";
      h += '<p class="jdp-help">' + (state.coverage === "workout" ? "Each session is priced the same." : "The more games you book, the lower the price per game.") + "</p>";
      h += '<div class="jdp-stepper"><button type="button" class="jdp-sbtn" data-act="dec" aria-label="Fewer">−</button>' +
        '<input type="number" min="1" max="40" inputmode="numeric" class="jdp-num" data-field="games" value="' + state.games + '" aria-label="Number of ' + unit + '">' +
        '<button type="button" class="jdp-sbtn" data-act="inc" aria-label="More">+</button><span class="jdp-rate">' + money(rateFor(state.coverage, state.games)) + " per " + (state.coverage === "workout" ? "session" : "game") + "</span></div>";
      if (state.coverage !== "workout") {
        h += '<div class="jdp-tiers">' + tiersFor(state.coverage).map(function (t, i, arr) {
          var nx = arr[i + 1], rng = nx ? (nx.minGames - 1 === t.minGames ? t.minGames : t.minGames + "–" + (nx.minGames - 1)) : t.minGames + "+";
          var active = state.games >= t.minGames && (!nx || state.games < nx.minGames);
          return '<div class="jdp-tier' + (active ? " is-on" : "") + '"><span>' + rng + " game" + (rng === 1 ? "" : "s") + "</span><strong>" + money(rateFor(state.coverage, t.minGames)) + "</strong></div>";
        }).join("") + "</div>";
      }
      if (state.coverage === "cinematic" || state.coverage === "recap") {
        h += '<div class="jdp-mix"><label class="jdp-check"><input type="checkbox" data-field="mix"' + (state.mix ? " checked" : "") + (state.games < 2 ? " disabled" : "") + "> Big Game Mix: cinematic films for rivalry games, Senior Night and playoffs, short recaps for the rest</label>";
        if (state.mix) {
          h += '<label class="jdp-inline">Cinematic games <input type="number" class="jdp-num jdp-num-s" min="1" max="' + (state.games - 1) + '" data-field="mixCinematic" value="' + Math.min(state.mixCinematic, state.games - 1) + '"></label>';
        }
        h += "</div>";
      }
    }
    if (s === 4) {
      h += '<h3 class="jdp-q">Where are the games?</h3>';
      h += '<label class="jdp-range"><span>About <strong data-out="miles">' + state.miles + "</strong> miles from " + esc(P.business.homeBase) + ' (one way)</span><input type="range" min="0" max="150" step="1" data-field="miles" value="' + state.miles + '"></label>';
      h += '<p class="jdp-help" data-out="travel">' + travelText() + "</p>";
      h += '<h4 class="jdp-sub">Extras</h4><div class="jdp-addons">';
      P.addOns.forEach(function (a) {
        var q = state.addOns[a.id] || 0;
        var once = a.unit === "once";
        h += '<div class="jdp-addon"><div><span class="jdp-addon-t">' + esc(a.label) + ' <em>' + money(a.price) + (once ? "" : " / " + a.unit) + '</em></span><span class="jdp-addon-n">' + esc(a.note) + "</span></div>";
        if (once) h += '<label class="jdp-toggle"><input type="checkbox" data-addon="' + a.id + '"' + (q ? " checked" : "") + '><span class="sr">Add ' + esc(a.label) + "</span></label>";
        else h += '<div class="jdp-mini"><button type="button" data-addon-dec="' + a.id + '" aria-label="Remove one">−</button><span>' + q + '</span><button type="button" data-addon-inc="' + a.id + '" aria-label="Add one">+</button></div>';
        h += "</div>";
      });
      h += "</div>";
      if (state.role === "school" || state.role === "booster" || state.role === "coach") {
        h += '<label class="jdp-check"><input type="checkbox" data-field="taxExempt"' + (state.taxExempt ? " checked" : "") + "> We're tax-exempt and can send a certificate</label>";
      }
    }
    if (s === 5) {
      h += '<h3 class="jdp-q">Last thing: who should I send this to?</h3><div class="jdp-form">';
      h += field("name", "Your name", "text", true);
      if (state.subject === "athlete") h += field("player", state.role === "athlete" ? "Your name as it should appear" : "Athlete's name", "text");
      h += field("team", "School or team", "text");
      h += field("email", "Email", "email");
      h += field("dates", "Game dates or opponents (if you know them)", "text");
      h += '<label class="jdp-field jdp-field-w"><span>Anything else I should know?</span><textarea data-field="notes" rows="3">' + esc(state.notes) + "</textarea></label>";
      h += "</div>";
    }
    return h;
  }
  function field(id, label, type, req) {
    return '<label class="jdp-field"><span>' + esc(label) + (req ? " *" : "") + '</span><input type="' + type + '" data-field="' + id + '" value="' + esc(state[id]) + '"' + (req ? " required" : "") + "></label>";
  }
  function travelText() {
    var t = travelPerTrip();
    return t > 0 ? "Travel adds " + money(t) + " per trip (" + money(P.travel.perMile) + " per mile past " + P.travel.freeMiles + " miles, both ways)." : "No travel fee within " + P.travel.freeMiles + " miles of " + P.business.homeBase + ".";
  }

  function plainPlan(r) {
    var L = [];
    L.push(greeting().replace("here's your plan", "plan") + " - " + P.business.name);
    L.push("");
    L.push(summary(r));
    L.push("");
    r.lines.forEach(function (l) { L.push("- " + l.label + (l.detail ? " (" + l.detail + ")" : "") + ": " + money(l.amount)); });
    if (r.bonus) L.push("- Included free: " + r.bonus.label + " (" + money(r.bonus.value) + " value)");
    L.push("Subtotal: " + money(r.subtotal));
    L.push(state.taxExempt ? "Sales tax: exempt (certificate to follow)" : "Estimated sales tax (" + (P.salesTaxRate * 100).toFixed(2) + "%): " + money(r.tax));
    L.push("Estimated total: " + money(r.total));
    L.push("Deposit to hold dates (" + P.depositRate * 100 + "%): " + money(r.deposit));
    L.push("");
    L.push("Role: " + (ROLES.filter(function (x) { return x.id === state.role; })[0] || {}).label);
    if (state.team) L.push("School/team: " + state.team);
    if (state.player) L.push("Athlete: " + state.player);
    if (state.dates) L.push("Dates/opponents: " + state.dates);
    if (state.email) L.push("Reply to: " + state.email);
    if (state.notes) L.push("Notes: " + state.notes);
    return L.join("\n");
  }

  function resultHtml() {
    var r = calc();
    var cov = C[state.coverage];
    var inc = (state.mix && mixAllowed()) ? C.cinematic.includes.concat(["Short recaps for the remaining games"]) : cov.includes;
    var h = '<div class="jdp-result">';
    h += '<h3 class="jdp-res-h">' + esc(greeting()) + ".</h3>";
    h += '<p class="jdp-res-sum">' + esc(summary(r)) + "</p>";
    h += '<div class="jdp-res-grid"><div class="jdp-res-inc"><h4 class="jdp-sub">What you get</h4><ul>' + inc.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("");
    if (r.bonus) h += '<li class="jdp-bonus">Free with ' + r.bonus.minGames + "+ games: " + esc(r.bonus.label) + " (" + money(r.bonus.value) + " value)</li>";
    h += "</ul>";
    if (r.savings > 0) h += '<p class="jdp-save">You\'re saving ' + money(r.savings) + " compared to booking each game on its own.</p>";
    if (r.nudge) h += '<p class="jdp-nudge">Add ' + r.nudge.add + " more game" + (r.nudge.add > 1 ? "s" : "") + " and every game drops to " + money(r.nudge.rate) + ". That's only " + money(r.nudge.extra) + ' more. <button type="button" class="jdp-link" data-act="nudge" data-games="' + r.nudge.games + '">Make it ' + r.nudge.games + "</button></p>";
    h += '</div><div class="jdp-res-price"><table class="jdp-table"><tbody>';
    r.lines.forEach(function (l) { h += "<tr><th scope=\"row\">" + esc(l.label) + (l.detail ? "<small>" + esc(l.detail) + "</small>" : "") + "</th><td>" + money(l.amount) + "</td></tr>"; });
    if (r.bonus) h += '<tr><th scope="row">' + esc(r.bonus.label) + "<small>Included</small></th><td>$0</td></tr>";
    h += '<tr class="jdp-sep"><th scope="row">Subtotal</th><td>' + money(r.subtotal) + "</td></tr>";
    h += '<tr><th scope="row">' + (state.taxExempt ? "Sales tax <small>Exempt with certificate</small>" : "Estimated sales tax <small>" + (P.salesTaxRate * 100).toFixed(2) + "%</small>") + "</th><td>" + money(r.tax) + "</td></tr>";
    h += '<tr class="jdp-total"><th scope="row">Estimated total</th><td>' + money(r.total) + "</td></tr>";
    h += '<tr><th scope="row">Deposit to hold your dates</th><td>' + money(r.deposit) + "</td></tr>";
    h += "</tbody></table></div></div>";

    var subj = encodeURIComponent(P.business.name + " plan request" + (state.team ? " - " + state.team : ""));
    var body = encodeURIComponent(plainPlan(r));
    var athlete = state.role === "athlete";
    h += '<div class="jdp-actions">';
    if (athlete) {
      h += '<p class="jdp-note">Next step: copy this plan and share it with a parent or your coach. They can send it to me at ' + esc(P.business.email) + ", and I'll take it from there.</p>";
      h += '<button type="button" class="jdp-btn" data-act="copy">Copy plan to share</button>';
    } else {
      h += '<a class="jdp-btn" href="mailto:' + P.business.email + "?subject=" + subj + "&body=" + body + '">Send this plan to ' + esc(P.business.owner) + "</a>";
      h += '<button type="button" class="jdp-btn jdp-btn-2" data-act="copy">Copy plan</button>';
    }
    h += '<button type="button" class="jdp-btn jdp-btn-3" data-act="edit">Change something</button></div>';
    h += '<p class="jdp-live" role="status" aria-live="polite"></p>';
    h += '<p class="jdp-fine">This is an estimate. I\'ll confirm the final price once I know your dates and venues, and I hold these prices for ' + P.priceHoldDays + " days. Sales tax is an estimate based on Texas rates.</p>";
    h += "</div>";
    return h;
  }

  function render() {
    var done = state.step >= STEPS.length;
    var h = '<div class="jdp-wrap">';
    h += '<div class="jdp-head"><p class="jdp-eyebrow">Build your plan</p><h2 class="jdp-title">Pricing made around what you need</h2></div>';
    if (!done) {
      h += '<ol class="jdp-progress" aria-label="Steps">' + STEPS.map(function (s, i) {
        return '<li class="' + (i < state.step ? "is-done" : i === state.step ? "is-now" : "") + '"' + (i === state.step ? ' aria-current="step"' : "") + "><span>" + esc(s) + "</span></li>";
      }).join("") + "</ol>";
      h += '<div class="jdp-body">' + stepHtml() + "</div>";
      h += '<div class="jdp-nav">' + (state.step > 0 ? '<button type="button" class="jdp-btn jdp-btn-3" data-act="back">Back</button>' : "<span></span>") +
        '<button type="button" class="jdp-btn" data-act="next"' + (canNext() ? "" : " disabled") + ">" + (state.step === STEPS.length - 1 ? "See my plan" : "Next") + "</button></div>";
    } else {
      h += resultHtml();
    }
    h += "</div>";
    mount.innerHTML = h;
  }

  function refreshNav() {
    var b = mount.querySelector('[data-act="next"]');
    if (b) b.disabled = !canNext();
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
      if (g === "subject" && v === "team" && state.coverage === "workout") state.coverage = null;
      if (g === "coverage" && v !== "cinematic" && v !== "recap") state.mix = false;
      render(); return;
    }
    var inc = t.getAttribute("data-addon-inc"), dec = t.getAttribute("data-addon-dec");
    if (inc) { state.addOns[inc] = (state.addOns[inc] || 0) + 1; render(); return; }
    if (dec) { state.addOns[dec] = Math.max(0, (state.addOns[dec] || 0) - 1); render(); return; }
    if (act === "inc") { state.games = Math.min(40, state.games + 1); render(); return; }
    if (act === "dec") { state.games = Math.max(1, state.games - 1); render(); return; }
    if (act === "next" && canNext()) { state.step++; render(); mount.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "back") { state.step = Math.max(0, state.step - 1); render(); return; }
    if (act === "edit") { state.step = 2; render(); return; }
    if (act === "nudge") { state.games = Number(t.getAttribute("data-games")); render(); return; }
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
    if (f === "miles") {
      state.miles = Number(t.value);
      var o = mount.querySelector('[data-out="miles"]'); if (o) o.textContent = state.miles;
      var tr = mount.querySelector('[data-out="travel"]'); if (tr) tr.textContent = travelText();
      return;
    }
    if (t.type === "number") {
      var v = Math.round(Number(t.value));
      if (!v) return;
      if (f === "games") { state.games = Math.min(40, Math.max(1, v)); updateGamesUI(); }
      if (f === "mixCinematic") state.mixCinematic = Math.max(1, Math.min(v, state.games - 1));
      return;
    }
    if (f && t.type !== "checkbox") { state[f] = t.value; refreshNav(); }
  });

  function updateGamesUI() {
    var rt = mount.querySelector(".jdp-rate");
    if (rt) rt.textContent = money(rateFor(state.coverage, state.games)) + " per " + (state.coverage === "workout" ? "session" : "game");
    var tiers = tiersFor(state.coverage);
    mount.querySelectorAll(".jdp-tier").forEach(function (el, i) {
      var t = tiers[i], nx = tiers[i + 1];
      el.classList.toggle("is-on", state.games >= t.minGames && (!nx || state.games < nx.minGames));
    });
    var mixBox = mount.querySelector('[data-field="mix"]');
    if (mixBox) mixBox.disabled = state.games < 2;
    var mc = mount.querySelector('[data-field="mixCinematic"]');
    if (mc) mc.max = Math.max(1, state.games - 1);
    refreshNav();
  }

  mount.addEventListener("change", function (e) {
    var t = e.target, f = t.getAttribute("data-field"), a = t.getAttribute("data-addon");
    if (a) { state.addOns[a] = t.checked ? 1 : 0; return; }
    if (!f) return;
    if (t.type === "checkbox") { state[f] = t.checked; render(); return; }
    if (t.type === "number") {
      // keep the field tidy without re-rendering (re-rendering here would swallow a click on Next)
      if (f === "games") t.value = state.games;
      if (f === "mixCinematic") t.value = Math.min(state.mixCinematic, state.games - 1);
    }
  });

  render();
})();
