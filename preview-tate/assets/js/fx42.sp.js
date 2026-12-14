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
    /* おじさん・つぼみ・絵文字（.fx-emo / .fx-bud）は第41版どおり隠さない。きらめき類だけ文字に重ねない */
    [].slice.call(document.querySelectorAll(".fx-spark, .fx-gold, .fx-pet, .fx-conf")).forEach(function (e) {
      var r = e.getBoundingClientRect(); if (!r.width) return;
      var hit = boxes.some(function (a) { return r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; });
      e.classList.toggle("hide42", hit);
    });
  }
  setInterval(sparkClear, 300);
  /* ポップアップが開いているあいだは、横からの顔のぞきを出さない（本文に重なるため） */
  /* 第41版どおり：ポップアップの中でも、横からの顔のぞきは出す（消さない） */

  /* 第1回ページ：しっぽをおじさん側（上〜右）に向ける */
  function epTail() {
    [].slice.call(document.querySelectorAll(".ep-bubble")).forEach(function (b) {
      var sp = document.querySelector(".ep-oji, .episode-oji, .page-episode .oj-stand img, .ep-hero img, aside img, .oji-ep img");
      if (!sp) {
        var all = document.querySelectorAll(".page-episode img, .ep-main img, img[src*='oji']");
        for (var i = 0; i < all.length; i++) { if (all[i].getBoundingClientRect().width > 40) { sp = all[i]; break; } }
      }
      if (b.classList.contains("has-shape42")) return;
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
  function pickLocalSpeaker(b) {
    /* 走るおじさん／顔出しは、同じ枠の画像だけ。ホームの大きいおじさんやデコに取り違えない */
    if (b.classList.contains("lane-say") || (b.closest && b.closest(".lane-runner"))) {
      var lr = (b.closest && b.closest(".lane-runner")) || b.parentNode;
      return lr && lr.querySelector("img");
    }
    if (b.closest && b.closest(".fx-budpop")) {
      var bp = b.closest(".fx-budpop"); return bp && bp.querySelector("img");
    }
    if (b.classList.contains("peek-say") || (b.closest && b.closest(".face-peek"))) {
      var pk = (b.closest && b.closest(".face-peek")) || b.parentNode;
      return pk && pk.querySelector("img");
    }
    if (b.id === "bubble" || (b.closest && b.closest("#stage, .stage"))) {
      return document.getElementById("ojisan") || document.querySelector("#stage img.ojisan, .oji-pic img");
    }
    var stand = b.closest && b.closest(".oj-stand, #pi-stand, #pq-stand, #oj-sea, #oj-dl, .oji-pic, .ep-hero, .ep-oji, .qz-stage, .al-page");
    var im = stand && stand.querySelector("img.ojisan, img[src*='oji'], img.g-oji, img.goal-oji, img.al-oji, img");
    if (im && im.getBoundingClientRect().width >= 24) return im;
    var popId = document.body.getAttribute("data-pop");
    var sel = { sea: "#oj-sea img", garden: ".oj-garden img, img.g-oji", info: "#pi-stand img", quiz: "#pq-stand img, #pop-quiz img[src*='oji']", list: "#oj-dl img" };
    if (popId && sel[popId]) {
      im = document.querySelector(sel[popId]);
      if (im && im.getBoundingClientRect().width >= 24) return im;
    }
    return null;
  }
  function aimOne(b) {
    /* 走る吹き出し：画面の動き（transform・上下のはずみ）に左右されない“枠の中の位置”だけで向きと口元を決める＝おじさんと一体で、しっぽもブレない */
    if (b.classList.contains("lane-say") || b.classList.contains("peek-say") || (b.classList.contains("fx-say") && b.closest && b.closest(".fx-budpop"))) {
      var isLane = b.classList.contains("lane-say"), isPeek = b.classList.contains("peek-say");
      var host = isLane ? b.closest(".lane-runner") : (isPeek ? b.closest(".face-peek") : b.closest(".fx-budpop"));
      var lim = host && host.querySelector("img");
      if (lim && b.offsetParent && lim.offsetParent === b.offsetParent) {
        /* 動く・回る・画面の外から出てくるおじさんの吹き出し：画面の座標ではなく、同じ枠の中の位置（レイアウト）だけで向きと口元を決める。
           枠ごと動くので、出てくる途中・止まった所・戻る途中のどこでも、しっぽの先はおじさんの顔の中心へ向く */
        var trn = (b.style.translate || "").match(/-?[\d.]+/g);
        if (!trn || !trn.length) {
          var tm = (b.style.transform || "").match(/translate\(([^)]+)\)/);
          trn = tm ? (tm[1].match(/-?[\d.]+/g) || []) : [];
        }
        var tx0 = parseFloat(trn[0]) || 0, ty0 = parseFloat(trn[1]) || 0;
        /* 第42版v：しっぽの先はおじさんの口元へ。のぞきは顔の真ん中・口の高さ、走るおじさんは頭（口元）。出入りの途中も位置は枠の中で決まるので、しっぽは動かない */
        /* 第43版：のぞきおじさん。しっぽの先は、顔の画像の口の座標（MOUTH＝画像の幅51%・高さ84%）へ。位置は入れ物の中のレイアウト（offset）だけで決めるので、出入り・傾きで動かない。
           付け根は「吹き出しの中心→口」の線が縁と交わる所に置く（先も同じ線の上）。しっぽの長さは口の手前10pxまで */
        if (isPeek) {
          var pbl = b.offsetLeft, pbt = b.offsetTop, pbw = b.offsetWidth, pbh = b.offsetHeight;
          var pmx = lim.offsetLeft + 0.51 * lim.offsetWidth, pmy = lim.offsetTop + 0.84 * lim.offsetHeight;
          var pcx = pbl + pbw / 2, pcy = pbt + pbh / 2;
          var pgx = pmx < pbl ? pbl - pmx : (pmx > pbl + pbw ? pmx - (pbl + pbw) : 0);
          var pgy = pmy < pbt ? pbt - pmy : (pmy > pbt + pbh ? pmy - (pbt + pbh) : 0);
          var pdir = (pgx >= pgy && pgx > 0) ? (pmx < pbl ? "l" : "r") : (pmy < pbt ? "t" : "b");
          var pax, pay, ptt;
          if (pdir === "l" || pdir === "r") {
            var pex = pdir === "l" ? pbl : pbl + pbw; ptt = Math.abs(pmx - pcx) < 1 ? 0 : (pex - pcx) / (pmx - pcx);
            pax = pex; pay = pcy + (pmy - pcy) * ptt;
          } else {
            var pey = pdir === "t" ? pbt : pbt + pbh; ptt = Math.abs(pmy - pcy) < 1 ? 0 : (pey - pcy) / (pmy - pcy);
            pay = pey; pax = pcx + (pmx - pcx) * ptt;
          }
          var pdist = Math.sqrt((pmx - pax) * (pmx - pax) + (pmy - pay) * (pmy - pay));
          var ptp = (pdir === "l" || pdir === "r") ? ((pay - pbt) / Math.max(1, pbh)) * 100 : ((pax - pbl) / Math.max(1, pbw)) * 100;
          b.setAttribute("data-tail", pdir);
          b.setAttribute("data-lean", String((pdir === "l" || pdir === "r") ? (pmy >= pcy ? 1 : -1) : (pmx >= pcx ? 1 : -1)));
          b.style.setProperty("--tp", Math.max(6, Math.min(94, ptp)) + "%");
          b._aim42 = { x: pmx - pbl, y: pmy - pbt, L: Math.max(14, Math.min(56, pdist - 10)), free: true };
          return;
        }
        var mx = lim.offsetLeft + lim.offsetWidth * (isLane ? 0.68 : 0.5), my = lim.offsetTop + lim.offsetHeight * (isLane ? 0.25 : 0.76);
        var bl = b.offsetLeft + tx0, bt = b.offsetTop + ty0, bw = b.offsetWidth, bh = b.offsetHeight;
        var ldir;
        if (isLane) ldir = "r";
        else if (my < bt - 8) ldir = "t";
        else if (mx >= bl + bw - 8 && my < bt + bh - 4) ldir = "r";
        else if (mx <= bl + 8 && my < bt + bh - 4) ldir = "l";
        else ldir = "b";
        var llean = (ldir === "l" || ldir === "r") ? (my >= bt + bh / 2 ? 1 : -1) : (mx >= bl + bw / 2 ? 1 : -1);
        var ltp;
        if (isLane) ltp = Math.max(30, Math.min(72, ((my - bt) / Math.max(1, bh)) * 100));
        else if (ldir === "b" || ldir === "t") ltp = llean > 0 ? 80 : 20;
        else ltp = Math.max(58, Math.min(84, ((my - bt) / Math.max(1, bh)) * 100));
        b.setAttribute("data-tail", ldir); b.setAttribute("data-lean", String(llean));
        b.style.setProperty("--tp", Math.max(16, Math.min(84, ltp)) + "%");
        b._aim42 = { x: mx - bl, y: my - bt };
        return;
      }
    }
    /* ホーム下の顔出しデコや他章の立ち絵を拾うと、しっぽが逆側に付くので除外する */
    var imgs = document.querySelectorAll(".oj-stand img, .pi-stand img, #pi-stand img, .ep-oji img, .page-episode img[src*='oji'], .qz-oji img, #pop-quiz img[src*='oji'], .lane-runner img, .al-oji, .ep-hero img, #ojisan, .oji-pic img, img.ojisan, #hero img[src*='oji']");
    if (b.classList.contains("peek-say") || b.classList.contains("lane-say") || (b.closest && b.closest(".face-peek, .lane-runner"))) {
      imgs = document.querySelectorAll(".face-peek img, .lane-runner img, .al-oji, #ojisan");
    }
    var sp = null, br = b.getBoundingClientRect(), i, r, best = 1e9, m, cs, area, d;
    var pop = b.closest && b.closest(".pop-pane, .pop, #pop-info, #pop-quiz, #pop-sea, #pop-garden, .chapter, .ep-main, article.episode, .page-episode");
    var home = !!(b.id === "bubble" || (b.closest && b.closest("#stage, .stage")));
    var popOpen = document.body.classList.contains("pop-open");
    var local = pickLocalSpeaker(b);
    if (local) { imgs = [local]; }
    for (i = 0; i < imgs.length; i++) {
      if (imgs[i].closest && imgs[i].closest(".oji-ticker, #ot-track, .deco, .deco-item, .fx-bud, .fx-emo, .face-peek, #gate, .gate")) continue;
      if (home && !b.classList.contains("lane-say") && !b.classList.contains("peek-say") && imgs[i].id !== "ojisan" && !(imgs[i].classList && (imgs[i].classList.contains("ojisan") || imgs[i].closest(".oji-pic")))) continue;
      if (popOpen && !home && imgs[i].closest && imgs[i].closest("#stage, .stage, .oji-pic")) continue;
      if (pop && !pop.contains(imgs[i]) && imgs[i] !== local) continue;
      r = imgs[i].getBoundingClientRect();
      if (r.width < 16 || r.height < 16) continue;
      if (r.bottom < 0 || r.top > (window.innerHeight || 0) || r.right < 0 || r.left > (window.innerWidth || 0)) {
        /* 第42版s：横向きホームでは、画面下にいるおじさんも拾ってしっぽを向ける */
        var landHome = home && b.id === "bubble" && imgs[i].id === "ojisan";
        try { landHome = landHome && window.matchMedia && window.matchMedia("(orientation: landscape)").matches; } catch (eL) {}
        if (!landHome) continue;
      }
      cs = getComputedStyle(imgs[i]);
      if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue;
      m = mouthOf(r);
      var dx = m.x - (br.left + br.right) / 2;
      var dy = m.y - (br.top + br.bottom) / 2;
      area = Math.max(1, r.width * r.height);
      d = (dx * dx + dy * dy) / area;
      if (d < best) { best = d; sp = { r: r, m: m, dx: dx, dy: dy }; }
    }
    if (!sp) {
      if (!b.getAttribute("data-tail")) b.setAttribute("data-tail", b.classList.contains("ep-bubble") ? "t" : "b");
      return;
    }
    /* 口が横にあれば横ふちの下寄りから口へ。上なら上、それ以外は下のふちのおじさん側。走るおじさんやデコは pickLocalSpeaker で除外済み */
    var dir;
    if (sp.m.y < br.top - 8) dir = "t";
    else if (sp.m.x >= br.right - 8 && sp.m.y < br.bottom - 4) dir = "r";
    else if (sp.m.x <= br.left + 8 && sp.m.y < br.bottom - 4) dir = "l";
    else dir = "b";
    /* 第42版s：横向きホームの #bubble は、おじさんが明らかに横にいれば左右のふちに付ける */
    try {
      if (home && b.id === "bubble" && window.matchMedia && window.matchMedia("(orientation: landscape)").matches && Math.abs(sp.dx) >= Math.abs(sp.dy)) {
        dir = sp.dx > 0 ? "r" : "l";
      }
    } catch (eD) {}
    b.setAttribute("data-tail", dir);
    var lean = (dir === "l" || dir === "r")
      ? (sp.m.y >= (br.top + br.bottom) / 2 ? 1 : -1)
      : (sp.m.x >= (br.left + br.right) / 2 ? 1 : -1);
    b.setAttribute("data-lean", String(lean));
    var tp;
    if (dir === "b" || dir === "t") {
      tp = lean > 0 ? 80 : 20;
    } else {
      /* 横ふちは下寄り（およそ 58〜84%）に付け、口の高さへ寄せる */
      var py = ((sp.m.y - br.top) / Math.max(1, br.height)) * 100;
      tp = Math.max(58, Math.min(84, py));
    }
    b.style.setProperty("--tp", Math.max(16, Math.min(84, tp)) + "%");
    b._aim42 = { x: sp.m.x - br.left, y: sp.m.y - br.top };
  }
  function arc(r, sx, sy, ex, ey) {
    return "A" + r + " " + r + " 0 0 1 " + ex + " " + ey;
  }
  function rr(n) { return Math.round(n * 10) / 10; }
  /* よくある漫画風のしっぽ：付け根は細め、外側へ少しカーブして先がとがる。lean で左右（上下）を反転 */
  function tailSeg(dir, tp, x0, y0, x1, y1, lean, len, aim) {
    /* 付け根は細め。外側へカーブし、先は細くとがる。aim があれば口元へ向ける */
    var base = Math.max(6, Math.min(9, len * 0.32));
    var s = lean >= 0 ? 1 : -1;
    var a, b, tx, ty, c1x, c1y, c2x, c2y;
    function tip(cx, cy, dtx, dty) {
      tx = dtx; ty = dty;
      if (aim) {
        var dx = aim.x - cx, dy = aim.y - cy, dist = Math.sqrt(dx * dx + dy * dy) || 1;
        var L = aim.L != null ? aim.L : Math.max(len * 0.9, Math.min(len * 1.35, dist * 0.55));
        if (dir === "r") dx = Math.max(6, dx);
        if (dir === "l") dx = Math.min(-6, dx);
        if (dir === "b") dy = Math.max(6, dy);
        if (dir === "t") dy = Math.min(-6, dy);
        dist = Math.sqrt(dx * dx + dy * dy) || 1;
        tx = cx + dx / dist * L;
        ty = cy + dy / dist * L;
      }
    }
    if (dir === "b") {
      a = tp - base * (s > 0 ? 0.6 : 0.4);
      b = tp + base * (s > 0 ? 0.4 : 0.6);
      tip(tp, y1, tp + s * len * 0.85, y1 + len * 1.05);
      c1x = b + s * len * 0.15; c1y = y1 + len * 0.62;
      c2x = a + s * len * 0.08; c2y = y1 + len * 0.22;
      return ["L" + rr(b) + " " + rr(y1), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(a) + " " + rr(y1)];
    }
    if (dir === "t") {
      a = tp - base * (s > 0 ? 0.4 : 0.6);
      b = tp + base * (s > 0 ? 0.6 : 0.4);
      tip(tp, y0, tp + s * len * 0.85, y0 - len * 1.05);
      c1x = a + s * len * 0.08; c1y = y0 - len * 0.22;
      c2x = b + s * len * 0.15; c2y = y0 - len * 0.62;
      return ["L" + rr(a) + " " + rr(y0), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(b) + " " + rr(y0)];
    }
    if (dir === "r") {
      a = tp - base * (s > 0 ? 0.6 : 0.4);
      b = tp + base * (s > 0 ? 0.4 : 0.6);
      tip(x1, tp, x1 + len * 1.05, tp + s * len * 0.85);
      c1x = x1 + len * 0.62; c1y = a + s * len * 0.15;
      c2x = x1 + len * 0.22; c2y = b + s * len * 0.08;
      return ["L" + rr(x1) + " " + rr(a), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(x1) + " " + rr(b)];
    }
    a = tp - base * (s > 0 ? 0.4 : 0.6);
    b = tp + base * (s > 0 ? 0.6 : 0.4);
    tip(x0, tp, x0 - len * 1.05, tp + s * len * 0.85);
    c1x = x0 - len * 0.62; c1y = b + s * len * 0.15;
    c2x = x0 - len * 0.22; c2y = a + s * len * 0.08;
    return ["L" + rr(x0) + " " + rr(b), "Q" + rr(c1x) + " " + rr(c1y) + " " + rr(tx) + " " + rr(ty), "Q" + rr(c2x) + " " + rr(c2y) + " " + rr(x0) + " " + rr(a)];
  }
  function shapePath(W, H, R, sw, dir, tp, lean, len, aim) {
    var o = sw / 2;
    var x0 = o, y0 = o, x1 = W - o, y1 = H - o;
    R = Math.max(0, Math.min(R - o, (x1 - x0) / 2, (y1 - y0) / 2));
    var margin = R + 10;
    if (aim && aim.free) margin = Math.max(8, Math.min(margin, ((dir === "l" || dir === "r") ? (y1 - y0) : (x1 - x0)) * 0.3));
    if (dir === "l" || dir === "r") tp = Math.max(y0 + margin, Math.min(y1 - margin, tp));
    else tp = Math.max(x0 + margin, Math.min(x1 - margin, tp));
    var d = [];
    d.push("M" + (x0 + R) + " " + y0);
    if (dir === "t") d = d.concat(tailSeg("t", tp, x0, y0, x1, y1, lean, len, aim));
    d.push("L" + (x1 - R) + " " + y0);
    d.push(arc(R, x1 - R, y0, x1, y0 + R));
    if (dir === "r") d = d.concat(tailSeg("r", tp, x0, y0, x1, y1, lean, len, aim));
    d.push("L" + x1 + " " + (y1 - R));
    d.push(arc(R, x1, y1 - R, x1 - R, y1));
    if (dir === "b") d = d.concat(tailSeg("b", tp, x0, y0, x1, y1, lean, len, aim));
    d.push("L" + (x0 + R) + " " + y1);
    d.push(arc(R, x0 + R, y1, x0, y1 - R));
    if (dir === "l") d = d.concat(tailSeg("l", tp, x0, y0, x1, y1, lean, len, aim));
    d.push("L" + x0 + " " + (y0 + R));
    d.push(arc(R, x0, y0 + R, x0 + R, y0));
    d.push("Z");
    return d.join("");
  }
  function dashPath(W, H, R, inset) {
    var x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
    var r = Math.max(0, Math.min(R - inset, (x1 - x0) / 2, (y1 - y0) / 2));
    return "M" + (x0 + r) + " " + y0 +
      " L" + (x1 - r) + " " + y0 +
      " A" + r + " " + r + " 0 0 1 " + x1 + " " + (y0 + r) +
      " L" + x1 + " " + (y1 - r) +
      " A" + r + " " + r + " 0 0 1 " + (x1 - r) + " " + y1 +
      " L" + (x0 + r) + " " + y1 +
      " A" + r + " " + r + " 0 0 1 " + x0 + " " + (y1 - r) +
      " L" + x0 + " " + (y0 + r) +
      " A" + r + " " + r + " 0 0 1 " + (x0 + r) + " " + y0 + " Z";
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
      if (b.offsetWidth < 4 || b.offsetHeight < 4 || cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) {
        var hide = b.querySelector(".bub-shape42");
        if (hide) hide.style.display = "none";
        return;
      }
      aimOne(b);
      /* 直下のテキストノードは SVG の塗りの後ろに隠れるので span で包む（走る吹き出しが空に見える原因） */
      (function wrapTxt(el) {
        var n, nx, sp;
        for (n = el.firstChild; n; n = nx) {
          nx = n.nextSibling;
          if (n.nodeType === 3 && String(n.nodeValue).replace(/\s+/g, "")) {
            sp = document.createElement("span");
            sp.className = "bs-txt";
            el.insertBefore(sp, n);
            sp.appendChild(n);
          }
        }
      })(b);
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
        svg.appendChild(svgEl("path", { "class": "bs-dash", fill: "none", stroke: "rgba(255,120,170,0.45)", "stroke-width": "2", "stroke-dasharray": "5 4", "stroke-linejoin": "round" }));
        b.insertBefore(svg, b.firstChild);
        b.classList.add("has-shape42");
        b.style.setProperty("background", "none", "important");
        b.style.setProperty("background-image", "none", "important");
        b.style.setProperty("border-color", "transparent", "important");
      b.style.setProperty("outline", "none", "important");
        if (cs.position === "static") b.style.position = "relative";
      }
      b.classList.add("has-shape42");
      b.style.setProperty("background", "none", "important");
      b.style.setProperty("background-image", "none", "important");
      b.style.setProperty("border-color", "transparent", "important");
      b.style.setProperty("outline", "none", "important");
      var path = svg.querySelector(".bs-path");
      var tp = parseTp(b, dir, W, H);
      var lean = parseFloat(b.getAttribute("data-lean"));
      if (!lean) lean = (dir === "r" || dir === "b") ? 1 : -1;
      var len = Math.max(18, Math.min(32, H * 0.28));
      if (path) path.setAttribute("d", shapePath(W, H, rad, 3, dir, tp, lean, len, b._aim42));
      var dash = svg.querySelector(".bs-dash");
      if (dash) dash.setAttribute("d", dashPath(W, H, rad, 8));
      var pad = Math.max(36, Math.ceil(len + 12), (b._aim42 && b._aim42.L) ? Math.ceil(b._aim42.L + 14) : 0);
      /* 吹き出しの外側の余白(しっぽ用)が画面の右端を越えると横にはみ出すので、越える分だけこのSVGの右の余白を詰める（body側では止めない） */
      var padR = pad;
      try { var bq = b.getBoundingClientRect(), vwid = document.documentElement.clientWidth; if (bq.width && bq.right + pad > vwid) padR = Math.max(2, Math.floor(vwid - bq.right)); } catch (eR) {}
      var sw = W + pad + padR, sh = H + pad * 2;
      svg.setAttribute("viewBox", -pad + " " + -pad + " " + sw + " " + sh);
      svg.setAttribute("width", String(sw));
      svg.setAttribute("height", String(sh));
      svg.style.setProperty("left", (-bw - pad) + "px", "important");
      svg.style.setProperty("top", (-bw - pad) + "px", "important");
      svg.style.setProperty("max-width", "none", "important");
      svg.style.setProperty("max-height", "none", "important");
      svg.style.setProperty("width", sw + "px", "important");
      svg.style.setProperty("height", sh + "px", "important");
      svg.style.display = "";
      svg.setAttribute("data-dir", dir);
    });
  }
  setInterval(paintTails, 200);
  window.__fx42 = window.__fx42 || {}; window.__fx42.paint = paintTails;
  /* 第42版：走る／のぞく／つぼみから出るおじさんの吹き出しは、できた瞬間にしっぽまで描く（200ms待つと、最初の0.5秒しっぽが無い） */
  try {
    new MutationObserver(function (ms) {
      var hit = false;
      ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (nd) { if (nd.nodeType === 1 && ((nd.matches && nd.matches(".face-peek, .lane-runner, .fx-budpop")) || (nd.querySelector && nd.querySelector(".peek-say, .lane-say, .fx-budpop")))) hit = true; }); });
      if (hit) { paintTails(); requestAnimationFrame(function () { paintTails(); requestAnimationFrame(paintTails); }); }
    }).observe(document.body || document.documentElement, { childList: true, subtree: true });
  } catch (e0) {}
  document.addEventListener("oji:say", function () { [20, 80, 200].forEach(function (ms) { setTimeout(paintTails, ms); }); });
  document.addEventListener("DOMContentLoaded", paintTails);
  paintTails();


  /* ----- 第42版 追加：演出（おじさん・吹き出し）を音ボタンに絶対に重ねない。
     音ボタンは「小さく LINE の直上」のまま動かさず、重なるときだけおじさんを左へずらし、吹き出しに当たるなら少し縮める。 ----- */
  if (t && body.classList.contains("page-top")) {
    var avoidBusy = false;
    function rc(e) { return e ? e.getBoundingClientRect() : null; }
    function layRect(e) {
      var op = e.offsetParent; if (!op) return null;
      var q = op.getBoundingClientRect(), L = q.left + op.clientLeft + e.offsetLeft, T = q.top + op.clientTop + e.offsetTop;
      return { left: L, top: T, right: L + e.offsetWidth, bottom: T + e.offsetHeight, width: e.offsetWidth, height: e.offsetHeight };
    }
    function avoidSound() {
      if (avoidBusy) return; avoidBusy = true;
      try {
        var o = document.getElementById("ojisan"); if (!o) return;
        var a = rc(t); if (!a || !a.width) return;
        var st = o.style;
        var had = st.getPropertyValue("translate") || st.getPropertyValue("scale");
        st.removeProperty("translate"); st.removeProperty("scale"); st.removeProperty("inset");
        /* 第43版f22：当たりの判定は、動き（oji-m-*）の途中の位置ではなく、配置の位置と大きさで行う（動きの途中で測ると、ずらす量が切替のたびに変わり、iPhoneとAndroidで吹き出しの幅・改行が食い違っていた） */
        var r = layRect(o);
        if (!r || !r.width || !r.height) return;
        /* 第43版f22：音ボタンがおじさんのすぐ下にあるとき（393幅など）、手をふる・ズームの動きで足もとが数px下へふくらみ、ボタンの上の縁に1〜3px重なっていた。
           動きは止めずに、おじさんの枠ごと数pxだけ上へ上げて、動いても重ならない間をあける（大きさ・横の位置は変えない） */
        var E = 5;
        if (r.right > a.left - 6 && r.left < a.right + 6 && r.bottom <= a.top + 2) {
          var lift = Math.ceil(r.bottom + E - (a.top - 1));
          if (lift > 0 && lift <= 8) { st.setProperty("inset", (-lift) + "px 0px " + lift + "px 0px", "important"); r = { left: r.left, right: r.right, width: r.width, height: r.height, top: r.top - lift, bottom: r.bottom - lift }; }
        }
        var G = 6, hit = r.right > a.left - G && r.left < a.right + G && r.bottom > a.top - 2 && r.top < a.bottom + G; /* 第43版f14：上下は2pxの近さまでは「当たり」にしない（すぐ上に立っているだけで縮めない） */
        if (!hit) { return; }
        var limit = a.left - G;
        var b = document.getElementById("bubble"), br = rc(b);
        var bubOn = br && br.width > 10 && b.offsetParent !== null; /* 第43版f14：一時的に引っこめている吹き出しも、すぐ戻るので数に入れる */
        var dx = r.right - limit;
        var sc = 1;
        if (bubOn) {
          /* 第43版f14：吹き出しは「ポンと出る」途中は小さいので、出きった大きさの右端で測る。下限も 0.78 から 0.5 に下げ、吹き出しの下に入らないようにする */
          var bw = b.offsetWidth, bsx = bw ? br.width / bw : 1, bor = parseFloat((getComputedStyle(b).transformOrigin || "0 0").split(/\s+/)[0]) || 0;
          var bRight = (bsx > 0.97 || !bw) ? br.right : (br.left - bor * (1 - bsx) + bw);
          /* 文字が順に出て吹き出しが伸びきる前でも、吹き出しの列の右端（おじさんの枠の左端）より左へは入らない */
          var pic = o.closest(".oji-pic") || o.parentElement, stg = document.getElementById("stage");
          if (pic && pic !== o) { var pr = pic.getBoundingClientRect(), cg = stg ? (parseFloat(getComputedStyle(stg).columnGap) || 0) : 0; if (pr.width > 4) bRight = Math.max(bRight, pr.left - cg); }
          var room = (limit - 2) - (bRight + 6);            /* 吹き出しの右端〜音ボタンの左 */
          if (room < r.width) sc = Math.max(0.5, room / r.width);
        }
        /* 縮めたときの右端も、配置の位置から計算して音ボタンの左にそろえる */
        var ox = parseFloat((getComputedStyle(o).transformOrigin || "0").split(/\s+/)[0]); if (!(ox >= 0)) ox = r.width / 2;
        var tx = limit - (r.left + ox * (1 - sc) + sc * r.width);
        st.setProperty("translate", tx + "px 0", "important");
        if (sc < 1) st.setProperty("scale", String(sc), "important");
      } finally { avoidBusy = false; }
    }
    setInterval(avoidSound, 200); addEventListener("resize", avoidSound);
    document.addEventListener("oji:say", function () { [0, 60, 200, 450, 700].forEach(function (ms) { setTimeout(avoidSound, ms); }); }); addEventListener("orientationchange", avoidSound);
    document.addEventListener("DOMContentLoaded", avoidSound); avoidSound();
  }

})();

