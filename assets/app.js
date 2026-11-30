(function () {
  "use strict";
  var KEY = "committee-kit-setup-v3";
  var doc = document;
  doc.documentElement.classList.add("js");

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: carry on unsaved */ } }
  function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function byId(id) { return doc.getElementById(id); }

  var state = load();
  state.done = state.done || {};
  state.answers = state.answers || {};
  state.role = "all";

  var steps = all(".step");
  var count = byId("count"), fill = byId("fill"), finish = byId("finish");
  var seats = 2, calc = function () {};

  function visible(step) { return !step.hidden; }
  function matches(step, role) {
    var r = step.getAttribute("data-role");
    if (role === "all") return true;
    if (role === "owner") return r === "owner" || r === "chair";
    return r === role;
  }
  function num(step) { return parseInt(step.id.replace("step-", ""), 10); }
  function n(key) { var el = doc.querySelector('.step[data-key="' + key + '"]'); return el ? num(el) : ""; }
  function firstTodo() { return steps.filter(visible).filter(function (s) { return !state.done[s.id]; })[0]; }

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
    var go = byId("plan-go"), next = firstTodo();
    if (go) go.textContent = next ? "Go to step " + num(next) : "See what to say to it";
  }

  function openFirstTodo(scroll) {
    var next = firstTodo();
    steps.forEach(function (s) { setOpen(s, s === next); });
    if (next && scroll) {
      next.querySelector(".head").focus({ preventScroll: true });
      next.scrollIntoView({ block: "start" });
    }
  }

  steps.forEach(function (step) {
    step.querySelector(".head").addEventListener("click", function () { setOpen(step, !step.classList.contains("is-open")); });
    step.querySelector(".done-btn").addEventListener("click", function () {
      if (state.done[step.id]) { delete state.done[step.id]; save(state); paint(); return; }
      state.done[step.id] = true; save(state); paint(); openFirstTodo(true);
      if (finish && !finish.hidden) finish.scrollIntoView({ block: "center" });
    });
  });

  // ---------- the 5 questions ----------
  var NAMES = { drive: "Google Drive", m365: "Microsoft 365", other: "another online service", local: "laptops and emails", paper: "paper files", unsure: "not sure yet" };
  function answer(key) { return state.answers[key]; }
  function has(key, values) {
    var a = answer(key); if (a == null) return false;
    var list = Array.isArray(a) ? a : [a];
    return values.some(function (v) { return list.indexOf(v) !== -1; });
  }
  function storageList() { var st = answer("storage"); return st && st.length ? st.map(function (k) { return NAMES[k]; }).join(" and ") : ""; }

  function applyAnswers(reopen) {
    state.role = answer("role") || "all";
    seats = parseInt(answer("seats") || "2", 10);
    all("[data-seats]").forEach(function (el) { el.textContent = String(seats); });
    all("[data-if]").forEach(function (el) {
      var parts = el.getAttribute("data-if").split("=");
      el.hidden = !has(parts[0], parts[1].split("|"));
    });
    all("[data-unless]").forEach(function (el) {
      var parts = el.getAttribute("data-unless").split("=");
      el.hidden = has(parts[0], parts[1].split("|"));
    });
    all("[data-if-none]").forEach(function (el) {
      var a = answer(el.getAttribute("data-if-none"));
      el.hidden = !(a == null || (Array.isArray(a) && a.length === 0));
    });
    var sum = byId("summary");
    if (sum) {
      var bits = [];
      if (storageList()) bits.push("papers in " + storageList());
      if (answer("seats")) bits.push(seats + " people");
      if (answer("agreed") === "yes") bits.push("committee has agreed");
      sum.textContent = bits.length ? "Your guide is set for: " + bits.join(", ") + "." : "";
    }
    steps.forEach(function (s) { s.hidden = !matches(s, state.role); });
    calc(); paint(); buildPlan();
    if (reopen) openFirstTodo(false);
  }

  function buildPlan() {
    var list = byId("plan-list"); if (!list) return;
    var lines = [];
    var role = answer("role") || "all";
    if (role === "secretary") lines.push("You are the secretary. Your steps are " + n("join") + " to " + n("firstjob") + ". The District Commissioner does steps 1 to " + n("kit") + " first.");
    else if (role === "owner") lines.push("You are the District Commissioner. Your steps are 1 to " + n("kit") + ". The secretary does " + n("join") + " to " + n("firstjob") + " after you.");
    else lines.push("You are doing this together. All " + steps.length + " steps are shown.");
    if (answer("agreed") === "yes") lines.push("The committee has agreed, so step 1 is already ticked.");
    else lines.push("The committee has not agreed yet. Start at step 1, and do not go past step " + n("pick") + " until it has.");
    if (storageList()) lines.push("Your papers are in " + storageList() + ". Step " + n("connect") + " tells you what to do about that.");
    else lines.push("You have not said where your papers are kept. That is fine. Step " + n("profile") + " goes through it with you.");
    var mail = answer("mail");
    if (mail === "gmail") lines.push("You use Gmail. Claude can read replies and leave emails in Drafts, if the committee agrees. Step " + n("connect") + " covers it.");
    else if (mail) lines.push("Your email cannot be connected, or needs someone else's approval. You will copy and paste emails. Everything else works the same.");
    lines.push(seats + " people will use it. That is about £" + (seats * 18 * 12).toLocaleString("en-GB") + " a year for Claude.");
    if (answer("hasclaude") === "yes") lines.push("The District Commissioner already has Claude. Step " + n("register") + " explains how to keep the branch's account separate.");
    list.textContent = "";
    lines.forEach(function (t) { var li = doc.createElement("li"); li.textContent = t; list.appendChild(li); });
  }

  var quiz = byId("questions");
  if (quiz) {
    var sets = all("fieldset", quiz), qi = 0, mode = "wizard";
    var nav = byId("q-nav"), back = byId("q-back"), next = byId("q-next"), prog = byId("q-progress");
    var plan = byId("plan"), editRow = byId("edit-row");
    var answered = function (i) { return all("input:checked", sets[i]).length > 0; };
    var show = function (m, focus) {
      mode = m; quiz.setAttribute("data-mode", m);
      sets.forEach(function (f, i) { f.hidden = m === "wizard" ? i !== qi : m === "plan"; });
      nav.hidden = m !== "wizard"; plan.hidden = m !== "plan"; editRow.hidden = m !== "edit";
      prog.textContent = m === "wizard" ? "Question " + (qi + 1) + " of " + sets.length : m === "edit" ? "Change any answer, then press Done." : "Your answers are saved.";
      back.disabled = qi === 0;
      next.textContent = qi === sets.length - 1 ? "Show my plan" : (answered(qi) ? "Next question" : "Skip this question");
      if (focus && m === "wizard") { var first = sets[qi].querySelector("input"); if (first) first.focus({ preventScroll: true }); }
      if (focus && m === "plan") byId("plan-go").focus({ preventScroll: true });
    };
    var forward = function () {
      if (qi < sets.length - 1) { qi++; show("wizard", true); }
      else { state.quizDone = true; save(state); show("plan", true); }
    };
    next.addEventListener("click", forward);
    back.addEventListener("click", function () { if (qi > 0) { qi--; show("wizard", true); } });
    byId("change").addEventListener("click", function () { show("edit", false); sets[0].querySelector("input").focus({ preventScroll: true }); });
    byId("edit-done").addEventListener("click", function () { show("plan", true); });
    byId("plan-go").addEventListener("click", function (e) {
      e.preventDefault();
      if (firstTodo()) openFirstTodo(true); else byId("say").scrollIntoView({ block: "start" });
    });

    all("input", quiz).forEach(function (input) {
      var key = input.name.replace("q-", "");
      var saved = answer(key);
      if (saved != null) input.checked = Array.isArray(saved) ? saved.indexOf(input.value) !== -1 : saved === input.value;
      input.addEventListener("change", function () {
        if (input.type === "checkbox") {
          state.answers[key] = all('input[name="' + input.name + '"]', quiz).filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
        } else { state.answers[key] = input.value; }
        if (key === "agreed") {
          if (input.value === "yes" && !state.done["step-1"]) { state.done["step-1"] = true; state.auto1 = true; }
          if (input.value === "no" && state.auto1) { delete state.done["step-1"]; state.auto1 = false; }
        }
        save(state); applyAnswers(key === "role" || key === "agreed");
        if (mode === "wizard") {
          next.textContent = qi === sets.length - 1 ? "Show my plan" : "Next question";
          if (input.type === "radio") setTimeout(function () { if (mode === "wizard" && sets[qi].contains(input)) forward(); }, 350);
        }
      });
    });
    quiz.resetQuiz = function () { all("input", quiz).forEach(function (i) { i.checked = false; }); qi = 0; show("wizard", false); };
    show(state.quizDone ? "plan" : "wizard", false);
  }

  // start again, with an in-page confirm
  var reset = byId("reset"), confirmBox = byId("reset-confirm");
  if (reset) {
    reset.addEventListener("click", function () { confirmBox.hidden = false; reset.hidden = true; byId("reset-yes").focus(); });
    byId("reset-no").addEventListener("click", function () { confirmBox.hidden = true; reset.hidden = false; reset.focus(); });
    byId("reset-yes").addEventListener("click", function () {
      state.done = {}; state.answers = {}; state.quizDone = false; state.auto1 = false; save(state);
      confirmBox.hidden = true; reset.hidden = false;
      if (quiz && quiz.resetQuiz) quiz.resetQuiz();
      applyAnswers(true);
      byId("setup").scrollIntoView({ block: "start" });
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
  function pick(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      byId(t.getAttribute("aria-controls")).hidden = !on;
      if (on && focus) t.focus();
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(i, false); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { pick((i + 1) % tabs.length, true); e.preventDefault(); }
      if (e.key === "ArrowLeft") { pick((i - 1 + tabs.length) % tabs.length, true); e.preventDefault(); }
    });
  });

  // cost
  var seatsOut = byId("seats");
  if (seatsOut) {
    var PRICE = { annual: 18, monthly: 22.5 };
    calc = function () {
      var m = (doc.querySelector("input[name=billing]:checked") || {}).value || "annual";
      var month = seats * PRICE[m];
      seatsOut.textContent = String(seats);
      byId("per-month").textContent = "£" + (month % 1 ? month.toFixed(2) : month);
      byId("per-year").textContent = "£" + (month * 12).toLocaleString("en-GB");
      byId("seat-less").disabled = seats <= 2;
      byId("seat-more").disabled = seats >= 8;
    };
    byId("seat-less").addEventListener("click", function () { if (seats > 2) { seats--; calc(); } });
    byId("seat-more").addEventListener("click", function () { if (seats < 8) { seats++; calc(); } });
    all("input[name=billing]").forEach(function (r) { r.addEventListener("change", calc); });
  }

  // print the cheat sheet only
  var pc = byId("print-cheat");
  if (pc) pc.addEventListener("click", function () {
    doc.body.classList.add("print-cheat");
    var off = function () { doc.body.classList.remove("print-cheat"); window.removeEventListener("afterprint", off); };
    window.addEventListener("afterprint", off);
    window.print();
  });

  // on GitHub Pages, show the owner/repo to add as a plugin source
  var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname), seg = location.pathname.split("/").filter(Boolean)[0];
  if (m && seg) {
    var slug = m[1] + "/" + seg;
    all("[data-repo]").forEach(function (el) { el.textContent = slug; });
    all("[data-repo-copy]").forEach(function (el) { el.setAttribute("data-copy", slug); });
    all("[data-repo-row]").forEach(function (el) { el.hidden = false; });
  }

  // a link to a step opens that step
  all('a[href^="#step-"]').forEach(function (link) {
    link.addEventListener("click", function () {
      var target = byId(link.getAttribute("href").slice(1));
      if (!target) return;
      if (target.hidden) { state.answers.role = "all"; save(state); all('input[name="q-role"]').forEach(function (i) { i.checked = i.value === "all"; }); applyAnswers(false); }
      steps.forEach(function (s) { setOpen(s, s === target); });
    });
  });

  if (steps.length) applyAnswers(true);
})();
