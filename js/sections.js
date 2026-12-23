// wired.rs: the quiet half of the page: standard, manifesto, contact

(function () {
  "use strict";

  var wired = window.WIRED;
  if (!wired.motion) return;
  var byId = wired.byId, clamp = wired.clamp, mix = wired.mix, ramp = wired.ramp;

  var standard = byId("standard-section");
  var standardClosing = byId("standard-closing");
  var walker = byId("walker");
  var shadows = document.querySelectorAll("#walker .shadow");
  var standardCopy = standard.querySelector(".standard-copy");
  var prints = byId("prints");
  var plaza = byId("plaza");
  var quote = byId("quote");
  var contact = byId("contact");

  var W, H, tall, band;
  var tiles = [], grid, copyEdge;

  for (var i = 0; i < 15; i++) {
    var tile = document.createElement("div");
    tile.className = "print";
    tile.style.backgroundPosition = (i % 5) * 25 + "% " + Math.floor(i / 5) * 50 + "%";
    prints.appendChild(tile);
    tiles.push(tile);
  }

  function measure(view) {
    W = view.W; H = view.H; tall = view.tall;
    /* the header is always there: everything is set in the room below it */
    band = document.querySelector(".header").offsetHeight;
    var room = H - band;

    /* the edge of the words the prints may never cross: their top on a tall page, their right side on a wide one */
    copyEdge = tall ? H - standardCopy.offsetHeight : Math.max.apply(null, [].map.call(standardCopy.children, function (line) {
      return line.getBoundingClientRect().right;
    }));

    /* prints: the pile keeps the crop ratio of a single tank */
    var ratio = 284 / 318;
    var h = tall ? Math.min(room * 0.6, copyEdge - band - 34, (W - 40) / ratio) : Math.min(room * 0.86, Math.min(W * 0.46, W * 0.95 - copyEdge - 30) / ratio);
    var w = h * ratio;
    var cols = tall ? 3 : 5, rows = 15 / cols, gap = tall ? 3 : 6;
    var cw = Math.max((W - gap * (cols - 1)) / cols, ((room - gap * (rows - 1)) / rows) * ratio);
    var ch = cw / ratio;
    grid = {
      w: w, h: h, cols: cols, gap: gap, scale: cw / w, cw: cw, ch: ch,
      left: (W - cw * cols - gap * (cols - 1)) / 2, top: band + Math.min(0, (room - ch * rows - gap * (rows - 1)) / 2),
      x: tall ? (W - w) / 2 : W - w - W * 0.05, y: band + (tall ? 14 : (room - h) / 2),
      edge: tall ? 4 : 7, sheet: tall ? 1.2 : 3
    };
    tiles.forEach(function (t) { t.style.width = w + "px"; t.style.height = h + "px"; });
  }

  /* the long side closes like a drawer, sheet onto sheet, away from the title;
     the short side follows; the squared pile grows, then averages into one print */
  function drawPrints(top, height) {
    var p = clamp(-top / (height - H), 0, 1);
    var close = clamp(p / 0.44, 0, 1);
    var fold = ramp(p, 0.42, 0.6), grow = ramp(p, 0.54, 0.76), blend = ramp(p, 0.76, 0.93);
    var stepX = grid.cw + grid.gap, stepY = grid.ch + grid.gap, e = grid.edge;
    standardClosing.style.opacity = ramp(p, 0.84, 0.94);
    /* the words only appear in space the closing prints have already left */
    var clear = tall
      ? copyEdge - (grid.top + mix(4 * stepY, 4 * e, close) + grid.ch)
      : grid.left + mix(0, 4 * (stepX - e), close) - copyEdge;
    standardCopy.style.opacity = ramp(clear, 8, tall ? H * 0.16 : W * 0.14);
    tiles.forEach(function (el, index) {
      var col = index % grid.cols, row = Math.floor(index / grid.cols);
      var x = grid.left + col * stepX, y = grid.top + row * stepY, rank, down;
      if (tall) {
        var last = 4 - row;
        rank = col * 5 + last; down = -1;
        y = Math.min(y, grid.top + mix(4 * stepY, 4 * e, close) - last * e);
        x = mix(x, grid.left + stepX + (col - 1) * e, fold);
      } else {
        rank = row * 5 + col; down = 1;
        x = Math.max(x, grid.left + mix(0, 4 * (stepX - e), close) + col * e);
        y = mix(y, grid.top + stepY + (row - 1) * e, fold);
      }
      var fan = grid.sheet * (rank - 4) * (1 - blend);
      x = mix(x, grid.x + fan, grow);
      y = mix(y, grid.y + fan * down * 0.8, grow);
      el.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + mix(grid.scale, 1, grow) + ")";
      /* the nth sheet from the bottom at 1/n is an exact average: all fifteen weigh the same */
      el.style.opacity = mix(1, 1 / (15 - rank), blend);
      el.style.zIndex = 15 - rank;
    });
  }

  /* the sun goes down as the section arrives: the shadow lengthens until it reaches the button */
  function drawShadow(lag) {
    var box = walker.getBoundingClientRect();
    if (box.top > H * 1.2 || box.bottom < 0) return;
    var s = mix(0.22, 1, ramp((box.bottom + lag) / H, 1.02, 0.8));
    shadows.forEach(function (shadow) { shadow.style.transform = "scale(" + s + ")"; });
  }

  wired.addScene({
    measure: measure,
    draw: function (view) {
      var box = standard.getBoundingClientRect();
      if (box.top < H && box.bottom > 0) drawPrints(box.top + view.lag, box.height);
      var pb = plaza.getBoundingClientRect();
      if (pb.top < H && pb.bottom > 0) {
        /* the line is already readable on the way in; the word is up before the plaza is */
        var rise = clamp(((pb.bottom + view.lag - H) / pb.height - 0.25) / 0.6, 0, 1);
        quote.style.transform = "translate3d(0," + rise * 44 + "%,0)";
      }
      drawShadow(view.lag);
    }
  });
  /* where a link should land: a settled frame, clear of the header */
  function pageTop(el) { return el.getBoundingClientRect().top + window.scrollY; }
  wired.anchor("standard", function () { return pageTop(standard) + standard.offsetHeight - H; });
  wired.anchor("manifesto", function () { return pageTop(plaza) - band; });
  wired.anchor("contact", function () { return pageTop(contact); });

  wired.start();
})();
