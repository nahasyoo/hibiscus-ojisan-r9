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
/* 見本tate3：メニュー方式・太陽と月・月ごとの飾り・おじさんの登場（スマホ・PC共通。PCではメニューは使わない） */
(function () {
  "use strict";
  var H = document.documentElement, SP = H.classList.contains("dev-sp"), PC = H.classList.contains("dev-pc");
  if (!SP && !PC) return;
  if (document.body.classList.contains("page-episode")) return;
  var reduce = false; try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var B = (window.__B || "");
  function el(t, c, p) { var e = document.createElement(t); if (c) e.className = c; if (p) p.appendChild(e); return e; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  /* 月：日本時間の月。?month=1〜12 で上書き */
  var M = 0; try { var q = /[?&]month=(\d{1,2})/.exec(location.search); if (q) M = Math.min(12, Math.max(1, +q[1])); } catch (e) {}
  if (!M) { try { M = +new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric" }).format(new Date()); } catch (e) { M = new Date().getMonth() + 1; } }
  H.setAttribute("data-m43", M);
  var IMG = "assets/img/";
  var DECO = {
    1: { g: ["🎍", "🌅", "🎌", "🌺", "🎍"], f: "✨", t: "謹賀新年" }, 2: { g: ["👹", "🫘", "💝", "🌺", "💝"], f: "💗", t: "節分・バレンタイン" },
    3: { g: ["🎎", "🌸", "🍑", "🌺", "🎎"], f: "🌸", t: "ひな祭り" }, 4: { g: ["🌸", "🎒", "🌷", "🌺", "🌸"], f: "🌸", t: "春・入学" },
    5: { g: ["🎏", "🌿", "🎏", "🌺", "🎏"], f: "🍃", t: "こどもの日" }, 6: { g: ["🌿", "💠", "☂️", "🌺", "💠"], f: "💧", t: "梅雨明け・あじさい" },
    7: { g: ["🎋", "⭐", "🌌", "🌺", "🎋"], f: "⭐", t: "七夕" }, 8: { g: ["🥁", "🏮", "🌺", "🥁", "🏮"], f: "✨", t: "旧盆・エイサー" },
    9: { g: ["🎑", "🌕", "🐇", "🌺", "🎑"], f: "✨", t: "十五夜" }, 10: { g: ["🎃", "🦇", "👻", "🌺", "🎃"], f: "🍂", t: "ハロウィン" },
    11: { g: ["🍁", "🌾", "🍠", "🌺", "🍁"], f: "🍁", t: "秋" }, 12: { g: ["🎄", "🎅", "🔔", "🌺", "⛄"], f: "❄️", t: "クリスマス" }
  };
  var VAR = { 12: ["dec1", "dec2", "dec3", "dec4"], 1: ["jan1", "jan2", "jan3", "jan4"] };
  var hero = document.getElementById("hero");
  /* ---- 月の飾り（まわりの飾りと、背景にゆっくり落ちるもの） ---- */
  function deco() {
    if (!hero) return;
    var d = DECO[M]; var lay = el("div", "m43-garland", hero); lay.setAttribute("aria-hidden", "true");
    for (var i = 0; i < (SP ? 9 : 22); i++) { var s = el("span", "m43-g", lay); s.textContent = d.g[i % d.g.length]; s.style.animationDelay = (-i * 0.37) + "s"; }
    var sh = el("img", "m43-shisa", lay); sh.src = B + IMG + "emoji/emo_shisa.webp"; sh.alt = "";
    var fl = el("div", "m43-fall", hero); fl.setAttribute("aria-hidden", "true");
    if (!reduce) for (var k = 0; k < (SP ? 10 : 18); k++) { var p = el("i", "", fl); p.textContent = d.f; p.style.left = rnd(0, 100) + "%"; p.style.animationDuration = rnd(9, 16) + "s"; p.style.animationDelay = (-rnd(0, 16)) + "s"; p.style.fontSize = rnd(10, 18) + "px"; }
  }
  /* ---- 太陽と月（同じ場所で切り替わる。おじさんの後ろの太陽は出さない） ---- */
  function sky() {
    if (!hero) return;
    var s = el("div", "m43-sky", hero); s.setAttribute("aria-hidden", "true");
    el("i", "m43-rays", el("i", "m43-rw", s)); /* 43t8：光の線は回らない枠（m43-rw）の中で回す。枠の右側をぼかして、画面の右端で縦に切れて見えないようにする */ el("i", "m43-sun", s); el("i", "m43-moon", s);
  }
  /* ---- 吹き出しのおじさん：月の衣装（かぶり物・持ち物）を表示のたびに切り替え ---- */
  function costume() {
    var v = VAR[M]; if (!v) return;
    var img = document.getElementById("ojisan"); if (!img) return;
    var pic = img.closest("picture"), n = Math.floor(Math.random() * v.length), cnt = 0;
    H.classList.add("m43-cost");
    /* 43t26：衣装の絵は、先に読み込んで解読（decode）が終わってから差し替える。今までは img.src をすぐ書き換えていたため、新しい絵が届くまでの数コマ、おじさんだけが消えて吹き出し（台詞が変わった直後）だけが残った（t19の測定で、項目を開いた直後に「常駐の吹き出しだけ」が出た原因＝img.complete が false・幅0）。 */
    var ready = {};
    function swapTo(u) { if (pic) [].forEach.call(pic.querySelectorAll("source"), function (x) { x.srcset = u; }); img.src = u; }
    function urlOf(k) { return B + IMG + "m43/oji_" + v[k % v.length] + ".webp"; }
    function warm(u, then) {
      if (ready[u]) { if (then) then(); return; }
      var pre = new Image(); pre.decoding = "async"; pre.src = u;
      var done = function () { ready[u] = 1; if (then) then(); };
      if (pre.decode) pre.decode().then(done, done); else pre.onload = done;
    }
    var want = 0;
    function set(first) { var u = urlOf(n); if (first) { swapTo(u); ready[u] = 1; return; } var mine = ++want; warm(u, function () { if (mine === want) swapTo(u); }); }
    setTimeout(function () { for (var k = 0; k < v.length; k++) warm(urlOf(k)); }, 1500);
    set(true);
    var t = document.getElementById("bubble-text");
    if (t) try { new MutationObserver(function () { cnt++; if (cnt % 4 === 0) { n++; set(); } }).observe(t, { childList: true }); } catch (e) {}
    window.__m43 = window.__m43 || {}; window.__m43.costume = function () { return img.getAttribute("src"); };
  }
  /* ---- 画面の端からのぞく・登場して去るおじさん（数秒で消える。押す邪魔をしない） ---- */
  function guests() {
    var L = [["wave", "oji_wave_anim.webp", 0.46], ["jump", "oji_jump_anim.webp", 0.6], ["scatter", "oji_scatter_anim.webp", 0.62], ["walk", "oji_illust_anim.webp", 0.52], ["run", "oji_illust_run.webp", 0.71],
      ["dance", "quiz/oji_q12_dance.webp", 0.41], ["cheer", "quiz/oji_q10_cheer.webp", 0.45], ["clap", "quiz/oji_q08_clap.webp", 0.45], ["surprise", "quiz/oji_q07_surprise.webp", 0.45], ["face", "oji_face_illust.webp", 1]];
    (VAR[M] || []).forEach(function (k) { L.push([k, "m43/oji_" + k + ".webp", 292 / 352, 352 / 302]); /* 43t6：絵の上に帽子のぶんの余白（50px）を足してあるので、高さを 352/302 倍にして顔と体を元の大きさにそろえる */ });
    var MOV = ["peekL", "peekR", "upB", "runL", "runR", "dropT"];
    var n = 0, layer = el("div", "m43-guests", document.body); layer.setAttribute("aria-hidden", "true");
    window.__m43 = window.__m43 || {}; window.__m43.kinds = L.map(function (x) { return x[0]; }); window.__m43.moves = MOV; window.__m43.log = [];
    function busy() { return H.classList.contains("pop-open") || document.body.classList.contains("pop-open") || document.querySelector("#menu43.is-on"); }
    function one() {
      if (busy() || document.hidden) return;
      var k = L[n % L.length]; n++; var mv = pick(MOV); if (k[0] === "face") mv = pick(["peekL", "peekR", "dropT"]);
      var W = innerWidth, Hh = innerHeight, h = SP ? rnd(96, 128) : rnd(130, 180), w; if (k[3]) h = h * k[3]; w = h * k[2];
      var st = document.getElementById("stage"), sr = st ? st.getBoundingClientRect() : null;
      var y; for (var tr = 0; tr < 8; tr++) { y = rnd(Hh * 0.18, Hh - h - (SP ? 60 : 70)); if (!sr || y + h < sr.top - 4 || y > sr.bottom + 4) break; }
      var g = el("img", "m43-guest m43-" + mv, layer); g.src = B + IMG + k[1]; g.alt = "";
      g.style.height = h + "px"; g.style.width = w + "px"; g.style.top = (mv === "dropT" ? 0 : (mv === "upB" ? Hh - h : y)) + "px";
      g.style.left = (mv === "upB" || mv === "dropT" ? rnd(W * 0.05, W * 0.95 - w) : 0) + "px";
      g.style.setProperty("--gw", w + "px"); g.style.setProperty("--W", W + "px");
      window.__m43.log.push([k[0], mv, Date.now()]);
      setTimeout(function () { g.remove(); }, 4300);
    }
    if (reduce) return;
    setTimeout(one, 2500);
    (function loop() { setTimeout(function () { one(); loop(); }, rnd(5200, 8200)); })();
  }
  /* ---- スマホ：メイン画面は大きな「メニューを見る」ボタン、押すと全画面のメニュー ---- */
  function menu() {
    if (!SP) return;
    var strip = document.getElementById("cards-strip"); if (!strip) return;
    H.classList.add("m43-menu");
    var b = el("button", "menu43-open"); b.type = "button";
    b.innerHTML = '<span class="mo-fin" aria-hidden="true">👉</span><span class="mo-t">メニューを見る</span><span class="mo-s">今月のお届け・日時と会場 など</span><span class="mo-ar" aria-hidden="true">▶</span>';
    strip.appendChild(b);
    var ov = el("div", "", document.body); ov.id = "menu43"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "メニュー"); ov.hidden = true;
    var hd = el("div", "m4-head", ov); hd.innerHTML = '<span class="m4-title">メニュー</span><span class="m4-note">見たいところを押してください</span>';
    var list = el("div", "m4-list", ov);
    [["card-sea", "今月のお届け", "海の入り口・これまでのお届け", "🎬"], ["card-info", "日時と会場", "いつ・どこ・ホテル", "📅"], ["card-garden", "毎月咲く花", "古宇利の花畑", "🌺"], ["card-quiz", "おじさんと遊ぶ", "4択・5問のクイズ", "🎵"]].forEach(function (it) {
      var x = el("button", "m4-item " + it[0], list); x.type = "button";
      x.innerHTML = '<span class="m4-ico" aria-hidden="true">' + it[3] + '</span><span class="m4-tx"><span class="m4-t">' + it[1] + '</span><span class="m4-s">' + it[2] + '</span></span><span class="m4-ar" aria-hidden="true">▶</span>';
      x.addEventListener("click", function () { close(); var c = document.querySelector("#cards-strip ." + it[0]); setTimeout(function () { if (c) c.click(); }, 60); });
    });
    var bk = el("button", "m4-back", ov); bk.type = "button"; bk.innerHTML = '<span aria-hidden="true">◀</span> もどる';
    function open() { ov.hidden = false; requestAnimationFrame(function () { ov.classList.add("is-on"); }); H.classList.add("menu43-on"); }
    function close() { ov.classList.remove("is-on"); ov.hidden = true; H.classList.remove("menu43-on"); }
    b.addEventListener("click", open); bk.addEventListener("click", close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !ov.hidden) close(); });
    window.__m43 = window.__m43 || {}; window.__m43.openMenu = open; window.__m43.closeMenu = close;
  }
  function go() { try { menu(); } catch (e) {} try { sky(); } catch (e) {} try { deco(); } catch (e) {} try { costume(); } catch (e) {} try { guests(); } catch (e) {} }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
