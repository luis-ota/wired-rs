// wired.rs: protocol 7, the hidden layer (type "lain")

(function () {
  "use strict";

  var wired = window.WIRED;
  var root = wired.root, byId = wired.byId, clamp = wired.clamp;

  var INK = "#0e0e14", PAPER = "#f3f1eb";
  var TARGET = "lain";
  /* the seven, in a unit box 0.78 wide and 1 tall */
  var SEVEN = [[0, 0], [1, 0], [1, 0.17], [0.57, 1], [0.24, 1], [0.69, 0.19], [0, 0.19]];
  var CELL = 3;

  var layer = byId("protocol");
  var closeButton = byId("protocol-close");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var typed = "", open = false, returnTo = null;
  var canvas = null, ctx = null, plate = null, walker = null, silhouette = null;
  var raf = 0, opened = 0, painted = 0;
  var behind = [].slice.call(document.body.children).filter(function (el) {
    return el !== layer && el.tagName !== "SCRIPT";
  });

  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  /* three box passes over a coverage grid: the relief gets rounded walls */
  function blur(data, w, h, r) {
    var tmp = new Float32Array(w * h);
    function pass(src, dst, count, length, along, across) {
      for (var j = 0; j < count; j++) {
        var sum = 0, base = j * across, i;
        for (i = -r; i <= r; i++) sum += src[base + clamp(i, 0, length - 1) * along];
        for (i = 0; i < length; i++) {
          dst[base + i * along] = sum / (2 * r + 1);
          sum += src[base + Math.min(length - 1, i + r + 1) * along] - src[base + Math.max(0, i - r) * along];
        }
      }
    }
    for (var n = 0; n < 3; n++) {
      pass(data, tmp, h, w, 1, w);
      pass(tmp, data, w, h, w, 1);
    }
  }

  /* where the engraving sits: beside the text on wide screens, between it on tall ones */
  function compose() {
    var W = layer.clientWidth, H = layer.clientHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var head = byId("protocol-title").getBoundingClientRect();
    var body = layer.querySelector(".protocol-body").getBoundingClientRect();
    var wide = W / H > 1;
    var p = { W: W, H: H, wide: wide };
    p.gap = clamp(Math.min(H, W * 1.4) / 74, 7.5, 14);
    if (wide) {
      p.x0 = Math.max(head.right, body.right) + 16;
      p.x1 = W; p.y0 = -p.gap; p.y1 = H + p.gap;
      p.fade = Math.min(150, (W - p.x0) * 0.16);
      p.gh = Math.min(H * 0.8, (W - p.x0 - p.fade) * 0.94 / 0.78);
      p.gw = p.gh * 0.78;
      p.gx = p.x0 + p.fade + (W - p.x0 - p.fade - p.gw) * 0.5;
      p.gy = (H - p.gh) * 0.5 + p.gap * 1.6;
    } else {
      p.x0 = 0; p.x1 = W;
      p.y0 = head.bottom + 8; p.y1 = body.top - 12;
      p.fade = Math.min(64, (p.y1 - p.y0) * 0.14);
      p.gh = Math.min((p.y1 - p.y0 - p.fade) * 0.96, W * 0.8 / 0.78);
      p.gw = p.gh * 0.78;
      p.gx = (W - p.gw) * 0.5;
      p.gy = (p.y0 + p.y1 - p.gh) * 0.5 + p.gap * 1.6;
    }
    p.rise = p.gap * 3.1;

    var mw = Math.ceil(W / CELL), mh = Math.ceil(H / CELL);
    var sheet = document.createElement("canvas");
    sheet.width = mw; sheet.height = mh;
    var pen = sheet.getContext("2d", { willReadFrequently: true });
    pen.beginPath();
    SEVEN.forEach(function (pt, i) {
      pen[i ? "lineTo" : "moveTo"]((p.gx + pt[0] * p.gw) / CELL, (p.gy + pt[1] * p.gh) / CELL);
    });
    pen.fill();
    var alpha = pen.getImageData(0, 0, mw, mh).data;
    p.mask = new Float32Array(mw * mh);
    for (var i = 0; i < mw * mh; i++) p.mask[i] = alpha[i * 4 + 3] / 255;
    blur(p.mask, mw, mh, Math.max(1, Math.round(p.gap * 0.3 / CELL)));
    p.mw = mw; p.mh = mh;
    plate = p;
  }

  function relief(x, y) {
    var p = plate;
    var fx = clamp(x / CELL - 0.5, 0, p.mw - 1.001), fy = clamp(y / CELL - 0.5, 0, p.mh - 1.001);
    var ix = fx | 0, iy = fy | 0, a = fx - ix, b = fy - iy, i = iy * p.mw + ix, m = p.mask;
    return (m[i] * (1 - a) + m[i + 1] * a) * (1 - b) + (m[i + p.mw] * (1 - a) + m[i + p.mw + 1] * a) * b;
  }

  function print(seconds, lift) {
    var p = plate, gap = p.gap, step = 4;
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, p.W, p.H);
    var rise = p.rise * lift * (1 + 0.13 * Math.sin(seconds * 0.7));
    var count = Math.ceil((p.x1 - p.x0) / step) + 1;
    var ys = new Float32Array(count), half = new Float32Array(count);

    /* far to near: each line hides what runs beneath it */
    for (var y0 = p.y0 + gap * 0.5; y0 < p.y1 + (p.wide ? rise : 0); y0 += gap) {
      var edge = p.wide ? 1 : 0.45 + 0.55 * smooth((y0 - p.y0) / p.fade) * smooth((p.y1 - y0) / p.fade);
      var k, x, g, weight;
      for (k = 0; k < count; k++) {
        x = Math.min(p.x1, p.x0 + k * step);
        g = relief(x, y0);
        weight = p.wide ? 0.4 + 0.6 * smooth((x - p.x0) / p.fade) : edge;
        var swell = Math.sin(x * 0.0065 + y0 * 0.021 + seconds * 0.55) * 0.34 +
          Math.sin(x * 0.0138 - y0 * 0.0093 - seconds * 0.37) * 0.2;
        ys[k] = y0 - rise * g + gap * swell * (1 - 0.85 * g);
        half[k] = gap * (0.065 + 0.23 * smooth(g) + 0.018 * Math.sin(x * 0.004 - y0 * 0.03 + seconds * 0.4)) * weight;
      }
      ctx.beginPath();
      ctx.moveTo(p.x0, ys[0]);
      for (k = 1; k < count; k++) ctx.lineTo(Math.min(p.x1, p.x0 + k * step), ys[k]);
      ctx.lineTo(p.x1, y0 + gap * 2);
      ctx.lineTo(p.x0, y0 + gap * 2);
      ctx.fillStyle = INK;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(p.x0, ys[0] - half[0]);
      for (k = 1; k < count; k++) ctx.lineTo(Math.min(p.x1, p.x0 + k * step), ys[k] - half[k]);
      for (k = count - 1; k >= 0; k--) ctx.lineTo(Math.min(p.x1, p.x0 + k * step), ys[k] + half[k]);
      ctx.fillStyle = PAPER;
      ctx.fill();
    }
    stand();
  }

  /* the solitary figure, printed in negative, with an ink reserve cut around it */
  function stand() {
    if (!silhouette) return;
    var p = plate;
    var h = clamp(p.gh * 0.15, 48, 132), w = h * silhouette.paper.width / silhouette.paper.height;
    var x = p.gx + p.gw * 0.07 - w * 0.5, y = p.gy + p.gh - h - p.rise * 0.35;
    var r = p.gap * 0.55;
    for (var a = 0; a < 16; a++) {
      ctx.drawImage(silhouette.ink, x + Math.cos(a * Math.PI / 8) * r, y + Math.sin(a * Math.PI / 8) * r, w, h);
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(x + w * 1.5, y + h, w * 2, p.gap * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(silhouette.paper, x, y, w, h);
  }

  function tint(color) {
    var c = document.createElement("canvas");
    c.width = walker.naturalWidth; c.height = walker.naturalHeight;
    var pen = c.getContext("2d");
    pen.drawImage(walker, 0, 0);
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = color;
    pen.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function render(now) {
    if (!open) return;
    if (calm.matches) { print(0, 1); return; }
    raf = requestAnimationFrame(render);
    if (now - painted < 30) return;
    painted = now;
    if (!opened) opened = now;
    var t = (now - opened) / 1000;
    print(t, smooth(t / 1.4));
  }

  function redraw() {
    if (!open) return;
    cancelAnimationFrame(raf);
    compose();
    painted = 0;
    raf = requestAnimationFrame(render);
  }

  function show() {
    if (open) return;
    open = true;
    returnTo = document.activeElement;
    canvas = document.createElement("canvas");
    canvas.className = "engraving";
    canvas.setAttribute("aria-hidden", "true");
    ctx = canvas.getContext("2d");
    layer.insertBefore(canvas, layer.firstChild);
    layer.hidden = false;
    root.style.overflow = "hidden";
    behind.forEach(function (el) { el.inert = true; });
    byId("protocol-title").focus({ preventScroll: true });
    opened = 0;
    redraw();
    if (!walker) {
      walker = new Image();
      walker.onload = function () {
        silhouette = { paper: tint(PAPER), ink: tint(INK) };
        if (open && calm.matches) redraw();
      };
      walker.src = "assets/figure.webp";
    }
  }

  function hide() {
    if (!open) return;
    open = false;
    typed = "";
    cancelAnimationFrame(raf);
    canvas.width = canvas.height = 0;
    layer.removeChild(canvas);
    canvas = ctx = plate = null;
    layer.hidden = true;
    root.style.overflow = "";
    behind.forEach(function (el) { el.inert = false; });
    if (returnTo && returnTo !== document.body && returnTo.focus) returnTo.focus({ preventScroll: true });
    else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  document.addEventListener("keydown", function (e) {
    if (open) {
      if (e.key === "Escape") { e.preventDefault(); hide(); }
      /* one control inside: tab stays on it */
      if (e.key === "Tab") { e.preventDefault(); closeButton.focus(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || document.querySelector("dialog[open]")) return;
    var key = e.key.toLowerCase();
    typed = key === TARGET[typed.length] ? typed + key : key === TARGET[0] ? key : "";
    if (typed === TARGET) show();
  });
  layer.addEventListener("click", hide);
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("#connected")) show();
  });
  window.addEventListener("resize", redraw);
  document.addEventListener("langchange", redraw);
})();
