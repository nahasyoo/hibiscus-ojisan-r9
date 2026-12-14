/* 第36版：入口カード → 大きく開くポップアップ。
   ・第1画面の入口カードを押すと、そのカードの位置から画面いっぱい（PCは大きな窓）に広がる（clip-path と scale を Web Animations で動かす）。
   ・中身は、章（#story の .chapter）か「ごあんない」の面。おじさん・台詞・映像はそのまま使う。
   ・×・Esc・背景（PC）で閉じる。前へ／次へ（◀ ▶・矢印キー）で隣の章へ。曲は止めない（音の処理には触れない）。
   ・「ぜんぶ縦にならべて見る」（フッター）で、従来の縦に長いページに切り替える（html.flat-mode）。 */
(function () {
  "use strict";
  var root = document.documentElement, body = document.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  var story = $("story"), info = $("pop-info"), bd = $("pop-bd"), closeBtn = $("pop-close"), nav = $("pop-nav");
  if (!story || !info || !bd) return;
  var PANES = [
    { id: "info", name: "日時と会場", host: info },
    { id: "sea", name: "今月のお届け", host: story, ch: $("ch-sea") },
    /* 第41版 10)・17)：「次のお届け（フクギ並木）」はお届け一覧の上へ、「旅のゴール」は「日時と会場」へまとめた */
    { id: "garden", name: "毎月咲く花", host: story, ch: $("garden") }
  ];
  /* 第40版 15)：「お届け一覧」も、ほかのカードと同じポップアップで開く（下へスクロールしない）。
     一覧（#deliveries）は開いている間だけポップアップの中へ移し、閉じたら元の場所へ戻す */
  var dlSec = $("deliveries"), plist = null, dlHome = null;
  if (dlSec) {
    plist = document.createElement("section"); plist.className = "pop-pane pop-list"; plist.id = "pop-list";
    plist.setAttribute("role", "dialog"); plist.setAttribute("aria-modal", "true"); plist.setAttribute("aria-label", "お届け一覧"); plist.hidden = true;
    info.parentNode.insertBefore(plist, info.nextSibling);
    dlHome = document.createComment("deliveries-home"); dlSec.parentNode.insertBefore(dlHome, dlSec);
    /* 見本tate1：「お届け一覧」は「今月のお届け」の面の中にまとめる（一覧の面は使わない） */
    var pq = $("pop-quiz"); if (pq) PANES.push({ id: "quiz", name: "おじさんと遊ぶ", host: pq });
  }
  function listIn(on) {
    if (!dlSec || !plist) return;
    var chSea = $("ch-sea"); if (on && chSea && dlSec.parentNode !== chSea) { chSea.appendChild(dlSec); }
    if (!on && dlSec.parentNode !== dlHome.parentNode && dlHome && dlHome.parentNode) { dlHome.parentNode.insertBefore(dlSec, dlHome.nextSibling); }
    plist.hidden = true;
    window.dispatchEvent(new Event("resize"));
  }
  var cur = -1, opener = null, busy = false, closing = false, anims = [];
  var dots = $("pn-dots");
  if (dots) PANES.forEach(function (p, i) { var d = document.createElement("i"); d.className = "pn-dot"; dots.appendChild(d); });

  /* --- 「あと○日」（ごあんないのカード・面） --- */
  function num(u) { var e = document.querySelector('#countdown [data-unit="' + u + '"]'); return e ? e.textContent.trim() : ""; }
  function tick() {
    var d = num("days"), h = num("hours"), m = num("minutes"), s = num("seconds");
    var lab = document.querySelector(".count-label"), t = lab ? lab.textContent.trim() : "";
    var cd = $("cd-days"); if (cd) cd.textContent = /^\d+$/.test(d) && t.indexOf("開催まで") === 0 ? "あと" + d + "日" : t;
    var pc = $("pi-count"); if (pc) pc.textContent = /^\d+$/.test(d) && t.indexOf("開催まで") === 0 ? "開催まで あと " + d + "日 " + h + "時間 " + m + "分 " + s + "秒" : t;
  }
  tick(); setInterval(tick, 1000);

  function hostRect(h) { return h.getBoundingClientRect(); }
  function cancelAll() { anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; }
  function inset(r, host) {
    var hr = hostRect(host);
    var t = Math.max(0, r.top - hr.top), l = Math.max(0, r.left - hr.left);
    var b = Math.max(0, hr.bottom - r.bottom), rt = Math.max(0, hr.right - r.right);
    return "inset(" + t + "px " + rt + "px " + b + "px " + l + "px round 18px)";
  }
  /* 花の形（5枚の花びら）の clip-path。点の数はいつも同じ（なめらかに大きくなる） */
  function flower(cx, cy, R, rot) {
    var pts = [], N = 60, k = rot * Math.PI / 180;
    for (var j = 0; j < N; j++) { var t = j / N * Math.PI * 2, rr = R * (0.78 + 0.22 * Math.abs(Math.cos(2.5 * t))); pts.push((cx + rr * Math.cos(t + k)).toFixed(1) + "px " + (cy + rr * Math.sin(t + k)).toFixed(1) + "px"); }
    return "polygon(" + pts.join(",") + ")";
  }
  function showPane(i) {
    PANES.forEach(function (p, k) {
      if (p.ch) { p.ch.classList.toggle("pop-on", k === i); if (k === i) p.ch.classList.add("is-in"); }
    });
    info.hidden = (PANES[i].id !== "info");
    var pqz = $("pop-quiz"); if (pqz) pqz.hidden = (PANES[i].id !== "quiz");
    listIn(PANES[i].id === "sea");
    var storyOn = !!PANES[i].ch;
    story.classList.toggle("is-pop", storyOn);
    story.setAttribute("role", storyOn ? "dialog" : "");
    if (storyOn) { story.setAttribute("aria-modal", "true"); story.setAttribute("aria-label", PANES[i].name); } else { story.removeAttribute("aria-modal"); story.removeAttribute("aria-label"); }
    story.scrollTop = 0; info.scrollTop = 0; if (plist) plist.scrollTop = 0;
    var dd = dots ? dots.children : []; for (var k = 0; k < dd.length; k++) dd[k].classList.toggle("is-here", k === i);
    var pv = PANES[i - 1], nx = PANES[i + 1];
    $("pn-prev").disabled = !pv; $("pn-next").disabled = !nx;
    $("pn-prev-name").textContent = pv ? pv.name : ""; $("pn-next-name").textContent = nx ? nx.name : "";
    $("pn-next").setAttribute("aria-label", nx ? "次へ：" + nx.name : "次はありません"); $("pn-prev").setAttribute("aria-label", pv ? "前へ：" + pv.name : "前はありません");
    cur = i; body.setAttribute("data-pop", PANES[i].id);
    window.dispatchEvent(new Event("scroll")); setTimeout(function () { window.dispatchEvent(new Event("scroll")); }, 60);
    if (window.__ojiMove) window.__ojiMove.refresh();
  }
  function open(i, from) {
    if (busy || closing) return; i = Math.max(0, Math.min(PANES.length - 1, i));
    if (cur === i) return;
    var first = cur < 0;
    if (first) {
      opener = from || null; busy = true;
      root.classList.add("pop-open"); body.classList.add("pop-open");
      bd.hidden = false; closeBtn.hidden = false; nav.hidden = false;
      showPane(i);
      var host = PANES[i].host, r = (from || document.body).getBoundingClientRect();
      cancelAll();
      if (!reduce && host.animate) {
        /* 第37版（やすさん「タンパク」→ 花が開くように）：カードの真ん中から、5枚の花びらの形がくるっと回りながら広がって画面いっぱいになる */
        var hr = hostRect(host), cx = r.left + r.width / 2 - hr.left, cy = r.top + r.height / 2 - hr.top;
        var R1 = Math.hypot(Math.max(cx, hr.width - cx), Math.max(cy, hr.height - cy)) * 1.45, R0 = Math.max(24, Math.min(r.width, r.height) * 0.45);
        var a = host.animate([
          { clipPath: flower(cx, cy, R0, -40), scale: 0.9, opacity: 0.7, offset: 0 },
          { clipPath: flower(cx, cy, R1 * 0.42, 10), scale: 0.97, opacity: 1, offset: 0.45 },
          { clipPath: flower(cx, cy, R1, 36), scale: 1, opacity: 1, offset: 1 }
        ], { duration: 980, easing: "cubic-bezier(.25,.8,.3,1)" });
        a.id = "pop-open"; anims.push(a);
        var b = bd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "ease-out" }); b.id = "pop-bd-in"; anims.push(b);
        var c = [closeBtn, nav].map(function (el) { var x = el.animate([{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0" }], { duration: 300, delay: 260, easing: "ease-out", fill: "backwards" }); x.id = "pop-ui-in"; anims.push(x); return x; });
        a.finished.then(function () { busy = false; }).catch(function () { busy = false; });
      } else busy = false;
      try { window.dispatchEvent(new CustomEvent("oji:popopen", { detail: { id: PANES[i].id, rect: { left: r.left, top: r.top, width: r.width, height: r.height }, first: true } })); } catch (e) {}
      setTimeout(function () { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }, 40);
    } else {
      /* 章のあいだの移動：中身が横へすべる */
      var dir = i > cur ? 1 : -1, host2 = PANES[i].host, oldHost = PANES[cur].host;
      showPane(i);
      if (!reduce && host2.animate) {
        var s = host2.animate([{ translate: (dir * 60) + "px 0", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 360, easing: "cubic-bezier(.2,.9,.25,1)" });
        s.id = "pop-slide"; anims.push(s);
      }
      try { window.dispatchEvent(new CustomEvent("oji:popopen", { detail: { id: PANES[i].id, first: false } })); } catch (e) {}
    }
  }
  function finishClose() {
    cancelAll(); cur = -1; busy = false; closing = false;
    story.classList.remove("is-pop"); info.hidden = true; listIn(false); if ($("pop-quiz")) $("pop-quiz").hidden = true;
    PANES.forEach(function (p) { if (p.ch) p.ch.classList.remove("pop-on"); });
    bd.hidden = true; closeBtn.hidden = true; nav.hidden = true;
    root.classList.remove("pop-open"); body.classList.remove("pop-open"); body.removeAttribute("data-pop");
    window.dispatchEvent(new Event("scroll"));
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
    opener = null;
  }
  var closeAt = 0;
  function close() {
    /* 第39版：閉じる動きの finished が届かないことがごくまれにあったので、必ず終える。途中で止まった閉じも、もう一度 × で終えられる */
    if (cur < 0) return;
    if (closing) {
      if (Date.now() - closeAt < 450) return;
      finishClose();
      return;
    }
    if (busy) { cancelAll(); busy = false; }  /* 第37版：開いている途中（450ms以内）でも × で閉じられる */
    /* 第41版（係長の第40版検算(d)）：お届け一覧は動画が多く、閉じる動きの間に重い処理が重なって数秒かかることがあった。
       中の動画をすぐ止め、一覧は動きなしで即座に閉じる */
    try { [].slice.call(PANES[cur].host.querySelectorAll("video")).forEach(function (v) { if (!v.paused) v.pause(); }); } catch (e) {}
    if (PANES[cur].id === "list" || true) { finishClose(); return; }  /* スマホは全部、動きなしですぐ閉じる（360幅で2秒かかったため） */
    closing = true; closeAt = Date.now();
    var host = PANES[cur].host; busy = true;
    var r = opener && opener.isConnected ? opener.getBoundingClientRect() : null;
    if (!reduce && host.animate && r && r.width > 2) {
      cancelAll();
      var a = host.animate([{ clipPath: "inset(0px 0px 0px 0px round 0px)", scale: 1, opacity: 1 }, { clipPath: inset(r, host), scale: 0.86, opacity: 0.4 }], { duration: 380, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
      a.id = "pop-close"; anims.push(a);
      var b = bd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: "forwards" }); anims.push(b);
      var done = false;
      function once() { if (done) return; done = true; finishClose(); }
      a.finished.then(once).catch(once);
      setTimeout(once, 500);
    } else finishClose();
  }
  window.__ojiPop = { open: function (id, from) { var i = PANES.map(function (p) { return p.id; }).indexOf(id); if (i >= 0) open(i, from); }, close: close, current: function () { return cur < 0 ? null : PANES[cur].id; }, panes: PANES.map(function (p) { return p.id; }), isBusy: function () { return busy; } };

  document.addEventListener("click", function (e) {
    var dl = e.target.closest && e.target.closest('a[href="#deliveries"]');
    if (dl && plist && !root.classList.contains("flat-mode")) { e.preventDefault(); e.stopPropagation(); if (cur < 0 || PANES[cur].id !== "list") open(PANES.map(function (p) { return p.id; }).indexOf("list"), dl); return; }
    var c = e.target.closest && e.target.closest("[data-pane]");
    if (c && !root.classList.contains("flat-mode")) { e.preventDefault(); open(PANES.map(function (p) { return p.id; }).indexOf(c.getAttribute("data-pane") === "list" ? "sea" : c.getAttribute("data-pane")), c); }
  });
  var trip = document.createElement("button"); trip.type = "button"; trip.className = "toc-trip card-trip"; trip.setAttribute("data-pane", "sea"); trip.innerHTML = '<span aria-hidden="true">🌺</span> 旅をひらく';
  var toc = $("hero-toc"); if (toc) toc.appendChild(trip);
  closeBtn.addEventListener("click", close);
  closeBtn.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") close(); });
  bd.addEventListener("click", close);
  $("pn-prev").addEventListener("click", function () { open(cur - 1); });
  $("pn-next").addEventListener("click", function () { if (cur < PANES.length - 1) open(cur + 1); });
  document.addEventListener("keydown", function (e) {
    if (cur < 0) return;
    var em = $("ep-modal"); if (em && em.open) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "ArrowRight" && cur < PANES.length - 1) open(cur + 1);
    else if (e.key === "ArrowLeft" && cur > 0) open(cur - 1);
    else if (e.key === "Tab") {
      var host = PANES[cur].host, f = [].slice.call(document.querySelectorAll("#pop-close, #pn-prev, #pn-next")).concat([].slice.call(host.querySelectorAll("a[href], button"))).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return; var k = f.indexOf(document.activeElement);
      if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  /* ポップアップの中のスクロールも、立ち姿の出し分け（story.js）に伝える */
  [story, info, plist].filter(Boolean).forEach(function (h) { var q = false; h.addEventListener("scroll", function () { if (q) return; q = true; requestAnimationFrame(function () { q = false; window.dispatchEvent(new Event("scroll")); }); }, { passive: true }); });
  /* 縦に長いページに切り替え／戻す */
  var ft = $("flat-toggle");
  function flatLabel() { if (ft) ft.textContent = root.classList.contains("flat-mode") ? "カードで見る（ポップアップ）" : "ぜんぶ縦にならべて見る"; }
  flatLabel();
  if (ft) ft.addEventListener("click", function () {
    var on = !root.classList.contains("flat-mode");
    root.classList.toggle("flat-mode", on);
    try { sessionStorage.setItem("hp-flat", on ? "1" : "0"); } catch (e) {}
    flatLabel(); window.dispatchEvent(new Event("resize")); window.dispatchEvent(new Event("scroll"));
  });
  /* 外から開くための窓口：#ch-… へのリンクでも、カードのモードでは開く */
  window.addEventListener("hashchange", function () {
    var h = location.hash.replace("#", ""), map = { "ch-sea": "sea", "ch-fukugi": "list", "garden": "garden", "ch-goal": "info" };
    if (map[h] && !root.classList.contains("flat-mode")) window.__ojiPop.open(map[h]);
  });
})();
/* 見本tate1（PC）：「今月のお届け」の面の中に「これまでのお届け（一覧）」を重ねて開くボタン */
(function () {
  var ch = document.getElementById("ch-sea"); if (!ch) return;
  function mk(cls, txt) { var b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = txt; ch.appendChild(b); return b; }
  var op = mk("dl-open43", "これまでのお届け（一覧）を見る ▶"), bk = mk("dl-back43", "◀ 今月のお届けにもどる");
  op.addEventListener("click", function (e) { e.stopPropagation(); ch.classList.add("dl-on"); var d = document.getElementById("deliveries"); if (d) d.scrollTop = 0; window.dispatchEvent(new Event("resize")); });
  bk.addEventListener("click", function (e) { e.stopPropagation(); ch.classList.remove("dl-on"); window.dispatchEvent(new Event("resize")); });
  try { new MutationObserver(function () { if (!ch.classList.contains("pop-on") && ch.classList.contains("dl-on")) ch.classList.remove("dl-on"); }).observe(ch, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
})();
