/* revamp.js : the small script of the "Peace of Mind" revamp. Loaded with defer, and only when the revamp flag is on
   (tools/add_revamp_flag.py). Every page reads and works in full without it.
   What it does: 1. tilts the first photograph of every page a little toward the pointer (at most 3 degrees up and down,
   4 degrees side to side), on a device with a mouse only, never for a reader who asks for less motion.
   2. lets each part of a page arrive as it is scrolled to: a part that starts below the screen is marked "rv-reveal"
   (hidden by css/revamp.css) and, when 15% of it is in view, "rv-in" (shown), with 120 ms between neighbours. A part
   already on screen when the page opens is left alone. With less motion asked, or without IntersectionObserver, nothing
   is ever hidden.
   What it reads: the pointer's place over .hero; where the parts of the page sit. What it writes: --rv-rx and --rv-ry
   on .hero-frame, the class "rv-tilt" on .hero, and the classes "rv-reveal" and "rv-in" and --rv-d on the parts.
   It keeps nothing and sends nothing. */
(function () {
  "use strict";
  var mq = window.matchMedia;
  if (!mq || mq("(prefers-reduced-motion: reduce)").matches || !mq("(hover: hover) and (pointer: fine)").matches) return;
  var hero = document.querySelector(".hero"), frame = hero && hero.querySelector(".hero-frame");
  if (!frame) return;
  var x = 0, y = 0, queued = false;
  function paint() {
    queued = false;
    frame.style.setProperty("--rv-rx", (-y * 3).toFixed(2) + "deg");
    frame.style.setProperty("--rv-ry", (x * 4).toFixed(2) + "deg");
  }
  hero.addEventListener("pointermove", function (e) {
    var r = hero.getBoundingClientRect();
    x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    hero.classList.add("rv-tilt");
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  }, { passive: true });
  hero.addEventListener("pointerleave", function () {
    x = 0; y = 0; hero.classList.remove("rv-tilt");
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  });
})();

