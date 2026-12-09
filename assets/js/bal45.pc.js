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
  /* 第43版f8（係長）：音のボタン。ポップアップを開いている間も隠れず押せるように、下の帯の「次へ」の左隣（無ければ右下）に置く。「次へ」には重ねない */
  setInterval(function () {
    try {
      if (!document.body.classList.contains("pop-open")) { H.style.removeProperty("--snd48r"); H.style.removeProperty("--snd48b"); return; }
      var cands = [document.getElementById("pn-next"), document.querySelector(".alb-view .av-next")], nx = null, i;
      for (i = 0; i < cands.length; i++) { var c = cands[i]; if (!c) continue; var cs = getComputedStyle(c), r = c.getBoundingClientRect(); var par = c.parentElement ? getComputedStyle(c.parentElement) : null; if (r.width > 4 && cs.display !== "none" && cs.visibility !== "hidden" && (!par || par.visibility !== "hidden")) { nx = r; break; } }
      var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
      if (nx) { H.style.setProperty("--snd48r", Math.round(vw - nx.left + 12) + "px"); H.style.setProperty("--snd48b", Math.max(6, Math.round(vh - nx.bottom + (nx.height - 44) / 2)) + "px"); }
      else { H.style.setProperty("--snd48r", "14px"); H.style.setProperty("--snd48b", "14px"); }
    } catch (e) {}
  }, 300);
  /* 第43版f9（係長）：動画の窓（ep-modal）を開いている間は、窓の外の音ボタンが押せない（窓の裏の暗幕が全面を覆うため）。
     窓の中に同じ見た目の音ボタンを重ねて置き、押すと本物の音ボタンを押す。「閉じる」などとは重ねない位置にずらす */
  (function () {
    var px = null;
    function R(e) { var b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }
    function hit(a, b, m) { return a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m; }
    function sync() {
      var dlg = document.querySelector("dialog.ep-modal"), real = document.getElementById("sound-toggle");
      if (!dlg || !real || !dlg.open) { if (px && px.parentNode) px.parentNode.removeChild(px); px = null; return; }
      if (!px || !px.isConnected) {
        px = real.cloneNode(true); px.removeAttribute("id"); px.classList.add("snd-proxy49"); px.setAttribute("type", "button"); [].forEach.call(px.querySelectorAll(".st-cap"), function (c) { c.parentNode.removeChild(c); });
        px.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); real.click(); });
        dlg.appendChild(px);
      }
      px.className = real.className + " snd-proxy49";
      var rb = R(real), sz = rb.w, vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, dr = R(dlg);
      var others = [].slice.call(dlg.querySelectorAll("button, a, video, input, select")).filter(function (e) { return e !== px && e.offsetWidth > 0; });
      /* 第43版f10（係長）：窓の枠の内側に収める。「閉じる」の左隣（同じ高さ）を第一候補にし、だめなら「閉じる」の下、右下の隅の順。
         ほかの操作部品（閉じる・動画・章の札・リンク）と重ならない最初の位置を使い、窓の枠からは必ず内側に収める */
      var cl = dlg.querySelector(".em-close, .ep-close, button[class*='close']"), cr = cl && cl.offsetWidth > 0 ? R(cl) : null, cands = [], gap = Math.max(14, Math.round(sz * 0.3));
      if (cr) { cands.push([cr.l - gap - sz, cr.t + (cr.h - sz) / 2]); cands.push([cr.l - gap - sz, cr.t]); cands.push([cr.r - sz, cr.b + gap]); }
      cands.push([dr.r - gap - sz, dr.b - gap - sz]); cands.push([dr.r - gap - sz, dr.t + gap]);
      var left = cands[0][0], top = cands[0][1], ci, k2;
      for (ci = 0; ci < cands.length; ci++) {
        var me = { l: cands[ci][0], t: cands[ci][1], r: cands[ci][0] + sz, b: cands[ci][1] + sz }, bad = false;
        if (me.l < dr.l + 4 || me.r > dr.r - 4 || me.t < dr.t + 4 || me.b > dr.b - 4) bad = true;
        for (k2 = 0; !bad && k2 < others.length; k2++) { if (hit(me, R(others[k2]), 4)) bad = true; }
        if (!bad) { left = me.l; top = me.t; break; }
      }
      px.style.cssText = "position:fixed !important; left:" + Math.round(left) + "px !important; top:" + Math.round(top) + "px !important; right:auto !important; bottom:auto !important; width:" + sz + "px !important; height:" + rb.h + "px !important; margin:0 !important; z-index:2147483647 !important; pointer-events:auto !important; display:flex !important;";
    }
    setInterval(sync, 400);
    document.addEventListener("click", function () { setTimeout(sync, 60); setTimeout(sync, 400); }, true);
  })();
  /* 第43版f8：拡大が1.9倍以上（2560など）のときだけ k2x を付ける（字をもう一段大きくする画面の印） */
  setInterval(function () { var k = parseFloat(getComputedStyle(H).getPropertyValue("--k43i")) || 1; H.classList.toggle("k2x", k >= 1.9); H.classList.toggle("k15", k >= 1.4); }, 500);
  /* 第43版f8（主任②）：吹き出しの高さが文に合わせて変わったとき、枠の形（SVG）をすぐ描き直す。
     1920で枠が文より短いまま残り、「タップで次へ」が枠の外に出ていた */
  (function () {
    var busy = false;
    function repaint() { if (busy) return; busy = true; requestAnimationFrame(function () { busy = false; try { if (window.__fx42 && window.__fx42.paint) window.__fx42.paint(); } catch (e) {} }); }
    try {
      var ro = new ResizeObserver(repaint), seen = [];
      setInterval(function () { [].forEach.call(document.querySelectorAll(".oj-bub"), function (b) { if (seen.indexOf(b) < 0) { seen.push(b); ro.observe(b); } }); }, 400);
      window.addEventListener("oji:popopen", function () { [300, 900, 1500, 2300].forEach(function (ms) { setTimeout(repaint, ms); }); });
      /* 台詞が変わった直後（ふわっと出る間）も、数回描き直して枠が文より短いまま見えないようにする */
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) {
          var m = ms[i], t = m.target, el = t && (t.nodeType === 1 ? t : t.parentElement), own = false, nn = [].slice.call(m.addedNodes || []).concat([].slice.call(m.removedNodes || []));
          if (m.type === "childList" && nn.length) { own = nn.every(function (x) { return x.nodeType === 1 && x.classList && (x.classList.contains("bub-tail42") || x.classList.contains("bub-shape42") || x.classList.contains("bs-txt")); }); }
          if (own) continue;
          if (el && el.closest && el.closest(".oj-bub")) { [0, 40, 80, 120, 170, 230, 300, 400, 520].forEach(function (d) { setTimeout(repaint, d); }); break; }
        }
      }).observe(document.body, { childList: true, characterData: true, subtree: true });
    } catch (e) {}
  })();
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
      /* 第43版f11：吹き出しは CSS zoom がかかっている。見た目の差（rect）をそのままpaddingに入れると zoom 倍だけ右へずれる（1280で約12px・1920で約40px）。zoom 分で割ってから入れる */
      var zz = qq.offsetWidth ? qq.getBoundingClientRect().width / qq.offsetWidth : 1; if (!(zz > 0.5 && zz < 4)) zz = 1;
      var want = Math.max(0, Math.round((rs[0].left - base) / zz));
      if (Math.abs(want - cur) > 0.5) H.style.setProperty("--qzi45", want + "px");
    } catch (e) {}
  }
  setInterval(qzIndent, 150);
  /* 日数の桁が変わったとき（999→1000 など）にそろえ直す */
  setInterval(align, 5000);
})();
