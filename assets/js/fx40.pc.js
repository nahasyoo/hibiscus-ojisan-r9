/* 第40版：スマホの第1画面で、おじさんの動き・吹き出しをメイン項目に重ねない（やすさんの意見3・5・6）
   ・スマホ（幅899px以下）では、飛ぶ動きを「通り道（.run-lane）」を横に走り抜ける動きにかえる
   ・つぼみ・絵文字も通り道の中だけ
   ・吹き出しのしっぽは、いつも話しているおじさん（口元）を向く。吹き出しがおじさんに重なっていたら横へずらす */
(function () {
  "use strict";
  var html = document.documentElement, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function readMs(s) { return Math.max(2500, 2200 + String(s == null ? "" : s).length * 130); }
  function mob() { return window.innerWidth <= 899; }
  var hero = document.getElementById("hero"), grid = hero && hero.querySelector(".hero-grid");
  var lane = null;
  if (grid) { lane = document.createElement("div"); lane.className = "run-lane"; lane.setAttribute("aria-hidden", "true"); grid.appendChild(lane); }
  var RUN = "assets/img/oji_illust_run.webp";
  var jump = document.querySelector('link[rel=preload][href*="oji_jump"]');
  var LINES = ["いってきまーす！", "走るよー！", "沖縄まで、ひとっ走り！", "待っててねー！", "はいさーい！"];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var running = false;
  function run(done, _w) {
    done = done || function () {};
    if (!lane || running || reduce) { done(); return; }
    /* 第42版v：のぞきの顔と吹き出しが出ている間は、走るおじさんの吹き出しと重ならないよう、終わるまで少し待ってから走る（走る回数は減らさない） */
    if (document.querySelector(".face-peek") && (_w || 0) < 10) { setTimeout(function () { run(done, (_w || 0) + 1); }, 1000); return; }
    var lr = lane.getBoundingClientRect();
    if (lr.bottom < 0 || lr.top > innerHeight || lr.height < 20) { done(); return; }
    running = true;
    /* 背景動画を pause/play すると、後ろのイラストが点滅して見えるので止めない */
    var h = lr.height - 6, W = lr.width;
    var r = document.createElement("span"); r.className = "lane-runner";
    var im = document.createElement("img"); im.src = (window.__fx37 && window.__fx37.runSrc) || RUN; im.alt = ""; im.style.height = h + "px";
    var s = document.createElement("span"); s.className = "lane-say";
    var laneText = pick(LINES);
    var tx = document.createElement("span"); tx.className = "bs-txt"; tx.textContent = laneText; s.appendChild(tx);
    s.setAttribute("data-tail", "r");
    /* 吹き出しは走るおじさんの左に置き、右端の音ボタンへ先に重ならない */
    r.appendChild(s); r.appendChild(im);
    /* 第42版v：吹き出しは走るおじさんの頭の高さで、体のすぐ左（絵の左端の透明な余白ぶん重ねて詰める）。おじさんと吹き出しは一つの枠で一緒に走る */
    s.style.marginRight = (-Math.round(h * 313 / 440 * 0.12)) + "px";
    /* 絵文字が台詞の「沖」などに重ならないよう、通り道の吹き出しより後ろへ */
    [].slice.call((lane && lane.querySelectorAll(".fx-emo")) || []).forEach(function (em) { em.style.zIndex = "0"; });
    s.style.zIndex = "2"; r.style.zIndex = "3";
    var fs = Math.max(10, Math.min(15, Math.floor(h * 0.36))); s.style.fontSize = fs + "px"; if (h < 50) { s.style.padding = "3px 9px"; }
    /* 第42版（やすさん14:13）：走るおじさんと吹き出しは音ボタン・LINEボタンより最前面。手前で切って隠さない（通過中の重なりは許す）。
       body 直下に position:fixed で置き、通り道（.run-lane）の位置に合わせる */
    var lr2 = lane.getBoundingClientRect();
    r.style.cssText = "position:fixed;left:0;bottom:" + Math.round(innerHeight - lr2.bottom + 3) + "px;z-index:9100;pointer-events:none";
    document.body.appendChild(r);
    var mainB = document.getElementById("bubble");
    (function tick() {
      if (!r.isConnected) { if (mainB) mainB.classList.remove("lane-hide42"); return; }
      var sb = s.getBoundingClientRect();
      var lq = lane.getBoundingClientRect(); var nb = Math.round(innerHeight - lq.bottom + 3) + "px"; if (r.style.bottom !== nb) r.style.bottom = nb;
      /* 走る間、上のメイン吹き出しと重なるあいだだけ、メインを一時的に引っ込める（走り終わると戻る） */
      if (mainB) {
        var mb = mainB.getBoundingClientRect(), ib = im.getBoundingClientRect();
        var hit = sb.right > mb.left - 6 && sb.left < mb.right + 6 && sb.bottom > mb.top - 6 && sb.top < mb.bottom + 6;
        var hit2 = ib.right > mb.left - 6 && ib.left < mb.right + 6 && ib.bottom > mb.top - 6 && ib.top < mb.bottom + 6;
        mainB.classList.toggle("lane-hide42", hit || hit2);
      }
      requestAnimationFrame(tick);
    })();
    var w = h * 313 / 440 + 150;
    var a = r.animate([
      { transform: "translateX(" + (-w) + "px)" },
      { transform: "translateX(" + (innerWidth + 10) + "px)" }
    ], { duration: Math.max(5200, readMs(laneText)), easing: "linear" });
    im.animate([{ transform: "translateY(0)" }, { transform: "translateY(-5px)" }, { transform: "translateY(0)" }], { duration: 360, iterations: Infinity });
    a.id = "fx-lane-run";
    a.onfinish = function () {
      r.remove(); running = false;
      if (mainB) mainB.classList.remove("lane-hide42");
      done();
    };
  }
  window.__fx40 = { run: run };
  /* fx37 の大きな動き（のぞく・横切る・くるくる）を、スマホでは通り道を走る動きにかえる */
  function hookMoves() {
    var M = window.__fx37 && window.__fx37.moves;
    if (!M || M._fx40) return !!M;
    M._fx40 = true;
    Object.keys(M).forEach(function (k) {
      if (typeof M[k] !== "function") return;
      var orig = M[k];
      M[k] = function (done) {
        if (mob()) return run(done);
        /* PC（第40版・係長②）：本文の上を全身で横切らない。画面の端から顔だけチラッと（約2秒・下は押せる） */
        var f = window.__fx40 && window.__fx40.peekFace && window.__fx40.peekFace({});
        var wait = 50;
        try { if (f && f.effect && f.effect.getTiming) wait = (f.effect.getTiming().duration || 0) + 50; } catch (e) { wait = 2200; }
        setTimeout(function () { if (typeof done === "function") done(); }, wait);
      };
    });
    return true;
  }
  if (!hookMoves()) document.addEventListener("DOMContentLoaded", hookMoves);
  setTimeout(hookMoves, 0);
  /* つぼみ・絵文字は、スマホでは通り道の中へ */
  function tuck() {
    if (!mob() || !lane || !hero) return;
    var buds = [].slice.call(hero.querySelectorAll(".fx-bud")), emos = [].slice.call(hero.querySelectorAll(".fx-emo"));
    var W = lane.clientWidth, H = lane.clientHeight;
    buds.forEach(function (b, i) {
      if (b.parentNode !== lane) lane.appendChild(b);
      var bw = b.offsetWidth || 44;
      var bl = (i % 2 === 0 ? 10 : W - bw - 10);
      /* つぼみは音ボタン・LINEボタンに重ねない：右のつぼみはボタンの左へ寄せる（消さない） */
      if (i % 2 === 1) {
        var lrr = lane.getBoundingClientRect();
        ["#sound-toggle", ".btn-line", "#share-line", "a[href*='line.me']", ".line-share"].forEach(function (sel) {
          var el = document.querySelector(sel); if (!el) return; var q = el.getBoundingClientRect();
          if (q.width < 4 || q.top > lrr.bottom + 4 || q.bottom < lrr.top - 4) return;
          bl = Math.min(bl, q.left - lrr.left - bw - 10);
        });
      }
      b.style.left = Math.max(4, bl) + "px"; b.style.top = ((H - bw) / 2) + "px";
    });
    emos.forEach(function (m, i) {
      if (i >= 2) { m.remove(); return; }
      if (m.parentNode !== lane) lane.appendChild(m);
      var mw = 34; m.style.width = mw + "px"; m.style.height = mw + "px";
      m.style.left = (W * (i === 0 ? 0.33 : 0.6)) + "px"; m.style.top = ((H - mw) / 2) + "px";
    });
  }
  if (hero && window.MutationObserver) new MutationObserver(function (ms) {
    if (ms.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.classList && (n.classList.contains("fx-bud") || n.classList.contains("fx-emo")); }); })) tuck();
  }).observe(hero, { childList: true });
  window.addEventListener("resize", function () { setTimeout(tuck, 50); });


  /* ---------- 第40版 19)：画面の端から、おじさんが顔だけチラッとのぞく（約2秒で引っこむ）。下の項目はそのまま押せる ---------- */
  var FACE = "assets/img/oji_face_illust.webp";
  var PEEK = ["見つかってしまったさー", "あいっ、ばれたさー", "ちょっと見てただけさー", "はっさ、目が合ったさ〜", "なんくるないさ、また来るよ〜", "ちゅーがなびら〜（こんにちは）"];
  var TICKLE = ["くすぐったいさー！", "あはは、見つかったさー！", "またねー、ゆたしくー！"];
  var peeking = null;
  function peekFace(opt) {
    opt = opt || {};
    if (document.body.getAttribute("data-pop") === "quiz") return null; /* 第41版：クイズ中は顔を出さない */
    if (peeking || reduce || document.documentElement.classList.contains("gate-on")) return null;
    if (document.querySelector(".lane-runner") && (opt._lw || 0) < 10) {
      setTimeout(function () { var o3 = {}; for (var k3 in opt) o3[k3] = opt[k3]; o3._lw = (opt._lw || 0) + 1; peekFace(o3); }, 1000);
      return null;
    }
    var M = mob(), W = innerWidth, H = innerHeight, s = M ? 78 : 112;
    var side = opt.side || (Math.random() < 0.5 ? "l" : "r");
    var y = opt.y != null ? opt.y : Math.round(H * (0.25 + Math.random() * 0.45));
    function peekHits(yy, sd) {
      /* 第42版v：顔だけでなく、顔のすぐ上に付く吹き出し（幅およそ180・高さおよそ90）まで含めて、メイン項目と常駐おじさんに重ならない位置を探す */
      var pw = s, ph = Math.round(s * 185 / 220), left = sd === "l" ? 0 : W - pw * 0.62;
      var right = sd === "l" ? pw * 0.62 : W, top = yy, bottom = yy + ph + 36;
      var bl = sd === "l" ? 0 : W - 190, br = sd === "l" ? 190 : W, bt = yy - 92;
      left = Math.min(left, bl); right = Math.max(right, br); top = Math.min(top, bt);
      var mains = document.querySelectorAll(".card, .meta-venue, .mv-btn, .mv-big, .countdown, .count-grid, .event-name, .catchphrase, .hero-toc, .sound-toggle, .alb-link42, .hotel, a.mv-btn, .btn-hotel, #bubble, #ojisan");
      for (var i = 0; i < mains.length; i++) {
        var r = mains[i].getBoundingClientRect(); if (r.width < 2) continue;
        var rl = r.left, rr = r.right;
        if (mains[i].id === "ojisan") { rl = r.left + r.width * 0.14; rr = r.right - r.width * 0.14; }
        if (left < rr && right > rl && top < r.bottom && bottom > r.top) return true;
      }
      return false;
    }
    if (opt.y == null) {
      var tries = 0, ok = false;
      while (tries < 10) {
        y = Math.round(H * (0.18 + Math.random() * 0.55));
        if (!peekHits(y, side)) { ok = true; break; }
        tries++;
      }
      if (!ok) {
        side = side === "l" ? "r" : "l";
        for (tries = 0; tries < 8; tries++) { y = Math.round(H * (0.18 + Math.random() * 0.55)); if (!peekHits(y, side)) { ok = true; break; } }
      }
      /* 第42版：重ならない場所がなくても、顔のぞきは出す（第41版どおり。数を減らさない）。縁から少し覗くだけなので、最後の候補のまま出す */
    }
    var box = document.createElement("div"); box.className = "face-peek fp-" + side; box.setAttribute("aria-hidden", "true");
    box.style.top = y + "px"; box.style.width = s + "px"; box.style.height = Math.round(s * 185 / 220) + "px";
    var im = document.createElement("img"); im.src = FACE; im.alt = ""; box.appendChild(im);
    var say = document.createElement("span"); say.className = "peek-say"; var peekText = opt.text || pick(PEEK);
    var ptx = document.createElement("span"); ptx.className = "bs-txt"; ptx.textContent = peekText; say.appendChild(ptx);
    box.appendChild(say);
    document.body.appendChild(box);
    /* 第42版：吹き出しは第41版どおり出し続ける（回数・時間は減らさない）。しっぽの先だけ、画面に見えている顔の部分へ向ける。
       見えている幅の割合(_vx)を毎コマ測り、変わったらしっぽを描き直す */
    (function sayTick() {
      if (!box.isConnected) return;
      var ir = im.getBoundingClientRect(), vw = Math.max(0, Math.min(ir.right, innerWidth) - Math.max(ir.left, 0));
      var vx = ir.width ? Math.max(0.08, Math.min(1, vw / ir.width)) : 1;
      if (say._vx == null || Math.abs(vx - say._vx) > 0.04) { say._vx = vx; if (window.__fx42 && window.__fx42.paint) window.__fx42.paint(); }
      requestAnimationFrame(sayTick);
    })();
    var out = side === "l" ? -s - 10 : W + 10, inn = side === "l" ? -s * 0.38 : W - s * 0.62;
    var tilt = side === "l" ? 16 : -16;
    var peekDur = Math.max(opt.dur || 0, readMs(peekText));
    var a = box.animate([
      { transform: "translateX(" + out + "px) rotate(" + tilt + "deg)" },
      { transform: "translateX(" + inn + "px) rotate(" + (tilt * 0.6) + "deg)", offset: 0.14 },
      { transform: "translateX(" + inn + "px) rotate(" + (tilt * 0.3) + "deg)", offset: 0.5 },
      { transform: "translateX(" + inn + "px) rotate(" + (tilt * 0.6) + "deg)", offset: 0.86 },
      { transform: "translateX(" + out + "px) rotate(" + tilt + "deg)" }
    ], { duration: peekDur, easing: "ease-in-out" });
    a.id = "fx-face-peek";
    peeking = { box: box, anim: a };
    a.onfinish = function () { box.remove(); peeking = null; };
    setTimeout(aimAll, 320);
    return a;
  }
  /* タップでも反応（顔の上を押したら、くすぐったがって早めに引っこむ。下の項目への押下はそのまま届く） */
  document.addEventListener("pointerdown", function (e) {
    if (!peeking) return; var r = peeking.box.querySelector("img").getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      var sy = peeking.box.querySelector(".peek-say .bs-txt") || peeking.box.querySelector(".peek-say"); if (sy) sy.textContent = pick(TICKLE);
      try { var a = peeking.anim, d = a.effect.getTiming().duration; if (a.currentTime < d * 0.86) a.currentTime = d * 0.86; } catch (x) {}
    }
  }, true);
  window.__fx40.peekFace = peekFace;
  setTimeout(function () { peekFace(); }, 6500);
  setInterval(function () { if (!document.hidden && !document.body.classList.contains("pop-open")) peekFace(); }, 17000);

  /* ---------- しっぽをおじさんへ（意見6）・吹き出しをおじさんから離す（意見5） ---------- */
  function speakerOf(b) {
    if (b.id === "bubble") return document.getElementById("ojisan");
    if (b.classList.contains("lane-say") || b.classList.contains("peek-say")) return b.parentNode && b.parentNode.querySelector("img");
    if (b.classList.contains("fx-say")) { var h = b.parentNode; return h && h.querySelector(":scope > img"); }
    var st = b.closest && b.closest(".oj-stand"); if (st) return st.querySelector("img");
    return null;
  }
  function shapePad(b) {
    var c = getComputedStyle(b, "::before"), x = 0, y = 0;
    if (c && c.content && c.content !== "none" && c.position === "absolute") { x = Math.max(0, -parseFloat(c.left) || 0); y = Math.max(0, -parseFloat(c.top) || 0); }
    return [x, y];
  }
  function vis(e) { if (!e || !e.isConnected) return false; var r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > -50 && r.top < innerHeight + 50; }
  function inter(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  function aim(b) {
    var sp = speakerOf(b); if (!vis(b) || !vis(sp)) return;
    var pad = shapePad(b);
    var br = b.getBoundingClientRect(), sr = sp.getBoundingClientRect();
    /* 5) おじさんに重なっていたら、横へずらす（.oj-bub だけ。第1画面の #bubble は並べ方で離してある） */
    if (b.classList.contains("oj-bub") && !b.closest("#pi-stand, .g-oji41, #oj-sea")) {
      var vr = { left: br.left - pad[0], right: br.right + pad[0], top: br.top - pad[1], bottom: br.bottom + pad[1] };
      var core = { left: sr.left + sr.width * 0.12, right: sr.right - sr.width * 0.12, top: sr.top, bottom: sr.bottom };
      var sx = parseFloat(b.style.getPropertyValue("--sx")) || 0;
      if (inter(vr, core)) {
        var toL = (vr.right - core.left) + 14, toR = (core.right - vr.left) + 14;
        var canL = vr.left - toL >= 6, canR = vr.right + toR <= innerWidth - 6;
        var dx = canL && (!canR || toL <= toR) ? -toL : (canR ? toR : 0);
        if (dx) { sx += dx; b.style.setProperty("--sx", Math.round(sx) + "px"); br = b.getBoundingClientRect(); }
        else {
          /* 横に逃げられないときは、上へ（おじさんの頭の上に）逃がす */
          var sy = parseFloat(b.style.getPropertyValue("--sy")) || 0, up = (vr.bottom - core.top) + 14;
          if (vr.top - up >= 4) { sy -= up; b.style.setProperty("--sy", Math.round(sy) + "px"); br = b.getBoundingClientRect(); }
        }
      }
    }
    var mx = sr.left + sr.width / 2, my = sr.top + sr.height * 0.3;
    var side, hov = Math.min(sr.right, br.right) - Math.max(sr.left, br.left);
    if (sr.left >= br.right - 2 || (hov < 30 && mx > br.right)) side = "r";
    else if (sr.right <= br.left + 2 || (hov < 30 && mx < br.left)) side = "l";
    else if (sr.top >= br.bottom - 2 || my > br.bottom) side = "b";
    else side = "t";
    var len = (side === "r" || side === "l") ? br.height : br.width;
    var want = (side === "r" || side === "l") ? (Math.max(sr.top + 8, Math.min(sr.bottom - 8, my)) - br.top) : (Math.max(sr.left + 8, Math.min(sr.right - 8, mx)) - br.left);
    var tp = Math.max(14, Math.min(len - 14, want));
    if (!b.classList.contains("has-shape42") && !b.querySelector(".bub-shape42")) {
      if (b.getAttribute("data-tail") !== side) b.setAttribute("data-tail", side);
      b.style.setProperty("--tp", Math.round(tp) + "px");
      b.style.setProperty("--to", Math.round((side === "r" || side === "l" ? pad[0] : pad[1]) + 9) + "px");
    }
  }
  /* 14) スマホ：吹き出しが場所（.stage）に入りきらないときだけ、文字を少し小さくする */
  function fitBubble() {
    if (!mob()) return;
    var st = document.getElementById("stage"), b = document.getElementById("bubble"), tx = document.getElementById("bubble-text");
    if (!st || !b || !tx) return;
    var key = tx.textContent + "|" + innerWidth + "x" + innerHeight;
    if (b._fitKey === key) return; b._fitKey = key;
    tx.style.fontSize = ""; b.style.fontSize = "";
    var fs = parseFloat(getComputedStyle(b).fontSize) || 15, n = 0;
    /* 第41版hotfix：本文だけでなく吹き出し全体（「タップで次へ」を含む）が場所に収まるまで少し小さくする */
    while ((b.scrollHeight > st.clientHeight + 1 || b.scrollWidth > st.clientWidth + 1) && fs > 10.5 && n < 12) { fs -= 0.75; b.style.fontSize = fs + "px"; n++; }
  }
  function aimAll() {
    fitBubble();
    [].forEach.call(document.querySelectorAll("#bubble, .oj-bub, .fx-say, .lane-say, .peek-say"), aim);
  }
  window.__fx40.aimAll = aimAll;
  document.addEventListener("oji:say", function () { [30, 120, 260, 420, 650].forEach(function (ms) { setTimeout(aimAll, ms); }); });
  setInterval(aimAll, 1000);
  window.addEventListener("scroll", function () { requestAnimationFrame(aimAll); }, { passive: true });
  window.addEventListener("load", function () { setTimeout(aimAll, 300); setTimeout(tuck, 1800); setTimeout(tuck, 2600); });

  /* 第40版 21)：日時2行の「日」を縦にそろえる。2行のかたまりは今の位置のまま、中は左揃え、2行目の先頭に「11月」と同じ幅の見えない空き */
  function alignDates() {
    [].slice.call(document.querySelectorAll(".dl2")).forEach(function (d2) {
      var d1 = d2.previousElementSibling; if (!d1 || !d1.classList.contains("dl1")) return;
      var mo = (d1.textContent.match(/^\s*(\d+月)/) || [])[1]; if (!mo || /^\s*\d+月/.test(d2.textContent)) return;
      if (!d2.querySelector(".dpad")) { var pd = document.createElement("span"); pd.className = "dpad"; pd.setAttribute("aria-hidden", "true"); pd.textContent = mo; d2.insertBefore(pd, d2.firstChild); }
      if (!d1.parentNode.classList.contains("dpair")) { var w = document.createElement("span"); w.className = "dpair"; d1.parentNode.insertBefore(w, d1); w.appendChild(d1); w.appendChild(d2); }
    });
  }
  /* 見えない空きの幅を実測で合わせる（数字の幅の違い・字間のちがいがあっても「日」が1px以内にそろう） */
  function dayX(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (n.parentNode.classList && n.parentNode.classList.contains("dpad")) continue; var i = n.data.indexOf("日"); if (i >= 0) { var r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect().left; } }
    return null;
  }
  function fitPads() {
    alignDates();
    [].slice.call(document.querySelectorAll(".dpair")).forEach(function (pr) {
      var d1 = pr.querySelector(".dl1"), d2 = pr.querySelector(".dl2"), pd = pr.querySelector(".dpad");
      if (!d1 || !d2 || !pd || pr.getBoundingClientRect().width < 2) return;
      for (var k = 0; k < 3; k++) {
        var a = dayX(d1), b = dayX(d2); if (a == null || b == null) return;
        var diff = a - b; if (Math.abs(diff) <= 0.5) break;
        var cw = pd.getBoundingClientRect().width; pd.style.width = Math.max(0, cw + diff) + "px";
      }
    });
  }
  window.__fx40.alignDates = fitPads;
  [400, 1500, 3500].forEach(function (ms) { setTimeout(fitPads, ms); });
  window.addEventListener("resize", function () { setTimeout(fitPads, 60); });
  window.addEventListener("oji:popopen", function () { [300, 1200].forEach(function (ms) { setTimeout(fitPads, ms); }); });
  setInterval(fitPads, 2000);
  [0, 300, 1200, 3000].forEach(function (ms) { setTimeout(alignDates, ms); });
  document.addEventListener("DOMContentLoaded", alignDates);
})();