/* 第43版f13（iPhoneだけ：html.ios-wk）：iPhone（WebKit）では、第1画面のおじさんの枠（.oji-pic）の幅が、並べ方の計算で0pxとして扱われ、
   おじさんの列が0pxになって、おじさんが吹き出しの下に入っていた。iPhoneだけ、枠の幅を「枠の高さ×絵の縦横比（292:302）」の数字で入れる。
   Android・PC・LINEは何も変えない。 */
(function () {
  var de = document.documentElement;
  if (!de.classList.contains("ios-wk") && !de.classList.contains("wk-engine")) return;
  function fixW() {
    try {
      var pic = document.querySelector(".hero .stage .oji-pic");
      if (!pic) return;
      if (window.innerWidth >= 900) { pic.style.removeProperty("width"); pic.style.removeProperty("min-width"); pic.style.removeProperty("flex-basis"); return; }
      var h = pic.getBoundingClientRect().height;
      if (!h) return;
      var w = Math.round(h * 292 / 302) + "px";
      if (pic.style.getPropertyValue("width") !== w) { pic.style.setProperty("width", w, "important"); pic.style.setProperty("min-width", w, "important"); }
    } catch (e) {}
  }
  fixW(); document.addEventListener("DOMContentLoaded", fixW); addEventListener("load", fixW); addEventListener("resize", fixW); addEventListener("orientationchange", fixW);
  setInterval(fixW, 250);
})();

