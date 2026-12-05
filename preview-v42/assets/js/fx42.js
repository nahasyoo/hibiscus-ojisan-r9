/* 第42版：音ボタンの位置と閉じ直後の誤タップ防止、吹き出しを本文に重ねない、きらめきを文字に重ねない */
(function () {
  "use strict";
  var body = document.body, root = document.documentElement;
  var t = document.getElementById("sound-toggle");

  /* ----- 件B：音ボタンは LINE と手書き文字の、より高い方のすぐ上。閉じた直後は「✕があった場所」だけをガードする ----- */
  if (t && body.classList.contains("page-top")) {
    function place() {
      var l = document.querySelector(".toc-line"); if (!l) return;
      var r = l.getBoundingClientRect(); if (!r.width || !r.height) return;
      var top = r.top;
      var sm = document.querySelector(".hero-toc .toc-smile, .hero-toc .sm-svg, .hero-toc");
      if (sm) { var s = sm.getBoundingClientRect(); if (s.height) top = Math.min(top, s.top); }
      root.style.setProperty("--st-b", Math.max(4, innerHeight - top + 6) + "px");
      root.style.setProperty("--st-r", Math.max(4, innerWidth - r.right - 2) + "px");
    }
    setInterval(place, 400); addEventListener("resize", place); addEventListener("orientationchange", place); place();

    function clearDeco() {
      var a = t.getBoundingClientRect(); if (!a.width) return;
      [].slice.call(document.querySelectorAll(".fx-bud, .fx-emo, .deco-item, .deco i, .deco img, .fx-spark, .fx-pet, .fx-gold, .fx-conf, .face-peek")).forEach(function (e) {
        if (e.closest && e.closest("#sound-toggle")) return;
        var r = e.getBoundingClientRect(), hit = r.width > 0 && r.left < a.right + 6 && r.right > a.left - 6 && r.top < a.bottom + 6 && r.bottom > a.top - 6;
        e.classList.toggle("hide42", hit);
      });
    }
    setInterval(clearDeco, 200);

    /* 原因：閉じた直後のガードが画面全体のタップを止めていたうえ、手書き文字の SVG が音ボタンに重なって click が届かないことがあった。
       対策：ガードは✕のあった矩形だけ。音ボタン自身は止めない。手書き文字は pointer-events: none。 */
    var until = 0, shield = null, was = body.classList.contains("pop-open");
    function markX() {
      var x = document.querySelector(".pop-close, .av-close");
      if (x) {
        var r = x.getBoundingClientRect();
        shield = { l: r.left - 12, t: r.top - 12, r: r.right + 12, b: r.bottom + 12 };
      }
    }
    new MutationObserver(function () {
      var now = body.classList.contains("pop-open");
      if (!was && now) markX();
      if (was && !now) { markX(); until = Date.now() + 600; } else if (now) until = 0;
      was = now;
    }).observe(body, { attributes: true, attributeFilter: ["class"] });
    function inShield(e) {
      if (Date.now() >= until || !e.isTrusted) return false;
      if (t.contains(e.target) || e.target === t) return false;
      var x = e.clientX, y = e.clientY; if (x == null && e.touches && e.touches[0]) { x = e.touches[0].clientX; y = e.touches[0].clientY; }
      if (x == null) return false;
      return !!(shield && x >= shield.l && x <= shield.r && y >= shield.t && y <= shield.b);
    }
    ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "touchstart", "touchend"].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (inShield(e)) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
      }, { capture: true, passive: false });
    });
    window.__guard42 = function () { return until; };
  }

  /* ----- 件E：吹き出しが本文（開催まであと・日時・題・選択肢など）に重なったら、下へずらす。ずらしたあととしっぽを直す ----- */
  var MAIN = ".ch-title, .ch-step, .ch-say, .ch-lead, .pi-count, .goal-sign, .gs-date, .gs-venue, .dv41, .mv-btn, .mv-big, .alb-link42, .g-days, .months, .g-what, .card, .countdown, .count-grid, .count-head, .meta-venue, .meta-date, .event-name, .catchphrase, .hero-toc, .qz-choice, button.qz-a, .qz-q, .qz-head, .ep-title, .ep-lead, .ep-index, .feature-preview, .feature-link, video, h1, h2, .av-nav, .pop-close, .toc-line, .toc-smile";
  function inter(a, b, pad) {
    pad = pad || 0;
    return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom + pad && a.bottom > b.top + 1;
  }
  function bump() {
    [].slice.call(document.querySelectorAll(".bubble, .oj-bub, .qz-bub, .ep-bubble, .peek-say, .fx-say, .lane-say")).forEach(function (b) {
      if (!b.getClientRects().length) return;
      var br = b.getBoundingClientRect(), need = 0;
      [].slice.call(document.querySelectorAll(MAIN)).forEach(function (e) {
        if (e === b || b.contains(e) || e.contains(b) || (e.closest && e.closest(".bubble, .oj-bub, .qz-bub, .ep-bubble, .peek-say"))) return;
        if (!e.getClientRects().length) return;
        var r = e.getBoundingClientRect();
        if (inter(br, r, 12)) need = Math.max(need, r.bottom + 14 - br.top);
      });
      var cur = parseFloat(b.style.getPropertyValue("--sy42")) || 0;
      if (need > 0 && need < 260) {
        cur += need;
        b.style.setProperty("--sy42", Math.round(cur) + "px");
        b.style.setProperty("transform", "translateY(" + Math.round(cur) + "px)");
        br = b.getBoundingClientRect();
      } else if (need === 0 && cur > 0 && br.top - cur >= 0) {
        /* 重ならなくなったら戻しすぎない。小さな余白は残す */
      }
    });
    if (window.__fx40 && window.__fx40.aimAll) try { window.__fx40.aimAll(); } catch (e) {}
  }
  /* bump は重ね判定がホームの裏のカードまで拾って吹き出しを画面外へ送っていたので停止（intervalも popopen/say も呼ばない）。日時ページの隙間はCSSで確保 */
  // setInterval(bump, 250);
  function clearBump() {
    [].slice.call(document.querySelectorAll(".bubble, .oj-bub, .qz-bub, .ep-bubble, .peek-say, .fx-say, .lane-say")).forEach(function (b) {
      if (!b.style.getPropertyValue("--sy42")) return;
      b.style.removeProperty("--sy42");
      if ((b.style.transform || "").indexOf("translateY") >= 0) b.style.removeProperty("transform");
    });
  }
  document.addEventListener("oji:say", function () { setTimeout(clearBump, 20); });
  window.addEventListener("oji:popopen", function () { [0, 80, 400].forEach(function (ms) { setTimeout(clearBump, ms); }); });
  clearBump();

  /* ----- 件A：第3章（と他のページ）のきらめきが、文字・リンク・花の列に重なったら隠す ----- */
  var KEEP = ".alb-link42, .ch-title, .ch-step, .ch-say, .ch-lead, .g-days, .months, .g-what, .pi-count, .goal-sign, .gs-date, .gs-venue, .bubble, .oj-bub, .qz-bub, .ep-bubble, .card, .hero-toc, .sound-toggle, .pop-close, .av-nav, h1, h2, .qz-choice, .ep-title, video";
  function sparkClear() {
    var boxes = [].slice.call(document.querySelectorAll(KEEP)).map(function (e) { return e.getBoundingClientRect(); }).filter(function (r) { return r.width > 2 && r.height > 2; });
    [].slice.call(document.querySelectorAll(".fx-spark, .fx-gold, .fx-pet, .fx-conf, .fx-emo, .fx-bud")).forEach(function (e) {
      var r = e.getBoundingClientRect(); if (!r.width) return;
      var hit = boxes.some(function (a) { return r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; });
      e.classList.toggle("hide42", hit);
    });
  }
  setInterval(sparkClear, 300);
  /* ポップアップが開いているあいだは、横からの顔のぞきを出さない（本文に重なるため） */
  function hidePeek() {
    if (!body.classList.contains("pop-open")) return;
    [].slice.call(document.querySelectorAll(".face-peek")).forEach(function (e) { e.remove(); });
  }
  setInterval(hidePeek, 200);
  document.addEventListener("oji:popopen", hidePeek);

  /* 第1回ページ：しっぽをおじさん側（上〜右）に向ける */
  function epTail() {
    [].slice.call(document.querySelectorAll(".ep-bubble")).forEach(function (b) {
      var sp = document.querySelector(".ep-oji, .episode-oji, .page-episode .oj-stand img, .ep-hero img, aside img, .oji-ep img");
      if (!sp) {
        var all = document.querySelectorAll(".page-episode img, .ep-main img, img[src*='oji']");
        for (var i = 0; i < all.length; i++) { if (all[i].getBoundingClientRect().width > 40) { sp = all[i]; break; } }
      }
      if (!sp) { if (!b.getAttribute("data-tail")) b.setAttribute("data-tail", "t"); return; }
      var br = b.getBoundingClientRect(), sr = sp.getBoundingClientRect();
      var dx = (sr.left + sr.right) / 2 - (br.left + br.right) / 2;
      var dy = (sr.top + sr.bottom) / 2 - (br.top + br.bottom) / 2;
      b.setAttribute("data-tail", Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "b" : "t"));
    });
  }
  setInterval(epTail, 400);
  document.addEventListener("DOMContentLoaded", epTail);


  /* 第42版 I：本体＋しっぽを一つのSVGの形にする（とがった三角、色・グラデ・縁がつながる。接合部に線を出さない） */
  var NS = "http://www.w3.org/2000/svg";
  var BUBS = ".bubble, #bubble, .oj-bub, .qz-bub, .ep-bubble, .fx-say, .lane-say, .peek-say, .al-bub";
  var shpN = 0;
  function svgEl(name, attrs) {
    var e = document.createElementNS(NS, name), k;
    for (k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    return e;
  }
  function mouthOf(r) {
    return { x: (r.left + r.right) / 2, y: r.top + r.height * 0.32 };
  }
  function aimOne(b) {
    var imgs = document.querySelectorAll(".oj-stand img, .pi-stand img, #pi-stand img, .ep-oji img, .page-episode img[src*='oji'], .qz-oji img, #pop-quiz img[src*='oji'], .lane-runner img, .face-peek img, .al-oji, .ep-hero img");
    var sp = null, br = b.getBoundingClientRect(), i, r, best = 1e9, m;
    for (i = 0; i < imgs.length; i++) {
      r = imgs[i].getBoundingClientRect();
      if (r.width < 24 || r.height < 24) continue;
      m = mouthOf(r);
      var dx = m.x - (br.left + br.right) / 2;
      var dy = m.y - (br.top + br.bottom) / 2;
      var d = dx * dx + dy * dy;
      if (d < best) { best = d; sp = { r: r, m: m, dx: dx, dy: dy }; }
    }
    if (!sp) {
      if (!b.getAttribute("data-tail")) b.setAttribute("data-tail", b.classList.contains("ep-bubble") ? "t" : "b");
      return;
    }
    var dir = Math.abs(sp.dx) > Math.abs(sp.dy) ? (sp.dx > 0 ? "r" : "l") : (sp.dy > 0 ? "b" : "t");
    b.setAttribute("data-tail", dir);
    var lean = (dir === "l" || dir === "r")
      ? (sp.m.y >= (br.top + br.bottom) / 2 ? 1 : -1)
      : (sp.m.x >= (br.left + br.right) / 2 ? 1 : -1);
    b.setAttribute("data-lean", String(lean));
    var tp;
    if (dir === "l" || dir === "r") tp = ((sp.m.y - br.top) / Math.max(1, br.height)) * 100;
    else tp = ((sp.m.x - br.left) / Math.max(1, br.width)) * 100;
    b.style.setProperty("--tp", Math.max(18, Math.min(82, tp)) + "%");
  }
  function arc(r, sx, sy, ex, ey) {
    return "A" + r + " " + r + " 0 0 1 " + ex + " " + ey;
  }
  function rr(n) { return Math.round(n * 10) / 10; }
  /* よくある漫画風のしっぽ：付け根は細め、外側へ少しカーブして先がとがる。lean で左右（上下）を反転 */
  function tailSeg(dir, tp, x0, y0, x1, y1, lean, len) {
    var base = Math.max(7, Math.min(11, len * 0.42));
    var s = lean >= 0 ? 1 : -1;
    var a, b, tx, ty, c1x, c1y, c2x, c2y;
    if (dir === "b") {
      a = tp - base * (s > 0 ? 0.55 : 0.45);
      b = tp + base * (s > 0 ? 0.45 : 0.55);
      tx = tp + s * len * 0.72; ty = y1 + len;
      c1x = b + s * len * 0.02; c1y = y1 + len * 0.58;
      c2x = a + s * len * 0.18; c2y = y1 + len * 0.26;
      return ["L" + rr(b) + " " + rr(y1), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(a) + " " + rr(y1)];
    }
    if (dir === "t") {
      a = tp - base * (s > 0 ? 0.45 : 0.55);
      b = tp + base * (s > 0 ? 0.55 : 0.45);
      tx = tp + s * len * 0.72; ty = y0 - len;
      c1x = a + s * len * 0.18; c1y = y0 - len * 0.26;
      c2x = b + s * len * 0.02; c2y = y0 - len * 0.58;
      return ["L" + rr(a) + " " + rr(y0), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(b) + " " + rr(y0)];
    }
    if (dir === "r") {
      a = tp - base * (s > 0 ? 0.55 : 0.45);
      b = tp + base * (s > 0 ? 0.45 : 0.55);
      tx = x1 + len; ty = tp + s * len * 0.72;
      c1x = x1 + len * 0.58; c1y = a + s * len * 0.02;
      c2x = x1 + len * 0.26; c2y = b + s * len * 0.18;
      return ["L" + rr(x1) + " " + rr(a), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(x1) + " " + rr(b)];
    }
    /* l: path goes high-y -> low-y */
    a = tp - base * (s > 0 ? 0.45 : 0.55);
    b = tp + base * (s > 0 ? 0.55 : 0.45);
    tx = x0 - len; ty = tp + s * len * 0.72;
    c1x = x0 - len * 0.58; c1y = b + s * len * 0.02;
    c2x = x0 - len * 0.26; c2y = a + s * len * 0.18;
    return ["L" + rr(x0) + " " + rr(b), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(x0) + " " + rr(a)];
  }
  function shapePath(W, H, R, sw, dir, tp, lean, len) {
    var o = sw / 2;
    var x0 = o, y0 = o, x1 = W - o, y1 = H - o;
    R = Math.max(0, Math.min(R - o, (x1 - x0) / 2, (y1 - y0) / 2));
    var margin = R + 10;
    if (dir === "l" || dir === "r") tp = Math.max(y0 + margin, Math.min(y1 - margin, tp));
    else tp = Math.max(x0 + margin, Math.min(x1 - margin, tp));
    var d = [];
    d.push("M" + (x0 + R) + " " + y0);
    if (dir === "t") d = d.concat(tailSeg("t", tp, x0, y0, x1, y1, lean, len));
    d.push("L" + (x1 - R) + " " + y0);
    d.push(arc(R, x1 - R, y0, x1, y0 + R));
    if (dir === "r") d = d.concat(tailSeg("r", tp, x0, y0, x1, y1, lean, len));
    d.push("L" + x1 + " " + (y1 - R));
    d.push(arc(R, x1, y1 - R, x1 - R, y1));
    if (dir === "b") d = d.concat(tailSeg("b", tp, x0, y0, x1, y1, lean, len));
    d.push("L" + (x0 + R) + " " + y1);
    d.push(arc(R, x0 + R, y1, x0, y1 - R));
    if (dir === "l") d = d.concat(tailSeg("l", tp, x0, y0, x1, y1, lean, len));
    d.push("L" + x0 + " " + (y0 + R));
    d.push(arc(R, x0, y0 + R, x0 + R, y0));
    d.push("Z");
    return d.join("");
  }
  function parseTp(b, dir, W, H) {
    var raw = (getComputedStyle(b).getPropertyValue("--tp") || "50%").trim();
    var box = (dir === "l" || dir === "r") ? H : W;
    var v = raw.indexOf("%") >= 0 ? box * (parseFloat(raw) || 50) / 100 : (parseFloat(raw) || box / 2);
    return v;
  }
  function paintTails() {
    [].slice.call(document.querySelectorAll(BUBS)).forEach(function (b) {
      var r = b.getBoundingClientRect(), cs = getComputedStyle(b);
      var oldTail = b.querySelector(".bub-tail42");
      if (oldTail && oldTail.parentNode) oldTail.parentNode.removeChild(oldTail);
      if (r.width < 4 || r.height < 4 || cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) {
        var hide = b.querySelector(".bub-shape42");
        if (hide) hide.style.display = "none";
        return;
      }
      aimOne(b);
      var dir = b.getAttribute("data-tail") || "b";
      var W = b.offsetWidth, H = b.offsetHeight;
      if (W < 8 || H < 8) return;
      var bw = parseFloat(cs.borderTopWidth) || 3;
      var rad = parseFloat(cs.borderTopLeftRadius) || 22;
      var svg = null;
      for (var c = b.firstChild; c; c = c.nextSibling) if (c.classList && c.classList.contains("bub-shape42")) { svg = c; break; }
      if (!svg) {
        shpN += 1;
        var gid = "gs42-" + shpN;
        svg = svgEl("svg", { "class": "bub-shape42", "aria-hidden": "true", "preserveAspectRatio": "none" });
        var defs = svgEl("defs", {});
        var lg = svgEl("linearGradient", { id: gid, x1: "0", y1: "0", x2: "0", y2: "1" });
        lg.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#fffdf7" }));
        lg.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#ffeef5" }));
        defs.appendChild(lg);
        svg.appendChild(defs);
        svg.appendChild(svgEl("path", { "class": "bs-path", fill: "url(#" + gid + ")", stroke: "#ff9ec4", "stroke-width": "3", "stroke-linejoin": "miter", "stroke-miterlimit": "8", "stroke-linecap": "butt" }));
        b.insertBefore(svg, b.firstChild);
        b.classList.add("has-shape42");
        b.style.setProperty("background", "none", "important");
        b.style.setProperty("background-image", "none", "important");
        b.style.setProperty("border-color", "transparent", "important");
        if (cs.position === "static") b.style.position = "relative";
      }
      b.classList.add("has-shape42");
      b.style.setProperty("background", "none", "important");
      b.style.setProperty("background-image", "none", "important");
      b.style.setProperty("border-color", "transparent", "important");
      var path = svg.querySelector(".bs-path");
      var tp = parseTp(b, dir, W, H);
      var lean = parseFloat(b.getAttribute("data-lean"));
      if (!lean) lean = (dir === "r" || dir === "b") ? 1 : -1;
      var len = Math.max(16, Math.min(28, H * 0.25));
      if (path) path.setAttribute("d", shapePath(W, H, rad, 3, dir, tp, lean, len));
      var pad = Math.max(32, Math.ceil(len + 8));
      svg.setAttribute("viewBox", -pad + " " + -pad + " " + (W + pad * 2) + " " + (H + pad * 2));
      svg.style.left = (-bw - pad) + "px";
      svg.style.top = (-bw - pad) + "px";
      svg.style.maxWidth = "none";
      svg.style.maxHeight = "none";
      svg.style.width = (W + pad * 2) + "px";
      svg.style.height = (H + pad * 2) + "px";
      svg.style.display = "";
      svg.setAttribute("data-dir", dir);
    });
  }
  setInterval(paintTails, 200);
  document.addEventListener("oji:say", function () { [20, 80, 200].forEach(function (ms) { setTimeout(paintTails, ms); }); });
  document.addEventListener("DOMContentLoaded", paintTails);
  paintTails();


})();
