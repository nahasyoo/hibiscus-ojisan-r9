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
  /* bump は重ね判定がホームの裏のカードまで拾って吹き出しを画面外へ送っていたので停止。日時ページの隙間はCSSで確保 */
  // setInterval(bump, 250);
  document.addEventListener("oji:say", function () { [20, 80, 200, 400, 700].forEach(function (ms) { setTimeout(bump, ms); }); });
  window.addEventListener("oji:popopen", function () { [60, 300, 800, 1400].forEach(function (ms) { setTimeout(bump, ms); }); });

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

})();