/* 第43版f14：第1回のページ。右上のおじさんの台詞の吹き出し（説明文の下）が、広い画面（説明文が1行で終わる）だと、おじさんの絵の下端より上に入って重なっていた。
   吹き出しの上端がおじさんの絵の下端より下になるよう、上の余白だけ足す（スマホの狭い画面では説明文が2行になり、足りているので何も変えない）。 */
(function () {
  function restTop(e) { var p = e.offsetParent; return (p ? p.getBoundingClientRect().top + (p.clientTop || 0) : 0) + e.offsetTop; }
  function guard() {
    try {
      var b = document.getElementById("ep-bubble"), o = document.querySelector(".ep-ojisan");
      if (!b || !o || !b.offsetParent || !o.offsetParent) return;
      if (b._mt0 == null) b._mt0 = parseFloat(getComputedStyle(b).marginTop) || 0;
      var cur = parseFloat(getComputedStyle(b).marginTop) || 0;
      var need = restTop(o) + o.offsetHeight + 6, top = restTop(b);
      var mt = Math.max(b._mt0, cur + (need - top));
      mt = Math.round(mt * 10) / 10;
      if (Math.abs(cur - mt) > 0.5) b.style.setProperty("margin-top", mt + "px", "important");
    } catch (e) {}
  }
  if (document.querySelector(".page-episode") || document.getElementById("ep-lead")) {
    setInterval(guard, 300); addEventListener("resize", guard); addEventListener("orientationchange", guard); addEventListener("load", guard);
  }
})();

