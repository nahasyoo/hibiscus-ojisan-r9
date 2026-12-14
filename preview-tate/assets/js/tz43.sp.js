/* 43t11：文字を大きくする設定（iPhoneの拡大表示・Safariのページの文字拡大・Androidのフォントサイズ）への対応。
   ・ふだんの設定（幅360以上・文字100%）では何もしない（いつもの1画面のまま）。
   ・幅が狭い（360未満）か、文字が大きい（1.12倍以上）ときだけ html に tz を付ける。
     さらに狭い（300未満）・大きい（1.45倍以上）ときは tz2。
   ・tz のときは、文字の箱と余白が一緒に伸び、入りきらない分だけ縦にスクロールできる並びにする（CSS は sp.css の末尾）。
   ・言葉の途中で折れないよう、見出しを文節ごとに折り返す。
   ・画面の中のおじさんの吹き出しが本文にかかるときは、おじさんごと下へずらす（消さない）。 */
(function () {
  "use strict";
  var D = document, H = D.documentElement, W = window;
  var probe = null, on = false, on2 = false;
  function scale() {
    try {
      if (!probe || !probe.isConnected) { probe = D.createElement("span"); probe.id = "tz-probe"; probe.setAttribute("aria-hidden", "true"); probe.style.cssText = "position:absolute;left:-999px;top:0;visibility:hidden;font-size:100px;line-height:1;white-space:nowrap"; probe.textContent = "あ"; (D.body || H).appendChild(probe); }
      var f = parseFloat(getComputedStyle(probe).fontSize) / 100; return f > 0 ? f : 1;
    } catch (e) { return 1; }
  }
  function overflowHome() {
    try {
      var q = [".hero .en-l1", ".hero .en-l2", ".hero .meta-venue", ".hero .brand"], i, e;
      for (i = 0; i < q.length; i++) { e = D.querySelector(q[i]); if (e && e.getClientRects().length && e.scrollWidth > e.clientWidth + 3) return true; }
    } catch (x) {}
    return false;
  }
  var CHUNK = /([^をとの・、。]*[をとの・、。]?)/g;
  /* 漢字が続く見出しは、言葉の切れ目を決めておく */
  var WORDS = { "農業委員会女性委員研修会": ["農業委員会", "女性委員", "研修会"], "沖縄県農業委員会女性協議会": ["沖縄県", "農業委員会", "女性協議会"], "沖縄ハーバービューホテル": ["沖縄", "ハーバービュー", "ホテル"] };
  function phrase(sel) {
    var list = D.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) {
      var e = list[i]; if (e.getAttribute("data-tzp") || e.children.length) continue;
      var t = e.textContent; if (!t || t.length < 4) continue;
      var parts = WORDS[t.trim()] || t.match(CHUNK).filter(function (s) { return s; });
      /* 1〜2文字だけの切れ端は前とつなぐ（「る」「ぶ」だけが次の行に行かないように） */
      var out = []; parts.forEach(function (s) { if (out.length && s.length <= 1) out[out.length - 1] += s; else out.push(s); });
      if (out.length < 2) continue;
      e.setAttribute("data-tzp", t); e.textContent = "";
      out.forEach(function (s) { var sp = D.createElement("span"); sp.className = "tz-nw"; sp.textContent = s; e.appendChild(sp); });
    }
  }
  function unphrase() { var t = D.querySelector("#hero .event-name-vis[data-tzm0]"); if (t) { t.style.removeProperty("margin-top"); t.removeAttribute("data-tzm0"); } var l = D.querySelectorAll("[data-tzp]"); for (var i = 0; i < l.length; i++) { l[i].textContent = l[i].getAttribute("data-tzp"); l[i].removeAttribute("data-tzp"); } }
  var PH = ".mo-t, .mo-s, .m4-t, .m4-s, .cd-t, .cd-place, .en-l1, .en-l2, .m4-note, .brand-name, .brand span, .mv-big, .dv-v, .gs-venue";
  function apply() {
    var w = innerWidth, f = scale();
    if (w >= 900) { if (on) { H.classList.remove("tz", "tz2"); unphrase(); on = on2 = false; } return; }
    var big = w < 360 || f >= 1.12;
    var big2 = big && (w < 300 || f >= 1.45);
    if (big !== on) { H.classList.toggle("tz", big); on = big; if (!big) { unphrase(); unGap(); var g = D.querySelector(".hero .count-grid.tz-cd2"); if (g) g.classList.remove("tz-cd2"); } }
    if (big2 !== on2) { H.classList.toggle("tz2", big2); on2 = big2; }
    H.style.setProperty("--tzf", String(Math.round(f * 100) / 100));
    if (on) { phrase(PH); guard(); }
  }
  /* カウントダウンの数字が枠に入らないときは2段にする */
  function fitCount() {
    var g = D.querySelector(".hero .count-grid"); if (!g) return;
    var cells = g.querySelectorAll(".count-cell"), over = false;
    for (var i = 0; i < cells.length; i++) if (cells[i].scrollWidth > cells[i].clientWidth + 1) over = true;
    if (over) g.classList.add("tz-cd2");
  }
  /* 画面（ポップアップ）の中のおじさん：吹き出しが本文にかかったら、その分だけおじさんを下げる */
  /* 上の帯（協議会の名前）が2行になって見出しにかかるときは、見出しをその分だけ下げる */
  function pushTitle() {
    var br = D.querySelector(".brand"), t = D.querySelector("#hero .event-name-vis"); if (!br || !t) return;
    var m0 = parseFloat(t.getAttribute("data-tzm0")); if (isNaN(m0)) { m0 = parseFloat(getComputedStyle(t).marginTop) || 0; t.setAttribute("data-tzm0", m0); }
    var cur = parseFloat(getComputedStyle(t).marginTop) || 0;
    var need = br.getBoundingClientRect().bottom + 4 - (t.getBoundingClientRect().top - cur);
    var mt = Math.max(m0, Math.round(need));
    if (Math.abs(mt - cur) > 1) t.style.setProperty("margin-top", mt + "px", "important");
  }
  /* 章（今月のお届けなど）の上のおじさんの吹き出しが大きくなって下の見出しにかかるときは、かかる分だけ下の本文を下げる（増やすだけ・閉じたら戻す） */
  function standGap() {
    var st = D.querySelectorAll(".chapter .oj-stand.oj-abs");
    for (var i = 0; i < st.length; i++) {
      var s = st[i], b = s.querySelector(".oj-bub"), nx = s.nextElementSibling;
      if (!b || !nx || !s.getClientRects().length || s.id === "pi-stand") { if (s.hasAttribute("data-tzmb")) { s.style.removeProperty("margin-bottom"); s.removeAttribute("data-tzmb"); } continue; }
      var br = b.getBoundingClientRect(), sr = s.getBoundingClientRect(); if (!br.height || +getComputedStyle(b).opacity < .05) continue;
      var cur = +(s.getAttribute("data-tzmb") || 0), need = Math.ceil(br.bottom - sr.bottom + 8);
      if (need > cur) { s.setAttribute("data-tzmb", need); s.style.setProperty("margin-bottom", need + "px", "important"); }
    }
  }
  function unGap() { var l = D.querySelectorAll("[data-tzmb]"); for (var i = 0; i < l.length; i++) { l[i].style.removeProperty("margin-bottom"); l[i].removeAttribute("data-tzmb"); } }
  function guard() {
    fitCount(); pushTitle(); try { if (D.body.classList.contains("pop-open") || D.querySelector("#story.is-pop")) standGap(); else unGap(); } catch (e) {}
    if (!W.__tzGuard) return;
    var stands = D.querySelectorAll(".pop-pane .oj-stand");
    for (var i = 0; i < stands.length; i++) {
      var st = stands[i], bub = st.querySelector(".oj-bub"); if (!bub || !st.getClientRects().length) continue;
      var pane = st.closest(".pop-pane"); if (!pane) continue;
      var br = bub.getBoundingClientRect(); if (!br.height) continue;
      var worst = 0, kids = pane.querySelectorAll("h2, h3, p, .goal-sign, .pi-sign, button, a, li, .card, img:not(.oj-stand img)");
      for (var k = 0; k < kids.length; k++) {
        var c = kids[k]; if (st.contains(c) || c.contains(st) || !c.getClientRects().length) continue;
        if (c.closest(".pop-close, .pop-nav, .pop-dots")) continue;
        var r = c.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
        var ox = Math.min(r.right, br.right) - Math.max(r.left, br.left), oy = r.bottom - br.top;
        if (ox > 1 && oy > 0 && r.top < br.bottom) worst = Math.max(worst, oy);
      }
      if (worst > 0) { var m = parseFloat(st.style.marginTop) || 0; st.style.setProperty("margin-top", Math.min(600, m + worst + 10) + "px", "important"); st.setAttribute("data-tzm", "1"); }
    }
  }
  apply();
  D.addEventListener("DOMContentLoaded", apply); addEventListener("load", apply); addEventListener("resize", apply);
  if (W.visualViewport) W.visualViewport.addEventListener("resize", apply);
  setInterval(apply, 400);
  W.__tz43 = { apply: apply, scale: scale };
})();
