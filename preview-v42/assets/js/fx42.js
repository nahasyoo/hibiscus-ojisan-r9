/* 第42版 件B：音のボタンは、ホームでは最下段のLINEボタンのすぐ上に小さく置く。✕で閉じた直後のタップが他のボタンへ届かないようにする */
(function () {
  "use strict";
  var body = document.body, t = document.getElementById("sound-toggle");
  if (!t || !body.classList.contains("page-top")) return;
  var root = document.documentElement;
  function place() {
    var l = document.querySelector(".toc-line"); if (!l) return;
    var r = l.getBoundingClientRect(); if (!r.width || !r.height) return;
    root.style.setProperty("--st-b", Math.max(4, innerHeight - r.top + 2) + "px");
    root.style.setProperty("--st-r", Math.max(4, innerWidth - r.right - 2) + "px");
  }
  setInterval(place, 400); addEventListener("resize", place); addEventListener("orientationchange", place); place();
  /* 音のボタンに飾り（つぼみ・絵文字）がかぶる時は、その飾りを隠す */
  function clear() {
    var a = t.getBoundingClientRect(); if (!a.width) return;
    [].slice.call(document.querySelectorAll(".fx-bud, .fx-emo, .deco-item, .deco i, .deco img, .fx-spark, .fx-pet")).forEach(function (e) {
      if (e.closest("#sound-toggle")) return;
      var r = e.getBoundingClientRect(), hit = r.width > 0 && r.left < a.right + 4 && r.right > a.left - 4 && r.top < a.bottom + 4 && r.bottom > a.top - 4;
      e.classList.toggle("hide42", hit);
    });
  }
  setInterval(clear, 200);
  /* 閉じた直後（0.6秒）の「指のつづき」のタップは、うしろのボタンに届かせない（音ボタンが消音になる原因） */
  var until = 0, was = body.classList.contains("pop-open");
  new MutationObserver(function () {
    var now = body.classList.contains("pop-open");
    if (was && !now) until = Date.now() + 600; else if (now) until = 0;
    was = now;
  }).observe(body, { attributes: true, attributeFilter: ["class"] });
  window.__guard42 = function () { return until; };
  ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "touchstart", "touchend"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (Date.now() < until && e.isTrusted) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
    }, { capture: true, passive: false });
  });
})();