(function () {
  "use strict";
  var mq = window.matchMedia;
  if (!mq || mq("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  var PARTS = ".hook, .narrow, .three-h, .three-tile, .cards > *, .drawing, .gl-stage, .proof-figure, .proof-words, .why-photo, " +
    ".faq-photo, .cb-words, .fleet-block, .doors, .how-fig, .fail-line, .how-game, .why-step, .split > *, .marks-card, .week > *, " +
    ".hub, .step-list li, .others li, .meet-top > *, .svc-card, .moment, .road-card, .tile, .close-words > *, .loop-in > *, " +
    ".foot-audit, .sy-end, main > section > .wrap > details";
  var all = [].slice.call(document.querySelectorAll(PARTS));
  /* a part inside another part arrives with it, not twice */
  var parts = all.filter(function (el) { for (var p = el.parentElement; p; p = p.parentElement) if (all.indexOf(p) >= 0) return false; return true; });
  /* The observer's first report says where every part sits, with no measuring from this script (a measure here would
     force the whole page to be laid out at once). A part reported out of view below the screen is hidden then; a part
     reported in view that was never hidden is left alone. */
  var armed = typeof WeakSet === "function" ? new WeakSet() : null;
  if (!armed) return;
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (x) {
      var el = x.target;
      if (!armed.has(el)) {
        if (x.isIntersecting || x.boundingClientRect.top < 0) { seen.unobserve(el); return; }
        var i = 0, s = el;
        while ((s = s.previousElementSibling)) if (parts.indexOf(s) >= 0) i++;
        el.style.setProperty("--rv-d", Math.min(i, 5) * 120 + "ms");
        el.classList.add("rv-reveal");
        armed.add(el);
        return;
      }
      if (!x.isIntersecting) return;
      seen.unobserve(el);
      el.classList.add("rv-in");
      /* once it has arrived the marks come off, so hovers and other motion are not delayed by the stagger */
      setTimeout(function () { el.classList.remove("rv-reveal", "rv-in"); el.style.removeProperty("--rv-d"); }, 1500);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -4% 0px" });
  parts.forEach(function (el) { seen.observe(el); });
})();

/* Scroll, after the sister site. 1. A thin line at the top edge grows with how far down the page the reader is, and
   follows the scroll with a little give. 2. A round button, shown after 900 px, brings him back to the top.
   3. A line sweeps across once when the page opens. 4. A big number ("18 years") counts up once when it is seen.
   5. The line of seven days fills, and a small truck travels the road of fleet sizes, as each is scrolled through.
   6. A mouse wheel moves the page in an eased glide.
   With less motion asked: no sweep, no counting, no give; the line and the button still work, the button jumps.
   What it reads: how far the page is scrolled, and where the two drawings sit while they are on screen.
   What it writes: its own elements (.rv-progress, .rv-top, .rv-sweep, .rv-tl-fill, .rv-marker), the class "rv-on",
   and the digits of .big while it counts. It keeps nothing and sends nothing. */
(function () {
  "use strict";
  var doc = document.documentElement, body = document.body;
  if (!body || !window.requestAnimationFrame) return;
  var still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, cls) { var e = document.createElement(tag); e.className = cls; e.setAttribute("aria-hidden", "true"); return e; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var bar = el("div", "rv-progress"); body.appendChild(bar);
  if (!still) { var sweep = el("div", "rv-sweep"); body.appendChild(sweep); sweep.addEventListener("animationend", function () { sweep.remove(); }); }

  var top = document.createElement("button");
  top.type = "button"; top.className = "rv-top"; top.setAttribute("aria-label", "Back to top"); top.tabIndex = -1;
  top.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  top.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    var main = document.querySelector("main"); if (main) { main.tabIndex = -1; main.focus({ preventScroll: true }); }
  });
  body.appendChild(top);

  /* The drawings that follow the scroll. Each tracker is measured only while it is on screen. */
  var trackers = [];
  function track(node, paint) { var t = { node: node, paint: paint, on: false, cur: -1 }; trackers.push(t); return t; }
  /* The small truck, drawn here in the site's colours, seen from above. */
  var ABOVE = '<rect x="-16" y="-25" width="32" height="78" rx="2" fill="#fff" stroke="#0F1A2A" stroke-width="3"/><rect x="-12" y="-19" width="24" height="3" fill="#F6CB15"/>' +
    '<rect x="-14" y="-53" width="28" height="24" rx="4" fill="#F6CB15" stroke="#0F1A2A" stroke-width="3"/><rect x="-10" y="-50" width="20" height="6" rx="1" fill="#0F1A2A"/>';

  [].forEach.call(document.querySelectorAll(".timeline svg"), function (svg) {
    var base = svg.querySelector("line"); if (!base) return;
    var fill = base.cloneNode(false); fill.setAttribute("class", "rv-tl-fill"); fill.removeAttribute("stroke");
    fill.setAttribute("pathLength", "1"); fill.setAttribute("stroke-dasharray", "1 1"); fill.setAttribute("stroke-dashoffset", "1");
    base.parentNode.insertBefore(fill, base.nextSibling);
    var x1 = +base.getAttribute("x1"), x2 = +base.getAttribute("x2"), y1 = +base.getAttribute("y1"), y2 = +base.getAttribute("y2");
    var wide = Math.abs(x2 - x1) > Math.abs(y2 - y1);
    var dots = [].map.call(svg.querySelectorAll(".tl circle"), function (c) {
      return { c: c, at: wide ? (+c.getAttribute("cx") - x1) / (x2 - x1) : (+c.getAttribute("cy") - y1) / (y2 - y1) };
    });
    track(svg, function (p) {
      fill.setAttribute("stroke-dashoffset", (1 - p).toFixed(4));
      dots.forEach(function (d) { d.c.classList.toggle("rv-on", p >= d.at - 0.005); });
    });
  });
  [].forEach.call(document.querySelectorAll(".road svg"), function (svg) {
    var paths = svg.querySelectorAll("path"), road = paths[0], dashes = paths[1]; if (!road || !road.getTotalLength) return;
    var back = svg.classList.contains("road-tall"), len = 0;
    var dot = document.createElementNS(NS, "g"); dot.setAttribute("class", "rv-marker");
    dot.innerHTML = '<g transform="scale(' + (back ? 0.36 : 0.44) + ')">' + ABOVE + '</g>';
    svg.appendChild(dot);
    track(svg, function (p) {
      if (!len) { try { len = road.getTotalLength(); } catch (e) { return; } }
      var d = (0.03 + 0.92 * (back ? 1 - p : p)) * len, at = road.getPointAtLength(d), way = back ? -1 : 1;
      var a = road.getPointAtLength(Math.max(0, d - 4)), b = road.getPointAtLength(Math.min(len, d + 4));
      /* the truck is drawn nose up, so it is turned a quarter past the road's heading */
      var turn = Math.atan2((b.y - a.y) * way, (b.x - a.x) * way) * 180 / Math.PI + 90;
      dot.setAttribute("transform", "translate(" + at.x.toFixed(1) + " " + at.y.toFixed(1) + ") rotate(" + turn.toFixed(1) + ")");
      if (dashes) dashes.setAttribute("stroke-dashoffset", ((back ? 1 : -1) * p * 88).toFixed(1));
    });
  });
  if (trackers.length && "IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        trackers.forEach(function (t) {
          if (t.node !== x.target) return;
          t.on = x.isIntersecting;
          /* off screen it rests at its end: done when it is above the screen, not begun when it is below */
          if (!t.on && x.boundingClientRect.height) { t.cur = x.boundingClientRect.top < 0 ? 1 : 0; t.paint(t.cur); }
        });
      });
      wake();
    }, { rootMargin: "20% 0px 20% 0px" });
    trackers.forEach(function (t) { try { t.paint(0); } catch (e) {} near.observe(t.node); });
  } else trackers.forEach(function (t) { t.paint(1); });

  /* One loop for all of it. It runs only while something is still moving toward its place. */
  var shown = 0, running = false, wasPast = false;
  function frame() {
    var y = window.pageYOffset || 0, vh = window.innerHeight, room = doc.scrollHeight - vh;
    var want = room > 0 ? clamp(y / room) : 0, busy = false;
    /* read first: where each drawing on screen sits */
    var goals = trackers.map(function (t) {
      if (!t.on) return null;
      var r = t.node.getBoundingClientRect(); if (!r.height) return null;
      /* 0 when its top is 90% of the way down the screen, 1 when its middle reaches 55% */
      return clamp((vh * 0.9 - r.top) / (vh * 0.35 + r.height / 2));
    });
    /* then write */
    shown = still || Math.abs(want - shown) < 0.0005 ? want : shown + (want - shown) * 0.16;
    if (shown !== want) busy = true;
    bar.style.transform = "scaleX(" + shown.toFixed(4) + ")";
    var past = y > 900;
    if (past !== wasPast) { wasPast = past; top.classList.toggle("rv-on", past); top.tabIndex = past ? 0 : -1; }
    trackers.forEach(function (t, i) {
      var g = goals[i]; if (g === null) return;
      if (t.cur < 0 || still || Math.abs(g - t.cur) < 0.001) t.cur = g; else { t.cur += (g - t.cur) * 0.12; busy = true; }
      t.paint(t.cur);
    });
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", wake, { passive: true });
  wake();

  /* A mouse wheel moves the page in an eased glide, not in steps. Only a wheel with real notches is eased: a trackpad,
     a touch, the keyboard and the scroll bar are left to the browser, and so is a wheel over a part that scrolls on its
     own, a wheel with Ctrl held (zoom), and every reader who asks for less motion. */
  if (!still && window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var to = 0, at = 0, last = -1, gliding = false, then = 0;
    var glide = function (now) {
      if (Math.abs(window.pageYOffset - last) > 3) { gliding = false; return; } /* the reader moved it another way */
      /* the same pace on a 60 Hz and a 144 Hz screen: the step follows the time since the last frame */
      var dt = then ? Math.min(now - then, 50) : 16.7; then = now;
      at += (to - at) * (1 - Math.exp(-dt / 125));
      if (Math.abs(to - at) < 0.5) at = to;
      window.scrollTo({ top: at, behavior: "instant" }); last = Math.round(at);
      if (at !== to) requestAnimationFrame(glide); else gliding = false;
    };
    var ownScroll = function (n) {
      for (; n && n !== body && n !== doc; n = n.parentElement) {
        if (n.scrollHeight > n.clientHeight + 1) { var o = getComputedStyle(n).overflowY; if (o === "auto" || o === "scroll") return true; }
      }
      return false;
    };
    window.addEventListener("wheel", function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.deltaX) return;
      var dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      if (Math.abs(dy) < 50 || dy % 1 !== 0) return; /* a trackpad sends many small, fractional moves */
      if (body.style.overflow === "hidden" || ownScroll(e.target)) return;
      e.preventDefault();
      var room = doc.scrollHeight - window.innerHeight;
      if (!gliding) { at = to = window.pageYOffset; }
      to = Math.max(0, Math.min(room, to + dy));
      if (!gliding && to !== at) { gliding = true; then = 0; last = Math.round(at); requestAnimationFrame(glide); }
    }, { passive: false });
  }

  /* The big number counts up once, over 1.4 s. Its last frame writes the page's own words back. */
  if (still || !("IntersectionObserver" in window)) return;
  [].forEach.call(document.querySelectorAll(".big"), function (n) {
    var words = n.textContent, m = /^(\D*)(\d+)(.*)$/.exec(words); if (!m || n.children.length) return;
    var end = +m[2];
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var t0 = 0;
      (function step(now) {
        if (!t0) t0 = now;
        var k = Math.min((now - t0) / 1400, 1), e = 1 - Math.pow(1 - k, 3);
        n.textContent = k < 1 ? m[1] + Math.round(end * e) + m[3] : words;
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    }, { threshold: 0.6 });
    io.observe(n);
  });
})();

