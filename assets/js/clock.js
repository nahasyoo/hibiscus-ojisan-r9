/* 第10版：時計と時間帯。
   第43版f4：沖縄時間（日本時間）で、昼の風景（朝 4:00〜9:59・昼 10:00〜16:59）と夜の風景（17:00〜3:59）を切りかえる。夕方の帯はなくした。
   ・夜に開いたときは、まず昼の風景で出し、daynight44（PC・スマホ別ファイル）が数秒かけて夜へ移す（動きを減らす設定の人は最初から夜）。
   ・開いたまま 17:00 や 4:00 をまたいだときも、daynight44 が同じように移す。daynight44 が無いページでは、すぐ切りかえる。 */

(function () {
  "use strict";
  /* hp-config.js が読めないときだけの予備。値は hp-config.js と同じ（仮定の日時）。 */
  if (!window.HP_CONFIG) {
    window.HP_CONFIG = {
      target: "2027-11-17T14:00:00+09:00",
      start: "2026-12-01T00:00:00+09:00",
      end: "2027-11-18T11:00:00+09:00"
    };
  }
  var H = document.documentElement;
  function tod() {
    var h = new Date(Date.now() + 9 * 3600000).getUTCHours();
    if (h >= 17 || h < 4) return "night";
    if (h < 10) return "morning";
    return "day";
  }
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var now = tod();
  window.__TOD = now;
  window.__todNow = tod;
  if (now === "night" && !reduce) {
    H.setAttribute("data-tod", "day");
    H.classList.add("dn-pending");
  } else {
    H.setAttribute("data-tod", now);
  }
  function apply() {
    var t = tod();
    if (t === window.__TOD) return;
    var old = window.__TOD; window.__TOD = t;
    if (window.__DN && window.__DN.change) { try { window.__DN.change(old, t); return; } catch (e) {} }
    H.classList.remove("dn-pending");
    H.setAttribute("data-tod", t);
  }
  setInterval(apply, 15000);
  /* daynight44 が無いページ（または読み込めなかったとき）は、昼の仮表示のままにしない */
  window.addEventListener("load", function () {
    setTimeout(function () {
      if (!window.__DN && H.classList.contains("dn-pending")) { H.classList.remove("dn-pending"); H.setAttribute("data-tod", window.__TOD); }
    }, 1500);
  });
})();
