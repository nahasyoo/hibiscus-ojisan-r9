/* 43t10：画面の切り替えの演出と効果音を作り直し（43t11：全体0.28秒、0.3秒で必ず終わる）。
   ・平らな図形はやめ、既存のハイビスカスの絵・おじさんの絵・景色の絵に、光のフラッシュ・光の粒・花びら・奥行き（大きさとぼかしの層）を重ねる。
   ・メニュー：ハイビスカスが光の中で回って咲く（締太鼓＋鉄琴のきらめき）
   ・今月のお届け：ハイビスカス柄の封筒が開き、封のハイビスカスが弾けて光があふれる（紙の音）
   ・日時と会場：沖縄の景色の頁がめくれて、ハイビスカスのピンが落ちる（三味線の1音）
   ・毎月咲く花：花びらが奥行きのある渦をまく（風鈴）
   ・おじさんと遊ぶ：おじさんが残像と花びらを連れて駆け抜ける（口笛）
   ・もどる：その画面の演出を逆に流す
   ・動かすのは transform と opacity だけ。最初と最後の形は必ず透明。全部の動きが終わったらその場で消す（タイマー待ちにしない）。
   ・層は pointer-events:none。音は音ボタンがオンのときだけ。動きを減らす設定では0.2秒のフェードだけ。 */
