// wired.rs: shared helpers and the single scroll loop every scene draws from

(function () {
  "use strict";

  var root = document.documentElement;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var scenes = [];
  var view = { W: 0, H: 0, tall: false, y: 0, smooth: 0, lag: 0, explode: 0, now: 0, pointer: { x: 0, y: 0 } };
  var target = { x: 0, y: 0 };
  var stage = document.querySelector(".stage");
  var running = false, request = 0, then = 0, snap = true, asleep = true;

  window.WIRED = {
    root: root,
    motion: root.classList.contains("motion"),
    view: view,
    byId: function (id) { return document.getElementById(id); },
    clamp: clamp,
    mix: function (a, b, t) { return a + (b - a) * t; },
    /* eased 0..1 ramp between two scroll positions */
    ramp: function (v, a, b) {
      var t = clamp((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    /* skip writes that would only repaint the same pixels */
    setVar: function (el, name, value) {
      if (el[name] === value) return;
      el[name] = value;
      el.style.setProperty(name, value);
    },
    /* scene: { measure(view), draw(view) }, drawn in the order added.
       the loop sleeps when nothing moves: draw returns true to ask for another frame */
    addScene: function (scene) { scenes.push(scene); },
    start: start,
    refresh: refresh,
    /* anchor(id, fn): fn(view) returns the scroll position where #id is a settled frame */
    anchor: function (id, fn) { anchors[id] = fn; },
    /* draw once more: call after changing anything a scene reads */
    wake: wake
  };

  /* mail link: restored if a proxy obfuscates it */
  document.querySelectorAll("a[data-email]").forEach(function (a) {
    a.setAttribute("href", "mailto:" + a.dataset.email);
  });

  /* nav clicks, loads and hash changes all land where the scene says the frame is settled.
     anchors without a declared position keep the browser's own behaviour */
  var anchors = {};
  function go(hash, behavior) {
    var id = hash.slice(1);
    if (!anchors.hasOwnProperty(id)) return false;
    window.scrollTo({ top: Math.round(anchors[id](view)), behavior: behavior });
    return true;
  }
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var hash = link.getAttribute("href");
    if (!go(hash, "auto")) return;
    e.preventDefault();
    if (location.hash !== hash) history.pushState(null, "", hash);
    var section = document.getElementById(hash.slice(1));
    if (section) {
      if (!section.hasAttribute("tabindex")) section.setAttribute("tabindex", "-1");
      section.focus({ preventScroll: true });
    }
  });
  window.addEventListener("hashchange", function () { go(location.hash, "auto"); });
  window.addEventListener("load", function () {
    var entry = performance.getEntriesByType("navigation")[0];
    if (entry && entry.type !== "navigate") return;
    var land = function () { if (go(location.hash, "instant")) { snap = true; wake(); } };
    var ready = document.fonts && document.fonts.ready;
    if (ready) ready.then(function () { requestAnimationFrame(land); });
    else requestAnimationFrame(land);
  });

  /* anchors of the previous site keep working */
  var MOVED = { "#processo": "#method", "#formato": "#standard", "#contato": "#contact", "#conteudo": "#content", "#topo": "#top" };
  function redirect() {
    var to = MOVED[location.hash];
    if (to) location.replace(to);
  }
  redirect();
  window.addEventListener("hashchange", redirect);

  function wake() {
    if (running && !request) request = requestAnimationFrame(frame);
  }

  function refresh() {
    view.W = stage.clientWidth;
    view.H = stage.clientHeight;
    view.tall = view.W / view.H < 1;
    scenes.forEach(function (scene) { if (scene.measure) scene.measure(view); });
    wake();
  }

  function frame(now) {
    request = 0;
    /* first frame after a sleep: ease as if one frame had passed. a slow frame is not sleep */
    var ease = asleep ? 0.18 : 1 - Math.exp(-clamp(now - then, 0, 400) / 85);
    then = view.now = now;
    var p = view.pointer;
    view.y = window.scrollY;
    p.x += (target.x - p.x) * ease * 0.4;
    p.y += (target.y - p.y) * ease * 0.4;
    var pointing = Math.abs(target.x - p.x) > 0.002 || Math.abs(target.y - p.y) > 0.002;
    if (!pointing) { p.x = target.x; p.y = target.y; }
    if (snap) { view.smooth = view.y; snap = false; }
    view.smooth += (view.y - view.smooth) * ease;
    if (Math.abs(view.y - view.smooth) < 0.3) view.smooth = view.y;
    view.lag = view.y - view.smooth;
    var busy = pointing || view.smooth !== view.y;
    scenes.forEach(function (scene) { if (scene.draw(view) === true) busy = true; });
    asleep = !busy;
    if (busy) wake();
  }

  function start() {
    running = true;
    refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    document.addEventListener("langchange", refresh);
    window.addEventListener("resize", refresh);
    window.addEventListener("load", refresh);
    /* back from the back-forward cache: scroll is restored, so jump, do not ease */
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) { snap = true; request = 0; }
      refresh();
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) { cancelAnimationFrame(request); request = 0; wake(); }
    });
    window.addEventListener("scroll", wake, { passive: true });
    document.addEventListener("focusin", wake);
    document.addEventListener("focusout", wake);
    var observer = new ResizeObserver(refresh);
    observer.observe(stage);
    observer.observe(document.body);
    if (matchMedia("(hover: hover)").matches) {
      window.addEventListener("pointermove", function (e) {
        target.x = e.clientX / view.W * 2 - 1;
        target.y = e.clientY / view.H * 2 - 1;
        wake();
      }, { passive: true });
    }
  }
})();
