/* 第32版：入口（前段ページ）。
   ・「参加」：押した操作の中でテーマ曲を始め、入口を消してHPを出す（同じページなので曲は途切れない）。
   ・「不参加」：「またお会いできる日を楽しみにしています」の画面。ここでは曲を流さない。「やっぱり参加する」でHPへ（曲を始める）。
   ・同じタブで一度「参加」したら（sessionStorage）、第1回ページから戻ったときなどは入口を出さない。
   ・第42u版：「参加」「やっぱり参加する」・Esc のときに、先に透けるhero動画を頭から再生し、止まっていれば短く再試行する（曲の開始より先に再生の許可を使う）。 */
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
  function kickHero(fromTop) {
    if (fromTop && window.__hpStartHeroFromTop) window.__hpStartHeroFromTop();
    else if (window.__hpEnsureHeroPlaying) window.__hpEnsureHeroPlaying();
    else {
      var v = document.getElementById("slot-hero");
      if (v && !document.documentElement.classList.contains("gate-on")) {
        try { v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (eH) {}
      }
    }
  }
  function join() {
    try { sessionStorage.setItem("hp-joined", "1"); } catch (e) {}
    gate.classList.add("is-leaving");
    html.classList.remove("gate-on");
    /* 曲より先に、押した操作のまま動画を再生する（許可が1回しか効かない端末向け） */
    kickHero(true);
    if (window.__hpStartBgm) window.__hpStartBgm();
    inert(false);
    window.scrollTo(0, 0);
    [80, 200, 450, 900, 1600].forEach(function (ms) {
      window.setTimeout(function () { kickHero(false); }, ms);
    });
    window.setTimeout(function () {
      gate.hidden = true;
      var t = document.getElementById("catchphrase");
      if (t) { t.setAttribute("tabindex", "-1"); try { t.focus({ preventScroll: true }); } catch (e) {} }
      window.dispatchEvent(new Event("resize"));
      kickHero(false);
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
