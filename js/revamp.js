/* revamp.js : the small script of the "Peace of Mind" revamp. Loaded with defer, and only when the revamp flag is on
   (tools/add_revamp_flag.py). Every page reads and works in full without it.
   What it does: 1. tilts the home page's first photograph a little toward the pointer (at most 3 degrees up and down,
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
  var hero = document.querySelector(".hero:not(.hero--inner)"), frame = hero && hero.querySelector(".hero-frame");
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
   6. On the home page, a reel of road photographs (photos/reel/, from the sister site) slides as it is scrolled past.
   7. A mouse wheel moves the page in an eased glide.
   With less motion asked: no sweep, no counting, no give; the line and the button still work, the button jumps.
   What it reads: how far the page is scrolled, and where the two drawings sit while they are on screen.
   What it writes: its own elements (.rv-progress, .rv-top, .rv-sweep, .rv-tl-fill, .rv-marker, .rv-reel), the class "rv-on",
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
  function track(node, paint, pass) { var t = { node: node, paint: paint, pass: !!pass, on: false, cur: -1 }; trackers.push(t); return t; }
  /* The two small trucks, drawn here in the site's colours: one seen from the side, one from above. */
  var SIDE = '<rect x="2" y="6" width="74" height="26" rx="2" fill="#F5F6F3" stroke="#0F1A2A" stroke-width="2.5"/><rect x="10" y="14" width="40" height="3" fill="#F6CB15"/>' +
    '<path d="M78 14h20l12 12v6H78z" fill="#F6CB15" stroke="#0F1A2A" stroke-width="2.5" stroke-linejoin="round"/><path d="M96 16l9 9h-9z" fill="#0F1A2A"/>' +
    '<g fill="#2A3B55" stroke="#F5F6F3" stroke-width="2"><circle cx="18" cy="35" r="5.5"/><circle cx="32" cy="35" r="5.5"/><circle cx="88" cy="35" r="5.5"/><circle cx="104" cy="35" r="5.5"/></g>';
  var ABOVE = '<rect x="-16" y="-25" width="32" height="78" rx="2" fill="#fff" stroke="#0F1A2A" stroke-width="3"/><rect x="-12" y="-19" width="24" height="3" fill="#F6CB15"/>' +
    '<rect x="-14" y="-53" width="28" height="24" rx="4" fill="#F6CB15" stroke="#0F1A2A" stroke-width="3"/><rect x="-10" y="-50" width="20" height="6" rx="1" fill="#0F1A2A"/>';

  /* The reel (home page, after the 18 years): two rows of road photographs that pass each other as the page is
     scrolled, between two lane lines; a truck drives the upper lane from one side to the other. It is decoration:
     it has no words, and a screen reader is not told of it. */
  var proof = document.getElementById("proof");
  if (proof && document.querySelector(".hero:not(.hero--inner)")) {
    var root = (document.querySelector('link[href$="css/revamp.css"]') || {}).href || "css/revamp.css";
    root = root.replace(/css\/revamp\.css.*$/, "photos/reel/");
    var ROWS = [[["road_truck", 364, 650, "50% 62%"], ["loading_dock", 480, 617, "50% 55%"], ["port", 480, 617, "50% 68%"], ["truck_profile", 800, 438, "62% 50%"]],
                [["bridge", 480, 617, "50% 60%"], ["dock_trucks", 480, 617, "50% 62%"], ["aerial_containers", 474, 750, "50% 40%"], ["road_container", 480, 632, "50% 58%"]]];
    var reel = el("div", "rv-reel"), html = '<div class="rv-road"><i class="rv-lane"></i><svg class="rv-road-truck" viewBox="0 0 120 44">' + SIDE + '</svg></div>';
    ROWS.forEach(function (row) {
      html += '<ul class="rv-reel-row">';
      for (var n = 0; n < 3; n++) row.forEach(function (it) {
        html += '<li><img src="' + root + it[0] + '.webp" width="' + it[1] + '" height="' + it[2] + '" alt="" loading="lazy" decoding="async" style="object-position:' + it[3] + '"></li>';
      });
      html += '</ul>';
    });
    reel.innerHTML = html + '<div class="rv-road"><i class="rv-lane"></i></div>';
    proof.parentNode.insertBefore(reel, proof.nextSibling);
    var rows = reel.querySelectorAll(".rv-reel-row"), lanes = reel.querySelectorAll(".rv-lane"), rig = reel.querySelector(".rv-road-truck");
    track(reel, function (p) {
      if (still) return;
      rows[0].style.transform = "translate3d(" + (2 - 20 * p).toFixed(3) + "%,0,0)";
      rows[1].style.transform = "translate3d(" + (-18 + 20 * p).toFixed(3) + "%,0,0)";
      lanes[0].style.transform = "translate3d(" + (-240 * p).toFixed(1) + "px,0,0)";
      lanes[1].style.transform = "translate3d(" + (-240 + 240 * p).toFixed(1) + "px,0,0)";
      rig.style.transform = "translate3d(" + (0.92 * p * reel.clientWidth).toFixed(1) + "px,0,0)";
    }, true);
  }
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
      if (t.pass) return clamp((vh - r.top) / (vh + r.height)); /* the reel: the whole of its way across the screen */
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