(function () {
  "use strict";
  var D = document, H = D.documentElement, W = window;
  var B = (W.__B != null ? W.__B : (/\/episodes\//.test(location.pathname) ? "../../" : "")), IMG = B + "assets/img/", V = "?v=43t14";
  var reduce = false; try { reduce = W.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var layer = null, token = 0, log = [], lastPane = "", anims = [], REV = false;
  var BASE = 160, DUR = 160, K = 1, lastMenuClose = -1e9, CAP = 180;
  var EO = "cubic-bezier(.22,1,.36,1)", EI = "cubic-bezier(.55,0,.75,.2)", ES = "cubic-bezier(.45,0,.2,1)";
  var SRC = { hib: IMG + "emoji/emo_hibiscus.webp" + V, tex: IMG + "flower-mark.webp" + V, run: IMG + "oji_illust_run.webp" + V, sea: IMG + "v10/s1_sea.webp" + V };
  function L() { if (!layer || !layer.isConnected) { layer = D.createElement("div"); layer.id = "tr43"; layer.setAttribute("aria-hidden", "true"); D.body.appendChild(layer); } return layer; }
  function mk(tag, cls, parent) { var e = D.createElement(tag); if (cls) e.className = cls; (parent || L()).appendChild(e); if (tag === "img") { e.alt = ""; e.decoding = "async"; } return e; }
  function box(e, x, y, w, h) { e.style.left = (x - w / 2) + "px"; e.style.top = (y - h / 2) + "px"; e.style.width = w + "px"; if (h != null) e.style.height = h + "px"; return e; }
  function clear() { anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; if (layer) layer.innerHTML = ""; }
  var vw = function () { return innerWidth; }, vh = function () { return innerHeight; };
  /* 43t12：遅れ（dl）は元の0.44秒を基準に縮め、遅れ＋長さが全体（DUR）を超えない・マイナスにならないように抑える。作れなかった部品はその場で外す */
  function A(e, frames, o) {
    o = o || {};
    var dl = Math.max(0, (o.dl || 0) * DUR / 440); dl = Math.min(dl, DUR * .6);
    var d = o.d != null ? +o.d : BASE; if (!(d > 0)) d = BASE; d = Math.max(40, Math.min(d, DUR - dl));
    try {
      var a = e.animate(frames, { duration: d, delay: dl, easing: o.e || "linear", fill: "both", direction: REV ? "reverse" : "normal" });
      try { if (D.timeline && D.timeline.currentTime != null) a.startTime = D.timeline.currentTime; } catch (e1) {}
      anims.push(a); return a;
    } catch (e2) { try { e.remove(); } catch (e3) {} return null; }
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  /* 共通の部品：光のフラッシュ・光の輪・光の粒・花びら・うすい色の膜 */
  function glow(x, y, s, o) { s = Math.min(s, 520); var g = box(mk("div", "tr43-glow" + (o && o.warm ? " tr43-warm" : "")), x, y, s, s); A(g, [{ transform: "scale(.15)", opacity: 0 }, { transform: "scale(.9)", opacity: 1, offset: (o && o.at) || 0.38, easing: ES }, { transform: "scale(1.5)", opacity: 0 }], { e: EO, dl: (o && o.dl) || 0, d: (o && o.d) || DUR - ((o && o.dl) || 0) }); return g; }
  function rays(x, y, s) { var r = box(mk("div", "tr43-rays"), x, y, s, s); A(r, [{ transform: "scale(.3) rotate(-25deg)", opacity: 0 }, { transform: "scale(1) rotate(0deg)", opacity: .85, offset: .42, easing: ES }, { transform: "scale(1.35) rotate(18deg)", opacity: 0 }], { e: EO }); return r; }
  function ring(x, y, s, dl) { var r = box(mk("div", "tr43-ring"), x, y, s, s); A(r, [{ transform: "scale(.1)", opacity: 0 }, { transform: "scale(.5)", opacity: .9, offset: .25 }, { transform: "scale(1.6)", opacity: 0 }], { e: EO, dl: dl || 0, d: DUR - (dl || 0) }); return r; }
  function sparks(x, y, n, R, dl) {
    for (var i = 0; i < n; i++) {
      var s = rnd(8, 18), p = box(mk("div", "tr43-spark"), x, y, s, s), a = i / n * Math.PI * 2 + rnd(-.3, .3), r = R * rnd(.55, 1.05), d0 = (dl || 0) + rnd(0, 60);
      A(p, [{ transform: "translate(0,0) scale(.2)", opacity: 0 }, { transform: "translate(" + Math.cos(a) * r * .55 + "px," + Math.sin(a) * r * .55 + "px) scale(1.15)", opacity: 1, offset: .35 }, { transform: "translate(" + Math.cos(a) * r + "px," + (Math.sin(a) * r + 14) + "px) scale(.3)", opacity: 0 }], { e: EO, dl: d0, d: DUR - d0 });
    }
  }
  /* 花びら：遠い層（小さく・ぼけて・うすい）、中の層、近い層（大きく・速い） */
  function petal(depth, s) { var p = mk("img", "tr43-petal tr43-" + depth); p.src = SRC.hib; p.style.width = s + "px"; return p; }
  function burstPetals(x, y, n, R, dl) {
    for (var i = 0; i < n; i++) {
      var dep = i % 3 === 0 ? "far" : (i % 3 === 1 ? "mid" : "near"), k = dep === "far" ? .55 : (dep === "mid" ? 1 : 1.5);
      var s = rnd(22, 34) * k, p = petal(dep, s); box(p, x, y, s, s);
      var a = i / n * Math.PI * 2 + rnd(-.25, .25), r = R * rnd(.6, 1) * (dep === "near" ? 1.2 : dep === "far" ? .7 : 1), rot = rnd(-260, 260), d0 = (dl || 0) + rnd(0, 50);
      A(p, [{ transform: "translate(0,0) rotate(0deg) scale(.3)", opacity: 0 }, { transform: "translate(" + Math.cos(a) * r * .5 + "px," + Math.sin(a) * r * .5 + "px) rotate(" + rot * .5 + "deg) scale(1)", opacity: 1, offset: .4 }, { transform: "translate(" + Math.cos(a) * r + "px," + (Math.sin(a) * r + 30) + "px) rotate(" + rot + "deg) scale(.85)", opacity: 0 }], { e: EO, dl: d0, d: DUR - d0 });
    }
  }
  /* 43t11（PC）：画面全体にかかる薄い膜は、重い画面で1コマが長くなるので出さない（光・粒・花びらは残す） */
  function veil(cls) { }
  function grp(cls) { var g = mk("div", "tr43-g " + (cls || "")); return g; }

  var FX = {};
  /* メニュー：ハイビスカスが光の中で回って咲く */
  FX.menu = function () {
    var cx = vw() / 2, cy = vh() * .46, m = Math.min(vw(), vh()), s = Math.min(m * .46, 300);
    veil("tr43-pink"); rays(cx, cy, s * 2.6); glow(cx, cy, s * 2.1);
    var h = box(mk("img", "tr43-hero"), cx, cy, s, s); h.src = SRC.hib;
    A(h, [{ transform: "scale(.25) rotate(-140deg)", opacity: 0 }, { transform: "scale(1.06) rotate(8deg)", opacity: 1, offset: .42, easing: ES }, { transform: "scale(1) rotate(0deg)", opacity: 1, offset: .6, easing: EI }, { transform: "scale(1.45) rotate(30deg)", opacity: 0 }], { e: EO });
    ring(cx, cy, s * 1.5, 60); sparks(cx, cy, 8, s * 1.05, 40); burstPetals(cx, cy, 7, s * 1.25, 30);
  };
  /* 今月のお届け：ハイビスカス柄の封筒が開いて光があふれる */
  FX.sea = function () {
    var cx = vw() / 2, cy = vh() * .5, w = Math.min(vw() * .66, 380), h = w * .64;
    veil("tr43-cream");
    var g = grp("tr43-envw"); box(g, cx, cy, w, h);
    var back = mk("div", "tr43-env-back", g), card = mk("div", "tr43-env-card", g), ci = mk("img", "tr43-env-cardhib", card); ci.src = SRC.hib;
    var front = mk("div", "tr43-env-front", g), flap = mk("div", "tr43-env-flap", g), seal = mk("img", "tr43-env-seal", g); seal.src = SRC.hib;
    [back, front, flap].forEach(function (e) { e.style.backgroundImage = "url(" + SRC.tex + ")"; });
    A(g, [{ transform: "translateY(40px) scale(.7) rotate(-4deg)", opacity: 0 }, { transform: "translateY(0) scale(1) rotate(0deg)", opacity: 1, offset: .3, easing: "linear" }, { transform: "translateY(-4px) scale(1.02)", opacity: 1, offset: .72, easing: EI }, { transform: "translateY(-20px) scale(1.12)", opacity: 0 }], { e: EO });
    A(flap, [{ transform: "rotateX(0deg)" }, { transform: "rotateX(0deg)", offset: .28, easing: ES }, { transform: "rotateX(178deg)", offset: .62 }, { transform: "rotateX(178deg)" }]);
    A(seal, [{ transform: "scale(1) rotate(0deg)", opacity: 1 }, { transform: "scale(1.25) rotate(-10deg)", opacity: 1, offset: .26, easing: EO }, { transform: "scale(2.4) rotate(40deg)", opacity: 0, offset: .5 }, { transform: "scale(2.4)", opacity: 0 }]);
    A(card, [{ transform: "translateY(0)" }, { transform: "translateY(0)", offset: .4, easing: EO }, { transform: "translateY(-46%)", offset: .8 }, { transform: "translateY(-50%)" }]);
    glow(cx, cy - h * .2, w * 1.5, { warm: 1, at: .55, dl: 90 }); sparks(cx, cy - h * .25, 8, w * .75, 140); burstPetals(cx, cy - h * .2, 6, w * .7, 160);
  };
  /* 日時と会場：沖縄の景色の頁がめくれて、ハイビスカスのピンが落ちる */
  FX.info = function () {
    var cx = vw() / 2, cy = vh() * .47, w = Math.min(vw() * .84, 560), h = w * .5625;
    veil("tr43-sky");
    var g = grp("tr43-mapw"); box(g, cx, cy, w, h);
    var pg = mk("div", "tr43-map", g), im = mk("img", "tr43-map-img", pg); im.src = SRC.sea; var sw = mk("div", "tr43-sweep", pg);
    A(g, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .74 }, { opacity: 0 }]);
    A(pg, [{ transform: "perspective(1100px) rotateY(-78deg) scale(.92)" }, { transform: "perspective(1100px) rotateY(0deg) scale(1)", offset: .42, easing: ES }, { transform: "perspective(1100px) rotateY(0deg) scale(1.01)", offset: .74, easing: EI }, { transform: "perspective(1100px) rotateY(10deg) scale(1.1)" }], { e: EO });
    A(sw, [{ transform: "translateX(-120%) skewX(-18deg)", opacity: 0 }, { transform: "translateX(-120%) skewX(-18deg)", opacity: 1, offset: .38 }, { transform: "translateX(240%) skewX(-18deg)", opacity: 1, offset: .78 }, { transform: "translateX(240%) skewX(-18deg)", opacity: 0 }]);
    var px = cx + w * .08, py = cy - h * .05, ps = Math.min(64, w * .14), pin = box(mk("img", "tr43-pin"), px, py - ps * .45, ps, ps); pin.src = SRC.hib;
    A(pin, [{ transform: "translateY(-" + (h * .9) + "px) scale(.7)", opacity: 0 }, { transform: "translateY(-" + (h * .9) + "px) scale(.7)", opacity: 0, offset: .3, easing: EI }, { transform: "translateY(0) scale(1.1,.9)", opacity: 1, offset: .5, easing: EO }, { transform: "translateY(-8px) scale(1)", opacity: 1, offset: .6, easing: ES }, { transform: "translateY(0) scale(1)", opacity: 1, offset: .74 }, { transform: "translateY(0) scale(1.2)", opacity: 0 }]);
    ring(px, py, ps * 3.2, 210); sparks(px, py, 6, ps * 1.8, 220);
    burstPetals(px, py, 6, ps * 2.6, 240);
  };
  /* 毎月咲く花：花びらが奥行きのある渦をまく */
  FX.garden = function () {
    var cx = vw() / 2, cy = vh() / 2, R = Math.hypot(cx, cy) * .82, n = vw() >= 900 ? 14 : 12;
    veil("tr43-pink"); glow(cx, cy, Math.min(vw(), vh()) * 1.1);
    for (var i = 0; i < n; i++) {
      var dep = i % 3 === 0 ? "far" : (i % 3 === 1 ? "mid" : "near"), k = dep === "far" ? .55 : (dep === "mid" ? 1 : 1.6), s = rnd(26, 38) * k, p = petal(dep, s); box(p, cx, cy, s, s);
      var a0 = i / n * Math.PI * 2, a1 = a0 + Math.PI * (dep === "near" ? 1.1 : 1.6), r0 = R * (dep === "far" ? .3 : .45), r1 = R * (dep === "near" ? 1.25 : 1), d0 = rnd(0, 50);
      A(p, [{ transform: "translate(0,0) rotate(0deg) scale(.3)", opacity: 0 }, { transform: "translate(" + Math.cos(a0 + .9) * r0 + "px," + Math.sin(a0 + .9) * r0 + "px) rotate(160deg) scale(1)", opacity: 1, offset: .4 }, { transform: "translate(" + Math.cos(a1) * r1 + "px," + Math.sin(a1) * r1 + "px) rotate(400deg) scale(.9)", opacity: 0 }], { e: ES, dl: d0, d: DUR - d0 });
    }
    sparks(cx, cy, 10, R * .7, 30);
  };
  /* おじさんと遊ぶ：おじさんが残像と花びらを連れて駆け抜ける */
  FX.quiz = function () {
    var h = Math.min(vh() * .42, vw() >= 900 ? 300 : 230), y = vh() * .5 - h / 2, x0 = -h * 1.1, x1 = vw() + h * .3;
    veil("tr43-warmv"); glow(vw() / 2, vh() * .5, Math.min(vw(), vh()) * .9, { warm: 1, at: .5 });
    [.16, .32, 1].forEach(function (op, k) {
      var o = mk("img", "tr43-oji" + (k < 2 ? " tr43-ghost" : "")); o.src = SRC.run; o.style.height = h + "px"; o.style.top = y + "px"; o.style.left = "0px";
      var lag = (2 - k) * 26;
      A(o, [{ transform: "translate(" + x0 + "px,0) rotate(-6deg)", opacity: 0 }, { transform: "translate(" + (vw() * .1) + "px," + (-h * .04) + "px) rotate(2deg)", opacity: op, offset: .25 }, { transform: "translate(" + (vw() * .5 - h * .35) + "px," + (-h * .08) + "px) rotate(4deg)", opacity: op, offset: .55 }, { transform: "translate(" + x1 + "px,0) rotate(-4deg)", opacity: 0 }], { e: ES, dl: lag, d: DUR - lag });
    });
    for (var i = 0; i < 9; i++) {
      var dep = i % 3 === 0 ? "far" : (i % 3 === 1 ? "mid" : "near"), k2 = dep === "far" ? .55 : (dep === "mid" ? 1 : 1.4), s = rnd(20, 30) * k2, p = petal(dep, s);
      p.style.left = "0px"; p.style.top = (y + rnd(.1, .95) * h) + "px";
      var d0 = 40 + i * 14;
      A(p, [{ transform: "translate(" + (-40) + "px,0) rotate(0deg)", opacity: 0 }, { transform: "translate(" + (vw() * rnd(.25, .5)) + "px," + rnd(-20, 20) + "px) rotate(" + rnd(120, 260) + "deg)", opacity: 1, offset: .45 }, { transform: "translate(" + (vw() * rnd(.75, 1.05)) + "px," + rnd(10, 50) + "px) rotate(" + rnd(300, 480) + "deg)", opacity: 0 }], { e: ES, dl: d0, d: DUR - d0 });
    }
    sparks(vw() / 2, vh() * .5, 7, Math.min(vw(), vh()) * .45, 120);
  };
  function fade() { var f = mk("div", "tr43-fade"); A(f, [{ opacity: 0 }, { opacity: .55, offset: .3 }, { opacity: 0 }], { d: 200, e: "ease-out" }); }

  /* 音：音ボタンがオンのときだけ。実際の楽器・紙・風鈴・口笛を録音した無料素材を0.5秒に整えたもの（assets/sfx/tr10_*.m4a） */
  var SND = { menu: "tan", sea: "pon", info: "sanshin", garden: "furin", quiz: "yubi" }, audio = {};
  function muted() { try { if (localStorage.getItem("hibiscus-hp-sound") === "off") return true; } catch (e) {} var st = D.getElementById("sound-toggle"); return !!(st && st.classList.contains("is-off")); }
  function aud(kind) { return audio[kind] || (audio[kind] = (function () { var a = new Audio(B + "assets/sfx/tr10_" + SND[kind] + ".m4a" + V); a.preload = "auto"; return a; })()); }
  function sound(kind) {
    try {
      if (muted() || !SND[kind]) return;
      var a = aud(kind); a.currentTime = 0; var pr = a.play(); if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function play(kind, rev, why) {
    var my = ++token;
    try { clear(); } catch (e0) {} if (layer) layer.style.visibility = "";
    /* 43t12：メニューの項目を押して閉じたときは、閉じる演出と音tanは出さず、項目の演出と音だけにする */
    if (why === "menu-close" && W.__m43 && W.__m43.itemAt && performance.now() - W.__m43.itemAt < 400) return;
    REV = !!rev; K = 1;
    try { sound(kind); } catch (e1) {}
    /* 43t12：画面はすでに切り替わっている（この関数は切り替わったあとに呼ばれる）。演出はその上に重ねるだけで、待たずにすぐ作る。
       全体 DUR（スマホ0.28秒・PC0.2秒）、CAP で必ず最後の形にして消す。1コマが長いときは、次のコマを待つと0.47秒を超える時点でそのコマのうちに終える */
    var t0 = performance.now(), rec = [why || kind, reduce ? "fade" : kind + (rev ? "-rev" : ""), Math.round(t0)]; log.push(rec);
    try { L(); if (reduce) fade(); else (FX[kind] || FX.menu)(); } catch (e2) {}
    var mine = anims.slice(), done = false;
    function end() { if (done || my !== token) return; done = true; mine.forEach(function (a) { try { if (a.playState !== "finished") a.finish(); } catch (e) {} }); rec.push(Math.round(performance.now() - t0)); anims = []; if (layer) layer.innerHTML = ""; /* finish() のあとは cancel() せず、部品をその場で外す */ }
    if (!mine.length) { end(); return; }
    try { Promise.all(mine.map(function (a) { return a.finished; })).then(end, end); } catch (e3) {}
    setTimeout(end, reduce ? 220 : CAP);
    setTimeout(function () { if (my === token && layer && layer.children.length && !anims.length) layer.innerHTML = ""; }, (reduce ? 220 : CAP) + 400); /* 念のため：残った部品を外す */
    var lastF = t0, gapF = 0;
    (function watch() { requestAnimationFrame(function () { if (done || my !== token) return; var n = performance.now(); gapF = Math.max(gapF, n - lastF); lastF = n; if (n - t0 + gapF > 360 || n - t0 > (reduce ? 220 : CAP)) { end(); return; } watch(); }); })();
  }
  /* 点検用：動きを指定の時刻で止める（見本の画像を撮るため） */
  function freeze(f) { var end = 0; anims.forEach(function (a) { try { end = Math.max(end, a.effect.getComputedTiming().endTime); } catch (e) {} }); anims.forEach(function (a) { try { a.pause(); a.currentTime = f * end; } catch (e) {} }); return Math.round(f * end); }
  W.__tr43 = { play: play, log: log, freeze: freeze, anims: function () { return anims; } };

  function preload() { try { for (var k in SRC) { var i = new Image(); i.src = SRC[k]; } if (!muted()) for (var s in SND) aud(s).load(); } catch (e) {} }

  /* 43t14（PC）：クイズ・庭を初めて開くときに起きる読み込み（文字・おじさんの絵・動画・BGM）を、開く前の空き時間に済ませておく。見た目・数・動きは変えない */
  function warm() {
    try {
      var run = W.requestIdleCallback ? function (f) { W.requestIdleCallback(f, { timeout: 1500 }); } : function (f) { setTimeout(f, 200); };
      run(function () {
        try { if (D.fonts && D.fonts.load) { D.fonts.load('400 16px "Yusei Magic"', "あ漢"); D.fonts.load('400 16px "Hachi Maru Pop"', "あ漢"); } } catch (e) {}
        ["oji_dec2", "oji_dec3", "oji_dec4"].forEach(function (n) { try { var i = new Image(); i.decoding = "async"; i.src = B + "assets/img/m43/" + n + ".webp"; if (i.decode) i.decode().catch(function () {}); } catch (e) {} });
        run(function () {
          ["episodes/001/media/district_nanbu_nl.mp4", "episodes/001/media/preview_nc.mp4", "assets/audio/quiz/qz_bgm_play.mp3"].forEach(function (u) { try { fetch(B + u, { cache: "force-cache" }).then(function (r) { return r.blob(); }).catch(function () {}); } catch (e) {} });
        });
      });
    } catch (e) {}
  }
  function menuOn() { var m = D.getElementById("menu43"); return !!(m && !m.hidden) || H.classList.contains("menu43-on"); }
  function popOn() { return H.classList.contains("pop-open") || D.body.classList.contains("pop-open"); }
  function pane() { return D.body.getAttribute("data-pop") || ""; }
  var wasMenu = menuOn(), wasPop = popOn(), lastAt = 0;
  function check() {
    var m = menuOn(), p = popOn(), now = Date.now();
    if (m !== wasMenu) { if (now - lastAt > 120 || !m) play("menu", wasMenu && !m, m ? "menu-open" : "menu-close"); lastAt = now; }
    else if (p !== wasPop) {
      if (p) { lastPane = pane(); play(FX[lastPane] ? lastPane : "menu", false, "open-" + lastPane); }
      else play(FX[lastPane] ? lastPane : "menu", true, "back-" + lastPane);
      lastAt = now;
    } else if (p && wasPop && pane() !== lastPane && pane()) { lastPane = pane(); }
    wasMenu = m; wasPop = p;
  }
  function start() {
    if (!D.body) return setTimeout(start, 50);
    wasMenu = menuOn(); wasPop = popOn(); if (wasPop) lastPane = pane();
    try { new MutationObserver(check).observe(H, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
    try { new MutationObserver(check).observe(D.body, { attributes: true, attributeFilter: ["class", "data-pop"], childList: true }); } catch (e) {}
    setTimeout(preload, 1200);
    setTimeout(warm, 1600);
  }
  start();
})();
