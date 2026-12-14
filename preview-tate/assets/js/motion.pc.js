/* 第36版：おじさんの動きを増やす。台詞が変わるたびに、場面ごとに決めた順で別の動きをする。
   ・動きは Web Animations（element.animate）で、個別の translate / rotate / scale を動かす。
     → CSS の「animation: none !important」（第32版：立ち姿を止める指定）に止められず、元の transform（反転・飛びこみ・タップの弾み）とも重ならない。
   ・各動きは animation.id = "oji-m-<名前>"。getAnimations() と位置・角度の変化で測れる。
   ・元の絵（歯を直した版）をそのまま動かす。衣装・顔は変えない。
   ・動きを減らす設定（prefers-reduced-motion）では、ごく小さくうなずくだけ（oji-m-nod）。 */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* 動きを控えめにする合図（読み上げ・検査用）：sessionStorage の hp-calm が 1 のときも、うなずくだけにする */
  try { if (sessionStorage.getItem("hp-calm") === "1") reduce = true; } catch (e) {}
  var html = document.documentElement;
  var K = {
    jump:   { d: 760, f: [{ translate: "0 0", scale: "1 1" }, { translate: "0 4px", scale: "1.06 .92", offset: .14 }, { translate: "0 -78px", scale: ".94 1.08", rotate: "-6deg", offset: .5 }, { translate: "0 0", scale: "1.05 .94", offset: .86 }, { translate: "0 0", scale: "1 1" }] },
    wave:   { d: 1000, f: [{ rotate: "0deg" }, { rotate: "-14deg", offset: .2 }, { rotate: "12deg", offset: .45 }, { rotate: "-10deg", offset: .68 }, { rotate: "6deg", offset: .86 }, { rotate: "0deg" }] },
    sway:   { d: 1300, f: [{ translate: "0 0", rotate: "0deg" }, { translate: "-26px 0", rotate: "-7deg", offset: .3 }, { translate: "26px 0", rotate: "7deg", offset: .7 }, { translate: "0 0", rotate: "0deg" }] },
    peek:   { d: 1100, f: [{ translate: "0 0", scale: "1 1", rotate: "0deg" }, { translate: "6px -8px", scale: "1.1 1.1", rotate: "5deg", offset: .35 }, { translate: "6px -8px", scale: "1.1 1.1", rotate: "5deg", offset: .65 }, { translate: "0 0", scale: "1 1", rotate: "0deg" }] },
    spin:   { d: 1100, f: [{ rotate: "0deg", scale: "1 1" }, { rotate: "180deg", scale: "1.15 1.15", translate: "0 -50px", offset: .5 }, { rotate: "360deg", scale: "1 1" }] },
    bounce: { d: 820, f: [{ translate: "0 0", scale: "1 1" }, { translate: "0 -36px", scale: ".9 1.14", offset: .25 }, { translate: "0 0", scale: "1.12 .88", offset: .5 }, { translate: "0 -6px", scale: ".97 1.04", offset: .75 }, { translate: "0 0", scale: "1 1" }] },
    tilt:   { d: 1200, f: [{ rotate: "0deg", translate: "0 0" }, { rotate: "-11deg", translate: "-4px 0", offset: .3 }, { rotate: "-11deg", translate: "-4px 0", offset: .7 }, { rotate: "0deg", translate: "0 0" }] },
    /* 第37版：大きく派手な動き（くるっと回って跳ぶ・ぐーんと大きく・横へ飛び出して戻る） */
    twirl:  { d: 1300, f: [{ translate: "0 0", rotate: "0deg", scale: "1 1" }, { translate: "0 10px", scale: "1.08 .9", offset: .12 }, { translate: "0 -90px", rotate: "360deg", scale: "1.05 1.05", offset: .55 }, { translate: "0 0", rotate: "720deg", scale: "1.06 .94", offset: .9 }, { translate: "0 0", rotate: "720deg", scale: "1 1" }] },
    zoom:   { d: 1000, f: [{ scale: "1 1", rotate: "0deg" }, { scale: "1.32 1.32", rotate: "-8deg", offset: .35 }, { scale: "1.32 1.32", rotate: "8deg", offset: .6 }, { scale: "1 1", rotate: "0deg" }] },
    dash:   { d: 1200, f: [{ translate: "0 0", rotate: "0deg" }, { translate: "-60px -20px", rotate: "-15deg", offset: .25 }, { translate: "60px -40px", rotate: "15deg", offset: .6 }, { translate: "0 0", rotate: "0deg" }] },
    nod:    { d: 420, f: [{ translate: "0 0", scale: "1 1" }, { translate: "0 -2px", scale: "1.004 1.004", offset: .5 }, { translate: "0 0", scale: "1 1" }] }
  };
  /* 場面ごとの動きの順番（台詞が変わるたびに次の動き） */
  var SETS = {
    hero:   ["twirl", "jump", "zoom", "dash", "spin", "wave", "bounce"],
    sea:    ["wave", "twirl", "peek", "bounce", "zoom", "sway"],
    fukugi: ["sway", "dash", "tilt", "jump", "twirl", "peek"],
    garden: ["bounce", "twirl", "wave", "zoom", "tilt", "spin"],
    goal:   ["jump", "zoom", "wave", "twirl", "sway", "bounce"],
    list:   ["peek", "tilt", "bounce", "wave"],
    runner: ["jump", "bounce", "sway"],
    ep1:    ["wave", "bounce", "tilt", "peek"],
    info:   ["wave", "twirl", "jump", "zoom", "tilt", "bounce"],
    gate:   ["bounce", "tilt", "wave"]
  };
  function kindOf(stand) {
    if (!stand) return null;
    if (stand.id === "ojisan") return "hero";
    if (stand.id === "oj-sea") return "sea";
    if (stand.id === "oj-dl") return "list";
    if (stand.id === "oj-dl2") return "ep1";
    if (stand.id === "pi-stand") return "info";
    if (stand.id === "runner") return "runner";
    if (stand.classList) {
      if (stand.classList.contains("oj-s2")) return "fukugi";
      if (stand.classList.contains("oj-garden")) return "garden";
      if (stand.classList.contains("oj-goal")) return "goal";
      if (stand.classList.contains("ep-ojisan")) return "ep1";
      if (stand.classList.contains("gate-oji")) return "gate";
    }
    return "hero";
  }
  function moverOf(stand) { return stand && stand.tagName !== "IMG" && stand.querySelector && stand.querySelector("img") ? stand.querySelector("img") : stand; }
  var counters = new WeakMap();
  function play(stand, name) {
    var el = moverOf(stand); if (!el || !el.animate) return null;
    var k = K[name]; if (!k) return null;
    if (!el.style.transformOrigin) el.style.transformOrigin = "50% 100%";
    try { el.getAnimations().forEach(function (a) { if (a.id && a.id.indexOf("oji-m-") === 0) a.cancel(); }); } catch (e) {}
    var frames = k.f;
    /* 第40版 3)：第1画面のおじさん（#ojisan）は、自分の枠の中で動く（横へ飛び出さない・カード／吹き出し／下のボタンに入らない）。
       横の移動はなし、上下は少しだけ、大きさは 1.04 倍まで。回転はそのまま */
    if (el.id === "ojisan") {
      var mobi = true, upMax = mobi ? -4 : -40, scMax = mobi ? 1.02 : 1.04;
      frames = k.f.map(function (f) {
        var g = {}; for (var q in f) g[q] = f[q];
        if (g.translate) { var v = String(g.translate).split(/\s+/), y = parseFloat(v[1] || 0) || 0; g.translate = "0px " + Math.min(0, Math.max(upMax, y)) + "px"; }
        if (g.scale) { var s = String(g.scale).split(/\s+/).map(function (n) { return Math.min(scMax, parseFloat(n) || 1); }); g.scale = s.join(" "); }
        if (g.rotate) { var r = parseFloat(g.rotate) || 0, lim = mobi ? 4 : 6; if (Math.abs(r) > lim) g.rotate = (Math.abs(r) >= 300 ? 0 : (r > 0 ? lim : -lim)) + "deg"; }
        return g;
      });
    }
    /* 第43版e（PC・やすさん「メイン項目に重ねない」）：PCで大きくした、ポップアップの中のおじさん（日時と会場・海・クイズ）は、
       動いても題・本文・ボタンに重ならないよう、横の移動・上への跳ね・回転・拡大の幅を小さくする（動きの種類は減らさない） */
    var inPop = document.documentElement.classList.contains("dev-pc") && el.closest && el.closest("#pop-info,#pop-quiz,#ch-sea,#pop-sea");
    if (inPop) {
      var xm = 4, ym = -8, rm = 4, sm = 1.0; if (el.closest("#pop-quiz")) { xm = 3; ym = -2; rm = 3; sm = 1.0; } else if (el.closest("#ch-sea,#pop-sea")) { xm = 4; ym = -4; rm = 3; sm = 1.0; }
      frames = frames.map(function (f) {
        var g = {}; for (var q in f) g[q] = f[q];
        if (g.translate) { var v = String(g.translate).split(/\s+/), x = parseFloat(v[0] || 0) || 0, y = parseFloat(v[1] || 0) || 0; g.translate = Math.max(-xm, Math.min(xm, x)) + "px " + Math.max(ym, Math.min(0, y)) + "px"; }
        if (g.scale) { var s2 = String(g.scale).split(/\s+/).map(function (n) { var t = parseFloat(n) || 1; return Math.max(0.94, Math.min(sm, t)); }); g.scale = s2.join(" "); }
        if (g.rotate) { var r2 = parseFloat(g.rotate) || 0; g.rotate = (Math.abs(r2) >= 300 ? 0 : Math.max(-rm, Math.min(rm, r2))) + "deg"; }
        return g;
      });
    }
    var a = el.animate(frames, { duration: k.d, easing: "cubic-bezier(.35,0,.3,1)", composite: "replace" });
    a.id = "oji-m-" + name;
    el.setAttribute("data-move", name);
    return a;
  }
  function next(stand) {
    var kind = kindOf(stand), set = reduce ? ["nod"] : (SETS[kind] || SETS.hero);
    var n = counters.get(stand) || 0; counters.set(stand, n + 1);
    return play(stand, set[n % set.length]);
  }
  document.addEventListener("oji:say", function (e) {
    var t = e.detail && e.detail.talker; if (!t) return;
    var stand = t.poke || null; if (!stand) return;
    next(stand);
  });
  /* 入口（不参加も含む）のおじさん：台詞はないので、数秒ごとに順に動く */
  var gate = document.querySelector(".gate-oji");
  if (gate) setInterval(function () { if (document.hidden) return; var r = gate.getBoundingClientRect(); if (r.width > 2 && r.bottom > 0 && r.top < innerHeight) next(gate); }, 3200);
  window.__ojiMove = { sets: SETS, kinds: Object.keys(K), play: play, next: next, kindOf: kindOf, moverOf: moverOf, refresh: function () {} };

  /* 初回だけ：指マークで吹き出しを指して、タップすると次の台詞になることを教える（2回目以降は出さない） */
  function guide() {
    var b = document.getElementById("bubble"); if (!b) return;
    try { if (localStorage.getItem("hp-tap-guide") === "1") return; } catch (e) {}
    var f = document.createElement("span"); f.className = "tap-finger"; f.setAttribute("aria-hidden", "true"); f.textContent = "\uD83D\uDC46";
    var tip = document.createElement("span"); tip.className = "tap-tip"; tip.setAttribute("aria-hidden", "true"); tip.textContent = "タップで次の一言";
    b.appendChild(f); b.appendChild(tip);
    try { localStorage.setItem("hp-tap-guide", "1"); } catch (e) {}
    var gone = false; function off() { if (gone) return; gone = true; f.remove(); tip.remove(); }
    b.addEventListener("click", off, { once: true }); setTimeout(off, 12000);
  }
  var tries = 0, iv = setInterval(function () {
    tries++; if (tries > 120) { clearInterval(iv); return; }
    if (html.classList.contains("gate-on")) return;
    clearInterval(iv); setTimeout(guide, 1800);
  }, 500);
})();
