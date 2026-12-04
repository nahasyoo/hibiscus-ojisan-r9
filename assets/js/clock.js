/* 第10版：時計と時間帯。
   ・沖縄時間（日本時間）の時刻で、物語の空を 朝／昼／夕／夜 に切りかえる。
   */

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
  var CFG = window.HP_CONFIG;
  var T = Date.parse(CFG.target);
  
  function tod() {
    
    var h = new Date(Date.now() + 9 * 3600000).getUTCHours();
    if (h >= 5 && h < 10) return "morning";
    if (h >= 10 && h < 16) return "day";
    if (h >= 16 && h < 19) return "evening";
    return "night";
  }
  function apply() { document.documentElement.setAttribute("data-tod", tod()); }
  apply();
  setInterval(apply, 60000);
})();
