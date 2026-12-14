/* 第43版f5：第1回のページにも星・三日月・お日さま。スマホ縦・LINEに昼のお日さま。台詞の時間帯は talk.*.js が風景に合わせる。
   第43版f4：昼の風景と夜の風景（17:00〜3:59が夜）。
   ・夜に開いたら、まず昼の風景で見せ、太陽が沈み、夕焼けを通って夜空になり、月がのぼって星が出る（約5秒）。風景の写真・絵は夜の版に重ねて入れ替える。
   ・動きは不透明度と位置（opacity / translate）だけ。動きを減らす設定の人は最初から夜。
   ・おじさん・文字・ボタン・カウントダウンは暗くしない（夜の版は背景の後ろの層にだけ重ねる）。
   ・開いたまま 17:00／4:00 をまたいだら、同じように日の入り／日の出で移る。
   ・夜は、移り終わったあと、第1画面のおじさんが「昼に見てくれたら、お日さまが出るよ〜！」と言う。 */
(function () {
  "use strict";
  var H = document.documentElement;
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var NIGHT_LINE = "昼に見てくれたら、お日さまが出るよ〜！";
  var src = (document.currentScript && document.currentScript.src) || "";
  var BASE = src ? src.replace(/assets\/js\/[^\/]*$/, "") : "";
  var IMGN = BASE + "assets/img/night/";
  var MAP = {
    "s1_sea.webp": "s1_sea_n.webp", "s2_fukugi.webp": "s2_fukugi_n.webp", "s3_bridge.webp": "s3_bridge_n.webp",
    "s3_bridge_m.webp": "s3_bridge_m_n.webp", "s4_shuri.webp": "s4_shuri_n.webp",
    "district_hokubu_nl.jpg": "district_hokubu_n.webp", "poster_nc.webp": "poster_nc_n.webp", "poster_nc_clean.webp": "poster_nc_n.webp"
  };
  var BG_SEL = ".sea-zone, .card-sea, .card-garden, .card-quiz, .card-list, .card-fukugi, .card-goal, #pop-list, .pop-quiz, .dl-next";
  function nightOf(u) {
    var f = String(u).split("?")[0].split("#")[0].split("/").pop();
    return MAP[f] ? IMGN + MAP[f] : null;
  }
  function swapUrls(bg) {
    var hit = false;
    var out = bg.replace(/url\((["']?)([^"')]+)\1\)/g, function (m, q, u) { var n = nightOf(u); if (n) { hit = true; return 'url("' + n + '")'; } return m; });
    return hit ? out : null;
  }
  var built = false, mo = null;
  /* 背景の写真・絵（CSSの背景）を持つ枠に、同じ並び・同じ位置の夜の版の層を入れる（枠の背景の上、中身の下） */
  function nightTint(bg) {
    return bg.replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g, function (m, r, g, b, a) {
      var R = Math.round(r * 0.22 + 10), G = Math.round(g * 0.28 + 14), B = Math.round(b * 0.42 + 44);
      return a === undefined ? "rgb(" + R + ", " + G + ", " + B + ")" : "rgba(" + R + ", " + G + ", " + B + ", " + a + ")";
    });
  }
  function layerFor(el) {
    if (!el || el.nodeType !== 1) return;
    var cs = getComputedStyle(el);
    var bi = cs.backgroundImage || "";
    var lay = el.querySelector(":scope > i.dn-bg");
    if (!/url\(/.test(bi)) { if (lay) lay.style.display = "none"; return; }
    var nb = swapUrls(bi);
    if (!nb) { if (lay) lay.style.display = "none"; return; }
    if (!lay) {
      lay = document.createElement("i"); lay.className = "dn-bg"; lay.setAttribute("aria-hidden", "true");
      el.insertBefore(lay, el.firstChild);
      el.classList.add("dn-host");
      if (cs.position === "static") el.classList.add("dn-host-rel");
    }
    lay.style.display = "";
    /* カウントダウンの海の帯は、写真の上にかかっている昼の色（夕焼け色・水色）も夜の海の色にする */
    if (el.classList.contains("sea-zone")) nb = nightTint(nb);
    lay.style.backgroundImage = nb;
    lay.style.backgroundPosition = cs.backgroundPosition;
    lay.style.backgroundSize = cs.backgroundSize;
    lay.style.backgroundRepeat = cs.backgroundRepeat;
    lay.style.backgroundColor = "transparent";
  }
  /* 章の絵（<img class="ch-bg">／<picture>）は、同じ枠に夜の版を重ねる */
  function chLayer(img) {
    var scene = img.closest(".ch-scene"); if (!scene || scene.querySelector(".dn-chn")) return;
    var pic = img.parentElement && img.parentElement.tagName === "PICTURE" ? img.parentElement : null;
    var n = nightOf(img.getAttribute("src") || ""); if (!n) return;
    var node;
    if (pic) {
      node = document.createElement("picture"); node.className = "dn-chn"; node.setAttribute("aria-hidden", "true");
      [].forEach.call(pic.querySelectorAll("source"), function (s) {
        var c = document.createElement("source"); var ns = nightOf(s.getAttribute("srcset") || "");
        if (s.media) c.media = s.media; c.srcset = ns || s.getAttribute("srcset");
        if (s.getAttribute("width")) c.setAttribute("width", s.getAttribute("width")); if (s.getAttribute("height")) c.setAttribute("height", s.getAttribute("height"));
        node.appendChild(c);
      });
      var ci = img.cloneNode(false); ci.src = n; ci.removeAttribute("loading"); ci.alt = ""; node.appendChild(ci);
    } else {
      node = img.cloneNode(false); node.src = n; node.classList.add("dn-chn"); node.removeAttribute("loading"); node.alt = ""; node.setAttribute("aria-hidden", "true");
    }
    scene.appendChild(node);
  }
  /* 第43版f5（係長f4⑪）：第1回のページ（episodes/001）は、題の所に星と三日月（夜）・お日さま（昼）だけを重ねる */
  function epLayers() {
    var eh = document.querySelector(".page-episode .episode-hero"); if (!eh || eh.querySelector(".dn-stars")) return;
    eh.classList.add("dn-host45");
    var stars = document.createElement("div"); stars.className = "dn-stars"; stars.setAttribute("aria-hidden", "true");
    stars.innerHTML = "<i></i><i></i><i></i>";
    eh.insertBefore(stars, eh.firstChild);
    syncMoon();
  }
  function heroLayers() {
    var hero = document.getElementById("hero"); if (!hero) { epLayers(); return; } if (hero.querySelector(".dn-heronight")) return;
    var vid = hero.querySelector(".hero-bg");
    var night = document.createElement("div"); night.className = "dn-heronight"; night.setAttribute("aria-hidden", "true");
    var dusk = document.createElement("div"); dusk.className = "dn-dusk"; dusk.setAttribute("aria-hidden", "true");
    var stars = document.createElement("div"); stars.className = "dn-stars"; stars.setAttribute("aria-hidden", "true");
    stars.innerHTML = "<i></i><i></i><i></i>";
    hero.insertBefore(night, hero.firstChild);
    hero.insertBefore(dusk, night.nextSibling);
    if (vid && vid.parentNode === hero) hero.insertBefore(stars, vid.nextSibling); else hero.insertBefore(stars, dusk.nextSibling);
    syncMoon();
    window.addEventListener("resize", function () { setTimeout(syncMoon, 120); });
  }
  /* 月は、その画面で太陽を描いている所（PC：おじさんの後ろの円、横長タブレット：舞台の円）と同じ場所・同じ大きさに置く。
     スマホ縦のように太陽を出していない画面では、空の右上に小さな月を出す（文字やボタンの後ろの層） */
  function sunHost() {
    var stage = document.getElementById("stage") || document.querySelector(".stage"); if (!stage) return null;
    var pic = stage.querySelector(".oji-pic");
    if (pic) { var c1 = getComputedStyle(pic, "::before"); if (c1.display !== "none" && c1.content && c1.content !== "none") return { host: pic, cs: c1 }; }
    var c2 = getComputedStyle(stage, "::after"); if (c2.display !== "none" && c2.content && c2.content !== "none") return { host: stage, cs: c2 };
    return null;
  }
  function syncMoon() {
    var s = sunHost(), moon = document.querySelector(".dn-moon");
    var sun = document.querySelector(".dn-sun");
    if (!s) {
      H.classList.add("dn-nosun"); if (moon) moon.style.display = "none";
      /* 第43版f5（係長f4⑪）：太陽を出していない画面（スマホ縦・LINE・第1回のページ）は、三日月と同じ右上に昼のお日さま */
      var st = document.querySelector(".dn-stars");
      if (st && !sun) { sun = document.createElement("span"); sun.className = "dn-sun"; sun.setAttribute("aria-hidden", "true"); st.parentNode.insertBefore(sun, st.nextSibling); }
      return;
    }
    H.classList.remove("dn-nosun");
    if (!moon) { moon = document.createElement("span"); moon.className = "dn-moon"; moon.setAttribute("aria-hidden", "true"); }
    if (moon.parentNode !== s.host) s.host.insertBefore(moon, s.host.firstChild);
    moon.style.display = "";
    moon.style.left = s.cs.left; moon.style.top = s.cs.top; moon.style.width = s.cs.width;
    moon.style.zIndex = s.cs.zIndex === "auto" ? "0" : s.cs.zIndex;
  }
  function build() {
    heroLayers();
    [].forEach.call(document.querySelectorAll(BG_SEL), layerFor);
    [].forEach.call(document.querySelectorAll(".ch-scene .ch-bg:not(.dn-chn)"), chLayer);
    built = true;
    if (!mo && window.MutationObserver) {
      var q = false;
      mo = new MutationObserver(function () {
        if (q) return; q = true;
        setTimeout(function () { q = false; [].forEach.call(document.querySelectorAll(BG_SEL), layerFor); [].forEach.call(document.querySelectorAll(".ch-scene .ch-bg:not(.dn-chn)"), chLayer); }, 120);
      });
      mo.observe(document.body, { childList: true, subtree: true });
      var rq = null;
      window.addEventListener("resize", function () { clearTimeout(rq); rq = setTimeout(function () { [].forEach.call(document.querySelectorAll(BG_SEL), layerFor); }, 200); });
    }
  }
  /* 夜の版を先に読み込んでから動かす（最大1.6秒待つ） */
  function preload(cb) {
    var urls = {}; [].forEach.call(document.querySelectorAll("i.dn-bg"), function (l) { var m = /url\("([^"]+)"\)/.exec(l.style.backgroundImage || ""); if (m) urls[m[1]] = 1; });
    var list = Object.keys(urls), left = list.length, done = false;
    function fin() { if (done) return; done = true; cb(); }
    if (!left) { fin(); return; }
    list.forEach(function (u) { var im = new Image(); im.onload = im.onerror = function () { if (--left <= 0) fin(); }; im.src = u; });
    setTimeout(fin, 1600);
  }
  var timers = [];
  function clearT() { timers.forEach(clearTimeout); timers = []; }
  function say() {
    var tries = 0;
    (function go() {
      var T = window.__ojiTalk;
      /* 第43版f14：スマホの第1画面では昼のお日さまを出さなくなったので、「昼に見てくれたら、お日さまが出るよ」は第1画面では言わない（第1回のページでは言う） */
      if (document.body.classList.contains("page-top")) return;
      if (T && T.sayNow && T.sayNow("hero", NIGHT_LINE)) return;
      /* 第43版f5：第1画面の吹き出しが無いページ（第1回のページ）は、そのページの最初の吹き出しで言う */
      if (T && T.sayNow && !document.getElementById("hero") && T.sayNow("ep1", NIGHT_LINE)) return;
      if (++tries < 20) timers.push(setTimeout(go, 300));
    })();
  }
  function toNight(animate) {
    clearT();
    if (!built) build();
    H.classList.remove("dn-pending");
    if (!animate) { H.classList.remove("dn-anim", "dn-rev", "dn-dusk-run", "dn-dawn-run"); H.setAttribute("data-tod", "night"); timers.push(setTimeout(say, 900)); return; }
    preload(function () {
      H.classList.remove("dn-rev", "dn-dawn-run");
      H.classList.add("dn-anim", "dn-dusk-run");
      void H.offsetWidth;
      H.setAttribute("data-tod", "night");
      timers.push(setTimeout(function () { H.classList.remove("dn-anim", "dn-dusk-run"); say(); }, 6200));
    });
  }
  function toDay(animate, t) {
    clearT();
    if (!animate) { H.classList.remove("dn-anim", "dn-rev", "dn-dusk-run", "dn-dawn-run"); H.setAttribute("data-tod", t); return; }
    H.classList.remove("dn-dusk-run");
    H.classList.add("dn-anim", "dn-rev", "dn-dawn-run");
    void H.offsetWidth;
    H.setAttribute("data-tod", t);
    timers.push(setTimeout(function () { H.classList.remove("dn-anim", "dn-rev", "dn-dawn-run"); }, 6200));
  }
  window.__DN = {
    change: function (o, n) {
      if (n === "night") toNight(!reduce);
      else if (o === "night") toDay(!reduce, n);
      else H.setAttribute("data-tod", n);
    },
    toNight: toNight, toDay: toDay, line: NIGHT_LINE
  };
  function start() {
    if (H.classList.contains("dn-pending")) {
      build();
      var go = function () { timers.push(setTimeout(function () { toNight(true); }, 1400)); };
      if (document.readyState === "complete") go(); else window.addEventListener("load", go);
    } else if (H.getAttribute("data-tod") === "night") {
      build(); timers.push(setTimeout(say, 2500));
    } else {
      /* 第43版f5：昼でも、お日さま（スマホ縦・LINE・第1回のページ）と夜の層の器を先に作る（夜の層は透明のまま） */
      try { heroLayers(); } catch (e) {}
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