/* 第43版f14：「日時と会場」のポップアップのおじさんの吹き出し。文字が順に出て吹き出しが伸びたあとも、
   下の「前へ・次へ」のボタンにかからない高さまで上げ、止まっているおじさんの絵にも触れない位置まで左へ寄せる（形・大きさは変えない） */
(function () {
  function tick() {
    try {
      if (!document.body.classList.contains("pop-open")) return;
      [].forEach.call(document.querySelectorAll(".pi-stand .oj-bub, #pi-stand .oj-bub"), function (b) {
        var cs = getComputedStyle(b); if (cs.display === "none" || cs.visibility === "hidden") return;
        var sx = b._g43x || 0, sy = b._g43y || 0;
        var r = b.getBoundingClientRect(); if (r.width < 8) return;
        var w = b.offsetWidth, h = b.offsetHeight; if (w && Math.abs(r.width - w) > 2) return; /* ポンと出る途中は測らない */
        var L = r.left - sx, R = r.right - sx, T = r.top - sy, B = r.bottom - sy;
        var nsx = 0, nsy = 0;
        var nav = document.getElementById("pop-nav");
        /* 43t11：文字が大きい設定（html.tz）では画面ごと縦にスクロールできるので、吹き出しを本文の上へ持ち上げない */
        if (nav && !nav.hidden && !document.documentElement.classList.contains("tz")) {
          var lim = nav.getBoundingClientRect().top;
          [].forEach.call(nav.querySelectorAll("a, button, .pn-dots"), function (q) { var qr = q.getBoundingClientRect(); if (qr.width > 2 && qr.height > 2 && qr.right > L && qr.left < R) lim = Math.min(lim, qr.top); });
          if (B > lim - 6) nsy = Math.max((lim - 6) - B, 64 - T);
          if (nsy > 0) nsy = 0;
        }
        var st = b.closest(".pi-stand, #pi-stand"), im = st && st.querySelector("img");
        if (im && !(im.getAnimations && im.getAnimations().some(function (a) { return a.id && a.id.indexOf("oji-m-") === 0 && a.playState === "running"; }))) {
          var o = im.getBoundingClientRect();
          if (o.width > 4 && R > o.left - 3 && L < o.left && B + nsy > o.top && T + nsy < o.bottom) nsx = Math.max((o.left - 3) - R, 6 - L);
          if (nsx > 0) nsx = 0;
        } else nsx = sx;
        /* 画面の幅によっては translate が効かない指定があるため、余白（右・上）でずらす */
        if (Math.abs(nsx - sx) > 0.5) { b._g43x = Math.round(nsx); b.style.setProperty("margin-right", (-b._g43x) + "px", "important"); }
        if (Math.abs(nsy - sy) > 0.5) { b._g43y = Math.round(nsy); b.style.setProperty("margin-top", b._g43y + "px", "important"); }
      });
    } catch (e) {}
  }
  setInterval(tick, 120);
})();

