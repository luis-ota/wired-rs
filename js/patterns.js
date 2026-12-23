// wired.rs: living patterns, printed on the plates by one shared WebGL2 renderer.
// Each plate owns a plain 2D canvas; the picture is copied into it and CSS 3D does the rest.

(function () {
  "use strict";

  var wired = window.WIRED;
  if (!wired.motion) return;

  var VERTEX = "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}";

  var HEAD = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;      // plate size, plane px
uniform float uScale;   // backing px per plane px
uniform float uTime;
uniform float uAmount;  // progress of the pattern, see each plate
uniform float uPeriod;  // coarsest period, plane px
uniform sampler2D uSource;
const float TAU = 6.2831853;
const vec3 PAPER = vec3(0.9529, 0.9451, 0.9216);
vec2 plane() { return vec2(gl_FragCoord.x, uRes.y * uScale - gl_FragCoord.y) / uScale; }
vec4 source(vec2 p, float span) {
  return textureLod(uSource, p / uRes, log2(max(1.0, span * uScale)));
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`;

  /* signal. source: the word, as alpha. amount 0: open water, 1: the word itself */
  var SIGNAL = HEAD + `
float interference(vec2 p) {
  vec2 q = p / max(uRes.y, 620.0);
  float ar = uRes.x / max(uRes.y, 620.0);
  float a = sin(length(q - vec2(ar * 0.80, 0.20)) * 15.0 - uTime * 0.9);
  float b = sin(length(q - vec2(ar * 0.18, 1.10)) * 12.0 - uTime * 0.7);
  float c = sin(length(q - vec2(ar * 1.15, 0.95)) * 9.0 + uTime * 0.5);
  return (a + b + 0.7 * c) / 2.7;
}
void main() {
  vec2 p = plane();
  float a = interference(p);
  float loose = 1.0 - smoothstep(0.0, 0.8, uAmount);
  float soft = source(p, uPeriod * mix(0.8, 4.0, loose)).a;
  float crisp = source(p, 1.0).a;
  float form = smoothstep(0.12, 0.62, uAmount);
  float y = p.y + a * uPeriod * 2.6 * loose - soft * uPeriod * 2.2 * form * loose;
  float inside = mix(soft, crisp, smoothstep(0.45, 0.8, uAmount));
  float open = 0.27 + 0.17 * a;
  float duty = mix(open, mix(open * 0.42, 0.74, inside), form);
  duty = mix(duty, inside * 1.12, smoothstep(0.66, 1.0, uAmount));
  float v = y / uPeriod;
  float line = abs(fract(v) - 0.5) * 2.0;
  float w = min(fwidth(v) * 2.0, 0.6);
  float ink = duty > 1.0 ? 1.0 : smoothstep(duty + w * 0.5, duty - w * 0.5, line) * smoothstep(0.0, 0.05, duty);
  ink = mix(ink, crisp, smoothstep(0.93, 1.0, uAmount));
  outColor = vec4(PAPER, 1.0) * ink;
}`;

  /* system. source: the stone, with alpha. amount 0: coarse lattice, 3: the photograph */
  var SYSTEM = HEAD + `
void main() {
  vec2 p = plane();
  vec2 base = vec2(0.0, uRes.y);
  float size = uPeriod;
  vec2 centre = (floor((p - base) / size) + 0.5) * size + base;
  vec2 block = floor((p - base) / uPeriod);
  /* the front climbs in treads, left to right */
  float tread = (block.x + floor(-block.y * 1.5)) / (uRes.x / uPeriod + 1.5 * uRes.y / uPeriod);
  float level = uAmount - tread * 0.95;
  float n = 0.0;
  for (int i = 0; i < 2; i++) {
    if (level < float(i) + 0.55 + 0.18 * hash(centre)) break;
    size *= 0.5; n += 1.0;
    centre = (floor((p - base) / size) + 0.5) * size + base;
  }
  if (level > 2.02) { outColor = source(p, 1.0); return; }
  vec4 s = source(centre, size * 0.7);
  bool built = s.a > 0.4;
  vec3 col = s.rgb / max(s.a, 0.01);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  /* four sizes of square and nothing in between */
  float tone = floor(clamp(1.12 - l, 0.0, 0.999) * 4.0) / 4.0;
  if (!built) {
    /* open sky is a flight of cobalt steps */
    float rows = ceil(uRes.y / uPeriod);
    float climb = -block.y - 1.0 - floor(block.x / 3.0);
    tone = clamp(floor(climb / rows * 7.0) / 5.0, -0.6, 1.0);
    col = vec3(0.1216, 0.2706, 0.8784);
  }
  float wave = 0.5 + 0.5 * sin((block.x - block.y) * 0.8 - uTime * 1.3);
  float fill = built ? mix(0.6 + 0.4 * tone, 0.9, n * 0.3) : 0.5 + 0.4 * tone;
  fill += 0.09 * wave * (1.0 - n * 0.4);
  vec2 f = abs(p - centre);
  float d = max(f.x, f.y) - 0.5 * size * min(fill, 0.96);
  float ink = clamp(0.5 - d * uScale, 0.0, 1.0);
  outColor = vec4(mix(PAPER, col, ink), 1.0);
}`;

  /* surface. source: the whole picture. each step of amount adds a dot between every four,
     so the screen gets finer without ever sliding. last step: the photograph */
  var SURFACE = HEAD + `
uniform float uSteps;
uniform vec2 uFocus;
float reach(vec3 c, float fine) {
  float l = dot(c, vec3(0.299, 0.587, 0.114)) - 0.5 * max(0.0, c.r - c.b - 0.05); /* sunlit stone needs ink too */
  return mix(clamp(1.12 * sqrt(1.0 - l) - 0.30, 0.0, 0.70), 0.70, fine);
}
void main() {
  vec2 p = plane();
  float at = min(uAmount, uSteps - 0.0001);
  float n = floor(at), grow = smoothstep(0.1, 0.9, fract(at));
  float pitch = uPeriod * pow(0.70710678, n);
  float turn = 0.78539816 * (1.0 - mod(n, 2.0));
  mat2 r = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
  vec2 q = r * (p - uFocus) / pitch;
  float fine = smoothstep(uSteps - 0.8, uSteps + 0.7, uAmount);
  vec2 nodeA = floor(q + 0.5), nodeB = floor(q) + 0.5;
  float next = 0.70710678, span = pitch * 0.6 * mix(1.0, next, grow);
  vec3 a = source(uFocus + nodeA * pitch * r, span).rgb;
  vec3 b = source(uFocus + nodeB * pitch * r, span).rgb;
  float ra = reach(a, fine) * mix(1.0, next, grow);
  float rb = reach(b, fine) * next * grow;
  float da = length(q - nodeA) - ra, db = length(q - nodeB) - rb;
  bool first = da < db;
  float ink = clamp(0.5 - (first ? da : db) * pitch * uScale, 0.0, 1.0);
  ink *= step(0.03, first ? ra : rb);
  vec3 col = mix(PAPER, first ? a : b, ink);
  outColor = vec4(mix(col, source(p, 1.0).rgb, smoothstep(uSteps, uSteps + 1.0, uAmount)), 1.0);
}`;

  var plates = {};
  [["signal", SIGNAL], ["system", SYSTEM], ["surface", SURFACE]].forEach(function (entry) {
    plates[entry[0]] = {
      fragment: entry[1], canvas: document.querySelector("#scene .pattern-" + entry[0]),
      ctx: null, texture: null, version: "", key: "", time: -1e9
    };
  });

  var glCanvas = document.createElement("canvas");
  var gl = null, W = 0, H = 0, scale = 1, tall = false, geometry = 0;
  var art = {}, api;

  function compile(type, text) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    return shader;
  }

  function setup() {
    gl = glCanvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) return false;
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    var vertex = compile(gl.VERTEX_SHADER, VERTEX);
    return Object.keys(plates).every(function (name) {
      var plate = plates[name], program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, plate.fragment));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      plate.program = program;
      plate.at = {};
      ["uRes", "uScale", "uTime", "uAmount", "uPeriod", "uSteps", "uFocus"].forEach(function (u) {
        plate.at[u] = gl.getUniformLocation(program, u);
      });
      plate.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, plate.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      plate.version = plate.key = "";
      return true;
    });
  }

  /* without WebGL the plates carry pre-rendered prints instead */
  function setLive(live) {
    api.live = live;
    wired.root.classList.toggle("flat-patterns", !live);
    Object.keys(plates).forEach(function (name) { release(plates[name]); });
    if (wired.wake) wired.wake();
  }

  function release(plate) {
    if (!plate.ctx) return;
    plate.canvas.width = plate.canvas.height = 0;
    plate.ctx = null;
    plate.key = "";
  }

  /* ---------- sources: the picture, redrawn flat from the page's own layout ---------- */
  function load(el) {
    var match = /url\("?([^")]+)"?\)/.exec(getComputedStyle(el).backgroundImage);
    if (!match) return null;
    var src = match[1];
    if (!art[src]) {
      art[src] = new Image();
      art[src].onload = function () { geometry++; warm(); if (wired.wake) wired.wake(); };
      art[src].src = src;
    }
    return art[src];
  }
  function drawArt(ctx, selector) {
    var el = document.querySelector("#scene " + selector), image = load(el);
    if (!image || !image.complete || !image.naturalWidth) return false;
    ctx.drawImage(image, el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight);
    return true;
  }
  function drawWord(ctx, selector) {
    var word = document.querySelector("#scene " + selector);
    ctx.fillStyle = "#f3f1eb";
    ctx.textBaseline = "alphabetic";
    [].forEach.call(word.querySelectorAll("span"), function (el) {
      var style = getComputedStyle(el), text = el.textContent;
      ctx.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
      var m = ctx.measureText(text), spacing = parseFloat(style.letterSpacing) || 0;
      var x = word.offsetLeft + el.offsetLeft;
      var y = word.offsetTop + el.offsetTop + (el.offsetHeight + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      /* glyph by glyph: letter-spacing on canvas is not supported everywhere */
      for (var i = 0; i < text.length; i++) {
        var before = ctx.measureText(text.slice(0, i + 1)).width - ctx.measureText(text[i]).width;
        ctx.fillText(text[i], x + before + i * spacing, y);
      }
    });
  }
  var DRAW = {
    signal: function (ctx, word) { drawWord(ctx, word); return true; },
    system: function (ctx) { return drawArt(ctx, ".art-architecture"); },
    surface: function (ctx, word) {
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#1b3fd3"); sky.addColorStop(0.55, "#1f45e0"); sky.addColorStop(1, "#2b53ec");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      drawWord(ctx, word);
      return drawArt(ctx, ".art-architecture") && drawArt(ctx, ".art-figure");
    }
  };

  function updateSource(name, word) {
    var plate = plates[name], version = geometry + word;
    if (plate.version === version) return true;
    var sheet = document.createElement("canvas");
    sheet.width = glCanvas.width;
    sheet.height = glCanvas.height;
    var ctx = sheet.getContext("2d");
    ctx.scale(sheet.width / W, sheet.height / H);
    if (!DRAW[name](ctx, word)) return false;
    gl.bindTexture(gl.TEXTURE_2D, plate.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    plate.version = version;
    plate.key = "";
    return true;
  }

  /* build the sources one at a time while nothing else is happening, not in the middle of a scroll */
  var warming = 0;
  function warm() {
    clearTimeout(warming);
    warming = setTimeout(function next() {
      if (!api.live) return;
      var name = Object.keys(plates).filter(function (n) { return !plates[n].version; })[0];
      if (name && updateSource(name, name === "system" ? "" : ".word-first")) warming = setTimeout(next, 120);
    }, 400);
  }

  api = wired.patterns = {
    live: false,
    /* amount at which the surface screen has become the photograph */
    steps: function () { return (tall ? 4 : 5) + 1; },
    measure: function (view) {
      W = view.W; H = view.H; tall = view.tall;
      scale = Math.min(1, (Math.min(screen.width, screen.height) < 720 ? 960 : 1280) / Math.max(W, H));
      glCanvas.width = Math.round(W * scale);
      glCanvas.height = Math.round(H * scale);
      geometry++;
      warm();
    },
    /* have a source ready before its plate comes into view */
    prepare: function (name, word) { if (api.live) updateSource(name, word); },
    /* print one plate. animated plates redraw at 30fps, the others only when amount changes.
       returns false until the plate has something to show */
    print: function (name, amount, word, now, animated) {
      if (!api.live) return false;
      var plate = plates[name];
      if (!updateSource(name, word)) return false;
      var key = amount.toFixed(3) + word;
      if (key === plate.key && !(animated && now - plate.time > 32)) return true;
      plate.key = key;
      plate.time = now;
      if (!plate.ctx) {
        plate.canvas.width = glCanvas.width;
        plate.canvas.height = glCanvas.height;
        plate.ctx = plate.canvas.getContext("2d");
      }
      var period = name === "signal" ? (tall ? 13 : Math.max(16, W / 80))
        : name === "system" ? Math.max(48, W / (tall ? 7 : 22))
        : (tall ? Math.max(48, W / 8.1) : Math.max(68, W / 20));
      var at = plate.at;
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.useProgram(plate.program);
      gl.bindTexture(gl.TEXTURE_2D, plate.texture);
      gl.uniform2f(at.uRes, W, H);
      gl.uniform1f(at.uScale, glCanvas.width / W);
      gl.uniform1f(at.uTime, now / 1000 % 3600);
      gl.uniform1f(at.uAmount, amount);
      gl.uniform1f(at.uPeriod, period);
      gl.uniform1f(at.uSteps, tall ? 4 : 5);
      gl.uniform2f(at.uFocus, W * 0.53, H * 0.76);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      plate.ctx.clearRect(0, 0, glCanvas.width, glCanvas.height);
      plate.ctx.drawImage(glCanvas, 0, 0);
      return true;
    },
    /* hand the memory back while a plate is plain */
    release: function (name) { release(plates[name]); }
  };

  glCanvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); setLive(false); });
  glCanvas.addEventListener("webglcontextrestored", function () { setLive(setup()); });
  setLive(setup());
})();
