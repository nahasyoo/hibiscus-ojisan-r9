/* ハイビスカスの飾り。花と葉は、このファイルの SVG だけで自作（外部の素材なし）。
   画面に入ると咲き、そのあとは風でゆれる。位置は DECO の表で変える。 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var defs =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="hp-pet" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7a0826"/><stop offset="0.35" stop-color="#d4112f"/><stop offset="0.8" stop-color="#ff3d55"/><stop offset="1" stop-color="#ff7d8b"/></linearGradient>' +
    '<radialGradient id="hp-throat" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#4d0418"/><stop offset="1" stop-color="#a50c2c"/></radialGradient>' +
    '<linearGradient id="hp-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fcf7d"/><stop offset="1" stop-color="#0b6b45"/></linearGradient>' +
    '<g id="hp-petal"><path d="M50 52C26 44 20 11 50 2C80 11 74 44 50 52Z" fill="url(#hp-pet)" stroke="#7a0826" stroke-width="0.9"/>' +
    '<path d="M50 48C47 34 48 20 50 8M50 48C41 38 36 24 38 14M50 48C59 38 64 24 62 14" fill="none" stroke="#ffb0ba" stroke-opacity="0.55" stroke-width="1.2" stroke-linecap="round"/></g>' +
    '<symbol id="hib3d" viewBox="0 0 100 100"><use href="#hp-petal"/><use href="#hp-petal" transform="rotate(72 50 50)"/><use href="#hp-petal" transform="rotate(144 50 50)"/><use href="#hp-petal" transform="rotate(216 50 50)"/><use href="#hp-petal" transform="rotate(288 50 50)"/>' +
    '<circle cx="50" cy="50" r="13" fill="url(#hp-throat)"/><path d="M50 50L68 20" stroke="#ffe27a" stroke-width="3.6" stroke-linecap="round"/>' +
    '<circle cx="68" cy="20" r="4.6" fill="#ffd23c"/><circle cx="62" cy="14" r="3.2" fill="#fff2a8"/><circle cx="74" cy="26" r="3.2" fill="#fff2a8"/><circle cx="50" cy="50" r="4" fill="#ffd23c"/></symbol>' +
    '<symbol id="hp-leafs" viewBox="0 0 100 100"><path d="M6 52C26 8 78 10 96 50C78 92 26 92 6 52Z" fill="url(#hp-leaf)" stroke="#06452c" stroke-width="1"/><path d="M8 52C36 50 66 50 94 50" stroke="#a6f0c4" stroke-opacity="0.7" stroke-width="2" fill="none"/></symbol>' +
    '<symbol id="hp-bud" viewBox="0 0 100 100"><path d="M50 92L24 66Q50 80 76 66Z" fill="#1f9a5b" stroke="#06452c" stroke-width="1"/><path d="M50 84C20 76 14 44 50 6C86 44 80 76 50 84Z" fill="url(#hp-pet)" stroke="#7a0826" stroke-width="1"/><path d="M50 84C36 72 34 40 50 6C66 40 64 72 50 84Z" fill="#ff7d8b" fill-opacity="0.45"/></symbol>' +
    '</defs></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = defs;
  document.body.insertBefore(holder.firstChild, document.body.firstChild);

  var FACE = (document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/js\/deco(?:\.\w+)?\.js.*$/, "img/oji_face_illust.webp") : "assets/img/oji_face_illust.webp");
  function mk(kind, css, cls, delay, rot) {
    var s = document.createElement("span");
    s.className = "deco " + cls;
    s.setAttribute("aria-hidden", "true");
    s.style.cssText = css;
    s.style.setProperty("--r", (rot || 0) + "deg");
    s.style.setProperty("--d", (delay || 0) + "ms");
    if (kind === "bud") {
      s.className += " d-bud";
      s.setAttribute("aria-hidden", "true");
      s.innerHTML = '<svg class="bud-svg" viewBox="0 0 100 100"><use href="#hp-bud"/></svg>' +
        '<svg class="bud-open" viewBox="0 0 100 100"><use href="#hib3d"/></svg>' +
        '<img class="bud-face" src="' + FACE + '" alt="" width="220" height="185">';
      return s;
    }
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    var u = document.createElementNS(NS, "use");
    u.setAttribute("href", kind === "leaf" ? "#hp-leafs" : "#hib3d");
    svg.appendChild(u); s.appendChild(svg);
    if (kind === "flower") s.className += " d-flower";
    return s;
  }
  /* [場所のセレクタ, 種類, 位置と大きさのCSS, クラス, 開くまでの遅れms, 向き] 本文にかからない角と縁だけに置く */
  var W = window.innerWidth < 700;
  var s1 = W ? 1 : 1.5;
  function px(n) { return Math.round(n * s1) + "px"; }
  /* 第32版（やすさん「細かい花畑はいらない」）：カード・月の列・ページ下・各回ページの小さな花と葉を外した（第1画面と花畑の章の大きな花・つぼみは残す） */
  var DECO = [
    [".hero", "leaf", "right:-" + px(26) + ";top:" + px(52) + ";width:" + px(86) + ";", "d-sway", 300, 30],
    [".hero", "flower", "right:-" + px(6) + ";top:" + (W ? "268px" : "96px") + ";width:" + px(W ? 44 : 70) + ";", "d-sway", 300, 14],
    [".hero", "flower", "right:-" + px(18) + ";top:" + px(W ? 62 : 40) + ";width:" + px(84) + ";", "d-sway", 100, 12],
    [".hero", "flower", "left:-" + px(26) + ";top:46%;width:" + px(64) + ";", "d-sway", 600, -20],
    [".garden", "leaf", "right:" + px(8) + ";top:" + px(18) + ";width:" + px(92) + ";", "d-sway", 200, -20],
    [".garden", "flower", "right:-" + px(14) + ";top:" + px(8) + ";width:" + px(96) + ";", "d-sway", 0, 8],
    [".garden", "flower", "left:-" + px(20) + ";bottom:" + px(120) + ";width:" + px(70) + ";", "d-sway", 400, 25],
    /* 第1画面のつぼみ候補（開いた顔が画面内に収まり、右端で切れない場所） */
    [".hero", "bud", "left:" + (W ? "14%" : "44%") + ";top:" + (W ? "62%" : "32%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "right:" + (W ? "22%" : "16%") + ";top:" + (W ? "58%" : "36%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "left:" + (W ? "28%" : "36%") + ";top:" + (W ? "38%" : "52%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "right:" + (W ? "36%" : "3%") + ";top:" + (W ? "64%" : "34%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "left:" + (W ? "40%" : "40%") + ";top:" + (W ? "68%" : "64%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "right:" + (W ? "20%" : "18%") + ";top:" + (W ? "48%" : "60%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "left:" + (W ? "12%" : "32%") + ";top:" + (W ? "50%" : "22%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", (window.innerWidth < 900) ? "left:-400px;top:10%;width:" + px(54) + ";" : "right:8%;top:10%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "left:6%;top:" + (W ? "30%" : "47%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "left:" + (W ? "46%" : "46%") + ";top:" + (W ? "44%" : "46%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "right:6%;top:" + (W ? "30%" : "47%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "left:" + (W ? "20%" : "24%") + ";top:" + (W ? "56%" : "44%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", "right:" + (W ? "10%" : "26%") + ";top:" + (W ? "40%" : "44%") + ";width:" + px(54) + ";", "g-hero", 0, 0],
    [".stage", "bud", "left:-2%;top:30%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".stage", "bud", "right:-2%;top:34%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".stage", "bud", "left:4%;top:62%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".stage", "bud", "right:3%;top:28%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".stage", "bud", "left:6%;top:72%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".stage", "bud", "right:4%;top:40%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "flower", "left:-8px;top:" + (W ? "52%" : "60%") + ";width:" + px(W ? 44 : 60) + ";", "d-sway", 500, -16],
    [".hero", "flower", "right:-8px;top:" + (W ? "72%" : "70%") + ";width:" + px(W ? 40 : 52) + ";", "d-sway", 700, 16],
    [".hero", "bud", W ? "right:2%;top:22%;width:" + px(54) + ";" : "left:-400px;top:20%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", W ? "right:1%;top:34%;width:" + px(54) + ";" : "left:-400px;top:30%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".hero", "bud", W ? "left:44%;top:36%;width:" + px(54) + ";" : "left:-400px;top:40%;width:" + px(54) + ";", "g-hero", 0, 0],
    [".episode-hero", "flower", "right:-" + px(8) + ";top:" + px(12) + ";width:" + px(70) + ";", "d-sway", 100, 10],
  ];
  var made = [], BUDS = [];
  DECO.forEach(function (d) {
    var host = document.querySelector(d[0]);
    if (!host) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    var el = mk(d[1], d[2], d[3] + (d[1] === "leaf" ? " d-leaf" : ""), d[4], d[5]);
    host.appendChild(el); made.push(el); if (d[1] === "bud") BUDS.push(el);
  });
  /* ---- 見出しの中の花（文字の流れの中に入るので、文字にはかからない） ---- */
  [".garden-title", ".monthly-title", ".episode-hero h1"].forEach(function (sel) {
    var h = document.querySelector(sel);
    if (!h) return;
    var f = document.createElement("span");
    f.className = "hd-flower"; f.setAttribute("aria-hidden", "true");
    f.innerHTML = '<svg viewBox="0 0 100 100"><use href="#hib3d"/></svg>';
    h.appendChild(f); made.push(f);
  });
  /* ---- カウントダウンの数字の枠の角（4つのうち、日と秒だけ） ---- */
  var cells = document.querySelectorAll(".count-cell");
  /* 第32版：細かい飾りを減らすため、カウントダウンの角の小さな花は出さない */
  [].forEach(function (c) {
    if (!c[0]) return;
    var e = mk("flower", c[1], "d-sway d-small", 300, c[2]);
    c[0].appendChild(e); made.push(e);
  });

  /* ---- 文字・音ボタン・吹き出しにかかる飾りは出さない ---- */
  function pageRect(r) { return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY }; }
  function hit(a, b, pad) { return a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad; }
  function circleHit(c, o, pad) {
    var nx = Math.max(o.l, Math.min(c.cx, o.r)), ny = Math.max(o.t, Math.min(c.cy, o.b));
    return Math.pow(c.cx - nx, 2) + Math.pow(c.cy - ny, 2) < Math.pow(c.rad + pad, 2);
  }
  function obstacles() {
    var out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue.replace(/\s+/g, "")) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (!p || p.closest(".deco, script, style, noscript, svg, details:not([open]) > :not(summary)")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }), n, rg = document.createRange();
    while ((n = w.nextNode())) {
      rg.selectNodeContents(n);
      var rs = rg.getClientRects(), i;
      for (i = 0; i < rs.length; i++) if (rs[i].width > 1 && rs[i].height > 1) out.push(pageRect(rs[i]));
    }
    [".sound-toggle", ".bubble", ".brand", ".oj-window", "#slot-window", "#ojisan"].forEach(function (sel) {
      [].forEach.call(document.querySelectorAll(sel), function (e) {
        var r = e.getBoundingClientRect();
        if (r.width < 2) return;
        var pr = pageRect(r);
        if (sel === ".sound-toggle") { pr.t -= scrollY; pr.b -= scrollY; }
        if (sel === ".count-cell") return;
        out.push(pr);
      });
    });
    return out;
  }
  function baseRect(el) {
    /* ゆれ・回転の影響を受けない、置いた位置そのままの四角 */
    var host = el.offsetParent, w = el.offsetWidth, h = el.offsetHeight, x = el.offsetLeft, y = el.offsetTop;
    var hr = host ? host.getBoundingClientRect() : { left: 0, top: 0 };
    return { l: hr.left + scrollX + x, t: hr.top + scrollY + y, r: hr.left + scrollX + x + w, b: hr.top + scrollY + y + h };
  }
  function heroFaceBlocks(el) {
    /* 開いた顔が第1画面の文字・数字・吹き出し・おじさんにかかるか。openBud と自動開花から使う。 */
    var size = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--face")) || 90;
    var r = baseRect(el);
    if (!r || (r.r - r.l) < 2) return true;
    /* 第32版：開いた顔は縁取り・拡大の動きで --face より約15%大きく見えるため、余裕を持って 1.18 倍で判定する */
    size = size * 1.18;
    var cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2 - size * 0.08;
    var box = { left: cx - size / 2, right: cx + size / 2, top: cy - size / 2, bottom: cy + size / 2 };
    var pad = 16, sels = ["#ojisan", ".oj-window", "#slot-window", ".bubble", ".sound-toggle", ".catchphrase", ".event-name", ".meta-date", ".meta-venue", ".count-num", ".count-label", ".theme-label", ".brand", ".scroll-cue", ".hero-toc"];
    var i, n, pr;
    for (i = 0; i < sels.length; i++) {
      n = document.querySelector(sels[i]);
      if (!n || n.hidden) continue;
      pr = pageRect(n.getBoundingClientRect());
      if (pr.r - pr.l < 2) continue;
      if (sels[i] === ".sound-toggle") { pr.t -= scrollY; pr.b -= scrollY; }
      /* 第32版：つぼみは回転していて、開いた顔の位置が最大30px強ずれるので、おじさんとの間は 44px あける */
      var pd = sels[i] === "#ojisan" ? 44 : pad;
      if (box.left - pd < pr.r && box.right + pd > pr.l && box.top - pd < pr.b && box.bottom + pd > pr.t) return true;
    }
    return false;
  }
  window.__heroFaceBlocks = heroFaceBlocks;
  function guard() {
    var obs = obstacles(), heroBuds = 0;
    made.forEach(function (e) {
      if (!e.classList.contains("deco")) return;
      e.classList.remove("is-guarded");
      var r = baseRect(e);
      if (!r || (r.r - r.l) < 2) return;
      var test = r, pad = 6;
      if (e.classList.contains("d-bud")) {
        /* 顔が出たときの大きさでも確かめる。第1画面では大きな写真・吹き出し・波の丸に重ならない位置だけ残す */
        var fs = window.innerWidth < 700 ? 68 : 150, cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2 - fs * 0.08;
        test = { circle: true, cx: cx, cy: cy, rad: fs / 2 };
        if (cx - fs / 2 < -14 || cx + fs / 2 > document.documentElement.clientWidth + 14) { e.classList.add("is-guarded"); return; }
        if (e.classList.contains("g-hero") && heroBuds >= 3) { e.classList.add("is-guarded"); return; }
        pad = e.classList.contains("g-hero") ? (window.innerWidth < 700 ? 10 : 28) : pad;
      }
      var bad = obs.some(function (o) { return test.circle ? circleHit(test, o, pad) : hit(test, o, pad); });
      if (e.classList.contains("d-small") || e.classList.contains("d-flower") && !e.classList.contains("d-bud")) {
        bad = obs.some(function (o) { return hit(r, o, pad); });
      }
      /* 第30版：第1画面のつぼみは、開いた顔が heroFaceBlocks の対象（文字・数字・吹き出し・おじさん等）にかかるなら、
         開かないだけでなく防御（is-guarded）に入れる。第29版は 390×844・412×915・1440×900 で1個ずつ未防御のまま残っていた。 */
      if (!bad && e.classList.contains("g-hero") && e.classList.contains("d-bud") && heroFaceBlocks(e)) bad = true;
      /* 開いた顔が文字や写真にかかるつぼみは残さない（自動で開く候補にする） */
      if (bad) e.classList.add("is-guarded");
      else if (e.classList.contains("g-hero")) heroBuds += 1;
    });
  }
  function runGuard() { try { guard(); } catch (err) {} }
  window.addEventListener("load", function () { runGuard(); setTimeout(runGuard, 1200); setTimeout(runGuard, 3200); setTimeout(runGuard, 6500); });
  function tuckUnderUI() {
    var btn = document.getElementById("sound-toggle");
    if (!btn) return;
    var b = btn.getBoundingClientRect(), pad = 8;
    [].forEach.call(document.querySelectorAll(".deco"), function (d) {
      if (d.classList.contains("is-guarded")) { d.classList.remove("is-under-ui"); return; }
      var r = d.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) { d.classList.remove("is-under-ui"); return; }
      var hit = r.left < b.right + pad && r.right > b.left - pad && r.top < b.bottom + pad && r.bottom > b.top - pad;
      if (hit) d.classList.add("is-under-ui"); else d.classList.remove("is-under-ui");
    });
  }
  tuckUnderUI();
  window.addEventListener("scroll", tuckUnderUI, { passive: true });
  window.addEventListener("resize", tuckUnderUI);
  setInterval(tuckUnderUI, 700);  /* 第43版d PC：音のボタンの位置は窓の大きさ・読み込み後に変わるので、飾りが重なったら隠す確認を続ける */

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(runGuard, 200); });
  var gt = 0;
  window.addEventListener("resize", function () { clearTimeout(gt); gt = setTimeout(runGuard, 250); });

  /* ---- 画面に入ると咲く／スクロールに合わせて回る ---- */
  var io = null;
  if (reduce || !("IntersectionObserver" in window)) {
    made.forEach(function (e) { e.classList.add("is-in"); });
  } else {
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in"); io.unobserve(e.target);
        if (e.target.classList.contains("d-bud") && !e.target.classList.contains("g-hero")) {
          setTimeout(function () { if (window.__openBud) window.__openBud(e.target); }, 900);
        }
      });
    }, { threshold: 0.3 });
    made.forEach(function (e) { io.observe(e); });
  }
  if (!reduce) {
    var sy = 0, ticking = false;
    window.addEventListener("scroll", function () {
      sy = window.scrollY;
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { document.documentElement.style.setProperty("--sy", String(Math.round(sy))); ticking = false; });
    }, { passive: true });
  }
  /* 操作しなくても：第1画面の、is-guarded でなく、開いた顔が第1画面の文字・数字にかからないつぼみだけが、数秒おきに1回開く。
     短い画面や PC では該当 0 個のこともある。 */
  /* 第33版：判定は1回だけでなく、2.3秒おきに6回やり直す（吹き出しがポンと出る動きの最中は、つぼみが吹き出しにかかると判定されて、1つも開かないことがあったため）。
     1回に開くのは1つ。開いたつぼみは選ばない。 */
  var autoDone = [];
  function autoTick(k) {
    var hb = [].filter.call(document.querySelectorAll(".deco.g-hero.d-bud"), function (e) {
      if (autoDone.indexOf(e) >= 0 || e.classList.contains("is-open")) return false;
      if (e.classList.contains("is-guarded")) return false;
      if (window.__heroFaceBlocks && window.__heroFaceBlocks(e)) return false;
      return true;
    });
    if (hb.length && window.__openBud) { autoDone.push(hb[0]); window.__openBud(hb[0], false); }
    if (k < 5) setTimeout(function () { autoTick(k + 1); }, 2300);
  }
  setTimeout(function () { autoTick(0); }, 2600);
})();

