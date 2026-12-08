/* 第43版f5（PC）：見た目のそろえ（字の大きさ・要素の数は変えない。位置の数値だけを入れる）
   ・「開催まで」を「日」の数字の左端にそろえる（--lbl45）
   ・目次の標語を中央に置くため、右の「LINEで送る」と同じ幅を左に空ける（--tlw45） */
(function () {
  "use strict";
  var H = document.documentElement;
  function inkLeft(el) {
    var g = document.createRange(); g.selectNodeContents(el);
    var rs = [].filter.call(g.getClientRects(), function (r) { return r.width > 0; });
    if (!rs.length) return null;
    return Math.min.apply(null, rs.map(function (r) { return r.left; }));
  }
  function inkRight(el) {
    var g = document.createRange(); g.selectNodeContents(el);
    var rs = [].filter.call(g.getClientRects(), function (r) { return r.width > 0; });
    if (!rs.length) return null;
    return Math.max.apply(null, rs.map(function (r) { return r.right; }));
  }
  function align() {
    try {
      /* 数字4列のかたまり（日だけ3桁で幅が広い）を帯の中央に（--grp45：横にずらす量） */
      var grid = document.querySelector("#hero .count-grid"), zone = document.querySelector("#hero .sea-zone");
      var ns = [].slice.call(document.querySelectorAll("#hero .count-num"));
      if (grid && zone && ns.length === 4 && /\d/.test(ns[0].textContent)) {
        var cur = parseFloat(getComputedStyle(H).getPropertyValue("--grp45")) || 0;
        var L = inkLeft(ns[0]), R = inkRight(ns[3]), zb = zone.getBoundingClientRect();
        if (L !== null && R !== null) H.style.setProperty("--grp45", (cur + Math.round(((zb.left + zb.right) / 2 - (L + R) / 2) * 10) / 10) + "px");
      }
      var head = document.querySelector("#hero .count-head"), num = document.querySelector("#hero .count-num[data-unit='days']");
      if (head && num) {
        var l = inkLeft(num); var base = head.getBoundingClientRect().left;
        if (l !== null && /\d/.test(num.textContent)) H.style.setProperty("--lbl45", Math.max(0, Math.round(l - base)) + "px");
      }
      var ln = document.querySelector(".hero-toc .toc-line");
      if (ln) H.style.setProperty("--tlw45", Math.round(ln.getBoundingClientRect().width) + "px");
    } catch (e) {}
  }
  /* 海の入り口：おじさんの足もとを、お届けの動画の枠のすぐ上（8px）にそろえる。題・説明文には重ねない */
  function seaOji() {
    try {
      var ch = document.getElementById("ch-sea"), oj = document.getElementById("oj-sea"), ft = document.querySelector("#ch-sea .deliver");
      var ti = document.getElementById("ch1-title");
      if (!ch || !oj || !ft || !ch.classList.contains("pop-on")) return;
      var cr = ch.getBoundingClientRect(), fr = ft.getBoundingClientRect(), or = oj.getBoundingClientRect();
      var cur = parseFloat(getComputedStyle(H).getPropertyValue("--seaTop45")) || (or.top - cr.top + ch.scrollTop);
      var want = fr.top - cr.top + ch.scrollTop - 8 - oj.offsetHeight;
      if (ti) { var tr = ti.getBoundingClientRect(); want = Math.max(want, tr.top - cr.top + ch.scrollTop - 40); }
      if (Math.abs(want - cur) > 0.5) H.style.setProperty("--seaTop45", Math.round(want) + "px");
    } catch (e) {}
  }
  window.addEventListener("oji:popopen", function () { [60, 400, 1100, 1800].forEach(function (ms) { setTimeout(seaOji, ms); }); });
  window.addEventListener("resize", function () { setTimeout(seaOji, 150); });
  var q = null;
  function later() { clearTimeout(q); q = setTimeout(align, 80); }
  window.addEventListener("resize", later);
  window.addEventListener("load", function () { align(); setTimeout(align, 600); setTimeout(align, 2000); });
  if (document.readyState !== "loading") align(); else document.addEventListener("DOMContentLoaded", align);
  /* 7) ホームの吹き出し：文が句で折り返して右が大きく空くとき、箱の幅を一番長い行に合わせる（字の大きさ・最大幅は変えない）。
     （箱は右寄せなので、しっぽ側＝右端の位置はそのまま）。文が変わったら元に戻して測り直す */
  var bubKey = null, bubAt = 0;
  function fitBub() {
    try {
      var b = document.querySelector("#hero #bubble"); if (!b) return;
      var p = b.querySelector("p"); if (!p) return;
      var key = p.textContent;
      if (key !== bubKey) { bubKey = key; bubAt = Date.now(); b.style.removeProperty("width"); b.style.removeProperty("translate"); b._fit45 = null; return; }
      if (b._fit45 === key || Date.now() - bubAt < 500 || !key.replace(/\s+/g, "")) return;
      b._fit45 = key;
      var br = b.getBoundingClientRect(); if (br.width < 40) return;
      var L = 1e9, R = -1e9;
      [p, b.querySelector(".bub-meta")].forEach(function (el) {
        if (!el) return; var g = document.createRange(); g.selectNodeContents(el);
        [].forEach.call(g.getClientRects(), function (r) { if (r.width > 0) { L = Math.min(L, r.left); R = Math.max(R, r.right); } });
      });
      if (R < L) return;
      var cs = getComputedStyle(b);
      var want = Math.ceil(R - L + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0) + 2);
      var d = br.width - want; if (d <= 6) return;
      var h0 = p.getBoundingClientRect().height;
      b.style.setProperty("width", want + "px", "important");
      if (Math.abs(p.getBoundingClientRect().height - h0) > 1) { b.style.removeProperty("width"); return; }
    } catch (e) {}
  }
  setInterval(fitBub, 250);
  /* 日数の桁が変わったとき（999→1000 など）にそろえ直す */
  setInterval(align, 5000);
})();
