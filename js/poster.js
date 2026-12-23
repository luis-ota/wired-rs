// wired.rs: takes the poster apart and puts it back

(function () {
  "use strict";

  var wired = window.WIRED;
  if (!wired.motion) return;
  var byId = wired.byId, clamp = wired.clamp, mix = wired.mix, ramp = wired.ramp, setVar = wired.setVar;

  var patterns = wired.patterns;
  var poster = byId("poster");
  var scene = byId("scene");
  var NAMES = ["sky", "type", "architecture", "figure", "surface"];
  var planes = {};
  NAMES.forEach(function (name) { planes[name] = scene.querySelector(".plane-" + name); });
  var ground = scene.querySelector(".ground");
  var stone = scene.querySelector(".art-architecture");
  var wordFirst = scene.querySelector(".word-first");
  var wordLast = scene.querySelector(".word-last");
  var canvases = {};
  ["signal", "system", "surface"].forEach(function (name) { canvases[name] = scene.querySelector(".pattern-" + name); });
  var heroCopy = byId("hero-copy");
  var closingCopy = byId("closing-copy");
  var intro = byId("method-intro");
  var leader = byId("leader");
  var acts = [].slice.call(document.querySelectorAll(".act")).map(function (el, i) {
    return { el: el, sheet: el.dataset.sheet, from: [1.28, 1.86, 2.34][i], to: [1.78, 2.28, 2.66][i] };
  });
  var pointer = wired.view.pointer;
  var W, H, tall, keys, screenful = 1, textTop = 0, onScreen = null;

  /* the choreography. from..to: scroll span the pose is held for, in viewports.
     size, x, y, tilt, turn: the camera. lift: height of each sheet on screen, in viewport
     heights. slide: along the sheet's own width. order: sky, type, architecture, figure, surface */
  var FLAT = { size: 0, x: 0, y: 0, tilt: 0, turn: 0, lift: [0, 0, 0, 0, 0], slide: [0, 0, 0, 0, 0] };
  var WIDE = [
    { from: 0.88, to: 1.14, size: 0.56, x: 0.2, y: 0.09, tilt: 52, turn: -34, lift: [-0.24, -0.12, 0, 0.07, 0.3], slide: [0, 0, 0, 0, 0.04] },
    { from: 1.38, to: 1.72, size: 0.72, x: 0.2, y: 0.06, tilt: 48, turn: -30, lift: [-0.2, 0, 0.62, 0.8, 1.3], slide: [0.06, -0.03, 0.16, 0.2, 0.1] },
    { from: 1.94, to: 2.22, size: 0.72, x: 0.2, y: 0.06, tilt: 48, turn: -30, lift: [-0.34, -0.2, 0, 0.05, 1.2], slide: [0.1, 0.06, -0.03, -0.03, 0.1] },
    { from: 2.42, to: 2.58, size: 0.72, x: 0.2, y: 0.02, tilt: 48, turn: -30, lift: [-0.115, -0.075, -0.04, -0.035, 0], slide: [0.03, 0.017, 0, 0, -0.03] }
  ];
  var TALL = [
    { from: 0.88, to: 1.14, size: 0.98, x: 0.0, y: -0.1, tilt: 54, turn: -30, lift: [-0.17, -0.09, 0, 0.04, 0.2], slide: [0, 0, 0, 0, 0] },
    { from: 1.38, to: 1.72, size: 1.36, x: 0.03, y: -0.08, tilt: 44, turn: -20, lift: [-0.1, 0, 0.75, 0.9, 1.3], slide: [0.04, 0, 0.1, 0.1, 0.1] },
    { from: 1.94, to: 2.22, size: 1.36, x: 0.03, y: -0.115, tilt: 44, turn: -20, lift: [-0.115, -0.06, 0, 0.03, 1.2], slide: [0.06, 0.03, 0, 0, 0.1] },
    { from: 2.42, to: 2.58, size: 1.36, x: 0.03, y: -0.105, tilt: 44, turn: -20, lift: [-0.1, -0.06, -0.03, -0.025, 0], slide: [0.06, 0.05, 0.02, 0.02, 0] }
  ];
  var OPEN = 0.36, SHUT = 2.98;

  function resolve(key) {
    var a = Math.abs(key.turn) * Math.PI / 180, b = key.tilt * Math.PI / 180;
    var s = key.tilt ? key.size * W / (W * Math.cos(a) + H * Math.sin(a)) : 1;
    if (key.tilt) s = Math.min(s, 0.72 * H / ((W * Math.sin(a) + H * Math.cos(a)) * Math.cos(b)));
    var y = key.y * H;
    /* stacked layout: the lowest corner of the lowest sheet stays clear of the text below it */
    if (key.tilt && tall) {
      for (var i = 0; i < 40; i++) {
        var low = H / 2 + y + ((W * Math.sin(a) + H * Math.cos(a)) / 2 + Math.abs(key.slide[0]) * W * Math.sin(a) * -1) * Math.cos(b) * s - key.lift[0] * H;
        if (low <= textTop - 14) break;
        s *= 0.985; y -= H * 0.0025;
      }
    }
    return {
      from: key.from, to: key.to, s: s, x: key.x * W, y: y, tilt: key.tilt, turn: key.turn,
      z: key.lift.map(function (l) { return key.tilt ? l * H / (s * Math.sin(b)) : 0; }),
      slide: key.slide.map(function (d) { return d * W; })
    };
  }

  function measure(view) {
    W = view.W; H = view.H; tall = view.tall;
    screenful = byId("method").offsetTop - poster.offsetTop || H; /* the stage can be taller than a short viewport */
    textTop = Math.min.apply(null, acts.map(function (act) { return act.el.offsetTop; }));
    keys = (tall ? TALL : WIDE).map(function (key, i) {
      if (i === 0) { var tops = textTop; textTop = intro.offsetTop; key = resolve(key); textTop = tops; return key; }
      return resolve(key);
    });
    keys.unshift(Object.assign(resolve(FLAT), { from: 0, to: OPEN }));
    keys.push(Object.assign(resolve(FLAT), { from: SHUT, to: 99 }));
    patterns.measure(view);
    acts.forEach(function (act) {
      var title = act.el.querySelector(".act-title");
      var range = document.createRange();
      range.selectNodeContents(title);
      act.height = act.el.offsetHeight;
      act.titleHeight = title.offsetHeight;
      act.titleRight = act.el.offsetLeft + range.getBoundingClientRect().width;
    });
  }

  function poseAt(v) {
    var i = 0;
    while (i < keys.length - 2 && v >= keys[i + 1].from) i++;
    var a = keys[i], b = keys[i + 1], t = ramp(v, a.to, b.from);
    var blend = function (x, y) { return mix(x, y, t); };
    return {
      s: blend(a.s, b.s), x: blend(a.x, b.x), y: blend(a.y, b.y), tilt: blend(a.tilt, b.tilt), turn: blend(a.turn, b.turn),
      z: a.z.map(function (z, n) { return blend(z, b.z[n]); }),
      slide: a.slide.map(function (d, n) { return blend(d, b.slide[n]); }),
      explode: i === 0 ? t : i === keys.length - 2 ? 1 - t : 1
    };
  }

  /* screen position of the left-most corner of a sheet */
  function corner(pose, name) {
    var n = NAMES.indexOf(name), a = pose.turn * Math.PI / 180, b = pose.tilt * Math.PI / 180;
    var x = -W / 2 + pose.slide[n], y = -H / 2;
    var rx = x * Math.cos(a) - y * Math.sin(a), ry = x * Math.sin(a) + y * Math.cos(a);
    return { x: W / 2 + pose.x + rx * pose.s, y: H / 2 + pose.y + (ry * Math.cos(b) - pose.z[n] * Math.sin(b)) * pose.s };
  }

  /* show a plate's print and hide what it replaces. without WebGL a pre-rendered print fades in */
  function plate(name, amount, plain, word, now, animated, flat) {
    var canvas = canvases[name], ready = false, opacity = 0;
    if (!patterns.live) opacity = flat;
    else if (amount !== plain) {
      ready = patterns.print(name, amount, word, now, animated);
      opacity = ready ? 1 : 0;
    } else patterns.release(name);
    canvas.style.opacity = opacity;
    canvas.style.visibility = opacity > 0.004 ? "visible" : "hidden";
    return patterns.live ? opacity : flat;
  }

  function drawPatterns(v, explode, now) {
    var word = v < 1.7 ? ".word-first" : ".word-last";

    /* signal: the word dissolves into open water and settles back into itself */
    var settled = v < 1.35 ? 1 - ramp(v, 0.9, 1.26) : clamp((v - 1.4) / 0.28, 0, 1);
    var signal = plate("signal", settled, 1, ".word-first", now, true, ramp(v, 1.0, 1.25) * (1 - ramp(v, 1.6, 1.7)));
    /* the words change places while the top sheet covers them */
    var last = v > 2.46;
    wordFirst.style.opacity = last ? 0 : 1 - signal;
    wordLast.style.opacity = v > 2.8 ? 1 : 0;

    /* system: squares climb over the plate, halve, halve again, and are stone */
    var lattice = v < 1.92 ? 3 * (1 - clamp((v - 1.72) / 0.18, 0, 1)) : clamp((v - 1.96) / 0.26, 0, 1) * 3;
    var system = plate("system", lattice, 3, "", now, true, ramp(v, 1.76, 1.88) * (1 - ramp(v, 2.08, 2.2)));
    stone.style.opacity = 1 - system;

    /* surface: the picture itself, screened. coarse while lifted, a photograph once pressed */
    var top = patterns.steps();
    var screened = v < 1.7 ? top * (1 - clamp((v - OPEN) / 0.46, 0, 1))
      : ramp(v, 2.46, 2.6) * 0.5 + clamp((v - 2.58) / 0.37, 0, 1) * (top - 0.5);
    var gone = v > 1.42 && v < 2.2;
    if (gone) patterns.prepare("surface", v < 1.7 ? ".word-first" : ".word-last");
    var shown = explode < 0.001 || gone ? 0 : 1;
    var k = plate("surface", shown ? screened : -1, -1, word, now, false, shown);
    canvases.surface.style.opacity = k * ramp(explode, 0, patterns.live ? 0.02 : 0.4);
    return (signal && patterns.live) || (system && patterns.live);
  }

  function drawPoster(v, now) {
    var pose = poseAt(v), explode = pose.explode;
    scene.style.transform = explode < 0.0005 ? "none" :
      "translate3d(" + pose.x + "px," + pose.y + "px,0) scale3d(" + pose.s + "," + pose.s + "," + pose.s + ") rotateX(" +
      pose.tilt + "deg) rotateZ(" + pose.turn + "deg)";

    var near = 1 - ramp(explode, 0, 0.12);
    NAMES.forEach(function (name, n) {
      var dx = name === "type" ? pointer.x * -12 * near : name === "figure" ? pointer.x * 3 * near : 0;
      var dy = name === "type" ? pointer.y * -7 * near : 0;
      planes[name].style.transform = "translate3d(" + (pose.slide[n] + dx) + "px," + dy + "px," + pose.z[n] + "px)";
      if (!tall || name !== "figure") setVar(planes[name], "--edge", ramp(explode, 0.02, 0.3).toFixed(2));
    });
    /* the word gets its own film of cobalt as soon as it leaves the sky */
    ground.style.opacity = ramp(explode, 0, 0.1);

    var moving = drawPatterns(v, explode, now);

    var copy = 1 - ramp(v, 0.38, 0.5);
    heroCopy.style.opacity = copy;
    heroCopy.style.visibility = copy < 0.02 ? "hidden" : "";
    closingCopy.style.opacity = ramp(v, 2.96, 3.04);

    var introK = ramp(v, 0.76, 0.86) * (1 - ramp(v, 1.16, 1.26));
    intro.style.opacity = introK;
    intro.style.transform = "translate3d(0," + (Math.max(0, screenful - window.scrollY) * -1 + (v < 1.05 ? 1 - introK : introK - 1) * 32) + "px,0)";

    var strongest = 0, active = null;
    acts.forEach(function (act) {
      var k = ramp(v, act.from, act.from + 0.08) * (1 - ramp(v, act.to - 0.08, act.to));
      if (k > strongest) { strongest = k; active = act; }
      act.el.style.opacity = k;
      var drift = v < (act.from + act.to) / 2 ? (1 - k) * 26 : (1 - k) * -20;
      if (!tall) {
        act.anchor = corner(pose, act.sheet);
        drift += Math.min(act.anchor.y - act.titleHeight * 0.62, H - act.height - 12);
      }
      act.el.style.transform = "translate3d(0," + drift + "px,0)";
    });

    if (active && !tall) {
      var c = active.anchor, x0 = active.titleRight + 18;
      leader.style.opacity = strongest;
      leader.style.transform = "translate3d(" + x0 + "px," + c.y + "px,0) scaleX(" + Math.max(0, (c.x - x0) / 100) * strongest + ")";
    } else leader.style.opacity = 0;
    wired.view.explode = explode;
    return moving;
  }

  /* the method opens on a settled stack with its title in full */
  if (wired.anchor) wired.anchor("method", function () { return poster.offsetTop + screenful; });

  wired.addScene({
    measure: measure,
    draw: function (view) {
      var visible = view.y < poster.offsetTop + poster.offsetHeight;
      if (visible !== onScreen) {
        onScreen = visible;
        poster.classList.toggle("is-live", visible);
        if (!visible) Object.keys(canvases).forEach(patterns.release);
      }
      if (visible) return drawPoster(view.smooth / screenful, view.now || performance.now());
      view.explode = 0;
      return false;
    }
  });
})();