/* ---- さわると反応：カーソルが乗る／タップすると、花がなびく。つぼみは開いて、おじさんが出てくる ---- */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function wave(el) {
    if (reduce || el.classList.contains("is-wave")) return;
    el.classList.add("is-wave");
    setTimeout(function () { el.classList.remove("is-wave"); }, 1100);
  }
  function faceBox(el) {
    var f = el.querySelector(".bud-face");
    var size = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--face")) || 90;
    var host = el.getBoundingClientRect();
    var cx = host.left + host.width / 2;
    var cy = host.top + host.height / 2 - size * 0.08;
    if (f) {
      var r = f.getBoundingClientRect();
      if (r.width > 20) {
        cx = (r.left + r.right) / 2;
        cy = (r.top + r.bottom) / 2;
        size = Math.max(size, r.width);
      }
    }
    return { left: cx - size / 2, right: cx + size / 2, top: cy - size / 2, bottom: cy + size / 2 };
  }
  function tuckFlowersFor(el) {
    var box = faceBox(el);
    if (!box) return;
    var pad = 14;
    var a = { l: box.left - pad, r: box.right + pad, t: box.top - pad, b: box.bottom + pad };
    [].forEach.call(document.querySelectorAll(".hero .deco.d-flower, .stage .deco.d-flower"), function (fl) {
      var r = fl.getBoundingClientRect();
      if (a.l < r.right && a.r > r.left && a.t < r.bottom && a.b > r.top) fl.classList.add("is-tucked");
    });
  }
  function untuck() {
    [].forEach.call(document.querySelectorAll(".deco.is-tucked"), function (fl) { fl.classList.remove("is-tucked"); });
  }
  function keepFaceInView(el) {
    var f = el.querySelector(".bud-face");
    if (!f) return;
    f.style.left = "50%";
    f.style.top = "50%";
    f.style.transform = "translate(-50%, -58%) scale(1)";
    var r = f.getBoundingClientRect();
    var dx = 0, dy = 0, m = 8;
    if (r.left < m) dx = m - r.left;
    if (r.right > innerWidth - m) dx = (innerWidth - m) - r.right;
    if (r.top < m) dy = m - r.top;
    if (r.bottom > innerHeight - m) dy = (innerHeight - m) - r.bottom;
    if (dx || dy) f.style.transform = "translate(calc(-50% + " + dx + "px), calc(-58% + " + dy + "px)) scale(1)";
  }
  function faceWouldBlock(el) {
    var box = faceBox(el);
    if (!box) return false;
    var pad = 16, sels = ["#ojisan", ".oj-window", "#slot-window", ".bubble", ".sound-toggle"];
    if (window.innerWidth >= 700) sels = sels.concat([".catchphrase", ".event-name", ".meta-date", ".meta-venue", ".count-num", ".count-label", ".theme-label", ".brand"]);
    for (var i = 0; i < sels.length; i++) {
      var n = document.querySelector(sels[i]);
      if (!n || n.hidden) continue;
      var r = n.getBoundingClientRect();
      if (r.width < 2) continue;
      if (box.left - pad < r.right && box.right + pad > r.left && box.top - pad < r.bottom && box.bottom + pad > r.top) return true;
    }
    return false;
  }
  function openBud(el, force) {
    if (el.classList.contains("is-guarded")) return;
    if (el.classList.contains("is-open") || el._cool) return;
    /* 強制オープンでも、第1画面の文字・数字に顔がかかるつぼみは開かない（heroFaceBlocks を使用） */
    if (el.classList.contains("g-hero") && (faceWouldBlock(el) || (window.__heroFaceBlocks && window.__heroFaceBlocks(el)))) return;
    el.classList.add("is-open");
    tuckFlowersFor(el);
    requestAnimationFrame(function () {
      keepFaceInView(el);
      tuckFlowersFor(el);
    });
    setTimeout(function () { keepFaceInView(el); tuckFlowersFor(el); }, 220);
    setTimeout(function () {
      el.classList.remove("is-open");
      var f = el.querySelector(".bud-face");
      if (f) { f.style.transform = ""; f.style.left = ""; f.style.top = ""; }
      untuck();
      el._cool = true;
      setTimeout(function () { el._cool = false; }, 1500);
    }, reduce ? 2200 : 2600);
  }
  window.__openBud = openBud;
  document.addEventListener("pointerover", function (e) {
    var t = e.target.closest && e.target.closest(".deco.d-flower, .deco.d-bud");
    if (!t || e.pointerType === "touch") return;
    if (t.classList.contains("d-bud")) openBud(t); else wave(t);
  }, { passive: true });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".deco.d-flower, .deco.d-bud");
    if (!t) return;
    if (t.classList.contains("d-bud")) openBud(t); else wave(t);
  }, { passive: true });
})();
/* 第43版e：外枠の拡大率をiframeの中でも使えるようにする（本文の実寸を18〜22pxにそろえるため） */
(function () {
  function k() { try { var v = parseFloat(parent.getComputedStyle(parent.document.documentElement).getPropertyValue("--k43")); if (v > 0) document.documentElement.style.setProperty("--k43i", v.toFixed(4)); } catch (e) {} }
  k(); window.addEventListener("resize", k); try { parent.addEventListener("resize", function () { setTimeout(k, 50); }); } catch (e) {}
})();