/* 第43版f14：第1画面の吹き出しの右端が、おじさんの枠に入らないようにする（文字が伸びて枠をこえるときだけ、吹き出しの幅をその分せまくする。形・色は変えない） */
(function () {
  if (!document.body || !document.body.classList.contains("page-top")) return;
  var lastW = innerWidth, restL = null;
  function restLeft(o) {
    try {
      var op = o.offsetParent; if (!op || !o.offsetWidth) return null;
      var x = op.getBoundingClientRect().left + op.clientLeft + o.offsetLeft;
      var st = o.style, tr = (st.getPropertyValue("translate") || "").trim(), sc = parseFloat(st.getPropertyValue("scale"));
      if (tr && tr !== "none") x += parseFloat(tr) || 0;
      if (sc > 0 && sc !== 1) { var ox = parseFloat((getComputedStyle(o).transformOrigin || "0").split(/\s+/)[0]) || 0; x += ox * (1 - sc); }
      return x;
    } catch (e) { return null; }
  }
  function guard() {
    try {
      if (innerWidth >= 900) return;
      var b = document.getElementById("bubble"), o = document.getElementById("ojisan");
      if (!b || !o || b.offsetParent === null) return;
      var pic = o.closest(".oji-pic") || o.parentElement, pr = pic.getBoundingClientRect();
      if (!pr.width) return;
      var lim = pr.left;
      /* 止まっているときのおじさんの左端（音ボタンをよけて左へずれた分も入れる）を覚えておく */
      /* 第43版f22：止まっているときの左端は、動き（oji-m-*）の途中かどうかに頼らず、配置の位置＋音ボタンよけのずれ（style の translate / scale）から計算する（以前は、動きの合間に左へ寄った位置を覚えてしまい、iPhoneで吹き出しが189pxに細くなったままになることがあった） */
      var orr = restLeft(o); if (orr != null) restL = orr;
      if (restL != null) lim = Math.min(lim, restL);
      lim -= 5;
      /* 「ポンと出る」途中でも、出きった大きさの右端で測る */
      /* 第43版f20：幅を狭めるのは、そのとき枠をこえている間だけ。前回狭めた幅は外してから測り直す（以前は、おじさんが一瞬左へ寄ったときに狭めた幅が、そのまま残って吹き出しが189pxなどに細くなったままになることがあった） */
      var had = b.style.getPropertyValue("max-width");
      if (had) b.style.removeProperty("max-width");
      var op = b.offsetParent, right = op ? op.getBoundingClientRect().left + op.clientLeft + b.offsetLeft + b.offsetWidth : b.getBoundingClientRect().right;
      var over = right - lim;
      if (over > 0.5) b.style.setProperty("max-width", Math.max(120, b.offsetWidth - over) + "px", "important");
    } catch (e) {}
  }
  setInterval(guard, 150);
  document.addEventListener("oji:say", function () { [30, 250, 600].forEach(function (ms) { setTimeout(guard, ms); }); });
  addEventListener("resize", function () { if (innerWidth !== lastW) { lastW = innerWidth; restL = null; var b = document.getElementById("bubble"); if (b) b.style.removeProperty("max-width"); } guard(); });
})();
