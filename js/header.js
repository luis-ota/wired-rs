// wired.rs: the persistent header: its colour, the current section and the small-screen menu

(function () {
  "use strict";

  var byId = window.WIRED.byId;
  var menu = byId("menu"), opener = byId("menu-open");
  var links = [].slice.call(document.querySelectorAll(".nav a, .menu-nav a"));
  var NAMES = ["method", "standard", "manifesto", "contact"];

  opener.addEventListener("click", function () {
    if (!menu.showModal) return;
    menu.showModal();
    opener.setAttribute("aria-expanded", "true");
    document.documentElement.style.overflow = "hidden";
  });
  /* esc, the close button and a chosen link all end here */
  menu.addEventListener("close", release);
  function release() {
    opener.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = "";
  }
  byId("menu-close").addEventListener("click", function () { menu.close(); });
  menu.querySelector(".menu-nav").addEventListener("click", function (e) {
    var link = e.target.closest("a");
    if (!link) return;
    var section = document.querySelector(link.getAttribute("href"));
    menu.close();
    release();
    if (!section) return;
    section.setAttribute("tabindex", "-1");
    section.focus({ preventScroll: true });
  });
  window.matchMedia("(min-width: 720px)").addEventListener("change", function (e) {
    if (e.matches && menu.open) menu.close();
  });

  var header = document.querySelector(".header");
  var poster = byId("poster"), stage = poster.querySelector(".stage"), plaza = byId("plaza");
  var view = window.WIRED.view, motion = window.WIRED.motion;

  /* bare over the assembled picture, where what is underneath is known;
     everywhere else one flat band in the colour of the page */
  function paint() {
    var mid = header.offsetHeight / 2;
    var bare, tone;
    if (motion) bare = view.explode < 0.02 && poster.getBoundingClientRect().bottom > window.innerHeight * 0.98;
    else bare = window.scrollY < 8;
    if (bare) tone = "field";
    else {
      var p = plaza.getBoundingClientRect();
      var still = !motion && stage.getBoundingClientRect().bottom > mid;
      tone = still || (p.top <= mid && p.bottom > mid) ? "field" : "paper";
    }
    var over = bare ? "hero" : motion && view.explode >= 0.02 ? "stack" : "page";
    if (header.dataset.over !== over) header.dataset.over = over;
    if (header.dataset.tone !== tone) header.dataset.tone = tone;
  }

  var pending = 0;
  function mark() {
    pending = 0;
    paint();
    var line = window.innerHeight * 0.45, current = "";
    var atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    NAMES.forEach(function (name) {
      var el = byId(name);
      /* #standard may be a small anchor inside its section */
      if (el && el.getBoundingClientRect().top <= line) current = name;
    });
    if (atEnd) current = "contact";
    links.forEach(function (a) {
      if (a.getAttribute("href") === "#" + current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  function queue() { if (!pending) pending = requestAnimationFrame(mark); }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("pageshow", queue);
  window.addEventListener("load", queue);
  /* the eased scroll can still be settling after the last scroll event */
  if (motion) window.WIRED.addScene({ draw: paint });
  queue();
})();
