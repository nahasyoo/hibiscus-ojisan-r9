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
  /* ---------- 窓 ---------- */
  var win = null, curKey = "";
  function build() {
    var a = src(), g = document.getElementById("garden"); if (!a || !g) return;
    var m = a.getAttribute("data-month") || "", word = (a.querySelector(".fx-album-word") || {}).textContent || "";
    var its = items(), key = m + "|" + its.length + "|" + word;
    if (win && win.isConnected && key === curKey) return;
    curKey = key;
    if (!win) { win = el("button", "alb-win"); win.type = "button"; win.addEventListener("click", function (e) { open(0, win); }); }
    var big = its.filter(function (x) { return x.t === "photo"; })[0] || its.filter(function (x) { return x.t === "oji"; })[0] || its[0];
    win.innerHTML = "";
    var hd = el("span", "aw-h", win); hd.innerHTML = '<img src="assets/img/emoji/emo_hibiscus.webp" alt="" width="26" height="26">おじさんの絵日記<span class="aw-m">' + m + "月</span>";
    if (word) el("span", "aw-word", win, word);
    var fig = el("span", "aw-fig", win);
    if (big) { var im = el("img", "aw-img" + (big.t === "photo" ? "" : " is-art"), fig); im.src = big.src; im.alt = big.alt || big.cap || ""; im.decoding = "async"; im.loading = "lazy"; }
    el("span", "aw-hint", fig, "押すと大きく見られます");
    /* 将来：咲いた花の数だけ小さな写真（今は写真が1枚なので出さない） */
    var photos = its.filter(function (x) { return x.t === "photo"; });
    if (photos.length > 1) { var th = el("span", "aw-thumbs", win); photos.slice(1, 6).forEach(function (p) { var t = el("img", "", th); t.src = p.src; t.alt = ""; t.loading = "lazy"; }); }
    el("span", "aw-btn", win, m + "月の絵日記をひらく ▶");
    win.setAttribute("aria-label", "ハイビスカスおじさんの絵日記（" + m + "月）をひらく");
    /* 置き場所：花の数（12輪のうち…）のすぐ下 */
    var days = document.getElementById("garden-days"), after = days && (days.closest(".g-row41") || days);
    if (after && after.parentNode && after.nextSibling !== win) after.parentNode.insertBefore(win, after.nextSibling);
    document.documentElement.classList.add("alb41");
  }
  setInterval(build, 1500);
  window.addEventListener("oji:popopen", function () { setTimeout(build, 60); });
  document.addEventListener("DOMContentLoaded", build); build();

  /* ---------- 大きく見る：表紙つきの本が出てきて開き、1ページに1枚。紙をめくる（CSS 3D・外部ライブラリなし） ----------
     ページの中身は album40.js の、その月の garden.items（1行足すとページが1枚ふえる）。最後のページはおじさんのひとこと */
  var LAST_OJI = "assets/img/quiz/oji_q10_cheer.webp";
  var LAST_SAY = "また、絵日記も更新するさー！ 来月もたのしみにしててね〜";
  var COVER_OJI = "assets/img/quiz/oji_q09_perfect.webp"; /* 表紙：歯のきれいなおじさん（クイズ用の新しい絵） */
  var WD = ["日", "月", "火", "水", "木", "金", "土"];
  var view = null, pages = [], at = 0, opener = null, anim = null, openT = 0;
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
    var sx = null, sy = 0, st = 0, drag = null;
    stage.addEventListener("pointerdown", function (e) { if (busy) return; sx = e.clientX; sy = e.clientY; st = Date.now(); drag = null; });
    stage.addEventListener("pointermove", function (e) {
      if (sx == null || busy) return; var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!drag) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        var fw = dx < 0; if (fw ? at >= pages.length - 1 : at <= 0) { sx = null; return; }
        drag = { fw: fw, leaf: leafAt(fw ? at : at - 1), a: fw ? 0 : -180 };
        drag.leaf.style.zIndex = "999"; drag.leaf.classList.add("is-turning");
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      }
      var w = view.querySelector(".av-book").getBoundingClientRect().width || 300, k = Math.max(0, Math.min(1, Math.abs(dx) / (w * 0.95)));
      drag.a = drag.fw ? -180 * k : -180 + 180 * k; setA(drag.leaf, drag.a);
    });
    function endDrag(e, cancel) {
      if (sx == null) return; var dx = e ? e.clientX - sx : 0, dy = e ? e.clientY - sy : 0; sx = null;
      if (drag) {
        var d = drag, prog = d.fw ? -d.a / 180 : (180 + d.a) / 180; drag = null;
        var done = !cancel && (prog > 0.33 || (Date.now() - st < 300 && prog > 0.08));
        flip(d.leaf, d.a, done ? (d.fw ? -180 : 0) : (d.fw ? 0 : -180), 420 * (done ? 1 - prog : prog) + 160, function () { if (done) at += d.fw ? 1 : -1; render(); });
        return;
      }
      if (!cancel && e && e.pointerType === "mouse" && Math.abs(dx) < 6 && Math.abs(dy) < 6 && Date.now() - st < 500) { var r = stage.getBoundingClientRect(); go(at + (e.clientX < r.left + r.width * 0.3 ? -1 : 1)); }
    }
    stage.addEventListener("pointerup", function (e) { endDrag(e, false); });
    stage.addEventListener("pointercancel", function (e) { endDrag(e, true); });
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
    var its = items(); pages = [];
    /* 表紙 */
    pages.push(function (pg) { pg.classList.add("is-cover"); pg.innerHTML = '<span class="ac-label"><span class="ac-t">ハイビスカスおじさんの<br><b>絵日記</b></span><span class="ac-m">' + m + '月</span></span><img class="ac-oji" src="' + COVER_OJI + '" alt="ハイビスカスを持って笑うおじさん" decoding="async">' + (word ? '<span class="ac-w"></span>' : ""); if (word) pg.querySelector(".ac-w").textContent = "「" + word + "」"; });
    var now = new Date(Date.now() + (9 * 60 + new Date().getTimezoneOffset()) * 60000), yy = now.getFullYear(), mm = +m || now.getMonth() + 1;
    its.forEach(function (it, i) { pages.push(function (pg) {
      pg.classList.add("is-diary");
      var day = Math.min(28, 1 + i * 4 + (i ? 2 : 0)), wd = WD[new Date(yy, mm - 1, day).getDay()];
      var hd = el("p", "ap-date", pg); hd.innerHTML = '<b>' + mm + '月' + day + '日</b>（' + wd + '）<span class="ap-wx">てんき：はれ ☀</span>';
      var f = el("figure", "ap-fig", pg); media(it, f);
      el("p", "ap-text", pg, it.cap || "きょうも、いい日だったさー");
      el("span", "ap-no", pg, (i + 1) + " / " + its.length); }); });
    /* 最後のページ：おじさんのひとこと（しっぽはおじさんへ） */
    pages.push(function (pg) { pg.classList.add("is-last"); var b = el("p", "al-bub", pg, LAST_SAY); b.setAttribute("data-tail", "b"); var o = el("img", "al-oji", pg); o.src = LAST_OJI; o.alt = "手をあげるおじさん"; });
    pages.forEach(function (fill, i) {
      var leaf = el("div", "av-leaf", book); leaf.style.zIndex = String(pages.length - i); leaf.setAttribute("data-i", i);
      var front = el("div", "av-page", leaf); fill(front);
      el("div", "av-back", leaf);
    });
    el("i", "av-spine", book);
  }
  var busy = false;
  function leafAt(i) { return view.querySelectorAll(".av-leaf")[i]; }
  /* 紙の角度 a（0＝右に伏せている／-180＝めくり終わり）。途中は紙が少したわみ（skew）、光と影が動く */
  function setA(lf, a) {
    var p = Math.sin(Math.min(1, Math.max(0, -a / 180)) * Math.PI);
    lf.style.setProperty("--a", a.toFixed(1)); lf.style.setProperty("--g", p.toFixed(3));
    lf.style.setProperty("--b", (-p * 6).toFixed(2)); lf.style.setProperty("--s", (1 - p * 0.04).toFixed(3));
    /* 角から持ち上がる：めくり始めは右下の角が先に起き、途中で丸くたわむ */
    var q = Math.min(1, Math.max(0, -a / 180)), lift = Math.sin(Math.min(1, q * 1.6) * Math.PI) * (1 - q);
    lf.style.setProperty("--rx", (lift * 14).toFixed(2)); lf.style.setProperty("--rz", (-lift * 5).toFixed(2));
    var bk = view.querySelector(".av-book"); bk.style.setProperty("--cast", p.toFixed(3));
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
      var turned = i < at; lf.classList.toggle("is-turned", turned); lf.classList.toggle("is-cur", i === at); setA(lf, turned ? -180 : 0);
      lf.style.zIndex = String(turned ? i + 1 : pages.length * 2 - i);
      lf.setAttribute("aria-hidden", i === at ? "false" : "true");
      [].forEach.call(lf.querySelectorAll("video"), function (v) {
        if (i === at) { if (!v.src) v.src = v.getAttribute("data-src"); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else { try { v.pause(); } catch (e) {} }
      });
    });
    var n = pages.length;
    view.querySelector(".av-count").textContent = at === 0 ? "表紙" : (at === n - 1 ? "おわり" : at + " / " + (n - 2));
    var d = view.querySelector(".av-dots"); d.innerHTML = ""; for (var i = 0; i < n; i++) el("i", i === at ? "on" : "", d);
    view.querySelector(".av-prev").disabled = at === 0; view.querySelector(".av-next").disabled = at === n - 1;
    var last = view.querySelector(".av-leaf.is-cur .al-bub"); if (last) setTimeout(aimLast, 30);
  }
  function aimLast() {
    var b = view.querySelector(".av-leaf.is-cur .al-bub"), o = view.querySelector(".av-leaf.is-cur .al-oji"); if (!b || !o) return;
    var br = b.getBoundingClientRect(), orr = o.getBoundingClientRect(); if (!br.width || !orr.width) return;
    var mx = orr.left + orr.width * 0.5; b.style.setProperty("--tp", Math.round(Math.max(18, Math.min(br.width - 18, mx - br.left))) + "px");
  }
  function go(i) {
    if (!view || busy || i < 0 || i >= pages.length || i === at) return; clearTimeout(openT);
    if (Math.abs(i - at) === 1 && !reduce) { var fw = i > at, lf = leafAt(fw ? at : at - 1); flip(lf, fw ? 0 : -180, fw ? -180 : 0, 900, function () { at = i; render(); }); return; }
    at = i; render();
  }
  function open(i, from) {
    if (!items().length) return;
    if (!view) make();
    var a = src(), m = (a && a.getAttribute("data-month")) || "", word = ((a && a.querySelector(".fx-album-word")) || {}).textContent || "";
    view.querySelector(".av-title").textContent = "ハイビスカスおじさんの絵日記（" + m + "月）";
    buildBook(m, word.replace(/^「|」$/g, ""));
    opener = from || null; at = 0;
    view.hidden = false; document.documentElement.classList.add("alb-view-on"); render();
    var book = view.querySelector(".av-book");
    if (!reduce && book.animate) {
      /* 窓の所から本が大きく出てきて（ポップアップと同じ花の形でひらく）、表紙が開く */
      var r = (from || document.body).getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var R1 = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 1.45, R0 = Math.max(24, Math.min(r.width, r.height) * 0.45);
      anim = view.animate([{ clipPath: flower(cx, cy, R0, -40), opacity: .7 }, { clipPath: flower(cx, cy, R1 * 0.42, 10), opacity: 1, offset: .45 }, { clipPath: flower(cx, cy, R1, 36), opacity: 1 }], { duration: 700, easing: "cubic-bezier(.25,.8,.3,1)" });
      var br = book.getBoundingClientRect(), bx = cx - (br.left + br.width / 2), by = cy - (br.top + br.height / 2);
      book.animate([{ transform: "translate(" + bx + "px," + by + "px) scale(.25) rotate(-8deg)" }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,1.2,.4,1)" });
      /* 初めて開いたときだけ：表紙の角が少しめくれて戻る合図 */
      var seen = false; try { seen = localStorage.getItem("hp-diary-peek") === "1"; localStorage.setItem("hp-diary-peek", "1"); } catch (e) {}
      if (!seen) openT = setTimeout(function () { if (!view.hidden && at === 0 && !busy) { var lf = leafAt(0); flip(lf, 0, -32, 520, function () { flip(lf, -32, 0, 480, function () { render(); }); }); } }, 900);
    }
    setTimeout(function () { try { view.querySelector(".av-close").focus({ preventScroll: true }); } catch (e) {} }, 40);
  }
  function close() {
    if (!view || view.hidden) return;
    clearTimeout(openT);
    if (anim) { try { anim.cancel(); } catch (e) {} anim = null; }
    [].slice.call(view.querySelectorAll("video")).forEach(function (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} });
    view.hidden = true; document.documentElement.classList.remove("alb-view-on");
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }
  /* ポップアップを閉じたら、開いていたアルバムも閉じる */
  var mo = new MutationObserver(function () { if (!document.body.classList.contains("pop-open")) close(); });
  mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  window.__album41 = { open: open, close: close, go: go, at: function () { return at; }, n: function () { return pages.length; }, isOpen: function () { return !!view && !view.hidden; }, build: build };
})();
