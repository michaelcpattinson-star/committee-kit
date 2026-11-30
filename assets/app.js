(function () {
  "use strict";
  var KEY = "committee-kit-setup-v1";
  var doc = document;
  doc.documentElement.classList.add("js");

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: carry on unsaved */ } }
  function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  var state = load();
  state.done = state.done || {};
  state.role = state.role || "all";

  var steps = all(".step");
  var count = doc.getElementById("count");
  var fill = doc.getElementById("fill");
  var finish = doc.getElementById("finish");

  function visible(step) { return !step.hidden; }
  function matches(step, role) {
    var r = step.getAttribute("data-role");
    if (role === "all") return true;
    if (role === "owner") return r === "owner" || r === "chair";
    return r === role;
  }

  function setOpen(step, open) {
    step.classList.toggle("is-open", open);
    var head = step.querySelector(".head");
    if (head) head.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function paint() {
    var shown = steps.filter(visible);
    var done = shown.filter(function (s) { return state.done[s.id]; }).length;
    steps.forEach(function (s) {
      var d = !!state.done[s.id];
      s.classList.toggle("is-done", d);
      var b = s.querySelector(".done-btn");
      if (b) b.textContent = d ? "Mark as not done" : (b.getAttribute("data-label") || "Done, next step");
      var st = s.querySelector(".state");
      if (st) st.textContent = d ? " (done)" : "";
    });
    if (count) count.textContent = done + " of " + shown.length + " done";
    if (fill) fill.style.width = (shown.length ? (100 * done / shown.length) : 0) + "%";
    var everything = steps.length > 0 && steps.every(function (s) { return state.done[s.id]; });
    if (finish) finish.hidden = !everything;
    all(".phase").forEach(function (p) { p.hidden = all(".step", p).filter(visible).length === 0; });
  }

  function openFirstTodo(scroll) {
    var next = steps.filter(visible).filter(function (s) { return !state.done[s.id]; })[0];
    steps.forEach(function (s) { setOpen(s, s === next); });
    if (next && scroll) {
      next.querySelector(".head").focus({ preventScroll: true });
      next.scrollIntoView({ block: "start" });
    }
  }

  steps.forEach(function (step) {
    var head = step.querySelector(".head");
    head.addEventListener("click", function () { setOpen(step, !step.classList.contains("is-open")); });
    var btn = step.querySelector(".done-btn");
    btn.addEventListener("click", function () {
      if (state.done[step.id]) { delete state.done[step.id]; save(state); paint(); return; }
      state.done[step.id] = true; save(state); paint(); openFirstTodo(true);
      if (finish && !finish.hidden) finish.scrollIntoView({ block: "center" });
    });
  });

  // the 5 questions
  state.answers = state.answers || {};
  var seats = 2, calc = function () {};
  var NAMES = { drive: "Google Drive", m365: "Microsoft 365", other: "another service", local: "laptops and emails", unsure: "not sure yet" };
  function answer(key) { return state.answers[key]; }
  function has(key, values) {
    var a = answer(key); if (a == null) return false;
    var list = Array.isArray(a) ? a : [a];
    return values.some(function (v) { return list.indexOf(v) !== -1; });
  }
  function applyAnswers(reopen) {
    state.role = answer("role") || "all";
    seats = parseInt(answer("seats") || "2", 10);
    all("[data-seats]").forEach(function (el) { el.textContent = String(seats); });
    all("[data-if]").forEach(function (el) {
      var parts = el.getAttribute("data-if").split("=");
      el.hidden = !has(parts[0], parts[1].split("|"));
    });
    all("[data-if-none]").forEach(function (el) {
      var a = answer(el.getAttribute("data-if-none"));
      el.hidden = !(a == null || (Array.isArray(a) && a.length === 0));
    });
    var sum = doc.getElementById("summary");
    if (sum) {
      var bits = [];
      var st = answer("storage");
      if (st && st.length) bits.push("papers in " + st.map(function (k) { return NAMES[k]; }).join(" and "));
      if (answer("seats")) bits.push(seats + " seats");
      if (answer("agreed") === "yes") bits.push("committee has agreed");
      sum.textContent = bits.length ? "Your guide is set for: " + bits.join(", ") + "." : "";
    }
    steps.forEach(function (s) { s.hidden = !matches(s, state.role); });
    calc(); paint(); if (reopen) openFirstTodo(false);
  }
  all(".quiz input").forEach(function (input) {
    var key = input.name.replace("q-", "");
    var saved = answer(key);
    if (saved != null) input.checked = Array.isArray(saved) ? saved.indexOf(input.value) !== -1 : saved === input.value;
    input.addEventListener("change", function () {
      if (input.type === "checkbox") {
        state.answers[key] = all('.quiz input[name="' + input.name + '"]').filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
      } else { state.answers[key] = input.value; }
      if (key === "agreed") {
        if (input.value === "yes" && !state.done["step-1"]) { state.done["step-1"] = true; state.auto1 = true; }
        if (input.value === "no" && state.auto1) { delete state.done["step-1"]; state.auto1 = false; }
      }
      save(state); applyAnswers(key === "role" || key === "agreed");
    });
  });

  // start again, with an in-page confirm
  var reset = doc.getElementById("reset"), confirmBox = doc.getElementById("reset-confirm");
  if (reset) {
    reset.addEventListener("click", function () { confirmBox.hidden = false; reset.hidden = true; doc.getElementById("reset-yes").focus(); });
    doc.getElementById("reset-no").addEventListener("click", function () { confirmBox.hidden = true; reset.hidden = false; reset.focus(); });
    doc.getElementById("reset-yes").addEventListener("click", function () {
      state.done = {}; save(state); confirmBox.hidden = true; reset.hidden = false; paint(); openFirstTodo(false); window.scrollTo(0, 0);
    });
  }

  // copy buttons
  all("[data-copy]").forEach(function (b) {
    var label = b.textContent;
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy");
      function done(ok) { b.textContent = ok ? "Copied" : "Press and hold to copy"; setTimeout(function () { b.textContent = label; }, 1800); }
      try { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    });
  });

  // examples
  var tabs = all("[role=tab]");
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(i, false); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { pick((i + 1) % tabs.length, true); e.preventDefault(); }
      if (e.key === "ArrowLeft") { pick((i - 1 + tabs.length) % tabs.length, true); e.preventDefault(); }
    });
  });
  function pick(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      doc.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      if (on && focus) t.focus();
    });
  }

  // cost
  var seatsOut = doc.getElementById("seats");
  if (seatsOut) {
    var PRICE = { annual: 18, monthly: 22.5 };
    calc = function () {
      var mode = (doc.querySelector("input[name=billing]:checked") || {}).value || "annual";
      var month = seats * PRICE[mode];
      seatsOut.textContent = String(seats);
      doc.getElementById("per-month").textContent = "£" + (month % 1 ? month.toFixed(2) : month);
      doc.getElementById("per-year").textContent = "£" + (month * 12).toLocaleString("en-GB");
      doc.getElementById("seat-less").disabled = seats <= 2;
      doc.getElementById("seat-more").disabled = seats >= 8;
    };
    doc.getElementById("seat-less").addEventListener("click", function () { if (seats > 2) { seats--; calc(); } });
    doc.getElementById("seat-more").addEventListener("click", function () { if (seats < 8) { seats++; calc(); } });
    all("input[name=billing]").forEach(function (r) { r.addEventListener("change", calc); });
  }

  // print the cheat sheet only
  var pc = doc.getElementById("print-cheat");
  if (pc) pc.addEventListener("click", function () {
    doc.body.classList.add("print-cheat");
    var off = function () { doc.body.classList.remove("print-cheat"); window.removeEventListener("afterprint", off); };
    window.addEventListener("afterprint", off);
    window.print();
  });

  // if this is on GitHub Pages, show the owner/repo to add as a plugin source
  var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname), seg = location.pathname.split("/").filter(Boolean)[0];
  if (m && seg) {
    var slug = m[1] + "/" + seg;
    all("[data-repo]").forEach(function (el) { el.textContent = slug; });
    all("[data-repo-copy]").forEach(function (el) { el.setAttribute("data-copy", slug); });
    all("[data-repo-row]").forEach(function (el) { el.hidden = false; });
  }

  if (steps.length) applyAnswers(true);
})();
