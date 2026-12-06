/* 第32版：入口（前段ページ）。
   ・「参加」：押した操作の中でテーマ曲を始め、入口を消してHPを出す（同じページなので曲は途切れない）。
   ・「不参加」：「またお会いできる日を楽しみにしています」の画面。ここでは曲を流さない。「やっぱり参加する」でHPへ（曲を始める）。
   ・同じタブで一度「参加」したら（sessionStorage）、第1回ページから戻ったときなどは入口を出さない。
   ・第42k版：「参加」「やっぱり参加する」・Esc のときに、透けるhero動画を currentTime=0（走り1の頭）から再生する。 */
(function () {
  "use strict";
  var html = document.documentElement;
  var gate = document.getElementById("gate");
  if (!gate) return;
  var entry = document.getElementById("gate-entry"), sorry = document.getElementById("gate-sorry");
  var yes = document.getElementById("gate-yes"), no = document.getElementById("gate-no"), again = document.getElementById("gate-again");
  function inert(on) {
    [].forEach.call(document.body.children, function (el) {
      if (el === gate || el.tagName === "SCRIPT" || el.tagName === "svg" || el.tagName === "SVG") return;
      if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert");
    });
  }
  if (!html.classList.contains("gate-on")) { gate.hidden = true; return; }
  inert(true);
  function show(view) {
    entry.hidden = view !== "entry";
    sorry.hidden = view !== "sorry";
    gate.setAttribute("data-view", view);
  }
  show("entry");
  window.setTimeout(function () { try { yes.focus({ preventScroll: true }); } catch (e) {} }, 50);
  function join() {
    try { sessionStorage.setItem("hp-joined", "1"); } catch (e) {}
    if (window.__hpStartBgm) window.__hpStartBgm();
    gate.classList.add("is-leaving");
    html.classList.remove("gate-on");
    if (window.__hpStartHeroFromTop) window.__hpStartHeroFromTop();
    inert(false);
    window.scrollTo(0, 0);
    window.setTimeout(function () {
      gate.hidden = true;
      var t = document.getElementById("catchphrase");
      if (t) { t.setAttribute("tabindex", "-1"); try { t.focus({ preventScroll: true }); } catch (e) {} }
      window.dispatchEvent(new Event("resize"));
    }, 450);
  }
  yes.addEventListener("click", join);
  again.addEventListener("click", join);
  no.addEventListener("click", function () {
    show("sorry");
    var m = document.getElementById("gate-msg");
    try { m.focus({ preventScroll: true }); } catch (e) {}
  });
  /* 第35版（係長の検算）：Escキーで入口を閉じて、HPへ進む（「参加」と同じ） */
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Escape" || e.key === "Esc") && !gate.hidden && html.classList.contains("gate-on")) { e.preventDefault(); join(); }
  });
  window.__hpGateJoin = join;
})();
