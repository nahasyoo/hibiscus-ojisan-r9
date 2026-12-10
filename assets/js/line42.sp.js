/* 第42版 J：LINEの中ブラウザ（UA に Line/）向けの高さ・初回タップの音・軽い演出・誤操作防止 */
(function () {
  "use strict";
  var ua = (navigator.userAgent || "") + " " + (navigator.vendor || "");
  var isLine = /Line\//i.test(ua);
  /* 第43版f13：iPhoneのSafariは、端末の速さに関係なく navigator.hardwareConcurrency を小さい数（2など）に固定して返すため、
     全部のiPhoneが「軽い版（hp-lite）」になり、ボタンの最小44px・吹き出しの出方などがAndroidとずれていた。iPhone（ios-wk）だけ、この数では判定しない */
  var iosWk = document.documentElement.classList.contains("ios-wk");
  var lite = isLine || (!iosWk && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.connection && (navigator.connection.saveData || /2g/i.test(navigator.connection.effectiveType || "")));
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) lite = true;
  } catch (e) {}
  var html = document.documentElement;
  if (isLine) html.classList.add("line-inapp");
  if (lite) html.classList.add("hp-lite");

  function setVh() {
    var h = window.innerHeight;
    try {
      if (window.visualViewport && window.visualViewport.height) h = window.visualViewport.height;
    } catch (e) {}
    html.style.setProperty("--app-vh", h + "px");
  }
  setVh();
  window.addEventListener("resize", setVh);
  window.addEventListener("orientationchange", setVh);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", setVh);
    window.visualViewport.addEventListener("scroll", setVh);
  }

  try {
    var vp = document.querySelector('meta[name="viewport"]');
    /* 第43版f13：iPhone（ios-wk）では viewport-fit=cover を足さない。足すと横向きでノッチ・角の下まで中身が広がり（Androidにはない余白の計算）、
       Safariがふつうに取る安全な余白を使えなくなるため。Android・LINEの中は今までどおり */
    /* 第43版f14：Androidにも足さない。AndroidのChrome（新しい版）は viewport-fit=cover があると画面の下の操作バーの裏まで中身を広げるため、
       一番下の「LINEで送る」が操作バーに少し隠れて切れていた。iPhoneと同じく、ブラウザがふつうに取る安全な余白に任せる */
    if (false && vp && vp.content && vp.content.indexOf("viewport-fit") < 0 && !iosWk) {
      vp.content = vp.content.replace(/\s+$/, "") + ", viewport-fit=cover";
    }
  } catch (e2) {}

  /* 最初のタップで AudioContext を起こす。BGMそのものは main.js の onFirstGesture が、消音設定を守って始める */
  function unlock() {
    try {
      (window.__hpCtx || []).forEach(function (c) {
        if (c && c.state === "suspended") {
          var p = c.resume();
          if (p && p.catch) p.catch(function () {});
        }
      });
    } catch (e) {}
  }
  ["pointerdown", "touchend", "click"].forEach(function (ev) {
    document.addEventListener(ev, unlock, { capture: true, passive: true });
  });

  window.__hpLine42 = { isLine: isLine, lite: lite, setVh: setVh };
})();
