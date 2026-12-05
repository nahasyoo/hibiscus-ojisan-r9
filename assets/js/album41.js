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
    var hd = el("span", "aw-h", win); hd.innerHTML = '<img src="assets/img/emoji/emo_hibiscus.webp" alt="" width="26" height="26">おじさんのアルバム<span class="aw-m">' + m + "月</span>";
    if (word) el("span", "aw-word", win, word);
    var fig = el("span", "aw-fig", win);
    if (big) { var im = el("img", "aw-img" + (big.t === "photo" ? "" : " is-art"), fig); im.src = big.src; im.alt = big.alt || big.cap || ""; im.decoding = "async"; im.loading = "lazy"; }
    el("span", "aw-hint", fig, "押すと大きく見られます");
    /* 将来：咲いた花の数だけ小さな写真（今は写真が1枚なので出さない） */
    var photos = its.filter(function (x) { return x.t === "photo"; });
    if (photos.length > 1) { var th = el("span", "aw-thumbs", win); photos.slice(1, 6).forEach(function (p) { var t = el("img", "", th); t.src = p.src; t.alt = ""; t.loading = "lazy"; }); }
    el("span", "aw-btn", win, m + "月のアルバムをひらく ▶");
    win.setAttribute("aria-label", "おじさんのアルバム（" + m + "月）を大きくひらく");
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
  var LAST_SAY = "また来月、アルバムを更新するさー！ たのしみにしててね〜";
  var view = null, pages = [], at = 0, opener = null, anim = null, openT = 0;
  function make() {
    view = el("div", "alb-view", document.body); view.hidden = true;
    view.setAttribute("role", "dialog"); view.setAttribute("aria-modal", "true"); view.setAttribute("aria-label", "おじさんのアルバム");
    var top = el("div", "av-top", view); el("p", "av-title", top); el("p", "av-count", top);
    var x = el("button", "av-close", view); x.type = "button"; x.setAttribute("aria-label", "閉じる"); x.innerHTML = '<span aria-hidden="true">×</span>';
    x.addEventListener("click", close);
    var stage = el("div", "av-stage", view);
    el("div", "av-book", stage);
    var nav = el("div", "av-nav", view);
    var pv = el("button", "av-prev", nav, "◀ 前へ"); pv.type = "button"; pv.addEventListener("click", function () { go(at - 1); });
    var dots = el("div", "av-dots", nav); dots.setAttribute("aria-hidden", "true");
    var nx = el("button", "av-next", nav, "次へ ▶"); nx.type = "button"; nx.addEventListener("click", function () { go(at + 1); });
    /* スマホ：左右にフリックでめくる（縦のスクロールはじゃましない：touch-action: pan-y）。PC：ページを押すと次へ */
    var sx = null, sy = 0, st = 0;
    stage.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; st = Date.now(); });
    stage.addEventListener("pointerup", function (e) {
      if (sx == null) return; var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) go(at + (dx < 0 ? 1 : -1));
      else if (e.pointerType === "mouse" && Math.abs(dx) < 6 && Math.abs(dy) < 6 && Date.now() - st < 500) { var r = stage.getBoundingClientRect(); go(at + (e.clientX < r.left + r.width * 0.3 ? -1 : 1)); }
    });
    stage.addEventListener("pointercancel", function () { sx = null; });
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
    pages.push(function (pg) { pg.classList.add("is-cover"); pg.innerHTML = '<span class="ac-flower"><img src="assets/img/emoji/emo_hibiscus.webp" alt="" width="96" height="96"></span><span class="ac-t">おじさんの<br>アルバム</span><span class="ac-m">' + m + '月</span>' + (word ? '<span class="ac-w"></span>' : ""); if (word) pg.querySelector(".ac-w").textContent = word; });
    its.forEach(function (it, i) { pages.push(function (pg) { var f = el("figure", "ap-fig", pg); media(it, f); el("figcaption", "", f, it.cap || ""); el("span", "ap-no", pg, (i + 1) + " / " + its.length); }); });
    /* 最後のページ：おじさんのひとこと（しっぽはおじさんへ） */
    pages.push(function (pg) { pg.classList.add("is-last"); var b = el("p", "al-bub", pg, LAST_SAY); b.setAttribute("data-tail", "b"); var o = el("img", "al-oji", pg); o.src = LAST_OJI; o.alt = "手をあげるおじさん"; });
    pages.forEach(function (fill, i) {
      var leaf = el("div", "av-leaf", book); leaf.style.zIndex = String(pages.length - i);
      var front = el("div", "av-page", leaf); fill(front);
      el("div", "av-back", leaf);
    });
  }
  function render() {
    var leaves = view.querySelectorAll(".av-leaf");
    [].forEach.call(leaves, function (lf, i) {
      var turned = i < at; lf.classList.toggle("is-turned", turned); lf.classList.toggle("is-cur", i === at);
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
  function go(i) { if (!view || i < 0 || i >= pages.length || i === at) return; clearTimeout(openT); at = i; render(); }
  function open(i, from) {
    if (!items().length) return;
    if (!view) make();
    var a = src(), m = (a && a.getAttribute("data-month")) || "", word = ((a && a.querySelector(".fx-album-word")) || {}).textContent || "";
    view.querySelector(".av-title").textContent = "おじさんのアルバム（" + m + "月）";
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
      openT = setTimeout(function () { if (!view.hidden && at === 0) go(1); }, 1300);
    } else go(Math.min(1, pages.length - 1));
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