/* Depth: a card turns a little toward the pointer (at most 6 degrees), on a device with a mouse only and never for a
   reader who asks for less motion. What it reads: the pointer's place over a card. What it writes: the classes "rv-3d"
   and "rv-turn" and --rv-tx and --rv-ty on that card (css/revamp.css section 18 does the turning). One listener on the
   page serves every card; a card is measured once as the pointer enters it. It keeps nothing and sends nothing. */
(function () {
  "use strict";
  var mq = window.matchMedia;
  if (!mq || mq("(prefers-reduced-motion: reduce)").matches || !mq("(hover: hover) and (pointer: fine)").matches) return;
  var CARDS = ".three-tile, .cards > .card, .road-card, .hw-tiles li, .svc-card, .tile, .moment, .marks-card";
  [].forEach.call(document.querySelectorAll(CARDS), function (c) { c.classList.add("rv-3d"); });
  var cur = null, box = null, px = 0, py = 0, queued = false;
  function paint() {
    queued = false; if (!cur || !box) return;
    var x = ((px - box.left) / box.width - 0.5) * 2, y = ((py - box.top) / box.height - 0.5) * 2;
    /* a wide card turns less, so its far edge does not swing */
    var max = Math.max(2.5, Math.min(6, 1800 / box.width));
    cur.style.setProperty("--rv-tx", (-y * max).toFixed(2) + "deg");
    cur.style.setProperty("--rv-ty", (x * max).toFixed(2) + "deg");
  }
  function leave() { if (cur) { cur.classList.remove("rv-turn"); cur = null; box = null; } }
  document.addEventListener("pointermove", function (e) {
    var c = e.target && e.target.closest ? e.target.closest(".rv-3d") : null;
    if (c !== cur) { leave(); if (c) { cur = c; c.classList.add("rv-turn"); box = c.getBoundingClientRect(); } }
    if (!cur) return;
    px = e.clientX; py = e.clientY;
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  }, { passive: true });
  document.addEventListener("pointerleave", leave);
  window.addEventListener("scroll", function () { if (cur) box = cur.getBoundingClientRect(); }, { passive: true });
})();

