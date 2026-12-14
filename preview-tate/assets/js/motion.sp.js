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

  /* 第43版f14：おじさんの動きが、吹き出しに当たらない範囲だけで動くようにする（動きの種類は減らさない・振り幅だけ詰める）。
     動きの途中の絵の外枠（回す・大きくする・ずらす）を細かく測り、吹き出し（出きった大きさ）に触れるなら、触れない大きさまで縮めて流す。
     回転が300度以上の動き（くるっと回る）は、回ると吹き出しに入るときだけ回転を止めて、跳ぶ・大きくなる動きは残す。 */
  function visB(e) { for (var p = e; p && p.nodeType === 1; p = p.parentElement) { var c = getComputedStyle(p); if (c.display === "none" || c.visibility === "hidden") return false; if (p !== e && parseFloat(c.opacity) < 0.05) return false; } return true; } /* 吹き出し自身は「ポンと出る」最初に透明なので、透明さでは外さない */
  function finalRect(b) {
    var r = b.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
    if (!w || !h || !r.width) return r;
    var sx = r.width / w, sy = r.height / h;
    if (sx > 0.97 && sy > 0.97 && sx < 1.03 && sy < 1.03) return r;
    var o = (getComputedStyle(b).transformOrigin || "0 0").split(/\s+/), ox = parseFloat(o[0]) || 0, oy = parseFloat(o[1]) || 0;
    var L = r.left - ox * (1 - sx), T = r.top - oy * (1 - sy);
    return { left: L, top: T, right: L + w, bottom: T + h, width: w, height: h };
  }
  function bubblesFor(el) {
    var out = [];
    [].forEach.call(document.querySelectorAll("#bubble, .bubble, .oj-bub, .peek-say, .lane-say, .fx-say, #ep-bubble"), function (b) {
      if (b.contains(el) || (b.parentElement && b.parentElement.closest(".bubble, .oj-bub, .peek-say, .lane-say, .fx-say"))) return;
      if (!visB(b)) return; var r = finalRect(b); if (r.width < 8 || r.height < 8) return;
      /* 第43版f14：第1画面の吹き出しは、文字が出きると右へ伸びるので、おじさんの枠の手前まで伸びたものとして測る */
      if (b.id === "bubble") { var pic = el.closest && el.closest(".oji-pic"); if (pic) { var pl = pic.getBoundingClientRect().left - 4; if (pl > r.right && pl - r.right < 90) r = { left: r.left, top: r.top, right: pl, bottom: r.bottom, width: pl - r.left, height: r.height }; } }
      out.push(r);
    });
    return out;
  }
  function pv(f, key, rest) {
    if (f[key] == null) return null;
    var v = String(f[key]).split(/\s+/).map(parseFloat); if (key === "rotate") return [v[0] || 0];
    return [isNaN(v[0]) ? rest : v[0], isNaN(v[1]) ? (key === "scale" ? (isNaN(v[0]) ? rest : v[0]) : rest) : v[1]];
  }
  function track(frames, key, rest) {
    var n = frames.length, pts = [];
    frames.forEach(function (f, i) { var v = pv(f, key, rest); if (v) pts.push({ o: f.offset != null ? f.offset : i / (n - 1), v: v }); });
    return pts;
  }
  function sample(pts, t, rest, dim) {
    var a = { o: 0, v: rest.slice() }, b = { o: 1, v: rest.slice() }, i;
    if (!pts.length) return rest;
    var seq = pts.slice(); if (seq[0].o > 0) seq.unshift(a); if (seq[seq.length - 1].o < 1) seq.push(b);
    for (i = 0; i < seq.length - 1; i++) if (t >= seq[i].o && t <= seq[i + 1].o) {
      var q = seq[i + 1].o === seq[i].o ? 0 : (t - seq[i].o) / (seq[i + 1].o - seq[i].o), out = [];
      for (var d = 0; d < dim; d++) out.push(seq[i].v[d] + (seq[i + 1].v[d] - seq[i].v[d]) * q);
      return out;
    }
    return rest;
  }
  function limitFrames(el, frames) {
    try {
      var bubs = bubblesFor(el); if (!bubs.length) return frames;
      var R = el.getBoundingClientRect(); if (R.width < 4) return frames;
      var ox = R.left + R.width / 2, oy = R.bottom;
      /* 止まっている絵がもう吹き出しに触れているときは、触れている所の手前までを吹き出しとみなして測る（そこから先へは入らない） */
      bubs = bubs.map(function (b) {
        if (!(R.left < b.right + 1 && R.right > b.left - 1 && R.top < b.bottom + 1 && R.bottom > b.top - 1)) return b;
        var c = { left: b.left, right: b.right, top: b.top, bottom: b.bottom };
        if ((b.left + b.right) / 2 < ox) c.right = Math.min(b.right, R.left - 1.01); else c.left = Math.max(b.left, R.right + 1.01);
        return c;
      }).filter(function (b) { return b.right > b.left; });
      if (!bubs.length) return frames;
      var tr = track(frames, "translate", 0), ro = track(frames, "rotate", 0), sc = track(frames, "scale", 1);
      var bigRot = ro.some(function (p) { return Math.abs(p.v[0]) >= 300; });
      var side = 0;
      function bad(aT, aR, aS, noRot) {
        for (var k = 0; k <= 48; k++) {
          var t = k / 48, T = sample(tr, t, [0, 0], 2), Ro = sample(ro, t, [0], 1), S = sample(sc, t, [1, 1], 2);
          var th = (noRot ? 0 : (side ? side * Math.abs(Ro[0]) : Ro[0]) * aR) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
          var sx = 1 + (S[0] - 1) * aS, sy = 1 + (S[1] - 1) * aS, tx = T[0] * aT, ty = T[1] * aT;
          var xs = [], ys = [];
          [[R.left, R.top], [R.right, R.top], [R.left, R.bottom], [R.right, R.bottom]].forEach(function (p) {
            var dx = (p[0] - ox) * sx, dy = (p[1] - oy) * sy;
            xs.push(ox + tx + dx * c - dy * s); ys.push(oy + ty + dx * s + dy * c);
          });
          var L = Math.min.apply(null, xs), Rr = Math.max.apply(null, xs), Tt = Math.min.apply(null, ys), Bb = Math.max.apply(null, ys);
          for (var i = 0; i < bubs.length; i++) { var b = bubs[i]; if (L < b.right + 1 && Rr > b.left - 1 && Tt < b.bottom + 1 && Bb > b.top - 1) { if (!(R.left < b.right + 1 && R.right > b.left - 1 && R.top < b.bottom + 1 && R.bottom > b.top - 1)) return true; } }
        }
        return false;
      }
      if (!bad(1, 1, 1, false)) return frames;
      var noRot = bigRot && bad(0, 1, 0, false);
      var steps = [1, 0.85, 0.7, 0.55, 0.4, 0.3, 0.2, 0.12, 0.06, 0];
      /* 振り幅は、ずらす → 大きさ → 回す の順に、それぞれ当たらない一番大きい値を選ぶ（跳ぶ高さは残しやすい） */
      function best(fn) { for (var i = 0; i < steps.length; i++) if (!fn(steps[i])) return steps[i]; return 0; }
      var aT = best(function (v) { return bad(v, 0, 0, noRot); });
      var aS = best(function (v) { return bad(aT, 0, v, noRot); });
      var aR = noRot ? 0 : best(function (v) { return bad(aT, v, aS, noRot); });
      /* 回すと吹き出しに当たるときは、吹き出しと反対の向きにだけ傾ける（揺れる動きは残す） */
      if (!noRot && aR < 1) {
        var bc = 0; bubs.forEach(function (b) { bc += (b.left + b.right) / 2; }); bc /= bubs.length;
        side = bc < ox ? 1 : -1;
        var aR2 = best(function (v) { return bad(aT, v, aS, false); });
        if (aR2 > aR) aR = aR2; else side = 0;
      }
      return frames.map(function (f) {
        var g = {}; for (var q in f) g[q] = f[q];
        if (g.translate != null) { var v = pv(g, "translate", 0); g.translate = (v[0] * aT) + "px " + (v[1] * aT) + "px"; }
        if (g.scale != null) { var w = pv(g, "scale", 1); g.scale = (1 + (w[0] - 1) * aS) + " " + (1 + (w[1] - 1) * aS); }
        if (g.rotate != null) { var r = pv(g, "rotate", 0)[0]; if (side) r = side * Math.abs(r); g.rotate = (noRot ? 0 : r * aR) + "deg"; }
        return g;
      });
    } catch (e) { return frames; }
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
      var mobi = window.innerWidth < 900, upMax = mobi ? -4 : -40, scMax = mobi ? 1.02 : 1.04;
      frames = k.f.map(function (f) {
        var g = {}; for (var q in f) g[q] = f[q];
        if (g.translate) { var v = String(g.translate).split(/\s+/), y = parseFloat(v[1] || 0) || 0; g.translate = "0px " + Math.min(0, Math.max(upMax, y)) + "px"; }
        if (g.scale) { var s = String(g.scale).split(/\s+/).map(function (n) { return Math.min(scMax, parseFloat(n) || 1); }); g.scale = s.join(" "); }
        if (g.rotate) { var r = parseFloat(g.rotate) || 0, lim = mobi ? 4 : 6; if (Math.abs(r) > lim) g.rotate = (Math.abs(r) >= 300 ? 0 : (r > 0 ? lim : -lim)) + "deg"; }
        return g;
      });
    }
    /* 43t7：衣装（帽子などのため上に余白を足した絵）の月は、第1画面のおじさんの動きの上の端を下げる（上へずらさない・大きくしない・傾けない）。
       大きさ・顔・位置は変えず、動きの種類も減らさない（跳ねは下向きに、回転は小さな揺れに置きかえる） */
    if (el.id === "ojisan" && window.innerWidth < 900) { /* 43t9：衣装の月だけでなく、どの月でも同じ（衣装なしの月でもカウントダウンに重なっていた） */
      frames = frames.map(function (f) {
        var g = {}; for (var q in f) g[q] = f[q];
        if (g.translate != null) { var v = pv(g, "translate", 0); g.translate = v[0] + "px " + (v[1] < 0 ? -v[1] : v[1]) + "px"; }
        if (g.scale != null) { var w = pv(g, "scale", 1); g.scale = Math.min(1, w[0]) + " " + Math.min(1, w[1]); }
        if (g.rotate != null) { var r = pv(g, "rotate", 0)[0]; if (Math.abs(r) < 300) g.rotate = Math.max(-2, Math.min(2, r)) + "deg"; else g.rotate = "0deg"; }
        return g;
      });
    }
    frames = limitFrames(el, frames);
    /* 第43版f14：第1画面のおじさんは、音ボタンをよけるために左へずらし・少し小さくしていることがある（style の translate / scale）。
       動きはその位置・大きさを土台に重ねる（動く間だけ元の大きさ・位置に戻って吹き出しに入るのを防ぐ） */
    if (el.id === "ojisan") {
      var bt = String(el.style.getPropertyValue("translate") || "").split(/\s+/).map(parseFloat), bx = bt[0] || 0, by = bt[1] || 0;
      var bsv = String(el.style.getPropertyValue("scale") || "").split(/\s+/).map(parseFloat), bs = bsv[0] || 1;
      if (bx || by || bs !== 1) frames = frames.map(function (f) {
        var g = {}; for (var q in f) g[q] = f[q];
        if (g.translate != null) { var v = pv(g, "translate", 0); g.translate = (bx + v[0] * bs) + "px " + (by + v[1] * bs) + "px"; }
        if (g.scale != null) { var w = pv(g, "scale", 1); g.scale = (w[0] * bs) + " " + (w[1] * bs); }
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
