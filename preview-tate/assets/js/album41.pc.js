/* 第41版 9:37/9:40 やすさん「毎月咲く花のページのアルバムが見えづらい」「クリックしたら開く形が良い」
   ・下に浮いていた半透明のアルバム帯（#garden .fx-album）は見せず、花の数のすぐ下に「アルバムの窓」（白地・不透明・細い罫線）
   ・窓のどこを押しても、ポップアップと同じ花の形で大きく開く。写真を1枚ずつ大きく（左右スワイプ・前へ／次へ）。×・Esc で閉じる
   ・中身は fx37 が作るアルバム（月替わり）をそのまま使う。将来は咲いた花の数だけ小さな写真が窓に並ぶ（data-n） */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function el(t, c, p, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (p) p.appendChild(e); return e; }
  function flower(cx, cy, R, rot) {
    var pts = [], N = 60, k = rot * Math.PI / 180;
    for (var j = 0; j < N; j++) { var t = j / N * Math.PI * 2, rr = R * (0.78 + 0.22 * Math.abs(Math.cos(2.5 * t))); pts.push((cx + rr * Math.cos(t + k)).toFixed(1) + "px " + (cy + rr * Math.sin(t + k)).toFixed(1) + "px"); }
    return "polygon(" + pts.join(",") + ")";
  }
  function src() { var g = document.getElementById("garden"); return g && g.querySelector(".fx-album"); }
  function items() {
    var a = src(); if (!a) return [];
    return [].slice.call(a.querySelectorAll(".fx-al")).map(function (li) {
      var v = li.querySelector("video"), im = li.querySelector("img"), cap = li.querySelector("figcaption");
      return { t: v ? "video" : (li.classList.contains("fx-al-oji") ? "oji" : (li.classList.contains("fx-al-emo") ? "emo" : "photo")), src: v ? v.getAttribute("data-src") : (im && im.getAttribute("src")), alt: im ? im.alt : "", cap: cap ? cap.textContent : "" };
    });
  }
  /* ---------- 10:28 やすさん：絵日記は月ごとに「足していく」 ----------
     公開を始めた 2026年12月 から、日本時間の今月までを順に並べる（毎月1日0時に、album40.js に用意したその月のページが本の後ろに自動で足される）。
     月の境には「○月」の中扉。年をまたいでも 2026-12 → 2027-01 → … → 2027-11 と積み上がる。テスト用に window.__ALB_NOW（ミリ秒）で日付をずらせる */
  var START = { y: 2026, m: 12 }, END = { y: 2027, m: 11 };
  function jstNow() { var d = new Date((window.__ALB_NOW || Date.now()) + 9 * 3600000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function months() {
    var n = jstNow(), out = [], y = START.y, m = START.m;
    if (n.y * 12 + n.m > END.y * 12 + END.m) n = END;
    if (n.y * 12 + n.m < START.y * 12 + START.m) n = START;
    while (y * 12 + m <= n.y * 12 + n.m) { out.push({ y: y, m: m }); m++; if (m > 12) { m = 1; y++; } }
    return out;
  }
  function monthItems(m) {
    var d = (window.__ALBUM40 || {})[String(m)], fx = window.__fx37 || {}, IMG = fx.img || {}, EMO = fx.emo || {};
    if (!d || !d.garden) return { word: "", items: [] };
    return { word: d.garden.word || "", items: d.garden.items.map(function (it) {
      if (it.t === "oji") return { t: "oji", src: IMG[it.img] || it.src, alt: "おじさん", cap: it.cap || "" };
      if (it.t === "emo") { var e = EMO[it.k] || []; return { t: "emo", src: e[0] || it.src, alt: e[1] || "", cap: it.cap || "" }; }
      return { t: it.t, src: it.src, alt: it.alt || "", cap: it.cap || "" };
    }).filter(function (x) { return x.src; }) };
  }
  function displayMonth() { var a = months(); return a.length ? a[a.length - 1].m : START.m; }
  function seqKey() { var a = months(); return a.length + ":" + a[a.length - 1].y + "-" + a[a.length - 1].m; }

  /* ---------- 窓 ---------- */
  var win = null, curKey = "";


  function layoutDiaryCover() {
    if (!win) return;
    /* 第43版t17：光の筋は left ではなく transform で動かす（毎コマの再配置＝レイアウトのずれをなくす）。動く長さは窓の幅＋90px（元の left:-60px→100%+30px と同じ） */
    var ww = win.offsetWidth; if (ww > 0 && win._sw !== ww) { win._sw = ww; win.style.setProperty("--dl-sweep", (ww + 90) + "px"); }
    var book = win.querySelector(".dl-book");
    var cov = book && book.querySelector(".dl-cov");
    var pg = book && book.querySelector(".dl-pg");
    var art = cov && cov.querySelector(".dl-cov-art");
    if (!book || !cov || !pg || !art) return;
    var im = art.querySelector("img");
    var date = pg.querySelector(".dl-date");
    var title = cov.querySelector("i");
    var hb = cov.querySelector(".dl-cov-hb");
    var bw = book.clientWidth, bh = book.clientHeight;
    var small = bh <= 84 || bw <= 70;
    var tight = bh <= 64 || bw <= 54;
    function clr(el, names) {
      if (!el) return;
      names.forEach(function (n) { el.style.removeProperty(n); });
    }
    /* 390幅以上・PCは、文字の位置を第42m版（253eae4）のままにする。絵だけを動かす */
    if (tight) {
      cov.style.setProperty("padding", "3px 2px 4px 8px", "important");
    } else if (small) {
      cov.style.setProperty("padding", "4px 2px 5px 8px", "important");
    } else {
      cov.style.removeProperty("padding");
    }
    if (date) {
      if (tight || small) {
        date.style.setProperty("font-size", tight ? "8px" : "9px", "important");
        date.style.top = "2px";
        date.style.left = "3px";
        date.style.lineHeight = "1.05";
        date.style.zIndex = "3";
        date.style.setProperty("-webkit-text-stroke-width", "2px", "important");
        date.style.whiteSpace = "nowrap";
      } else {
        clr(date, ["font-size", "top", "left", "line-height", "z-index", "-webkit-text-stroke-width", "clip-path", "max-width", "overflow", "white-space"]);
      }
      date.style.removeProperty("clip-path");
    }
    if (title) {
      if (tight || small) {
        title.style.setProperty("font-size", tight ? "8px" : "9px", "important");
        title.style.setProperty("margin", "0 0 0 2px", "important");
        title.style.lineHeight = "1.05";
        title.style.setProperty("-webkit-text-stroke-width", "2px", "important");
        title.style.position = "relative";
        title.style.zIndex = "3";
        title.style.whiteSpace = "nowrap";
      } else {
        clr(title, ["font-size", "margin", "line-height", "white-space", "-webkit-text-stroke-width", "clip-path", "max-width"]);
        title.style.position = "relative";
        title.style.zIndex = "2";
      }
      title.style.removeProperty("clip-path");
    }
    if (hb) {
      hb.style.setProperty("position", "absolute", "important");
      hb.style.setProperty("z-index", "0", "important");
      hb.style.setProperty("left", "50%", "important");
      hb.style.setProperty("top", "50%", "important");
      hb.style.setProperty("transform", "translate(-50%,-50%)", "important");
      hb.style.setProperty("margin", "0", "important");
      hb.style.setProperty("pointer-events", "none", "important");
      hb.style.setProperty("width", "8px", "important");
      hb.style.setProperty("height", "8px", "important");
    }
    if (im) { im.style.objectPosition = tight ? "62% 2%" : "50% 6%"; }
    void book.offsetHeight;
    /* すき間は2px以上、上下とも下限に近づけて絵をできるだけ大きくする（390幅で画像高さ45px以上） */
    var needTop = (tight || small) ? 1.6 : 2.5;
    var needBottom = (tight || small) ? 3.2 : 3.6;
    var dateBottom = date ? (pg.offsetTop + date.offsetTop + date.offsetHeight) : 16;
    var titleTop = title ? (cov.offsetTop + title.offsetTop) : (bh - 20);
    var covTop = cov.offsetTop;
    var covH = cov.clientHeight;
    var topPx = dateBottom - covTop + needTop;
    var bottomPx = (covTop + covH) - titleTop + needBottom;
    art.style.top = (Math.round(Math.max(0, topPx) * 10) / 10) + "px";
    art.style.bottom = (Math.round(Math.max(0, bottomPx) * 10) / 10) + "px";
    if (bw <= 70) { art.style.left = "3px"; art.style.right = "2px"; }
    else { art.style.left = "7px"; art.style.right = "6px"; }
    /* 小さい幅：clip-pathは使わない。.dl-pg の overflow:hidden でも縁取りが欠けないよう、
       「12月」は頁の左端より内側に置き、右は表紙から白い頁へ出さない。 */
    if ((tight || small) && (date || title)) {
      var cr = cov.getBoundingClientRect();
      var pr = pg.getBoundingClientRect();
      var minFont = tight ? 7 : 8;
      function fitDate(el) {
        if (!el) return;
        var fs = parseFloat(el.style.fontSize) || (tight ? 8 : 9);
        var padL = 2.0; /* 縁取りが頁の左で切れないように */
        var padR = 1.2; /* 実インクが表紙右端（白い頁側）へ出ないように */
        for (var step = 0; step < 6; step++) {
          var er = el.getBoundingClientRect();
          var cur = parseFloat(el.style.left || "0") || 0;
          var needRight = (pr.left + padL) - er.left;
          var needLeft = (er.right + padR) - cr.right;
          if (needRight <= 0.05 && needLeft <= 0.05) return;
          if (needRight > 0.05 && needLeft > 0.05) {
            if (fs <= minFont) {
              /* 欠けを優先し、出せるだけ右へ */
              el.style.left = (Math.round((cur + needRight) * 10) / 10) + "px";
              return;
            }
            fs = Math.max(minFont, fs - 1);
            el.style.setProperty("font-size", fs + "px", "important");
            void el.offsetHeight;
            continue;
          }
          if (needRight > 0.05) {
            el.style.left = (Math.round((cur + needRight) * 10) / 10) + "px";
            void el.offsetHeight;
            continue;
          }
          if (needLeft > 0.05) {
            var minStyle = cur + ((pr.left + padL) - er.left);
            var nxt = cur - needLeft;
            if (nxt < minStyle - 0.05) {
              /* 左を欠かさず右にも収まらないので、文字を小さくする */
              if (fs <= minFont) {
                el.style.left = (Math.round(Math.max(minStyle, nxt) * 10) / 10) + "px";
                return;
              }
              fs = Math.max(minFont, fs - 1);
              el.style.setProperty("font-size", fs + "px", "important");
              void el.offsetHeight;
              continue;
            }
            el.style.left = (Math.round(nxt * 10) / 10) + "px";
            void el.offsetHeight;
            continue;
          }
        }
      }
      function fitTitle(el) {
        if (!el) return;
        var fs = parseFloat(el.style.fontSize) || (tight ? 8 : 9);
        var strokePad = 2.0;
        for (var step = 0; step < 5; step++) {
          var er = el.getBoundingClientRect();
          var overflow = er.right + strokePad - cr.right;
          if (overflow <= 0.05) return;
          var m = parseFloat(el.style.marginLeft || "2") || 0;
          el.style.setProperty("margin-left", (Math.round((m - overflow) * 10) / 10) + "px", "important");
          void el.offsetHeight;
          er = el.getBoundingClientRect();
          overflow = er.right + strokePad - cr.right;
          if (overflow <= 0.05) return;
          if (er.left < cr.left - 2) {
            el.style.setProperty("margin-left", "0px", "important");
            void el.offsetHeight;
          }
          if (fs <= minFont) return;
          fs = Math.max(minFont, fs - 1);
          el.style.setProperty("font-size", fs + "px", "important");
          void el.offsetHeight;
        }
      }
      fitDate(date);
      fitTitle(title);
    }
  }

  function build() {
    var a = src(), g = document.getElementById("garden"); if (!a || !g) return;
    var m = a.getAttribute("data-month") || "", word = (a.querySelector(".fx-album-word") || {}).textContent || "";
    var its = items(), key = m + "|" + its.length + "|" + word;
    if (win && win.isConnected && key === curKey) { layoutDiaryCover(); return; }
    curKey = key;
    if (!win) { win = el("button", "alb-link42"); win.type = "button"; win.addEventListener("click", function (e) { open(0, win); }); }
    /* 第42l版：のぞき窓は写真ではなく、絵日記の手描きの挿絵（12月の頁のおじさん）を使う */
    var big = its.filter(function (x) { return x.t === "oji"; })[0] || its.filter(function (x) { return x.t === "emo"; })[0];
    if (!big) {
      var miPeek = monthItems(displayMonth());
      big = (miPeek.items || []).filter(function (x) { return x.t === "oji"; })[0]
        || (miPeek.items || []).filter(function (x) { return x.t === "emo"; })[0]
        || { t: "oji", src: "assets/img/quiz/oji_q09_perfect.webp" };
    }
    var pc = !!(window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches);
    win.innerHTML = "";
    /* 第42版：絵日記へのリンク。日記帳の表紙（金の縁・ステッチ・ハイビスカス）が少し開き、中の絵がのぞく。言葉は「こちらをタップ」 */
    var bk = el("span", "dl-book", win); bk.setAttribute("aria-hidden", "true");
    var pg = el("span", "dl-pg", bk);
    var cov = el("span", "dl-cov", bk);
    cov.innerHTML = '<span class="dl-cray" aria-hidden="true">✎</span><img class="dl-cov-hb" src="assets/img/emoji/emo_hibiscus.webp" alt="" width="28" height="28"><i>絵日記</i>';
    /* 第42m版：イラストは茶色い表紙の内側（「12月」と「絵日記」のあいだ）に収め、白い頁は罫線だけの本来の見た目に戻す */
    /* 第42n版：どの幅でも絵を「12月」と「絵日記」のあいだに収め、表紙のハイビスカスは絵の下に完全に隠す。小さい幅では文字を少し小さくする */
    /* 第42o版：縁取りを含む文字と、枠・影を含む絵の外形のあいだを2px以上あける。390幅以上は文字位置を253eae4に戻し、絵を縮める。小さい幅では縁取りが白い頁に出ないようにする */
    if (big) {
      var art = el("span", "dl-cov-art", cov);
      art.setAttribute("aria-hidden", "true");
      art.style.cssText = "position:absolute;left:6px;right:5px;top:24px;bottom:22px;overflow:hidden;border-radius:4px;border:1.5px solid #8a3208;box-shadow:inset 0 0 0 1px rgba(255,243,196,.7);background:#fffaf0;pointer-events:none;z-index:1;box-sizing:border-box;";
      var im = el("img", "", art);
      im.src = big.src;
      im.alt = "";
      im.decoding = "async";
      im.style.cssText = "width:100%;height:100%;object-fit:cover;object-position:50% 0%;display:block;";
      var covTitle = cov.querySelector("i");
      if (covTitle) { covTitle.style.position = "relative"; covTitle.style.zIndex = "2"; }
    }
    if (m) { var dt = el("span", "dl-date", pg); dt.textContent = m + "月"; }
    el("span", "dl-ruled", pg);
    var tx = el("span", "dl-tx", win);
    tx.innerHTML = '<span class="dl-l1">おじさんの絵日記を</span><span class="dl-l2">見たい方は、</span><span class="dl-l3">こちらを<b>' + (pc ? "クリック" : "タップ") + '</b> ▶</span>';
    ["a", "b", "c", "d", "e"].forEach(function (k) { var sp = el("span", "dl-sp dl-sp-" + k, win); sp.setAttribute("aria-hidden", "true"); sp.textContent = "✦"; });
    var hb = el("span", "dl-hb", win); hb.setAttribute("aria-hidden", "true"); hb.innerHTML = '<img src="assets/img/emoji/emo_hibiscus.webp" alt="" width="34" height="34">';
    el("span", "dl-shine", win).setAttribute("aria-hidden", "true");
    win.setAttribute("aria-label", "おじさんの絵日記を見たい方は、こちらを" + (pc ? "クリック" : "タップ") + "（" + displayMonth() + "月の絵日記をひらきます）");
    /* 置き場所：第3章の題のすぐ下（旧：おじさんと吹き出しがいた所）。花の数はその下 */
    var days = document.getElementById("garden-days"), row = days && days.closest(".g-row41");
    if (row && win.parentNode !== row) row.insertBefore(win, row.firstChild);
    else if (!row && days && days.parentNode && days.previousSibling !== win) days.parentNode.insertBefore(win, days);
    document.documentElement.classList.add("alb41");
    layoutDiaryCover();
    if (!warmed) setTimeout(prewarm, 1200);
  }
  setInterval(build, 1500);
  window.addEventListener("oji:popopen", function () { setTimeout(build, 60); });
  window.addEventListener("resize", function () { layoutDiaryCover(); });
  document.addEventListener("DOMContentLoaded", build); build();

  /* ---------- 大きく見る：表紙つきの本が出てきて開き、1ページに1枚。紙をめくる（CSS 3D・外部ライブラリなし） ----------
     ページの中身は album40.js の、その月の garden.items（1行足すとページが1枚ふえる）。最後のページはおじさんのひとこと */
  var LAST_OJI = "assets/img/quiz/oji_q10_cheer.webp";
  var LAST_SAY = "また、絵日記も更新するさー！ 来月もたのしみにしててね〜";
  var COVER_OJI = "assets/img/quiz/oji_q09_perfect.webp"; /* 表紙：歯のきれいなおじさん（クイズ用の新しい絵） */
  var WD = ["日", "月", "火", "水", "木", "金", "土"];
  var view = null, pages = [], at = 0, opener = null, anim = null, openT = 0, peeking = false, peekGen = 0;
  /* LINE内ブラウザ・低性能端末では、重い影と3Dのたわみをやめて transform だけで指に追従する */
  var liteFlip = (function () {
    try {
      var ua = navigator.userAgent || "";
      if (/Line\//i.test(ua)) return true;
      if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) return true;
      if (navigator.deviceMemory && navigator.deviceMemory <= 2) return true;
      var c = navigator.connection || navigator.mozConnection;
      if (c && (c.saveData || /2g|slow-2g/i.test(c.effectiveType || ""))) return true;
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    } catch (e) {}
    return false;
  })();
  if (liteFlip) document.documentElement.classList.add("alb-lite");
  var peekAnim = null;
  function cancelPeek() {
    peeking = false; peekGen++; clearTimeout(openT); openT = 0;
    if (peekAnim) { try { peekAnim.cancel(); } catch (e) {} peekAnim = null; }
    if (view && at === 0) { var lf = leafAt(0); if (lf) setA(lf, 0); }
  }
  function make() {
    view = el("div", "alb-view", document.body); view.hidden = true;
    view.setAttribute("role", "dialog"); view.setAttribute("aria-modal", "true"); view.setAttribute("aria-label", "ハイビスカスおじさんの絵日記");
    var top = el("div", "av-top", view); el("p", "av-title", top); el("p", "av-count", top);
    var x = el("button", "av-close", view); x.type = "button"; x.setAttribute("aria-label", "閉じる"); x.innerHTML = '<span aria-hidden="true">×</span>';
    x.addEventListener("click", close);
    var stage = el("div", "av-stage", view);
    el("div", "av-book", stage);
    /* 10:04 やすさん「みんなめくれないと思うから、小さく矢印とフリックの文言も」：本の下に小さく。矢印を押してもめくれる */
    var hint = el("div", "av-hint", view);
    var hl = el("button", "av-h-l", hint, "◀"); hl.type = "button"; hl.setAttribute("aria-label", "前のページ"); hl.addEventListener("click", function () { go(at - 1); });
    el("span", "av-h-t", hint, (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) ? "クリックでめくる" : "フリックでめくる");
    var hr = el("button", "av-h-r", hint, "▶"); hr.type = "button"; hr.setAttribute("aria-label", "次のページ"); hr.addEventListener("click", function () { go(at + 1); });
    var nav = el("div", "av-nav", view);
    var pv = el("button", "av-prev", nav, "◀ 前へ"); pv.type = "button"; pv.addEventListener("click", function () { go(at - 1); });
    var dots = el("div", "av-dots", nav); dots.setAttribute("aria-hidden", "true");
    var nx = el("button", "av-next", nav, "次へ ▶"); nx.type = "button"; nx.addEventListener("click", function () { go(at + 1); });
    /* スマホ：左右にフリックでめくる（縦のスクロールはじゃましない：touch-action: pan-y）。PC：ページを押すと次へ */
    /* 指についてくるめくり：横に動かすと紙がその分だけ曲がりながら起きあがり、離すと半分より先ならめくれ、手前なら戻る */
    var sx = null, sy = 0, st = 0, drag = null, dragRaf = 0, dragA = 0;
    function onDown(x, y) { cancelPeek(); if (busy) return false; sx = x; sy = y; st = Date.now(); drag = null; return true; }
    function onMove(x, y, ev) {
      if (sx == null || busy) return;
      var dx = x - sx, dy = y - sy;
      if (!drag) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        var fw = dx < 0; if (fw ? at >= pages.length - 1 : at <= 0) { sx = null; return; }
        drag = { fw: fw, leaf: leafAt(fw ? at : at - 1), a: fw ? 0 : -180 };
        drag.leaf.style.zIndex = "999"; drag.leaf.classList.add("is-turning");
        if (ev && ev.pointerId != null) { try { stage.setPointerCapture(ev.pointerId); } catch (x) {} }
        if (ev && ev.cancelable) ev.preventDefault();
      }
      if (drag && ev && ev.cancelable) ev.preventDefault();
      var w = view.querySelector(".av-book").getBoundingClientRect().width || 300, k = Math.max(0, Math.min(1, Math.abs(dx) / (w * 0.95)));
      drag.a = drag.fw ? -180 * k : -180 + 180 * k; dragA = drag.a;
      if (!dragRaf) dragRaf = requestAnimationFrame(function () { dragRaf = 0; if (drag) setA(drag.leaf, dragA); });
    }
    stage.addEventListener("pointerdown", function (e) { onDown(e.clientX, e.clientY); });
    stage.addEventListener("pointermove", function (e) { onMove(e.clientX, e.clientY, e); });
    /* LINE などは pointer が遅れることがあるので touch でも同じ処理（move はドラッグ中だけ preventDefault） */
    stage.addEventListener("touchstart", function (e) { if (!e.touches || !e.touches[0]) return; onDown(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    stage.addEventListener("touchmove", function (e) { if (!e.touches || !e.touches[0]) return; onMove(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
    function endDrag(e, cancel) {
      if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
      if (sx == null) return; var dx = e ? e.clientX - sx : 0, dy = e ? e.clientY - sy : 0; sx = null;
      if (drag) {
        var d = drag, prog = d.fw ? -d.a / 180 : (180 + d.a) / 180; drag = null;
        var done = !cancel && (prog > 0.33 || (Date.now() - st < 300 && prog > 0.08));
        flip(d.leaf, d.a, done ? (d.fw ? -180 : 0) : (d.fw ? 0 : -180), (liteFlip ? 180 : 420) * (done ? 1 - prog : prog) + (liteFlip ? 80 : 160), function () { if (done) at += d.fw ? 1 : -1; render(); });
        return;
      }
      if (!cancel && e && e.pointerType === "mouse" && Math.abs(dx) < 6 && Math.abs(dy) < 6 && Date.now() - st < 500) { var r = stage.getBoundingClientRect(); go(at + (e.clientX < r.left + r.width * 0.3 ? -1 : 1)); }
    }
    stage.addEventListener("pointerup", function (e) { endDrag(e, false); });
    stage.addEventListener("pointercancel", function (e) { endDrag(e, true); });
    stage.addEventListener("touchend", function (e) { var t = (e.changedTouches && e.changedTouches[0]) || {}; endDrag({ clientX: t.clientX, clientY: t.clientY, pointerType: "touch" }, false); }, { passive: true });
    stage.addEventListener("touchcancel", function (e) { endDrag(null, true); }, { passive: true });
    window.addEventListener("keydown", function (e) {
      if (!view || view.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); e.stopImmediatePropagation(); go(at + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); e.stopImmediatePropagation(); go(at - 1); }
    }, true);
  }
  function media(it, box) {
    if (it.t === "video") { var v = el("video", "ap-media", box); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.setAttribute("aria-hidden", "true"); v.preload = "none"; v.setAttribute("data-src", it.src); return v; }
    var im = el("img", "ap-media" + (it.t === "photo" ? "" : " is-art"), box); im.src = it.src; im.alt = it.alt || it.cap || ""; im.decoding = "async"; return im;
  }
  function buildBook(m, word) {
    var book = view.querySelector(".av-book"); book.innerHTML = "";
    var its = items(); pages = []; var meta = [];
    /* 表紙 */
    meta.push({ k: "cover" });
    pages.push(function (pg) { pg.classList.add("is-cover"); pg.innerHTML = '<span class="ac-label"><span class="ac-t">ハイビスカス<wbr>おじさんの<br><b>絵日記</b></span><span class="ac-m">' + (function () { var a = months(), l = a[a.length - 1]; return a.length > 1 ? "2026年12月〜" + l.y + "年" + l.m + "月" : "2026年12月"; })() + '</span></span><img class="ac-oji" src="' + COVER_OJI + '" alt="ハイビスカスを持って笑うおじさん" decoding="async">' + (word ? '<span class="ac-w"></span>' : ""); if (word) pg.querySelector(".ac-w").textContent = "「" + word + "」"; });
    var seq = months(), total = 0, no = 0, now0 = jstNow();
    function itemVisible(ym, it, i) {
      var day = (it.day || Math.min(28, 1 + i * 4 + (i ? 2 : 0)));
      /* 第41版どおり：日付に関係なく全頁を常に出す（「今日より先の日付の頁は出さない」は外した） */
      return true;
    }
    seq.forEach(function (ym) { monthItems(ym.m).items.forEach(function (it, i) { if (itemVisible(ym, it, i)) total++; }); });
    seq.forEach(function (ym) {
      var mi = monthItems(ym.m);
      /* 月の境：「○月」の中扉 */
      meta.push({ k: "month", y: ym.y, m: ym.m, n: seq.indexOf(ym) + 1, w: mi.word });
      pages.push(function (pg) { pg.classList.add("is-month"); pg.setAttribute("data-ym", ym.y + "-" + ym.m); pg.innerHTML = '<span class="am-y">' + ym.y + '年</span><span class="am-m"><b>' + ym.m + '</b>月</span><span class="am-w"></span><img class="am-f" src="assets/img/emoji/emo_hibiscus.webp" alt="" width="64" height="64">'; pg.querySelector(".am-w").textContent = mi.word ? "「" + mi.word + "」" : ""; });
      var now = jstNow();
      mi.items.forEach(function (it, i) {
      var day = (it.day || Math.min(28, 1 + i * 4 + (i ? 2 : 0)));
      /* 第41版どおり全頁を出す */
      no++; var myNo = no;
      meta.push({ k: "diary", y: ym.y, m: ym.m, n: seq.indexOf(ym) + 1, w: mi.word, day: day });
      pages.push(function (pg) {
      var yy = ym.y, mm = ym.m;
      pg.classList.add("is-diary");
      var day = (it.day || Math.min(28, 1 + i * 4 + (i ? 2 : 0)));
      var wd = WD[new Date(yy, mm - 1, day).getDay()];
      var hd = el("p", "ap-date", pg); hd.innerHTML = '<b>' + mm + '月' + day + '日</b>（' + wd + '）' + (it.wx ? '<span class="ap-wx">てんき：' + it.wx + '</span>' : '');
      var f = el("figure", "ap-fig", pg); media(it, f);
      el("p", "ap-text", pg, it.cap || "きょうも、いい日だったさー");
      el("span", "ap-no", pg, myNo + " / " + total); }); });
    });
    /* 最後のページ：おじさんのひとこと（しっぽはおじさんへ） */
    (function () { var l = seq[seq.length - 1] || START; meta.push({ k: "last", y: l.y, m: l.m, n: seq.length, w: (monthItems(l.m) || {}).word || "" }); })();
    pages.push(function (pg) { pg.classList.add("is-last"); var b = el("p", "al-bub", pg, LAST_SAY); b.setAttribute("data-tail", "b"); var o = el("img", "al-oji", pg); o.src = LAST_OJI; o.alt = "手をあげるおじさん"; });
    pages.forEach(function (fill, i) {
      var leaf = el("div", "av-leaf", book); leaf.style.zIndex = String(pages.length - i); leaf.setAttribute("data-i", i);
      var front = el("div", "av-page", leaf); fill(front);
      var back = el("div", "av-back", leaf);
      /* 第43版f7（主任①）：見開きの左の頁（この紙の裏）にも中身。右の頁（次の紙）の月の花・「12輪のうち◯輪」・日付・その月のひとこと */
      backFill(back, meta[i + 1]);
    });
    el("i", "av-spine", book);
  }
  function backFill(bk, mt) {
    if (!mt || mt.k === "cover") return;
    bk.classList.add("av-back-on");
    var d = mt.k === "diary" ? (mt.m + "月" + mt.day + "日（" + WD[new Date(mt.y, mt.m - 1, mt.day).getDay()] + "）") : (mt.y + "年" + mt.m + "月");
    var f = el("img", "ab-f", bk); f.src = "assets/img/emoji/emo_hibiscus.webp"; f.alt = ""; f.width = 120; f.height = 120; f.decoding = "async";
    var c = el("p", "ab-n", bk); c.innerHTML = "12輪のうち<b>" + mt.n + "</b>輪、<br>咲いたよ";
    el("p", "ab-d", bk, d);
    if (mt.w) el("p", "ab-w", bk, "「" + mt.w + "」");
  }
  /* 第43版f7（主任①・⑧）：本の大きさを画面に合わせる。中身は 360×480 の大きさで組み、zoom で拡大（字・絵・罫線が同じ割合で大きくなる）。
     開いた見開きは綴じ目を画面の中央に置く（表紙のときは本だけを中央に） */
  function fitBook() {
    if (!view || view.hidden) return;
    var book = view.querySelector(".av-book"), stage = view.querySelector(".av-stage"); if (!book || !stage) return;
    var top = view.querySelector(".av-top"), nav = view.querySelector(".av-nav"), hint = view.querySelector(".av-hint");
    var H = innerHeight, W = innerWidth;
    var hb = 10; /* av-z のときは「クリックでめくる」を前へ・次への段に置く */
    var used = (top ? top.getBoundingClientRect().bottom : 56) + (nav ? H - nav.getBoundingClientRect().top : 64) + hb + 12;
    var ah = Math.max(200, H - used), aw = W * 0.92 / 2;
    var z = Math.min(ah / 456, aw / 360, 2.4);
    view.classList.toggle("av-z", z >= 1);
    view.style.setProperty("--avz", Math.max(1, z).toFixed(4)); view.style.setProperty("--avhb", hb + "px");
  }
  window.addEventListener("resize", function () { setTimeout(fitBook, 60); });
  var busy = false;
  function leafAt(i) { return view.querySelectorAll(".av-leaf")[i]; }
  /* 紙の角度 a（0＝右に伏せている／-180＝めくり終わり）。途中は紙が少したわみ（skew）、光と影が動く */
  function setA(lf, a) {
    lf.style.setProperty("--a", Number(a).toFixed(1)); /* 単位は付けない（CSS 側で * 1deg） */
    if (liteFlip) {
      lf.style.setProperty("--g", "0"); lf.style.setProperty("--b", "0"); lf.style.setProperty("--s", "1");
      lf.style.setProperty("--rx", "0"); lf.style.setProperty("--rz", "0");
      return;
    }
    var p = Math.sin(Math.min(1, Math.max(0, -a / 180)) * Math.PI);
    lf.style.setProperty("--g", p.toFixed(3));
    lf.style.setProperty("--b", (-p * 6).toFixed(2)); lf.style.setProperty("--s", (1 - p * 0.04).toFixed(3));
    /* 角から持ち上がる：めくり始めは右下の角が先に起き、途中で丸くたわむ */
    var q = Math.min(1, Math.max(0, -a / 180)), lift = Math.sin(Math.min(1, q * 1.6) * Math.PI) * (1 - q);
    lf.style.setProperty("--rx", (lift * 14).toFixed(2)); lf.style.setProperty("--rz", (-lift * 5).toFixed(2));
    var bk = view.querySelector(".av-book"); if (bk) bk.style.setProperty("--cast", p.toFixed(3));
  }
  function flip(lf, from, to, ms, done) {
    busy = true; lf.style.zIndex = "999"; lf.classList.add("is-turning");
    if (reduce) ms = 1;
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      setA(lf, from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step); else { lf.classList.remove("is-turning"); busy = false; done && done(); }
    })(t0);
  }
  function render() {
    var leaves = view.querySelectorAll(".av-leaf");
    [].forEach.call(leaves, function (lf, i) {
      var turned = i < at; lf.classList.toggle("is-turned", turned); lf.classList.toggle("is-cur", i === at); lf.classList.toggle("is-prev", i === at - 1); setA(lf, turned ? -180 : 0);
      lf.style.zIndex = String(turned ? i + 1 : pages.length * 2 - i);
      lf.setAttribute("aria-hidden", i === at ? "false" : "true");
      [].forEach.call(lf.querySelectorAll("video"), function (v) {
        if (i === at) { if (!v.src) v.src = v.getAttribute("data-src"); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else { try { v.pause(); } catch (e) {} }
      });
    });
    var n = pages.length;
    view.classList.toggle("av-open", at > 0); fitBook();
    view.querySelector(".av-count").textContent = at === 0 ? "表紙" : (at === n - 1 ? "おわり" : at + " / " + (n - 2));
    var d = view.querySelector(".av-dots"); d.innerHTML = ""; if (n <= 12) { for (var i = 0; i < n; i++) el("i", i === at ? "on" : "", d); } else { var pr = el("span", "av-prog", d); pr.style.setProperty("--p", (at / (n - 1)).toFixed(3)); }
    view.querySelector(".av-prev").disabled = at === 0; view.querySelector(".av-next").disabled = at === n - 1;
    var last = view.querySelector(".av-leaf.is-cur .al-bub"); if (last) setTimeout(aimLast, 30);
    fitLandScroll();
  }
  function fitLandScroll() {
    /* 横向き：今の頁の 3D 変換を外し、頁の中を指とホイールで下端まで動かす。本の縦横比は CSS で保つ。 */
    var land = false;
    try { land = !!(window.matchMedia && false); } catch (eL) {}
    var leaves = view.querySelectorAll(".av-leaf");
    [].forEach.call(leaves, function (lf) {
      var page = lf.querySelector(":scope > .av-page");
      var cur = land && lf.classList.contains("is-cur") && !lf.classList.contains("is-turning");
      if (cur) {
        lf.style.setProperty("transform", "none", "important");
        if (page) {
          page.style.setProperty("overflow-y", "auto", "important");
          page.style.setProperty("overflow-x", "hidden", "important");
          page.style.setProperty("touch-action", "pan-y", "important");
        }
      } else {
        lf.style.removeProperty("transform");
        if (page) {
          page.style.removeProperty("overflow-y");
          page.style.removeProperty("overflow-x");
          page.style.removeProperty("touch-action");
        }
      }
    });
  }
  function aimLast() {
    var b = view.querySelector(".av-leaf.is-cur .al-bub"), o = view.querySelector(".av-leaf.is-cur .al-oji"); if (!b || !o) return;
    var br = b.getBoundingClientRect(), orr = o.getBoundingClientRect(); if (!br.width || !orr.width) return;
    var mx = orr.left + orr.width * 0.5; b.style.setProperty("--tp", Math.round(Math.max(18, Math.min(br.width - 18, mx - br.left))) + "px");
  }
  function go(i) {
    if (!view || busy || i < 0 || i >= pages.length || i === at) return; clearTimeout(openT);
    if (Math.abs(i - at) === 1 && !reduce) { var fw = i > at, lf = leafAt(fw ? at : at - 1); flip(lf, fw ? 0 : -180, fw ? -180 : 0, liteFlip ? 280 : 560, function () { at = i; render(); }); return; }
    at = i; render();
  }
  /* 第43版t17：絵日記の窓が開いているあいだ、窓の下のホーム・花のページで回り続ける動き（約96個）を一時停止する。
     窓の下は見えないのに、光の筋・金の縁・つぼみ・雪などが毎コマ描き直され、花の形に開く700msのコマが落ちて画面が乱れた（CPU 1/4 で 33ms超が4〜6コマ・最大66ms）。
     止めるのは「終わりなく繰り返すCSSの動き」だけ（消さない。閉じたら続きから動く）。窓の中の動きと、一度で終わる動きは止めない */
  var frozen = [];
  function freezeUnder() {
    if (frozen.length || !document.getAnimations) return;
    try {
      document.getAnimations().forEach(function (a) {
        if (a.playState !== "running" || !a.animationName) return;
        var t = a.effect && a.effect.target; if (!t || (view && view.contains(t))) return;
        var it = a.effect.getComputedTiming().iterations; if (it !== Infinity) return;
        a.pause(); frozen.push(a);
      });
    } catch (e) {}
  }
  function thawUnder() { var l = frozen; frozen = []; l.forEach(function (a) { try { if (a.playState === "paused") a.play(); } catch (e) {} }); }
  /* 第43版t17：初めて開くときに窓と頁の絵を作って読み込むと、花が開き始める最初のコマが遅れる。花のページが開いたあとの空き時間に、窓を作り絵を先に読み込んでおく（見た目は変えない） */
  var warmed = false;
  function prewarm() {
    if (warmed || !items().length) return; warmed = true;
    try { if (!view) make(); } catch (e) {}
    try { items().forEach(function (x) { if (x.t === "video" || !x.src) return; var im = new Image(); im.decoding = "async"; im.src = x.src; if (im.decode) im.decode().catch(function () {}); }); } catch (e) {}
    try { if (document.fonts && document.fonts.load) { document.fonts.load('16px "Yusei Magic"'); document.fonts.load('16px "Hachi Maru Pop"'); } } catch (e) {}
  }
  function open(i, from) {
    if (!items().length) return;
    if (!view) make();
    var a = src(), m = (a && a.getAttribute("data-month")) || "", word = ((a && a.querySelector(".fx-album-word")) || {}).textContent || "";
    view.querySelector(".av-title").textContent = "ハイビスカスおじさんの絵日記（" + m + "月）";
    buildBook(m, word.replace(/^「|」$/g, "")); bookKey = seqKey();
    opener = from || null; at = 0;
    view.hidden = false; document.documentElement.classList.add("alb-view-on"); render();
    var book = view.querySelector(".av-book");
    if (!reduce && book.animate) {
      var r = (from || document.body).getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var br = book.getBoundingClientRect(), bx = cx - (br.left + br.width / 2), by = cy - (br.top + br.height / 2);
      if (liteFlip) {
        /* LINE・低性能：clip-path の花アニメは重いので、短い transform だけ */
        book.animate([{ transform: "translate(" + bx + "px," + by + "px) scale(.4)" }, { transform: "none" }], { duration: 280, easing: "ease-out" });
      } else {
        var R1 = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 1.45, R0 = Math.max(24, Math.min(r.width, r.height) * 0.45);
        anim = view.animate([{ clipPath: flower(cx, cy, R0, -40), opacity: .7 }, { clipPath: flower(cx, cy, R1 * 0.42, 10), opacity: 1, offset: .45 }, { clipPath: flower(cx, cy, R1, 36), opacity: 1 }], { duration: 700, easing: "cubic-bezier(.25,.8,.3,1)" });
        book.animate([{ transform: "translate(" + bx + "px," + by + "px) scale(.25) rotate(-8deg)" }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,1.2,.4,1)" });
      }
      /* 初めて開いたときだけ：表紙の角が少しめくれて戻る合図。busy にしない。途中のタップで打ち切る */
      var seen = false; try { seen = localStorage.getItem("hp-diary-peek") === "1"; localStorage.setItem("hp-diary-peek", "1"); } catch (e) {}
      if (!seen) openT = setTimeout(function () {
        if (!view.hidden && at === 0 && !busy) {
          var lf = leafAt(0); if (!lf) return;
          var my = ++peekGen; peeking = true;
          function soft(from, to, ms, done) {
            if (!lf.animate) { var t0 = performance.now(); (function step(t) { if (!peeking || my !== peekGen) return; var k = Math.min(1, (t - t0) / ms); setA(lf, from + (to - from) * k); if (k < 1) requestAnimationFrame(step); else done && done(); })(t0); return; }
            if (peekAnim) { try { peekAnim.cancel(); } catch (e) {} }
            var an = peekAnim = lf.animate([{ transform: "rotateY(" + from + "deg)" }, { transform: "rotateY(" + to + "deg)" }], { duration: ms, easing: "linear", fill: "forwards" });
            an.onfinish = function () { if (!peeking || my !== peekGen) return; done && done(); };
          }
          soft(0, liteFlip ? -20 : -32, liteFlip ? 280 : 520, function () {
            if (!peeking || my !== peekGen) return;
            soft(liteFlip ? -20 : -32, 0, liteFlip ? 240 : 480, function () { if (peeking && my === peekGen) { peeking = false; if (peekAnim) { try { peekAnim.cancel(); } catch (e) {} peekAnim = null; } render(); } });
          });
        }
      }, liteFlip ? 160 : 400);
    }
    requestAnimationFrame(function () { requestAnimationFrame(freezeUnder); });
    setTimeout(function () { try { view.querySelector(".av-close").focus({ preventScroll: true }); } catch (e) {} }, 40);
  }
  /* 開いたまま月をまたいだら、その月のページを本の後ろに足す（今のページはそのまま） */
  var bookKey = "";
  setInterval(function () {
    if (!view || view.hidden || busy) return; var k = seqKey(); if (k === bookKey) return; bookKey = k;
    var a = src(), m = (a && a.getAttribute("data-month")) || "", word = ((a && a.querySelector(".fx-album-word")) || {}).textContent || "";
    var keep = at; buildBook(m, word.replace(/^「|」$/g, "")); at = Math.min(keep, pages.length - 1); render();
  }, 3000);
  function close() {
    if (!view || view.hidden) return;
    cancelPeek();
    if (anim) { try { anim.cancel(); } catch (e) {} anim = null; }
    [].slice.call(view.querySelectorAll("video")).forEach(function (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} });
    view.hidden = true; document.documentElement.classList.remove("alb-view-on");
    thawUnder();
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }
  /* ポップアップを閉じたら、開いていたアルバムも閉じる */
  var mo = new MutationObserver(function () { if (!document.body.classList.contains("pop-open")) close(); });
  mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  window.__album41 = { months: months, open: open, close: close, go: go, at: function () { return at; }, n: function () { return pages.length; }, isOpen: function () { return !!view && !view.hidden; }, build: build };
})();
