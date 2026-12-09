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
      /* 23) 「今月のお届け」が揺れて（±2.4°）端が下がっても、下のカードに重ならない行の間にする */
      var cl = document.querySelector("#hero .cs-list"), cs0 = document.querySelector("#hero .card.card-sea");
      if (cl && cs0) {
        if (cl._rg45 == null) cl._rg45 = parseFloat(getComputedStyle(cl).rowGap) || 0;
        var need = Math.ceil(cs0.offsetWidth / 2 * Math.sin(2.4 * Math.PI / 180) + 1.5);
        cl.style.setProperty("row-gap", Math.max(cl._rg45, need) + "px", "important");
      }
      /* 8) 「見たいところを押してください」を、海の帯とカードの間に置く（上45：下55。下は揺れの分だけ少し広め。合計の高さは変えない） */
      var ld = document.querySelector("#hero .cards-strip .cs-lead"), sz2 = document.querySelector("#hero .sea-zone"), csx = document.querySelector("#hero .card.card-sea");
      if (ld && sz2 && csx) {
        var gr = document.createRange(); gr.selectNodeContents(ld);
        var lrs = [].filter.call(gr.getClientRects(), function (r) { return r.width > 1; });
        if (lrs.length) {
          var tt = Math.min.apply(null, lrs.map(function (r) { return r.top; })), bb = Math.max.apply(null, lrs.map(function (r) { return r.bottom; }));
          var ctop = csx.parentElement.getBoundingClientRect().top; /* カードは揺れ・弾みで動くので、動かない外枠（li）の上端で測る */
          var g0 = tt - sz2.getBoundingClientRect().bottom, g1 = ctop - bb;
          var lc = getComputedStyle(ld), mt = parseFloat(lc.marginTop) || 0, mb = parseFloat(lc.marginBottom) || 0;
          var dlt = g1 - 0.55 * (g0 + g1);
          if (Math.abs(dlt) > 0.5 && mb - dlt >= 0 && mt + dlt >= -20) {
            ld.style.setProperty("margin-top", (mt + dlt).toFixed(1) + "px", "important");
            ld.style.setProperty("margin-bottom", (mb - dlt).toFixed(1) + "px", "important");
          }
        }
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
      /* 第43版f7（主任②）：左右2列。おじさんは左の列の下（説明文の下の空き）に、空きの高さいっぱいで立たせる。吹き出しの幅は左の列に収める */
      if (getComputedStyle(ch.querySelector(".ch-body")).display === "grid") {
        var ld7 = ch.querySelector(".ch-lead"), st7 = ch.querySelector(".ch-step"); if (ld7) ld7.style.removeProperty("max-width");
        if (!ld7 || !st7) return;
        var lr7 = ld7.getBoundingClientRect(), or7 = oj.getBoundingClientRect(), sr7 = st7.getBoundingClientRect();
        var h7 = Math.max(96, Math.min(330, Math.floor(or7.bottom - lr7.bottom - 14)));
        H.style.setProperty("--sea47h", h7 + "px");
        var w7 = h7 * 247 / 520, bw7 = Math.floor(sr7.right - (or7.left + w7 + 16) - 4);
        H.style.setProperty("--sea47bw", Math.max(150, Math.min(300, bw7)) + "px");
        return;
      }
      var cr = ch.getBoundingClientRect(), fr = ft.getBoundingClientRect(), or = oj.getBoundingClientRect();
      var cur = parseFloat(getComputedStyle(H).getPropertyValue("--seaTop45")) || (or.top - cr.top + ch.scrollTop);
      var want = fr.top - cr.top + ch.scrollTop - 8 - oj.offsetHeight;
      if (ti) { var tr = ti.getBoundingClientRect(); want = Math.max(want, tr.top - cr.top + ch.scrollTop - 40); }
      if (Math.abs(want - cur) > 0.5) H.style.setProperty("--seaTop45", Math.round(want) + "px");
      /* 狭い画面（1024×487など）：おじさんの脚が説明文の行末に重なるときは、説明文をおじさんの手前で折り返す（字の大きさは変えない） */
      var ld = document.querySelector("#ch-sea .ch-lead");
      if (ld) {
        var img = oj.querySelector("img") || oj, ir = img.getBoundingClientRect(), lr = ld.getBoundingClientRect();
        var hitV = ir.bottom > lr.top && ir.top < lr.bottom;
        ld.style.removeProperty("max-width"); lr = ld.getBoundingClientRect();
        var inkR = inkRight(ld); hitV = ir.bottom > lr.top && ir.top < lr.bottom;
        if (hitV && inkR !== null && ir.left < inkR + 8) ld.style.setProperty("max-width", Math.max(240, Math.floor(ir.left - lr.left - 16)) + "px", "important");
      }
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
  /* 15) クイズの吹き出し：問題文の左端を、1行目の「第1問」の札の右の文の左端にそろえる */
  function qzIndent() {
    try {
      var b = document.querySelector("#pop-quiz .qz-bub"); if (!b) return;
      var no = b.querySelector(".qz-no"), fu = b.querySelector(".qz-furi"), qq = b.querySelector(".qz-q");
      if (!qq || !qq.offsetWidth) return;
      var cur = parseFloat(getComputedStyle(H).getPropertyValue("--qzi45")) || 0;
      var rs = [];
      if (no && fu && no.offsetWidth > 0 && getComputedStyle(no).visibility !== "hidden") {
        var g = document.createRange(); g.selectNodeContents(fu);
        rs = [].filter.call(g.getClientRects(), function (r) { return r.width > 0; });
      }
      /* 札が無い画面（答えの画面など）は字下げしない */
      if (!rs.length) { if (cur) H.style.setProperty("--qzi45", "0px"); return; }
      var base = qq.getBoundingClientRect().left;
      var want = Math.max(0, Math.round(rs[0].left - base));
      if (Math.abs(want - cur) > 0.5) H.style.setProperty("--qzi45", want + "px");
    } catch (e) {}
  }
  setInterval(qzIndent, 150);
  /* 日数の桁が変わったとき（999→1000 など）にそろえ直す */
  setInterval(align, 5000);
})();