/* The bar's shadow: <html> carries "rv-scrolled" once the page has moved 8 px, and loses it at the top. */
(function () {
  var root = document.documentElement, on = false;
  function mark() { var now = (window.pageYOffset || 0) > 8; if (now !== on) { on = now; root.classList.toggle("rv-scrolled", on); } }
  window.addEventListener("scroll", mark, { passive: true }); mark();
})();

/* The small truck at the foot of the screen, after The Audit's own (audit/js/truck.js), on every page of the revamp.
   A very small red truck rides the foot of the screen once the first screen is scrolled away. Its place is tied to how
   far down the page the reader is: it starts at the bottom right and drives left as the page goes down, and backs up
   as the page goes up; its wheels turn with the distance and small puffs leave its stack while it moves. When the
   scroll stops, it stops. It takes no taps, so a button under it still works, and it stays in sight all the way from the right
   side to the left (December 6, 2026: it no longer steps aside for a button or a link in its path); it steps out of sight
   only while the keyboard has focused something at the foot of the screen.
   What it reads: The Audit's two pictures (audit/fx/truck.webp, four wheel frames; audit/fx/puff.webp, eight frames),
   found from this script's own address; the scroll position; the first screen (.hero). What it writes: one fixed layer
   (.rv-truck) with one small canvas. Different from The Audit: it is not made for a reader who asks for less motion,
   and its run ends left of the round "back to top" button, so the two never share a corner.
   Its lane (December 6, 2026): one more fixed layer (.rv-lane), a strip as tall as the truck that shows and hides with
   it, so the truck drives on its own ground and never over a card, a button or the address. The page keeps that much
   room at its foot (--rv-lane on the root, read by css/revamp.css). */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !document.createElement("canvas").getContext) return;
  var me = document.querySelector('script[src*="js/revamp.js"]'); if (!me) return;
  var fx = me.src.replace(/js\/revamp\.js.*$/, "audit/fx/");
  var TW = 66, TH = 27, STACK_X = 42.5, STACK_Y = 1, LEFT = 44, TOP = 12, AW = TW + LEFT + 12, AH = TH + TOP;
  var truckImg = new Image(), puffImg = new Image(), loaded = 0, hero = document.querySelector(".hero");
  var ride, lane, cv, g, dps = 2, cssPer = 1, worldX = 0, targetX = 0, dist = 0, puffs = [], lastSpawn = 0, running = false, lastT = 0, shown = false;

  function setup() {
    ride = document.createElement("div"); ride.className = "rv-truck"; ride.setAttribute("aria-hidden", "true");
    /* its lane: a quiet strip at the foot of the screen, so the truck never drives over the words of the page */
    lane = document.createElement("div"); lane.className = "rv-lane"; lane.setAttribute("aria-hidden", "true"); document.body.appendChild(lane);
    document.documentElement.classList.add("rv-has-lane");
    cv = document.createElement("canvas"); ride.appendChild(cv); document.body.appendChild(ride);
    g = cv.getContext("2d");
    size(); place(true); draw();
    window.addEventListener("scroll", function () { place(false); }, { passive: true });
    window.addEventListener("resize", function () { size(); place(true); draw(); });
    document.addEventListener("focusin", function (e) { var r = e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null; ride.classList.toggle("aside", !!r && r.bottom > window.innerHeight - AH * cssPer - 12); });
    document.addEventListener("focusout", function () { ride.classList.remove("aside"); });
  }
  function size() {
    var dpr = window.devicePixelRatio || 1, scale = window.innerWidth <= 1000 ? 1.5 : 2;
    dps = Math.max(1, Math.floor(scale * dpr + 0.01)); /* whole device pixels per art pixel */
    cssPer = dps / dpr;
    cv.width = AW * dps; cv.height = AH * dps;
    cv.style.width = (AW * cssPer) + "px"; cv.style.height = (AH * cssPer) + "px";
    g.imageSmoothingEnabled = false;
    document.documentElement.style.setProperty("--rv-lane", Math.round(TH * cssPer + 16) + "px"); /* the truck, 6 px under it, 10 px over it */
  }
  function heroEnd() { return hero ? hero.offsetTop + hero.offsetHeight : window.innerHeight; }
  /* how far down the page, from the end of the first screen to the end of the page, as 0 to 1 */
  function progress() {
    var start = heroEnd(), end = Math.max(start + 1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, (window.pageYOffset - start * 0.85) / (end - start * 0.85)));
  }
  function past() { return window.pageYOffset > (hero ? hero.offsetTop + hero.offsetHeight * 0.85 : 0); }
  function place(jump) {
    var phone = window.innerWidth <= 560, left = phone ? 14 : 28, right = phone ? 76 : 96; /* the right end clears the round button */
    var run = Math.max(0, window.innerWidth - TW * cssPer - left - right);
    targetX = (left + (1 - progress()) * run) / cssPer;
    if (jump) worldX = targetX;
    var want = past();
    if (want !== shown) { shown = want; ride.classList.toggle("show", want); lane.classList.toggle("show", want); }
    if (!running) { running = true; lastT = 0; requestAnimationFrame(tick); }
  }
  function tick(now) {
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    var before = worldX;
    worldX += (targetX - worldX) * Math.min(1, dt * 9);
    if (Math.abs(targetX - worldX) < 0.05) worldX = targetX;
    var moved = worldX - before; dist += moved;
    /* a puff about every four art pixels of travel, from the top of the stack */
    if (Math.abs(dist - lastSpawn) >= 4 && shown) {
      lastSpawn = dist;
      var seed = puffs.length + Math.round(dist * 7);
      puffs.push({ x: worldX + STACK_X - 6, y: STACK_Y - 9, age: 0, vx: (((seed * 37) % 9) - 4) * 0.8 - (moved > 0 ? 3 : -2), vy: -9 - (seed % 4) });
    }
    puffs.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; });
    puffs = puffs.filter(function (p) { return p.age < 0.8; });
    /* the canvas is mirrored (the truck faces left), so the truck stands 12 art pixels in from its left edge, not 44 */
    ride.style.transform = "translate3d(" + ((worldX - (AW - LEFT - TW)) * cssPer).toFixed(2) + "px,0,0)";
    draw();
    if (worldX !== targetX || puffs.length) requestAnimationFrame(tick); else running = false;
  }
  function draw() {
    g.clearRect(0, 0, cv.width, cv.height);
    var f = ((Math.floor(dist / 2.4) % 4) + 4) % 4;
    g.drawImage(truckImg, f * TW, 0, TW, TH, LEFT * dps, TOP * dps, TW * dps, TH * dps);
    puffs.forEach(function (p) {
      var k = Math.min(7, Math.floor(p.age / 0.8 * 8)), ax = Math.round(p.x - worldX + LEFT), ay = Math.round(p.y + TOP);
      g.drawImage(puffImg, k * 12, 0, 12, 12, ax * dps, ay * dps, 12 * dps, 12 * dps);
    });
  }
  function ready() { loaded++; if (loaded === 2) setup(); }
  truckImg.onload = ready; puffImg.onload = ready;
  truckImg.src = fx + "truck.webp"; puffImg.src = fx + "puff.webp";
})();
