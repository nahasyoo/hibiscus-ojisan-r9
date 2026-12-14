/* 43t9：画面の切り替えごとに、決まった演出と効果音（どれも0.5秒以内）。
   ・メニューを開く・閉じる：ハイビスカスが回る（パーランクー「タン」）
   ・今月のお届け：封筒が開く（やわらかい「ポン」）
   ・日時と会場：地図の頁がめくれる（三線の1音）
   ・毎月咲く花：花びらが渦をまく（風鈴）
   ・おじさんと遊ぶ：おじさんが駆け抜ける（指笛）
   ・もどる：その画面の演出を短く逆に流す
   ・演出の層は pointer-events:none。切り替わる先の画面は押したその場で出て、演出中もタップは下の画面に届く。
   ・音は、サイトの音ボタンがオンのとき（hibiscus-hp-sound が off でないとき）だけ鳴らす。
   ・動きを減らす設定では、0.2秒の単純なフェードだけ。 */
(function () {
  "use strict";
  var D = document, H = D.documentElement, W = window;
  var B = (W.__B != null ? W.__B : (/\/episodes\//.test(location.pathname) ? "../../" : "")), IMG = B + "assets/img/";
  var reduce = false; try { reduce = W.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var layer = null, token = 0, log = [], lastPane = "";
  var DUR = 470;
  function L() { if (!layer || !layer.isConnected) { layer = D.createElement("div"); layer.id = "tr43"; layer.setAttribute("aria-hidden", "true"); D.body.appendChild(layer); } return layer; }
  function mk(tag, cls, parent) { var e = D.createElement(tag); if (cls) e.className = cls; (parent || L()).appendChild(e); return e; }
  function petal(parent) { var p = mk("img", "tr43-petal", parent); p.alt = ""; p.src = IMG + "emoji/emo_hibiscus.webp?v=43t9"; return p; }
  function clear() { if (layer) layer.innerHTML = ""; }
  var vw = function () { return innerWidth; }, vh = function () { return innerHeight; };
  function anim(e, frames, dur, delay, dir) { return e.animate(frames, { duration: dur, delay: delay || 0, easing: "ease-in-out", fill: "both", direction: dir || "normal" }); }

  var FX = {};
  /* メニュー：ハイビスカスが回る */
  FX.menu = function (rev) {
    var s = Math.min(vw(), vh()) * 0.55, h = petal(); h.style.width = s + "px"; h.style.left = (vw() / 2 - s / 2) + "px"; h.style.top = (vh() / 2 - s / 2) + "px";
    anim(h, [{ transform: "scale(.2) rotate(-180deg)", opacity: 0 }, { transform: "scale(1) rotate(0deg)", opacity: 1, offset: 0.45 }, { transform: "scale(1.25) rotate(200deg)", opacity: 1, offset: 0.7 }, { transform: "scale(2.2) rotate(420deg)", opacity: 0 }], DUR, 0, rev ? "reverse" : "normal");
  };
  /* 今月のお届け：封筒が開く */
  FX.sea = function (rev) {
    var w = Math.min(vw() * 0.7, 420), hh = w * 0.64, env = mk("div", "tr43-env");
    env.style.cssText = "width:" + w + "px;height:" + hh + "px;left:" + (vw() / 2 - w / 2) + "px;top:" + (vh() / 2 - hh / 2) + "px";
    var body = mk("div", "tr43-env-body", env), letter = mk("div", "tr43-env-letter", env), flap = mk("div", "tr43-env-flap", env), front = mk("div", "tr43-env-front", env);
    var d = rev ? "reverse" : "normal";
    anim(env, [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.3 }, { transform: "scale(1)", opacity: 1, offset: 0.75 }, { transform: "scale(1.15)", opacity: 0 }], DUR, 0, d);
    anim(flap, [{ transform: "rotateX(0deg)" }, { transform: "rotateX(0deg)", offset: 0.3 }, { transform: "rotateX(180deg)" }], DUR, 0, d);
    anim(letter, [{ transform: "translateY(0)" }, { transform: "translateY(0)", offset: 0.5 }, { transform: "translateY(-55%)" }], DUR, 0, d);
  };
  /* 日時と会場：地図の頁がめくれる */
  FX.info = function (rev) {
    var pg = mk("div", "tr43-map"); pg.style.cssText = "width:" + vw() + "px;height:" + vh() + "px;left:0;top:0";
    mk("div", "tr43-map-pin", pg);
    anim(pg, [{ transform: "perspective(1200px) rotateY(0deg)", opacity: 1 }, { transform: "perspective(1200px) rotateY(-80deg)", opacity: 1, offset: 0.7 }, { transform: "perspective(1200px) rotateY(-100deg)", opacity: 0 }], DUR, 0, rev ? "reverse" : "normal");
  };
  /* 毎月咲く花：花びらが渦をまく */
  FX.garden = function (rev) {
    var n = vw() >= 900 ? 22 : 14, cx = vw() / 2, cy = vh() / 2, R = Math.hypot(cx, cy) * 0.9;
    for (var i = 0; i < n; i++) {
      var p = petal(), s = 30 + Math.random() * 34; p.style.width = s + "px"; p.style.left = (cx - s / 2) + "px"; p.style.top = (cy - s / 2) + "px";
      var a0 = i / n * Math.PI * 2, a1 = a0 + Math.PI * 1.6;
      anim(p, [{ transform: "translate(0,0) rotate(0deg) scale(.3)", opacity: 0 }, { transform: "translate(" + Math.cos(a0 + 1) * R * 0.45 + "px," + Math.sin(a0 + 1) * R * 0.45 + "px) rotate(180deg) scale(1)", opacity: 1, offset: 0.45 }, { transform: "translate(" + Math.cos(a1) * R * 1.15 + "px," + Math.sin(a1) * R * 1.15 + "px) rotate(420deg) scale(.8)", opacity: 0 }], DUR - 30, i * 2, rev ? "reverse" : "normal");
    }
  };
  /* おじさんと遊ぶ：おじさんが駆け抜ける */
  FX.quiz = function (rev) {
    var h = Math.min(vh() * 0.42, vw() >= 900 ? 300 : 230);
    var o = mk("img", "tr43-oji"); o.alt = ""; o.src = IMG + "oji_illust_run.webp?v=43t9";
    o.style.height = h + "px"; o.style.top = (vh() * 0.5 - h / 2) + "px"; o.style.left = "0px";
    anim(o, [{ transform: "translate(" + (-h * 1.2) + "px,0) rotate(-6deg)" }, { transform: "translate(" + (vw() * 0.45) + "px," + (-h * 0.06) + "px) rotate(4deg)", offset: 0.5 }, { transform: "translate(" + (vw() + h * 1.2) + "px,0) rotate(-6deg)" }], DUR, 0, rev ? "reverse" : "normal");
    for (var i = 0; i < 6; i++) {
      var p = petal(), s = 24 + Math.random() * 20; p.style.width = s + "px"; p.style.left = "0px"; p.style.top = (vh() * 0.5 - h / 2 + Math.random() * h) + "px";
      anim(p, [{ transform: "translate(" + (-h - 40 - i * 30) + "px,0) rotate(0deg)", opacity: 0 }, { transform: "translate(" + (vw() * 0.4 - i * 30) + "px,10px) rotate(200deg)", opacity: 1, offset: 0.5 }, { transform: "translate(" + (vw() + 40) + "px,20px) rotate(400deg)", opacity: 0 }], DUR, 0, rev ? "reverse" : "normal");
    }
  };
  function fade() { var f = mk("div", "tr43-fade"); f.animate([{ opacity: 0.5 }, { opacity: 0 }], { duration: 200, easing: "ease-out", fill: "both" }); }

  /* 音：音ボタンがオンのときだけ。音のファイルは assets/sfx/tr43_<種類>.m4a（用意できたものだけ鳴らす） */
  var SND = { menu: "tan", sea: "pon", info: "sanshin", garden: "furin", quiz: "yubi" }, audio = {};
  function muted() { try { if (localStorage.getItem("hibiscus-hp-sound") === "off") return true; } catch (e) {} var st = D.getElementById("sound-toggle"); return !!(st && st.classList.contains("is-off")); }
  function sound(kind) {
    try {
      if (muted() || !SND[kind]) return;
      var a = audio[kind] || (audio[kind] = new Audio(B + "assets/sfx/tr43_" + SND[kind] + ".m4a?v=43t9"));
      a.currentTime = 0; var pr = a.play(); if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function play(kind, rev, why) {
    try {
      var my = ++token; clear(); L();
      var dur = DUR;
      if (reduce) { fade(); dur = 200; }
      else (FX[kind] || FX.menu)(!!rev);
      sound(kind);
      var t0 = performance.now(); var rec = [why || kind, reduce ? "fade" : kind + (rev ? "-rev" : ""), Math.round(t0)]; log.push(rec);
      setTimeout(function () { if (my === token) { rec.push(Math.round(performance.now() - t0)); clear(); } }, dur + 40);
    } catch (e) {}
  }
  W.__tr43 = { play: play, log: log };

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
  }
  start();
})();
