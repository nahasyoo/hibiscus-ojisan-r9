/* 第40版：スマホの第1画面で、おじさんの動き・吹き出しをメイン項目に重ねない（やすさんの意見3・5・6）
   ・スマホ（幅899px以下）では、飛ぶ動きを「通り道（.run-lane）」を横に走り抜ける動きにかえる
   ・つぼみ・絵文字も通り道の中だけ
   ・吹き出しのしっぽは、いつも話しているおじさん（口元）を向く。吹き出しがおじさんに重なっていたら横へずらす */
(function () {
  "use strict";
  var html = document.documentElement, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function readMs(s) { return Math.max(2500, 2200 + String(s == null ? "" : s).length * 130); }
  function mob() { return true; }
  var hero = document.getElementById("hero"), grid = hero && hero.querySelector(".hero-grid");
  var lane = null;
  if (grid) { lane = document.createElement("div"); lane.className = "run-lane"; lane.setAttribute("aria-hidden", "true"); grid.appendChild(lane); }
  var RUN = "assets/img/oji_illust_run.webp";
  try { var __pre = new Image(); __pre.decoding = "async"; __pre.src = RUN; if (__pre.decode) __pre.decode().catch(function () {}); } catch (e) {} /* 43t15：走るおじさんの絵を先に読み込み・展開しておく */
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
    var __ra = null; im.addEventListener("error", function () { try { if (__ra) __ra.cancel(); } catch (e) {} try { r.remove(); } catch (e) {} running = false; done(); }); /* 43t15：絵が読めなかったときは、吹き出しだけが走らないよう、走りごと取りやめる */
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
    r.style.cssText = "position:fixed;left:0;bottom:" + Math.round(innerHeight - lr2.bottom + 3) + "px;z-index:2147483100;pointer-events:none";
    document.body.appendChild(r);
    /* 第43版f10c：走るおじさんと吹き出しを、画面全体の大きさの切り取り枠（position:fixed・overflow:hidden・pointer-events:none）に入れる。
       画面の外にはみ出した部分は描かれない（CSSで毎コマ効く）。JSの判定が1コマ遅れても、吹き出しが画面の外に見えることはない。
       おじさんの出入りは、もともと画面の端から出入りする演出なので見た目は変わらない */
    var clip10 = document.createElement("div"); clip10.className = "lane-clip10"; clip10.setAttribute("aria-hidden", "true");
    clip10.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:2147483100;transform:translateZ(0);clip-path:inset(0)";
    clip10.appendChild(r); document.body.appendChild(clip10);
    var mainB = document.getElementById("bubble");
    function tick() {
      if (!r.isConnected) { if (clip10.parentNode) clip10.parentNode.removeChild(clip10); if (mainB) mainB.classList.remove("lane-hide42"); return; }
      var sb = s.getBoundingClientRect();
      /* 43t15：おじさんの絵が、読み込めていない・画面に（全部）入っていない・大きさ0のあいだは、吹き出しだけを出さない（CSS の !important はアニメーションより強い） */
      try { var ib1 = im.getBoundingClientRect(), VW1 = document.documentElement.clientWidth || innerWidth; r.classList.toggle("lane-nobub", !(im.complete && im.naturalWidth > 0) || ib1.width < 2 || ib1.height < 2 || ib1.left < -1 || ib1.right > VW1 + 1 || ib1.bottom <= 0 || ib1.top >= innerHeight); } catch (e1) {}
      /* 第43版f11：吹き出しの位置と表示は、JSで毎コマ追いかけて直さない。走りと同じ時間軸のアニメーション（translate・visibility）で、
         最初に計算した通りに動かす（描く前から位置が決まっている）。ここでは触らない */
      var lq = lane.getBoundingClientRect(); var nb = Math.round(innerHeight - lq.bottom + 3) + "px"; if (r.style.bottom !== nb) r.style.bottom = nb;
      /* 走る間、上のメイン吹き出しと重なるあいだだけ、メインを一時的に引っ込める（走り終わると戻る） */
      if (mainB) {
        var mb = mainB.getBoundingClientRect(), ib = im.getBoundingClientRect();
        var sOn = getComputedStyle(s).visibility !== "hidden";
        var hit = sOn && sb.right > mb.left - 6 && sb.left < mb.right + 6 && sb.bottom > mb.top - 6 && sb.top < mb.bottom + 6;
        var hit2 = ib.right > mb.left - 6 && ib.left < mb.right + 6 && ib.bottom > mb.top - 6 && ib.top < mb.bottom + 6;
        mainB.classList.toggle("lane-hide42", hit || hit2);
      }
      requestAnimationFrame(tick);
    }
    var w = h * 313 / 440 + 150;
    /* 第43版f11：吹き出しは「画面の内側に16px以上の余白」を保つ位置へ、描く前から押し戻す（見た目の枠＝SVGと線の外側を基準）。
       押し戻しは最大60pxまで。押し戻せない間（おじさんの体の中心が画面の端から吹き出しの幅の半分以内、または60pxを超えて押し戻す間）は、最初から出さない。
       位置も表示も、走りと同じ時間のアニメーションにして、JSの判定が1コマ遅れても外に出ない作りにする */
    var bubAnim = null;
    try {
      if (window.__fx42 && window.__fx42.paint) window.__fx42.paint();
      var M = 16, S = 60, VW = document.documentElement.clientWidth;
      var sb0 = s.getBoundingClientRect(), sv0 = s.querySelector(".bub-shape42"), vb0 = sv0 ? sv0.getBoundingClientRect() : sb0, ib0 = im.getBoundingClientRect();
      var vl0 = Math.min(sb0.left, vb0.left) - 1.5, vr0 = Math.max(sb0.right, vb0.right) + 1.5;
      [].forEach.call(s.querySelectorAll(".bub-shape42 path"), function (q) { var t = q.getBoundingClientRect(); if (t.width > 0) { vl0 = Math.min(vl0, t.left - 1.5); vr0 = Math.max(vr0, t.right + 1.5); } });
      vl0 = Math.min(vl0, sb0.left - 46); vr0 = Math.max(vr0, sb0.right + 46); /* 見た目の枠(SVG)の余白は最大44px＋線。描く前でも足りるよう46pxを下限にする */
      var Wb = sb0.width, c0 = (ib0.left + ib0.right) / 2, X0 = -w, X1 = innerWidth + 10;
      var shiftAt = function (X) { var VL = vl0 + X, VR = vr0 + X; if (VL < M) return M - VL; if (VR > VW - M) return (VW - M) - VR; return 0; };
      var visAt = function (X) { var c = c0 + X; return Math.abs(shiftAt(X)) <= S && c >= Wb / 2 && c <= VW - Wb / 2; };
      var pts = [X0, X1].concat([M - S - vl0, M - vl0, (VW - M) - vr0, (VW - M + S) - vr0, Wb / 2 - c0, VW - Wb / 2 - c0].filter(function (x) { return x > X0 && x < X1; })).sort(function (a1, b1) { return a1 - b1; });
      var kfT = [], kfV = [];
      pts.forEach(function (X, k) {
        var o = (X - X0) / (X1 - X0);
        kfT.push({ translate: Math.round(shiftAt(X) * 100) / 100 + "px 0", offset: o });
        if (k < pts.length - 1) { var st = visAt((X + pts[k + 1]) / 2) ? "visible" : "hidden", o2 = (pts[k + 1] - X0) / (X1 - X0); kfV.push({ visibility: st, offset: o }); kfV.push({ visibility: st, offset: o2 }); }
      });
      kfT[0].offset = 0; kfT[kfT.length - 1].offset = 1; kfV[0].offset = 0; kfV[kfV.length - 1].offset = 1;
      /* 第43版f12：吹き出しが急に出たり消えたりして見えないよう、出る直前・消える直後ではなく、見える区間の最初と最後の0.15秒で、薄く出て薄く消える（位置と見える区間は変えない。見える間は今までどおり画面の内側16px以上） */
      var d12 = Math.min(0.15 * 1000 / Math.max(5200, readMs(laneText)), 0.5), segs12 = [], kfO = [{ opacity: 0, offset: 0 }];
      for (var q12 = 0; q12 < kfV.length; q12 += 2) {
        var sg = segs12[segs12.length - 1], st12 = kfV[q12].visibility, a12 = kfV[q12].offset, b12 = kfV[q12 + 1].offset;
        if (sg && sg.st === st12 && Math.abs(sg.b - a12) < 1e-9) sg.b = b12; else segs12.push({ st: st12, a: a12, b: b12 });
      }
      segs12.forEach(function (sg) {
        if (sg.st !== "visible") return;
        var dd = Math.min(d12, (sg.b - sg.a) / 2), lastO = kfO[kfO.length - 1];
        if (lastO.offset < sg.a) kfO.push({ opacity: 0, offset: sg.a }); else lastO.opacity = sg.a > 0 ? 0 : 1;
        if (sg.a > 0) kfO.push({ opacity: 1, offset: sg.a + dd });
        if (sg.b < 1) { kfO.push({ opacity: 1, offset: sg.b - dd }); kfO.push({ opacity: 0, offset: sg.b }); } else kfO.push({ opacity: 1, offset: 1 });
      });
      if (kfO[kfO.length - 1].offset < 1) kfO.push({ opacity: 0, offset: 1 });
      window.__lane11 = { vl0: vl0, vr0: vr0, Wb: Wb, c0: c0, VW: VW, pts: pts };
      bubAnim = [kfT, kfV, kfO];
    } catch (e11) { bubAnim = null; s.style.setProperty("visibility", "hidden", "important"); }
    var a = r.animate([
      { transform: "translateX(" + (-w) + "px)" },
      { transform: "translateX(" + (innerWidth + 10) + "px)" }
    ], { duration: Math.max(5200, readMs(laneText)), easing: "linear" });
    var dur11 = Math.max(5200, readMs(laneText));
    /* 走る動きと吹き出しの動きは、同じ開始時刻（startTime）を明示して揃える（重い時に、走る動きだけ開始が遅れて吹き出しが先に進むのを防ぐ） */
    var T0 = document.timeline.currentTime; a.startTime = T0;
    if (bubAnim) { [bubAnim[0], bubAnim[1], bubAnim[2]].forEach(function (kf) { var an2 = s.animate(kf, { duration: dur11, easing: "linear", fill: "both" }); an2.startTime = T0; }); }
    /* 第43版f10：最初の1回は、走る動き（左の外から入る）を付けたあとに呼ぶ（付ける前に呼ぶと、動きが始まる前の位置で寄せ量を決めてしまい、はみ出した吹き出しが見える） */
    tick();
    im.animate([{ transform: "translateY(0)" }, { transform: "translateY(-5px)" }, { transform: "translateY(0)" }], { duration: 360, iterations: Infinity });
    a.id = "fx-lane-run"; __ra = a;
    a.onfinish = function () {
      r.remove(); if (clip10.parentNode) clip10.parentNode.removeChild(clip10); running = false;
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
    /* 第43版e（PC・係長43d検算╤8）：PCは通り道が広いので、絵は42nのPCと同じ4つ */
    var PCW = document.documentElement.classList.contains("dev-pc"), NE = PCW ? 4 : 2, XS = PCW ? [0.24, 0.42, 0.6, 0.76] : [0.33, 0.6];
    emos.forEach(function (m, i) {
      if (i >= NE) { m.remove(); return; }
      if (m.parentNode !== lane) lane.appendChild(m);
      var mw = 34; m.style.width = mw + "px"; m.style.height = mw + "px";
      m.style.left = (W * XS[i]) + "px"; m.style.top = ((H - mw) / 2) + "px";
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
  /* ---------- 第43版：のぞきおじさん（顔＋吹き出しを「一つの入れ物」にして出入りさせる） ----------
     ・動くのは入れ物（.face-peek）の横移動だけ。吹き出しは入れ物の子で、吹き出し自身は動かない（現れ方・消え方は不透明度だけ）。顔の傾きは顔の画像だけ（画像の中心まわり）。
     ・置く場所は、画面に出す前に「顔＋吹き出し」の矩形（出入りの通り道も含む）がメイン項目・常駐おじさんに重ならない空きを計算で探す。空きが無ければ、顔の大きさ→台詞の長さ→吹き出しの置き方を順に変えて探す（出す回数は減らさない）。
     ・しっぽの先は、顔の画像の口の座標（MOUTH：画像の幅・高さに対する割合）へ向ける。 */
  var MOUTH = { x: 0.51, y: 0.84 }; /* oji_face_illust.webp：口の開いた中心（幅の51%・高さの84%） */
  var PK_TILT = 8; /* 顔の傾き（度）。画像の中心まわり。矩形の広がり分は gTilt で見込む */
  /* 常駐おじさん（#ojisan）は跳ねたり絵が替わったりして枠が動くので、直近10秒に通った範囲（包み）を覚えておき、のぞきはその外へ出す */
  var ojiEnv = [];
  function sampleOji() {
    var o = document.getElementById("ojisan"); if (!o) return;
    var q = o.getBoundingClientRect(); if (q.width < 4 || q.height < 4) return;
    var now = Date.now(); ojiEnv.push({ t: now, l: q.left, tp: q.top, r: q.right, b: q.bottom });
    while (ojiEnv.length && now - ojiEnv[0].t > 10000) ojiEnv.shift();
  }
  setInterval(function () { if (!document.hidden) sampleOji(); }, 100);
  /* 43t16：吹き出しは、おじさんの絵が「読み込めていて」「画面に minFrac 以上入っている」あいだだけ見せる（毎コマ確かめる）。絵が画面の端の外・未読み込み・大きさ0なら、吹き出しだけが動かないよう visibility:hidden にする */
  function guardBub(b, im, minFrac) {
    if (!b || !im) return;
    (function tick() {
      if (!b.isConnected) return;
      var ok = false;
      try {
        if (im.isConnected && im.complete && im.naturalWidth > 0) {
          var r = im.getBoundingClientRect(), vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight;
          var w = Math.min(r.right, vw) - Math.max(r.left, 0), h = Math.min(r.bottom, vh) - Math.max(r.top, 0);
          var fr0 = (r.width > 2 && r.height > 2 && w > 0 && h > 0) ? (w * h) / (r.width * r.height) : 0, frN = fr0 + (fr0 - (b._gfr != null ? b._gfr : fr0)); b._gfr = fr0; /* 43t16：次のコマの見込み（いまの減り方を1コマ先へ延ばす）も条件にする。コマ落ちの多い端末で、関門が1コマ遅れて半分以上かくれたおじさんに吹き出しが残るのを防ぐ */
          ok = fr0 >= minFrac && frN >= minFrac;
          if (ok) { var eo = 1; for (var pp = im; pp && pp.nodeType === 1; pp = pp.parentElement) { eo *= parseFloat(getComputedStyle(pp).opacity); if (eo < .7) break; } if (!(eo >= .7)) ok = false; } /* 43t16：おじさんの不透明度が0.7未満のとき（ふわっと出る・消える途中）も、吹き出しは出さない（0.5で切ると、1コマ前後でずれて半透明の吹き出しだけが見えることがあるため余裕を持たせる） */
        }
      } catch (e) {}
      if (ok) b.style.removeProperty("visibility"); else b.style.setProperty("visibility", "hidden", "important");
      requestAnimationFrame(tick);
    })();
  }
  function peekFace(opt) {
    opt = opt || {};
    if (document.body.getAttribute("data-pop") === "quiz") return null; /* 第41版：クイズ中は顔を出さない */
    if (document.body.getAttribute("data-pop") === "info" && innerHeight <= 460 && innerWidth <= 1100) return null; /* 第43版f8（主任④）／f9（係長）：1024×481のごあんないでは、のぞきおじさんの吹き出しが「次へ」に重なるため出さない。幅1100以下かつ高さ460以下のときだけ（1280×481や1920×481では出す） */
    if (peeking && peeking.box && !peeking.box.isConnected) peeking = null;
    if (peeking || reduce || document.documentElement.classList.contains("gate-on")) return null;
    /* 走るおじさんが画面を走っている間は、走り終わるまで待ってからのぞく（のぞく回数は減らさない） */
    if (document.querySelector(".lane-runner") && (opt._lw || 0) < 10) {
      setTimeout(function () { var o3 = {}; for (var k3 in opt) o3[k3] = opt[k3]; o3._lw = (opt._lw || 0) + 1; peekFace(o3); }, 1000);
      return null;
    }
    var M = mob(), W = innerWidth, H = innerHeight;
    var s0 = M ? ((W <= 360 || H <= 620) ? 64 : 78) : 112;
    var TR = PK_TILT * Math.PI / 180;
    var pickText = opt.text || pick(PEEK);
    var texts = [pickText];
    if (!opt.text) {
      PEEK.slice().sort(function (a, b) { return a.length - b.length; }).forEach(function (t) { if (t !== pickText) texts.push(t); });
    }
    /* ---- メイン項目の矩形（文字は実寸、ボタン・数字は枠）。常駐おじさんは画像の枠 ---- */
    function textBoxes(root, pad) {
      var out = [], w, n, range, rs, i, q;
      if (!root) return out;
      w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      while ((n = w.nextNode())) {
        if (!n.nodeValue || !String(n.nodeValue).trim()) continue;
        if (n.parentElement && n.parentElement.closest && n.parentElement.closest(".sr-only, [hidden], .face-peek, .lane-runner")) continue;
        try {
          range = document.createRange(); range.selectNodeContents(n);
          rs = range.getClientRects();
          for (i = 0; i < rs.length; i++) {
            q = rs[i]; if (q.width < 2 || q.height < 2) continue;
            if (q.right < -200 || q.left > W + 200 || q.bottom < -200 || q.top > H + 200) continue;
            out.push({ left: q.left - pad, top: q.top - pad, right: q.right + pad, bottom: q.bottom + pad });
          }
        } catch (eT) {}
      }
      return out;
    }
    function elBox(el, pad) {
      var q = el.getBoundingClientRect();
      if (q.width < 2 || q.height < 2) return null;
      return { left: q.left - pad, top: q.top - pad, right: q.right + pad, bottom: q.bottom + pad };
    }
    function collectMains(pad) {
      var boxes = [], b;
      [".event-name", ".meta-date", ".meta-venue", ".brand-name", ".catchphrase"].forEach(function (sel) {
        [].forEach.call(document.querySelectorAll(sel), function (el) { boxes = boxes.concat(textBoxes(el, pad)); });
      });
      [".count-num", ".count-unit", ".count-label", ".cards-strip .card", ".cs-lead", ".hero-toc a", ".toc-line", "#sound-toggle", ".sound-toggle",
       "a[href*='line.me']", ".btn-line", "#share-line", ".line-share", ".mv-btn", ".btn-hotel", ".brand img", ".brand .logo", ".oji-ticker", "#oji-ticker", "#ot-track", ".ot-track", ".pop-close", ".av-close", ".av-nav", ".pop-nav", ".pane-nav"].forEach(function (sel) {
        [].forEach.call(document.querySelectorAll(sel), function (el) {
          if (el.closest && el.closest(".face-peek, .lane-runner")) return;
          var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
          b = elBox(el, pad); if (b) boxes.push(b);
          /* 文字の実寸（行の高さより大きいことがある）も含める */
          boxes = boxes.concat(textBoxes(el, pad));
        });
      });
      /* 第43版e（PCだけ・係長43d検算╤7）：ポップアップの中の見出し・本文・ボタン・おじさんにも顔を重ねない（庭の「絵日記」ボタン、海の見出しなど） */
      var pr = document.querySelector(".chapter.pop-on") || document.querySelector(".pop-pane:not([hidden])");
      if (pr) {
        [".ch-title", ".ch-step", ".ch-lead", ".ch-say", ".ch-place", ".g-what", ".gd-pre", ".pi-count", ".dl-title", ".qz-q", ".qz-title"].forEach(function (sel) {
          [].forEach.call(pr.querySelectorAll(sel), function (el) { boxes = boxes.concat(textBoxes(el, pad)); });
        });
        [".alb-link42", ".goal-sign", ".g-days", ".months", ".qz-c", ".dl-card", ".ep-card", ".feature-link", ".ep-more", ".oj-stand img", ".oj-bub", ".qz-oji", ".qz-bub", "video"].forEach(function (sel) {
          [].forEach.call(pr.querySelectorAll(sel), function (el) {
            var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
            b = elBox(el, pad); if (b && b.bottom > 0 && b.top < H) boxes.push(b);
          });
        });
      }
      return boxes;
    }
    var MP = 4;
    var mainsBase = collectMains(MP);
    var stageOji = document.getElementById("ojisan"), ojiFull = null, ojiMid = null, ojiNow = null, ojiCore = null;
    if (stageOji) {
      var sq = stageOji.getBoundingClientRect();
      if (sq.width > 4 && sq.height > 4) {
        ojiFull = { left: sq.left - MP, top: sq.top - MP, right: sq.right + MP, bottom: sq.bottom + MP };
        ojiNow = { left: ojiFull.left, top: ojiFull.top, right: ojiFull.right, bottom: ojiFull.bottom };
        ojiMid = { left: ojiFull.left, top: ojiFull.top, right: ojiFull.right, bottom: ojiFull.bottom };
        ojiEnv.forEach(function (e) {
          ojiFull.left = Math.min(ojiFull.left, e.l - MP - 10); ojiFull.top = Math.min(ojiFull.top, e.tp - MP - 10); ojiFull.right = Math.max(ojiFull.right, e.r + MP + 10); ojiFull.bottom = Math.max(ojiFull.bottom, e.b + MP + 10);
          ojiMid.left = Math.min(ojiMid.left, e.l - MP); ojiMid.top = Math.min(ojiMid.top, e.tp - MP); ojiMid.right = Math.max(ojiMid.right, e.r + MP); ojiMid.bottom = Math.max(ojiMid.bottom, e.b + MP);
        });
        ojiCore = { left: sq.left + sq.width * 0.14, top: sq.top, right: sq.right - sq.width * 0.14, bottom: sq.bottom };
      }
    }
    var stageBub = document.getElementById("bubble"), stageBubBox = null;
    if (stageBub && !stageBub.classList.contains("lane-hide42")) {
      var bq = stageBub.getBoundingClientRect();
      if (bq.width > 10 && bq.height > 10) stageBubBox = { left: bq.left - MP, top: bq.top - MP, right: bq.right + MP, bottom: bq.bottom + MP };
    }
    function minesFor(tier) {
      var m = mainsBase.slice();
      if (tier === 0 && ojiFull) m.push(ojiFull); else if (tier === 1 && ojiMid) m.push(ojiMid); else if (tier === 2 && ojiNow) m.push(ojiNow); else if (ojiCore) m.push(ojiCore);
      if (tier <= 3 && stageBubBox) m.push(stageBubBox);
      return m;
    }
    /* ---- 吹き出しの大きさ（台詞×文字サイズ）を測る ---- */
    var box = document.createElement("div"); box.className = "face-peek fp-l pk43"; box.setAttribute("aria-hidden", "true");
    box.style.cssText = "top:0px;left:0px;width:60px;height:50px;transform:none";
    var im = document.createElement("img"); im.src = FACE; im.alt = ""; box.appendChild(im);
    var say = document.createElement("span"); say.className = "peek-say";
    var ptx = document.createElement("span"); ptx.className = "bs-txt"; say.appendChild(ptx);
    box.appendChild(say);
    document.body.appendChild(box);
    var VAR = [
      { fs: 13, pad: "7px 12px", mw: 9.6 },
      { fs: 12, pad: "5px 10px", mw: 8.6 },
      { fs: 11, pad: "4px 8px", mw: 7.8 }
    ];
    function sizeSay(text, v) {
      /* 第43版a：のぞきの吹き出しも文節で折り返す（大きさを測る前に区切りを入れる） */
      if (window.TS43) { try { window.TS43.chunk(ptx, text); } catch (eT) { ptx.textContent = text; } } else ptx.textContent = text;
      var st = say.style;
      st.setProperty("position", "absolute", "important"); st.setProperty("left", "0px", "important"); st.setProperty("top", "0px", "important");
      st.setProperty("right", "auto", "important"); st.setProperty("bottom", "auto", "important");
      st.setProperty("margin", "0", "important"); st.setProperty("transform", "none", "important"); st.setProperty("translate", "none", "important");
      st.setProperty("width", "max-content", "important"); st.setProperty("height", "auto", "important");
      st.setProperty("max-width", v.mw + "em", "important"); st.setProperty("font-size", v.fs + "px", "important");
      st.setProperty("line-height", "1.3", "important"); st.setProperty("padding", v.pad, "important");
      st.setProperty("white-space", "normal", "important"); st.setProperty("box-sizing", "border-box", "important");
      st.setProperty("transition", "none", "important"); st.setProperty("animation", "none", "important");
      return { w: say.offsetWidth, h: say.offsetHeight };
    }
    function hit(a, list) {
      var i, r;
      for (i = 0; i < list.length; i++) { r = list[i]; if (a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top) return true; }
      return false;
    }
    /* ---- 候補を全部集める：s=顔の大きさ、bs=吹き出しの大きさ ---- */
    function candidates(s, bs, tier, ranges) {
      var ph = Math.round(s * 185 / 220), g = Math.ceil((s * (Math.cos(TR) - 1) + ph * Math.sin(TR)) / 2) + 2, vis = s * 0.62;
      var mains = minesFor(tier), out = [], sides = ["l", "r"], si, sd, y, y0 = 4, y1 = H - ph - 4, step = 6, bw = bs.w, bh = bs.h, pad = 4;
      if (ranges && ranges.y1 != null) y1 = ranges.y1;
      for (si = 0; si < 2; si++) {
        sd = sides[si];
        var fl = sd === "l" ? -s * 0.38 : W - vis;
        for (y = y0; y <= y1; y += step) {
          var face = { left: Math.max(fl, 0) - 0, top: y - g, right: Math.min(fl + s, W), bottom: y + ph + g };
          if (sd === "l") face.right = Math.min(vis + g, W); else face.left = Math.max(W - vis - g, 0);
          if (hit(face, mains)) continue;
          var mx = fl + MOUTH.x * s, my = y + MOUTH.y * ph;
          var tries = [], k, j;
          /* 横：顔の内側の縁のすぐ横。口の高さに吹き出しの横の縁が来る（しっぽは水平） */
          var bxs = sd === "l" ? vis + g + 1 : W - vis - g - 1 - bw;
          var ks = [0.5, 0.36, 0.64, 0.22, 0.78];
          for (k = 0; k < ks.length; k++) tries.push({ m: "side", bl: bxs, bt: my - ks[k] * bh, pri: 0 });
          /* 下：顔のすぐ下。口の真下あたりから上向きのしっぽ */
          var js = [0.5, 0.25, 0.75, 0.1, 0.9];
          for (j = 0; j < js.length; j++) tries.push({ m: "below", bl: mx - js[j] * bw, bt: y + ph + g + 1, pri: 0 });
          /* 上：顔のすぐ上（しっぽが長くなるので最後の手段） */
          for (j = 0; j < js.length; j++) tries.push({ m: "above", bl: mx - js[j] * bw, bt: y - g - 1 - bh, pri: 1 });
          for (k = 0; k < tries.length; k++) {
            var t = tries[k], bl = t.bl;
            if (t.m !== "side") bl = Math.max(pad, Math.min(W - pad - bw, bl));
            var B = { left: bl, top: t.bt, right: bl + bw, bottom: t.bt + bh };
            if (B.left < pad || B.right > W - pad || B.top < pad || B.bottom > H - pad) continue;
            /* 出入りの通り道（画面の縁から止まる位置まで）も含めた矩形 */
            var sw = { left: sd === "l" ? 0 : B.left, right: sd === "l" ? B.right : W, top: B.top, bottom: B.bottom };
            if (hit(sw, mains)) continue;
            /* 顔と吹き出しが重ならない（顔の矩形は傾きぶん広げてある） */
            if (B.left < face.right && B.right > face.left && B.top < face.bottom && B.bottom > face.top) continue;
            out.push({ side: sd, y: y, mode: t.m, bl: bl, bt: t.bt, pri: t.pri, s: s });
          }
        }
      }
      return out;
    }
    /* ---- 探す順番：顔の大きさ → 台詞 → 常駐おじさん・メインの吹き出しの扱い（tier） ---- */
    var chosen = null, ignoreStage = false, steps = [1, 0.85, 0.72, 0.6];
    var fixedS = opt.s, fixedSide = opt.side;
    function search(fixedY) {
      var tier, si2, ti;
      for (tier = 0; tier < 5; tier++) {
        for (si2 = 0; si2 < steps.length; si2++) {
          var s = Math.max(40, Math.round(s0 * steps[si2]));
          if (fixedS) s = fixedS;
          var vr = s >= 64 ? VAR[0] : (s >= 50 ? VAR[1] : VAR[2]);
          for (ti = 0; ti < texts.length; ti++) {
            var bs = sizeSay(texts[ti], vr);
            var cs = candidates(s, bs, tier, null);
            if (fixedSide) cs = cs.filter(function (c) { return c.side === fixedSide; });
            if (fixedY != null) cs = cs.filter(function (c) { return Math.abs(c.y - fixedY) <= 40; });
            if (!cs.length) continue;
            var best = 1e9; cs.forEach(function (c) { if (c.pri < best) best = c.pri; });
            cs = cs.filter(function (c) { return c.pri === best; });
            var ch = cs[Math.floor(Math.random() * cs.length)];
            ch.text = texts[ti]; ch.bs = bs; ch.vr = vr; ch.tier = tier; ch.s = s;
            ignoreStage = tier === 4;
            return ch;
          }
          if (fixedS) break;
        }
      }
      return null;
    }
    /* y は「このあたりが希望」。そこに空きが無ければ、ほかの高さから出す（出す回数は減らさない） */
    chosen = search(opt.y != null ? opt.y : null);
    if (!chosen && opt.y != null) chosen = search(null);
    if (!chosen) {
      /* 空きが無いときは重ねて出さない。回数を減らさないよう、すぐ別の機会に探し直す（0.7秒ごと・最大6回） */
      box.remove();
      if ((opt._retry || 0) < 6) {
        setTimeout(function () {
          if (document.hidden || document.body.classList.contains("pop-open")) return;
          var o2 = {}; for (var k2 in opt) o2[k2] = opt[k2]; o2._retry = (opt._retry || 0) + 1; peekFace(o2);
        }, 700);
      }
      return null;
    }
    /* ---- 組み立て：入れ物の位置・顔の大きさ・吹き出しの位置を決める ---- */
    var side = chosen.side, s = chosen.s, ph = Math.round(s * 185 / 220), y = chosen.y;
    var inn = side === "l" ? -s * 0.38 : W - s * 0.62, out = side === "l" ? -s - 10 : W + 10;
    box.className = "face-peek fp-" + side + " pk43 pk43-" + chosen.mode;
    box.style.cssText = "top:" + y + "px;left:0px;width:" + s + "px;height:" + ph + "px;right:auto;transform:translateX(" + out + "px)";
    var bsz = sizeSay(chosen.text, chosen.vr);
    var st = say.style;
    st.setProperty("left", Math.round(chosen.bl - inn) + "px", "important");
    st.setProperty("top", Math.round(chosen.bt - y) + "px", "important");
    st.setProperty("width", bsz.w + "px", "important"); st.setProperty("height", bsz.h + "px", "important");
    st.setProperty("max-width", "none", "important");
    st.setProperty("opacity", "0.02");
    box._pk = { mode: chosen.mode, side: side, s: s, tier: chosen.tier };
    box.setAttribute("data-pk", chosen.mode + "," + chosen.tier + "," + s);
    void box.offsetWidth;
    if (window.__fx42 && window.__fx42.paint) { try { window.__fx42.paint(); } catch (eP) {} }
    var peekText = chosen.text;
    var peekDur = Math.max(opt.dur || 0, readMs(peekText));
    var a = box.animate([
      { transform: "translateX(" + out + "px)" },
      { transform: "translateX(" + inn + "px)", offset: 0.14 },
      { transform: "translateX(" + inn + "px)", offset: 0.86 },
      { transform: "translateX(" + out + "px)" }
    ], { duration: peekDur, easing: "ease-in-out", fill: "both" });
    a.id = "fx-face-peek";
    /* 顔の傾きは画像だけ（中心まわり）。吹き出しは不透明度だけで現れ・消える */
    var tilt = (side === "l" ? 1 : -1) * PK_TILT;
    try {
      im.animate([
        { transform: "rotate(" + tilt + "deg)" },
        { transform: "rotate(" + (tilt * 0.6) + "deg)", offset: 0.14 },
        { transform: "rotate(" + (tilt * 0.3) + "deg)", offset: 0.5 },
        { transform: "rotate(" + (tilt * 0.6) + "deg)", offset: 0.86 },
        { transform: "rotate(" + tilt + "deg)" }
      ], { duration: peekDur, easing: "ease-in-out", fill: "both" });
      say.animate([
        { opacity: 0.02 }, { opacity: 0.02, offset: 0.14 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.50 }, { opacity: 0.02, offset: 0.58 }, { opacity: 0.02 }
      ], { duration: peekDur, easing: "ease-in-out", fill: "both" });
    } catch (eA) {}
    st.removeProperty("opacity");
    guardBub(say, im, 0.5);
    peeking = { box: box, anim: a, w: bsz.w, h: bsz.h };
    var stageB = ignoreStage ? stageBub : null;
    if (stageB) stageB.classList.add("lane-hide42");
    a.onfinish = function () { box.remove(); peeking = null; if (stageB) stageB.classList.remove("lane-hide42"); };
    setTimeout(aimAll, 320);
    /* 第43版a：ポップアップが開く途中に場所を決めると、あとから出てくる✕や「前へ・次へ」に重なることがある。
       止まった所で確かめ、重なっていたら引っこめて、すぐ別の場所から出し直す（回数は減らさない） */
    var t0 = Date.now(), chk = setInterval(function () {
      if (!box.isConnected) { clearInterval(chk); return; }
      var keep = [].slice.call(document.querySelectorAll(".pop-close, .av-close, .pop-nav, .av-nav")).filter(function (e) { var c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && e.getClientRects().length; });
      var mine = [box.querySelector("img"), say];
      var bad = keep.some(function (k) { var q = k.getBoundingClientRect(); return mine.some(function (m) { var r = m.getBoundingClientRect(); return r.width > 0 && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; }); });
      if (!bad) return;
      clearInterval(chk);
      try { a.cancel(); } catch (eC) {}
      box.remove(); if (peeking && peeking.box === box) peeking = null; if (stageB) stageB.classList.remove("lane-hide42");
      if (Date.now() - t0 < peekDur * 0.5 && (opt._retry || 0) < 6) { var o3 = {}; for (var k3 in opt) o3[k3] = opt[k3]; o3._retry = (opt._retry || 0) + 1; o3.text = peekText; delete o3.y; setTimeout(function () { peekFace(o3); }, 250); }
    }, 60);
    return a;
  }
  /* タップでも反応（顔の上を押したら、くすぐったがって早めに引っこむ。吹き出しの大きさ・位置は変えない：入りきる台詞のときだけ入れ替える） */
  document.addEventListener("pointerdown", function (e) {
    if (!peeking) return; var r = peeking.box.querySelector("img").getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      var sy = peeking.box.querySelector(".peek-say .bs-txt") || peeking.box.querySelector(".peek-say");
      var sayEl = peeking.box.querySelector(".peek-say");
      if (sy && sayEl) {
        var old = sy.textContent, order = TICKLE.slice().sort(function () { return Math.random() - 0.5; }), i2;
        for (i2 = 0; i2 < order.length; i2++) {
          sy.textContent = order[i2];
          if (sayEl.scrollHeight <= sayEl.clientHeight + 1 && sayEl.scrollWidth <= sayEl.clientWidth + 1) break;
          sy.textContent = old;
        }
      }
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
    if (window.__fit43 && document.documentElement.classList.contains("dev-pc")) { tx.style.fontSize = ""; b.style.fontSize = ""; return; } /* 第43版f27：PCのホームの吹き出しは typeset43.pc.js が行と幅を決める。文字は小さくしない */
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
