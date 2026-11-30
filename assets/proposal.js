(function () {
  "use strict";
  var KEY = "committee-kit-proposal-v1";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* carry on unsaved */ } }
  var s = load();
  var inputs = Array.prototype.slice.call(document.querySelectorAll("[data-bind]"));

  function niceDate(v) {
    var d = new Date(v + "T12:00:00");
    if (!v || isNaN(d)) return "";
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return days[d.getDay()] + " " + d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
  }
  function paint() {
    inputs.forEach(function (i) {
      var k = i.getAttribute("data-bind"), v = (s[k] || "").trim();
      var shown = i.type === "date" ? niceDate(v) : v;
      Array.prototype.forEach.call(document.querySelectorAll('[data-f="' + k + '"]'), function (el) {
        el.textContent = shown || el.getAttribute("data-empty");
        el.classList.toggle("set", !!shown);
      });
    });
    var name = (s.branch || "").trim();
    document.title = name ? "Committee kit proposal, " + name : "Committee kit proposal";
  }
  inputs.forEach(function (i) {
    var k = i.getAttribute("data-bind");
    if (s[k]) i.value = s[k];
    i.addEventListener("input", function () { s[k] = i.value; save(s); paint(); });
  });
  var p = document.getElementById("print");
  if (p) p.addEventListener("click", function () { window.print(); });
  paint();
})();
