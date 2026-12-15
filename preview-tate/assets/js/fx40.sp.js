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
  try { var __pre = new Image(); __pre.decoding = "async"; __pre.src = RUN; if (__pre.decode) __pre.decode().catch(function () {}); } catch (e) {} /* 43t15：走るおじさんの絵を先に読み込み・展開しておく */
  var jump = document.querySelector('link[rel=preload][href*="oji_jump"]');
  var LINES = ["いってきまーす！", "走るよー！", "沖縄まで、ひとっ走り！", "待っててねー！", "はいさーい！"];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var running = false;
  /* 第43版f21：走るおじさんと、つぼみの飛び出しが重ならないようにする（順番を逆に：飛び出しを出す側が、走るおじさんの位置を先に見る）。
     ・開いているつぼみ（.is-open）ごとに範囲（つぼみの左36px〜右10px、飛び出しの絵の箱があればその分も）を決める
     ・毎フレーム（requestAnimationFrame）、走るおじさんの絵がその範囲の手前に着くまでは走らせ、着いたら一時停止。すでに範囲にかかっていたら、範囲の手前まで戻して止める
     ・飛び出しが閉じたら（is-open が外れたら）また走らせる。おじさんは消さない */
  var cur = null;
  function budZone(bd, withPop, force) {
    var r = bd.getBoundingClientRect(), l = r.left - 36, rt = r.right + 10;
    if (withPop) [].forEach.call(bd.querySelectorAll(".fx-budpop"), function (pp) {
      if (!force && +getComputedStyle(pp).opacity < 0.05) return;
      [pp, pp.querySelector("img")].forEach(function (e) { if (!e) return; var q = e.getBoundingClientRect(); if (q.width < 1) return; l = Math.min(l, q.left - 6); rt = Math.max(rt, q.right + 6); });
    });
    return { l: l, r: rt };
  }
  /* 第43版f24：走るおじさんの速さは、ふだん（1倍）の 1.5 倍までにする。向きを変えるときも、速さをなめらかに変える（瞬間移動しない・止まらない・向きと逆に動かない）。
     ・タップした飛び出しは、おじさんが近くにいなければすぐ出して、ふつうの長さ（readMs）だけ見せる。
     ・飛び出しが引っこむまでに範囲へ着かない速さまで、なめらかに落とす（いちばん遅くて MINR 倍）
     ・それでも間に合わないとき：まだ画面の外（左）にいるなら、画面の外で出番を待つ。画面に出ているなら、なめらかに向きを変え（絵を左右反転）、ふつうの歩きで左へ引き返して、画面の外で待つ。飛び出しが引っこんだら、また右向きで走る
     ・咲いた瞬間に、おじさんがもう範囲にいる（またはすぐ手前で止まりきれない）ときは、速さを上げて避けるのではなく、飛び出しを出す側を、おじさんが範囲を出るまで待たせる（長くても 1.8 秒。出したあとは、ふつうの長さだけ見せる）。
       範囲に半分以上入っているおじさんは、前を向いたまま 1.5 倍までで抜け、そうでないおじさんは引き返す
     ・速さの変え方は、1フレームではなく時間あたりで決める（iPhone で重いときもゆっくり変わりすぎない）
     以前（f23）は、引き返しの出だしを 5.85 倍・駆け抜けを 4 倍にして避けたため、左へ一気に飛んで見えた */
  var MINR = 0.35, MAXR = 1.3, FWDR = 1.5, BACKR = -1, ACC = 6, ACCUP = 3, WAITMAX = 1800;
  function setRate(c, r) {
    c.rate = r;
    if (Math.abs(c.a.playbackRate - r) < 0.005) return;
    try { if (c.a.updatePlaybackRate) c.a.updatePlaybackRate(r); else c.a.playbackRate = r; } catch (e) { c.a.playbackRate = r; }
    try { if (c.bob) { if (Math.abs(r) < 0.02) c.bob.pause(); else { c.bob.playbackRate = Math.max(0.5, Math.min(1.2, Math.abs(r))); if (c.bob.playState === "paused") c.bob.play(); } } } catch (e2) {}
  }
  function face(c, back) {
    if (c.back === back) return; c.back = back;
    c.im.style.scale = back ? "-1 1" : "";
  }
  /* 待たせていた飛び出しを出す。飛び出しの出る動き（CSS の fx-budpop、2.6秒）は待っている間も進んでしまうので、出すときに最初からやり直す */
  function showPop(bd, P) {
    if (!P.show) return; P.show();
    var pp = bd.querySelector(".fx-budpop");
    if (pp) { var ps = [pp].concat([].slice.call(pp.querySelectorAll(".fx-say"))); ps.forEach(function (e) { e.style.animation = "none"; }); void pp.offsetWidth; ps.forEach(function (e) { e.style.animation = ""; }); } /* 43t16：吹き出しの見える時間（fx-budsay43）も一緒に最初から */
  }
  function guardRunner(fresh) {
    var c = cur; if (!c || !c.a || !c.im.isConnected) return false;
    var ib = c.im.getBoundingClientRect(), fr = c.fr.getBoundingClientRect(), now = performance.now(), want = 1, slow = false, esc = null;
    var dt = Math.max(0, Math.min(250, now - (c.lastG || now))); c.lastG = now;
    var rate = c.rate; if (rate == null || isNaN(rate)) { rate = c.a.playbackRate; if (rate == null || isNaN(rate)) rate = 1; }
    var off = fr.right <= -2;                         /* 吹き出しも絵も、画面の左の外 */
    var ds = rate > 0 ? rate * rate / (2 * ACC) * c.spd * 1000 : 0; /* いまの速さからなめらかに止まるまでに進む距離 */
    [].forEach.call(document.querySelectorAll(".fx-bud.is-open"), function (bd) {
      var P = bd._pop; if (!P || P.closed) return;
      var z = budZone(bd, true, true);
      if (ib.left >= z.r) { if (P.waiting) showPop(bd, P); return; } /* もう通り過ぎた */
      var d = z.l - ib.right - 4 - ds;                /* 範囲の手前まで、止まれる余裕を引いて、あと何px */
      if (c.esc) esc = c.esc;
      else if (d <= 0 && (P.waiting || now - P.t0 < 250)) {   /* 咲いた瞬間に、もう範囲の中・すぐ手前 */
        if (!P.waiting && !P.wt && P.wait) { P.wait(); P.wt = now; }
        esc = (z.r - ib.left < ib.right + ds - z.l) ? "fwd" : "back";
      }
      if (P.waiting) {
        if ((d > 0 && esc === "back") || off || (P.wt && now - P.wt > WAITMAX)) { showPop(bd, P); }
        else return;
      }
      if (esc) return;
      var rem = P.closeAt - now + 200;
      if (rem <= 0) return;
      if (d <= 0) { esc = (z.r - ib.left < ib.right + ds - z.l) ? "fwd" : "back"; return; }   /* 範囲へかかってしまう：なめらかに避ける */
      var need = d / (c.spd * rem);
      if (need >= 1) return;
      slow = true;
      if (need >= MINR) { want = Math.min(want, need); return; }
      esc = "back";                                   /* ゆっくりでも間に合わない */
    });
    c.esc = esc;
    var target, nr;
    if (esc === "fwd") { target = FWDR; }
    else if (esc === "back") { target = off ? 0 : BACKR; }
    else {
      if (!slow) { var lag = (now - c.t0) - (c.a.currentTime || 0); want = lag > 40 ? MAXR : 1; }
      target = want;
    }
    if (fresh) nr = target;
    else if (off && esc === "back") nr = 0;           /* 画面の外：そこで出番を待つ（見えない） */
    else if (off && rate <= 0.05) nr = Math.max(MINR, Math.min(target, 1)); /* 待っていたところから、すぐ歩き出す（まだ画面の外） */
    else {
      var up = (target > rate && rate > 0.05) ? ACCUP : ACC;
      nr = rate + Math.max(-ACC * dt / 1000, Math.min(up * dt / 1000, target - rate));
      if (target < rate && nr < target) nr = target;
      if (target > rate && nr > target) nr = target;
    }
    nr = Math.max(BACKR * 1.5, Math.min(FWDR, nr));   /* 速さの上限：ふだんの 1.5 倍 */
    if (nr < 0) {                                     /* 逆向きに走って、走り出しの位置（画面の外）まで戻ったら、そこで止める（走り出しの位置を過ぎると、走りが終わってしまう）。次のフレームまでに過ぎないよう、残りの時間で速さを抑える */
      var room = (c.a.currentTime || 0) - 30;
      nr = room <= 0 ? 0 : Math.max(nr, -room / Math.max(dt, 16));
    }
    face(c, nr < -0.01 || (c.back && nr < 0.01));      /* 向きは、動く向きに合わせて、止まるあたり（速さ0）で替える */
    setRate(c, nr);
    return slow || !!esc;
  }
  /* つぼみ b の範囲に、走るおじさんが ms ミリ秒以内に入る（または入っている）か */
  function runnerNear(b, ms) {
    var c = cur; if (!c || !c.im.isConnected) return false;
    var z = budZone(b, false), ib = c.im.getBoundingClientRect();
    return ib.left < z.r && ib.right + c.spd * Math.max(1, c.a.playbackRate || 1) * ms > z.l;
  }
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
    var __ra = null; im.addEventListener("error", function () { try { if (__ra) __ra.cancel(); } catch (e) {} try { r.remove(); } catch (e) {} running = false; cur = null; done(); }); /* 43t15：絵が読めなかったときは、吹き出しだけが走らないよう、走りごと取りやめる */
    var s = document.createElement("span"); s.className = "lane-say";
    var laneText = pick(LINES);
    var tx = document.createElement("span"); tx.className = "bs-txt"; tx.textContent = laneText; s.appendChild(tx);
    s.setAttribute("data-tail", "r");
    /* 吹き出しは走るおじさんの左に置き、右端の音ボタンへ先に重ならない */
    r.appendChild(s); r.appendChild(im);
    /* 第42版v：吹き出しは走るおじさんの頭の高さで、体のすぐ左（絵の左端の透明な余白ぶん重ねて詰める）。おじさんと吹き出しは一つの枠で一緒に走る */
    s.style.marginRight = "0px"; /* 第43版f14：絵の余白に食い込まない */
    /* 絵文字が台詞の「沖」などに重ならないよう、通り道の吹き出しより後ろへ */
    [].slice.call((lane && lane.querySelectorAll(".fx-emo")) || []).forEach(function (em) { em.style.zIndex = "0"; });
    s.style.zIndex = "2"; r.style.zIndex = "3"; s.style.transition = "none"; s.style.opacity = "0"; /* 43t8：見張りが始まる前の数コマ、吹き出しが出てすぐ消えないよう、最初は消しておく */
    var fs = Math.max(10, Math.min(15, Math.floor(h * 0.36))); s.style.fontSize = fs + "px"; if (h < 50) { s.style.padding = "3px 9px"; }
    /* 第42版（やすさん14:13）：走るおじさんと吹き出しは音ボタン・LINEボタンより最前面。手前で切って隠さない（通過中の重なりは許す）。
       body 直下に position:fixed で置き、通り道（.run-lane）の位置に合わせる */
    var lr2 = lane.getBoundingClientRect();
    r.style.cssText = "position:fixed;left:0;bottom:" + Math.round(innerHeight - lr2.bottom + 3) + "px;z-index:2147483100;pointer-events:none";
    document.body.appendChild(r);
    var mainB = document.getElementById("bubble");
    (function tick() {
      if (!r.isConnected) { if (mainB) mainB.classList.remove("lane-hide42"); return; }
      var sb = s.getBoundingClientRect();
      var lq = lane.getBoundingClientRect(); var nb = Math.round(innerHeight - lq.bottom + 3) + "px"; if (r.style.bottom !== nb) r.style.bottom = nb;
      /* 第43版f14：走るおじさんの吹き出しが、音ボタン・第1画面のおじさんに1pxでも重なる間だけ、その吹き出しを薄く消す（通り過ぎるとまた出る。走る動き・おじさんはそのまま） */
      try {
        var lspd = (cur && cur.fr === r && cur.spd > 0) ? cur.spd * Math.max(1, (cur.a && cur.a.playbackRate) || 1) : (innerWidth + 300) / 5200;
        /* 43t9：吹き出しは「待つ(0)→出ている(1)→おしまい(2)」の3つだけ。出す前に、この先1.05秒の通り道が空いているのを確かめ、
           いったん出したら、端に近づくまで（または急に何かが重なるまで）出し続ける。消したあとは、その走りでは二度と出さない（出たり消えたりしない） */
        var stt = s.__st || 0, lead = lspd * 520 + 6; /* 端では、消え終わりに 0.3秒＋重い画面での遅れ 0.2秒 を見込む */
        /* 375×553：吹き出しの上が、すぐ上のメニューに触れないよう、触れる分だけ下へ下げる */
        var mnb = document.querySelector(".menu43-open"), dy0 = s.__dy || 0;
        if (mnb && mnb.getClientRects().length) { var mq0 = mnb.getBoundingClientRect(), nat = sb.top - dy0; if (nat < mq0.bottom + 4 && sb.bottom - dy0 > mq0.top) { var dy1 = Math.ceil(mq0.bottom + 4 - nat); if (dy1 !== dy0 && dy1 <= 9) { s.__dy = dy1; s.style.translate = "0 " + dy1 + "px"; sb = s.getBoundingClientRect(); } } }
        var ext = stt === 0 ? lspd * 700 : 0; /* 43t11：先を見る長さを1.05秒→0.7秒にして、一度も出ずに終わる回を減らす（出たら最低0.7秒は出ている） */
        var hitR = function (q) { return q.width > 2 && sb.right + 14 + ext > q.left && sb.left < q.right + 3 && sb.bottom > q.top - 3 && sb.top < q.bottom + 3; };
        var sbHit = ["sound-toggle", "ojisan", "bubble"].some(function (id) { var e = document.getElementById(id); if (!e || e.offsetParent === null && id !== "sound-toggle") return false; if (id === "bubble" && (e.classList.contains("peek-hide43") || e.classList.contains("bud-hide43"))) return false; return hitR(e.getBoundingClientRect()); }); /* 右向きのしっぽの分（約14px）も入れる */
        if (!sbHit && mnb && mnb.getClientRects().length) sbHit = hitR(mnb.getBoundingClientRect()); /* 43t9：メニューのボタンにも触れない */
        if (!sbHit) sbHit = [].some.call(document.querySelectorAll(".fx-budpop img, .face-peek img"), function (e) { var q = e.getBoundingClientRect(); if (stt === 0) return q.width > 2 && sb.bottom > q.top - 3 && sb.top < q.bottom + 3; return hitR(q); });
        if (!sbHit && mainB && mainB.offsetParent !== null) { var mb = mainB.getBoundingClientRect(), ib = im.getBoundingClientRect(); sbHit = ib.right + ext > mb.left && ib.left < mb.right && ib.bottom > mb.top && ib.top < mb.bottom; }
        if (!sbHit) sbHit = sb.left < 10 || sb.right > innerWidth - 10 - lead - (stt === 0 ? lspd * 700 : 0) || sb.width < 4;
        /* 43t15：おじさんの絵が、読み込めていない・画面に（全部）入っていない・大きさ0のときは、吹き出しだけを出さない（吹き出しは、おじさんが見えている間だけ） */
        if (!sbHit) { var ib0 = im.getBoundingClientRect(); if (!(im.complete && im.naturalWidth > 0) || ib0.width < 2 || ib0.height < 2 || ib0.left < -1 || ib0.right > innerWidth + 1 || ib0.bottom <= 0 || ib0.top >= innerHeight) sbHit = true; }
        if (stt === 0 && !sbHit) { s.__st = 1; s.style.transition = "opacity .3s ease"; s.style.opacity = ""; }
        else if (stt === 1 && sbHit) { s.__st = 2; s.style.transition = "opacity .3s ease"; s.style.opacity = "0"; }
        else if (stt === 0) { s.style.transition = "none"; s.style.opacity = "0"; }
        s.style.visibility = "";
      } catch (eH) {}
      /* 第43版f15：メインの吹き出しは、走るおじさんのために消さない。走る側（吹き出し）の方を、上の判定で消す。
         走るおじさんの絵が（余白なしで）メインの吹き出しに触れるときも、走る側の吹き出しを消す */
      /* 第43版f20：つぼみから飛び出したおじさんと、走るおじさんの絵が（見えている範囲で）重ならないようにする。
         走るおじさんは消さない。飛び出しの手前で待ち、飛び出しが引っこんだらまた走る。飛び出しと重なっていたときは、数十px だけ手前へ戻す */
      try {
        guardRunner(); /* 第43版f21：毎フレーム、飛び出しの範囲に入らないよう見張る（下の guardRunner） */
      } catch (eP) {}
      requestAnimationFrame(tick);
    })();
    /* 43t8：長い台詞の吹き出しでも、はっきり見える時間（不透明度0.5以上）を0.8秒以上にする。
       見える区間＝左端から入りきってから、右端の手前（0.3秒で消え終わる距離）まで。足りないときは字を少し小さくし、それでも足りなければ走る速さを落とす */
    var sbw0 = s.getBoundingClientRect().width || 0, laneW = innerWidth;
    if (sbw0 > laneW - 150) { var fs0 = parseFloat(s.style.fontSize) || 15, fs1 = Math.max(10, Math.floor(fs0 * (laneW - 150) / sbw0)); if (fs1 < fs0) { s.style.fontSize = fs1 + "px"; sbw0 = s.getBoundingClientRect().width || sbw0; } }
    var laneDur = Math.max(5200, readMs(laneText));
    var w = Math.max(h * 313 / 440 + 150, r.offsetWidth || 0);
    var spdMax = Math.max(0.03, (laneW - 30 - sbw0) / 1750); /* px/ms。不透明な時間 ≒ (幅-30-吹き出し)/速さ - 300ms ≥ 1200ms */
    if ((laneW + 44 + w) / laneDur > spdMax) laneDur = Math.min(16000, (laneW + 44 + w) / spdMax); /* 第43版f21：走る枠（吹き出し＋絵）の実際の幅。台詞が長いと150pxでは足りず、出だしで絵が画面に出ていた（左の飛び出しと重なっても戻る先がなかった） */
    var a = r.animate([
      { transform: "translateX(" + (-w - 34) + "px)" }, /* 第43版f20：出だしの絵の左が画面に34px出ていた（左端のつぼみのポップと重なる）ので、34px手前から走り出す */
      { transform: "translateX(" + (innerWidth + 10) + "px)" }
    ], { duration: laneDur, easing: "linear" });
    var bob = im.animate([{ transform: "translateY(0)" }, { transform: "translateY(-5px)" }, { transform: "translateY(0)" }], { duration: 360, iterations: Infinity });
    a.id = "fx-lane-run";
    __ra = a;
    cur = { a: a, im: im, fr: r, bob: bob, t0: performance.now(), spd: (innerWidth + 44 + w) / laneDur };
    try { guardRunner(true); } catch (eS) {} /* 第43版f22：走り出す時点で、開いている飛び出しがあれば速さを先に決める */
    a.onfinish = function () {
      r.remove(); running = false; cur = null;
      if (mainB) mainB.classList.remove("lane-hide42");
      done();
    };
  }
  window.__fx40 = { run: run, guard: guardRunner, near: runnerNear };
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
    /* 第43版f14：つぼみからおじさんが飛び出している間は、のぞき顔を出さずに少し後で出す（回数は減らさない） */
    if (document.querySelector(".fx-budpop") && (opt._bw || 0) < 8) { var ob = {}; for (var kb in opt) ob[kb] = opt[kb]; ob._bw = (opt._bw || 0) + 1; setTimeout(function () { peekFace(ob); }, 900); return null; }
    opt = opt || {};
    if (document.body.getAttribute("data-pop") === "quiz") return null; /* 第41版：クイズ中は顔を出さない */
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
      [".menu43-open", ".count-num", ".count-unit", ".count-label", ".countdown", ".toc-smile", ".goal-sign", ".gs-date", ".gs-venue", ".cards-strip .card", ".cs-lead", ".hero-toc a", ".toc-line", "#sound-toggle", ".sound-toggle",
       "a[href*='line.me']", ".btn-line", "#share-line", ".line-share", ".mv-btn", ".btn-hotel", ".brand img", ".brand .logo", ".oji-ticker", "#oji-ticker", "#ot-track", ".ot-track", ".pop-close", ".av-close", ".av-nav", ".pop-nav", ".pane-nav", ".ch-title", ".ch-lead", ".months", ".oj-bub", ".oj-stand img", ".pi-stand img"].forEach(function (sel) {
        [].forEach.call(document.querySelectorAll(sel), function (el) {
          if (el.closest && el.closest(".face-peek, .lane-runner")) return;
          var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
          b = elBox(el, pad); if (b) boxes.push(b);
          /* 文字の実寸（行の高さより大きいことがある）も含める */
          boxes = boxes.concat(textBoxes(el, pad));
        });
      });
      return boxes;
    }
    var MP = 4;
    var mainsBase = collectMains(MP);
    /* 43t8：走るおじさんが走っている間は、その吹き出しの通り道（横いっぱい）に顔を出さない（出てすぐ吹き出しが消えるのを防ぐ） */
    try { [].forEach.call(document.querySelectorAll(".lane-runner .lane-say"), function (ls) { var q = ls.getBoundingClientRect(); if (q.width > 2) mainsBase.push({ left: -9999, top: q.top - 6, right: 9999, bottom: q.bottom + 6 }); }); } catch (eL) {}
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
      /* 第43版f15：第1画面の吹き出しに重ねる最後の手段（tier 4）は、探し直しを何度か繰り返してもだめだったときだけ使う（メインの吹き出しを消す時間を減らす） */
      for (tier = 0; tier < 4; tier++) { /* 第43版f21：メインの吹き出しに重ねる tier 4 は使わない（吹き出しを隠さないため） */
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
      if ((opt._retry || 0) < 8) {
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
    /* 第43版f21：tier 4（メインの吹き出しに重ねる最後の手段）でも、メインの吹き出しは隠さない。重なったら、のぞく顔の側を引っこめて出し直す（下の peekOnStage） */
    var stageB = null;
    if (stageB) stageB.classList.add("peek-hide43");
    a.onfinish = function () { box.remove(); peeking = null; if (stageB) stageB.classList.remove("peek-hide43"); };
    setTimeout(aimAll, 320);
    /* 第43版a：ポップアップが開く途中に場所を決めると、あとから出てくる✕や「前へ・次へ」に重なることがある。
       止まった所で確かめ、重なっていたら引っこめて、すぐ別の場所から出し直す（回数は減らさない） */
    var peekOnStage = false;
    var t0 = Date.now(), chk = setInterval(function () {
      if (!box.isConnected) { clearInterval(chk); return; }
      var keep = [].slice.call(document.querySelectorAll(".pop-close, .av-close, .pop-nav, .av-nav, .oj-bub, .ch-title, .ch-lead, .months, .dl-card")).filter(function (e) { var c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && e.getClientRects().length; });
      /* 第43版f14：のぞく顔・吹き出しが、第1画面の吹き出しに重なる間は、第1画面の吹き出しを（走るおじさんのときと同じように）一時的に引っこめる */
      try {
        var sb = document.getElementById("bubble");
        if (sb && !stageB) {
          var q2 = sb.getBoundingClientRect();
          var ov = [box.querySelector("img"), say].some(function (m) { var r = m.getBoundingClientRect(); return r.width > 0 && r.left < q2.right + 2 && r.right > q2.left - 2 && r.top < q2.bottom + 2 && r.bottom > q2.top - 2; });
          if (ov) peekOnStage = true; /* 第43版f15：メインの吹き出しを消さず、のぞく顔の側を引っこめて別の場所から出し直す */
        }
      } catch (eS) {}
      /* 第43版f14：顔が止まって吹き出しが見えている間に、吹き出しが画面の左右の端から少しでも出ていたら、内側へ寄せる */
      try {
        var sr = say.getBoundingClientRect(), mL = parseFloat(say.style.translate) || 0;
        if (sr.width) {
          var L0 = sr.left - mL, need = 0;
          if (L0 < 3) need = 3 - L0; else if (L0 + sr.width > innerWidth - 3) need = (innerWidth - 3) - (L0 + sr.width);
          if (Math.abs(need - mL) > 0.5) say.style.translate = need + "px 0px";
        }
      } catch (eE) {}
      var mine = [box.querySelector("img"), say];
      var bad = peekOnStage || keep.some(function (k) { var q = k.getBoundingClientRect(); return mine.some(function (m) { var r = m.getBoundingClientRect(); return r.width > 0 && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; }); });
      if (!bad) return;
      clearInterval(chk);
      try { a.cancel(); } catch (eC) {}
      box.remove(); if (peeking && peeking.box === box) peeking = null; if (stageB) stageB.classList.remove("peek-hide43");
      if ((Date.now() - t0 < peekDur * 0.5 || peekOnStage) && (opt._retry || 0) < 8) { var o3 = {}; for (var k3 in opt) o3[k3] = opt[k3]; o3._retry = (opt._retry || 0) + 1; o3.text = peekText; delete o3.y; setTimeout(function () { peekFace(o3); }, 250); }
    }, 30);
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
  function lay(el) {
    var x = 0, y = 0, e = el;
    while (e) { x += e.offsetLeft || 0; y += e.offsetTop || 0; e = e.offsetParent; }
    return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight, width: el.offsetWidth, height: el.offsetHeight };
  }
  function fitBubble() {
    if (!mob()) return;
    var st = document.getElementById("stage"), b = document.getElementById("bubble"), tx = document.getElementById("bubble-text");
    if (!st || !b || !tx) return;
    var key = tx.textContent + "|" + innerWidth + "x" + innerHeight;
    if (b._fitKey === key) return; b._fitKey = key;
    tx.style.removeProperty("font-size"); b.style.removeProperty("font-size");
    var fs = parseFloat(getComputedStyle(b).fontSize) || 15, n = 0;
    /* 第41版hotfix：本文だけでなく吹き出し全体（「タップで次へ」を含む）が場所に収まるまで少し小さくする
       第43版f14：CSS側の文字の大きさが !important のため、ここでの縮小が効いていなかった。important で入れ、おじさんの絵の左端にもかからない幅まで縮める */
    var oj = document.getElementById("ojisan");
    function over() {
      if (b.offsetHeight > st.clientHeight + 1 || b.scrollWidth > st.clientWidth + 1) return true;
      /* 第43版f22：おじさんの踊り・吹き出しの拡大の動き（transform）の途中で測ると、そのときの形で字の大きさが決まり、
         台詞を速く替えたときにエンジンごとに字の大きさ（改行）が変わった。動きを含まない配置の位置（offsetLeft の合計）で比べる */
      if (oj) { var orr = lay(oj), brr = lay(b); if (orr.width > 4 && brr.right > orr.left - 1 && brr.left < orr.left) return true; }
      return false;
    }
    var meta = b.querySelector(".bub-meta"); if (meta) meta.style.removeProperty("display");
    while (over() && fs > 12 && n < 12) { fs -= 0.75; b.style.setProperty("font-size", fs + "px", "important"); tx.style.setProperty("font-size", fs + "px", "important"); n++; }
    /* それでも場所に入らないときだけ「タップで次へ」を省く（低い画面の元の決まりと同じ。タップで次へ進む動きは同じ） */
    /* 第43版t16(8)：幅320（359px以下）では「タップで次へ」と点線を省かない（やすさんの決まり：吹き出しには必ずタップで次へ進むことを示す） */
    if (over() && meta && innerWidth > 359) meta.style.setProperty("display", "none", "important");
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
