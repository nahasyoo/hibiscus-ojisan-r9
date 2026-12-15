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
  /* 43t12：文字の倍率は、いくつかの測り方の一番大きい値をとる。
     ①100pxの文字の計算値（文字だけを大きくする仕組みが計算値に出る場合）
     ②同じ文字の実際の高さ（計算値は100pxのままでも、描くときに大きくする仕組みの場合＝LINEの中のブラウザの textZoom など）
     ③ブラウザの「標準の文字の大きさ」（font-size: medium と rem。ふつうは16px。設定で大きくすると変わる）
     どれでも測れない環境では、幅（360未満）の条件で守る */
  var mprobe = null;
  function scale() {
    var f = 1;
    try {
      if (!probe || !probe.isConnected) { probe = D.createElement("span"); probe.id = "tz-probe"; probe.setAttribute("aria-hidden", "true"); probe.style.cssText = "position:absolute;left:-999px;top:0;visibility:hidden;font-size:100px;line-height:1;white-space:nowrap"; probe.textContent = "あ"; (D.body || H).appendChild(probe); }
      if (!mprobe || !mprobe.isConnected) { mprobe = D.createElement("span"); mprobe.id = "tz-probe-m"; mprobe.setAttribute("aria-hidden", "true"); mprobe.style.cssText = "position:absolute;left:-999px;top:0;visibility:hidden;font-size:medium;line-height:1;white-space:nowrap"; mprobe.textContent = "あ"; (D.body || H).appendChild(mprobe); }
      var cs = parseFloat(getComputedStyle(probe).fontSize) / 100; if (cs > 0) f = Math.max(f, cs);
      var rh = probe.getBoundingClientRect().height / 100; if (rh > 0 && rh < 4) f = Math.max(f, rh);
      var md = parseFloat(getComputedStyle(mprobe).fontSize) / 16; if (md > 0 && md < 4) f = Math.max(f, md);
      var rt = parseFloat(getComputedStyle(H).fontSize) / 16; if (rt > 0 && rt < 4 && !H.style.fontSize) f = Math.max(f, rt);
    } catch (e) {}
    return f;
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
  /* 43t13：見出しなどに出てくる言葉。ここにある言葉は途中で折らない */
  var KNOWN = ["農業委員会", "女性協議会", "女性委員", "研修会", "沖縄県", "ハーバービュー", "ホテル", "市町村", "ブロック", "令和9年度", "九州", "沖縄", "ごあんない", "日時と会場", "日時", "会場", "今月の", "お届け", "おじさんからの", "おじさん", "これまでの", "古宇利", "毎月咲く", "クイズ", "メニュー", "開催まで", "ハイビスカス", "のぞいて", "見たい", "ところ", "押してください"];
  var KRE = new RegExp(KNOWN.slice().sort(function (a, b) { return b.length - a.length; }).join("|"), "g");
  var SEG = null; try { SEG = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("ja", { granularity: "word" }) : null; } catch (e) { SEG = null; }
  function splitKnown(s) {
    /* 知っている言葉で切り、残りは言葉の単位（Intl.Segmenter があれば）で切る */
    var out = [], last = 0, m; KRE.lastIndex = 0;
    function rest(r) { if (!r) return; if (r.length > 4 && SEG) { var a = [], q; try { var it = SEG.segment(r)[Symbol.iterator](); for (q = it.next(); !q.done; q = it.next()) a.push(q.value.segment); } catch (e) { a = [r]; } /* 数字とそのあとの単位（2分・41秒）は離さない */ for (var z = 0; z < a.length - 1; z++) { if (/[0-9０-９]$/.test(a[z]) && /^[年月日時分秒回個輪人名円歳]/.test(a[z + 1])) { a[z] += a[z + 1].charAt(0); a[z + 1] = a[z + 1].slice(1); if (!a[z + 1]) a.splice(z + 1, 1); } } var cur = ""; a.forEach(function (w) { cur += w; if (cur.length >= 2) { out.push(cur); cur = ""; } }); if (cur) { if (out.length && cur.length < 2) out[out.length - 1] += cur; else out.push(cur); } } else out.push(r); }
    while ((m = KRE.exec(s))) { rest(s.slice(last, m.index)); out.push(m[0]); last = m.index + m[0].length; }
    rest(s.slice(last)); return out;
  }
  function tok(t) {
    var parts = WORDS[t.trim()];
    if (!parts) {
      parts = [];
      t.split(/(\s+)/).forEach(function (seg) {
        if (!seg) return; if (/^\s+$/.test(seg)) { parts.push(" "); return; }
        if (WORDS[seg]) { WORDS[seg].forEach(function (x) { parts.push(x); }); return; }
        /* 「（約2分41秒）」のような短いかっこは、ひとかたまりにする */
        seg.split(/(（[^）]{1,12}）)/).forEach(function (g, gi) {
          if (!g) return; if (gi % 2 === 1) { parts.push(g); return; }
          g.match(CHUNK).filter(function (x) { return x; }).forEach(function (c) { if (c.length > 4) splitKnown(c).forEach(function (x) { parts.push(x); }); else parts.push(c); });
        });
      });
    }
    /* 1文字だけの切れ端は前とつなぐ。閉じかっこ・「、」「。」「？」「！」で始まる切れ端は前に、開きかっこで終わる切れ端は次につなぐ（行の先頭・末尾に来ないように） */
    var out = []; parts.forEach(function (s) { if (s !== " " && out.length && out[out.length - 1] !== " " && ((s.length <= 1 && !/[）」』]$/.test(out[out.length - 1])) || /^[）」』、。，．！？ー]/.test(s))) out[out.length - 1] += s; else out.push(s); });
    for (var q = 0; q < out.length - 1; q++) { if (out[q] !== " " && (/[（「『]$/.test(out[q]) || /^[0-9０-９]+$/.test(out[q])) && out[q + 1] !== " ") { out[q + 1] = out[q] + out[q + 1]; out.splice(q, 1); q--; } }
    return out.filter(function (x) { return x !== " "; }).length < 2 ? null : out;
  }
  function spans(out, into, before) {
    out.forEach(function (s) { var n; if (s === " ") n = D.createTextNode(" "); else { n = D.createElement("span"); n.className = "tz-nw"; n.textContent = s; } if (before) into.insertBefore(n, before); else into.appendChild(n); });
  }
  function phrase(sel) {
    var list = D.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) {
      var e = list[i]; if (e.getAttribute("data-tzp") || e.getAttribute("data-tzh")) continue;
      if (!e.children.length) {
        var t = e.textContent; if (!t || t.length < 4) continue;
        var out = tok(t) || ((e.matches(".m4-t, .m4-s, .mo-t, .mo-s, .cd-t, .cd-place") && t.trim().length <= 10) ? [t.trim()] : null); if (!out) continue;
        e.setAttribute("data-tzp", t); e.textContent = ""; spans(out, e);
      } else if (e.matches(".ch-title, .ch-step, .pi-title, .pq-title, .gs-year, .wait-tease")) {
        /* <br> や <small> を含む見出し：直下の文だけ言葉ごとに分ける（<br> と <small> はそのまま） */
        var kids = [].slice.call(e.childNodes), did = false, html = e.innerHTML;
        kids.forEach(function (n) { if (n.nodeType !== 3 || n.textContent.trim().length < 3) return; var o = tok(n.textContent) || [n.textContent.trim()]; /* 43t14：分けられない短い行（「おじさんからの」）も1つのかたまりにして、途中で折らない */ spans(o, e, n); e.removeChild(n); did = true; });
        if (did) e.setAttribute("data-tzh", html);
      }
    }
  }
  function unphrase() { var t = D.querySelector("#hero .event-name-vis[data-tzm0]"); if (t) { t.style.removeProperty("margin-top"); t.removeAttribute("data-tzm0"); } var l = D.querySelectorAll("[data-tzp]"); for (var i = 0; i < l.length; i++) { l[i].textContent = l[i].getAttribute("data-tzp"); l[i].removeAttribute("data-tzp"); } var h = D.querySelectorAll("[data-tzh]"); for (var k = 0; k < h.length; k++) { h[k].innerHTML = h[k].getAttribute("data-tzh"); h[k].removeAttribute("data-tzh"); } }
  var PH = ".mo-t, .mo-s, .m4-t, .m4-s, .cd-t, .cd-place, .en-l1, .en-l2, .m4-note, .brand-name, .brand span, .mv-big, .dv-v, .gs-venue, .ch-title, .ch-step, .pi-title, .pq-title, .gs-year, .dl-card .ph, .wait-tease, .dl-title";
  function apply() {
    var w = innerWidth, f = scale();
    if (w >= 900) { if (on) { H.classList.remove("tz", "tz2"); unphrase(); on = on2 = false; } return; }
    var big = w < 360 || f >= 1.12;
    var big2 = big && (w < 300 || f >= 1.45);
    if (big !== on) { H.classList.toggle("tz", big); on = big; if (!big) { unphrase(); unGap(); try { bubUnder(); } catch (e) {} [].forEach.call(D.querySelectorAll(".tz-brk, [data-tzs]"), function (e) { e.classList.remove("tz-brk"); if (e.hasAttribute("data-tzs")) { e.style.removeProperty("font-size"); e.removeAttribute("data-tzs"); } }); var g = D.querySelector(".hero .count-grid.tz-cd2"); if (g) g.classList.remove("tz-cd2"); } }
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
    if (W.__bal14) { if (cur) t.style.removeProperty("margin-top"); return; } /* 第43版t14：上の帯との間は __bal14（hero-grid の padding-top）で決める */
    var need = br.getBoundingClientRect().bottom + 4 - (t.getBoundingClientRect().top - cur);
    var mt = Math.max(m0, Math.round(need));
    if (Math.abs(mt - cur) > 1) t.style.setProperty("margin-top", mt + "px", "important");
  }
  /* 章（今月のお届けなど）の上のおじさんの吹き出しが大きくなって下の見出しにかかるときは、かかる分だけ下の本文を下げる（増やすだけ・閉じたら戻す） */
  function standGap() {
    var st = D.querySelectorAll(".chapter .oj-stand, .pop-pane .oj-stand");
    for (var i = 0; i < st.length; i++) {
      var s = st[i], b = s.querySelector(".oj-bub"), nx = s.nextElementSibling;
      if (!b || !nx || !s.getClientRects().length || s.id === "pi-stand") { if (s.hasAttribute("data-tzmb")) { s.style.removeProperty("margin-bottom"); s.removeAttribute("data-tzmb"); } continue; }
      var br = b.getBoundingClientRect(), sr = s.getBoundingClientRect(); if (!br.height || +getComputedStyle(b).opacity < .05) continue;
      var cur = +(s.getAttribute("data-tzmb") || 0), need = Math.ceil(br.bottom - sr.bottom + 8);
      if (need > cur) { s.setAttribute("data-tzmb", need); s.style.setProperty("margin-bottom", need + "px", "important"); }
    }
  }
  /* 43t12：とても狭いとき（tz2）は、横の吹き出しが1〜2文字幅になり本文やナビに重なるので、吹き出しをおじさんの真下に画面幅で出す */
  function bubUnder() {
    var two = H.classList.contains("tz2"), st = D.querySelectorAll(".chapter .oj-stand.oj-abs, .dl-card .oj-stand.oj-dl2");
    for (var i = 0; i < st.length; i++) {
      var s = st[i], b = s.querySelector(".oj-bub"); if (!b) continue;
      if (!two || !s.getClientRects().length) { if (b.hasAttribute("data-tzu")) { ["left", "right", "top", "bottom", "width", "max-width"].forEach(function (k) { b.style.removeProperty(k); }); b.removeAttribute("data-tzu"); s.classList.remove("tz-under"); } continue; }
      var sr = s.getBoundingClientRect(), box = s.closest(".dl-card") || s.parentElement, cr = box.getBoundingClientRect();
      var L = Math.max(8, cr.left + 6), R = Math.min(innerWidth - 8, cr.right - 6);
      b.style.setProperty("left", Math.round(L - sr.left) + "px", "important");
      b.style.setProperty("right", "auto", "important");
      b.style.setProperty("top", Math.round(sr.height + 4) + "px", "important");
      b.style.setProperty("bottom", "auto", "important");
      b.style.setProperty("width", Math.round(R - L) + "px", "important");
      b.style.setProperty("max-width", "none", "important");
      b.setAttribute("data-tzu", 1); s.classList.add("tz-under");
      var need = Math.ceil(b.getBoundingClientRect().height + 12), host = s.closest(".dl-card") ? s.closest(".dl-card") : s;
      if (s.closest(".dl-card")) { host.style.setProperty("padding-bottom", need + "px", "important"); host.setAttribute("data-tzpb", 1); }
      else if (+(s.getAttribute("data-tzmb") || 0) < need + sr.height) { s.setAttribute("data-tzmb", need + Math.round(sr.height)); s.style.setProperty("margin-bottom", (need) + "px", "important"); }
    }
    if (!two) [].forEach.call(D.querySelectorAll("[data-tzpb]"), function (e) { e.style.removeProperty("padding-bottom"); e.removeAttribute("data-tzpb"); });
  }
  function unGap() { var l = D.querySelectorAll("[data-tzmb]"); for (var i = 0; i < l.length; i++) { l[i].style.removeProperty("margin-bottom"); l[i].removeAttribute("data-tzmb"); } }
  /* 43t12：言葉のかたまりが入れ物より広いときだけ、その中でも折り返す。下のナビと×ボタンの大きさを CSS に渡す */
  /* 43t14：行の頭に「、。？！）」ー」が来ないよう、かたまりの頭の記号は前のかたまりの終わりへ移す。「タップ ▶」の ▶ だけが次の行に行かないよう、つなげる */
  function kinso() {
    var l = D.querySelectorAll("span.bk, .tz-nw"), i;
    for (i = 0; i < l.length; i++) {
      var e = l[i], f = e.firstChild; if (!f || f.nodeType !== 3) continue;
      var m = /^[、。，．！？）」』ー]+/.exec(f.textContent); if (!m) continue;
      var pv = e.previousSibling; while (pv && pv.nodeType === 3 && !pv.textContent.trim()) pv = pv.previousSibling;
      if (!pv || pv.nodeType !== 1 || !(pv.matches("span.bk, .tz-nw"))) continue;
      f.textContent = f.textContent.slice(m[0].length); pv.appendChild(D.createTextNode(m[0]));
    }
    /* かたまりのすぐ後ろの「、」「。」などは、かたまりの中に入れる（「沖縄まで／、おじさんと」をなくす） */
    var kp = D.querySelectorAll(".phrase-keep, span.bk, .tz-nw, .phr > .ph");
    for (i = 0; i < kp.length; i++) {
      var y = kp[i], nx = y.nextSibling; if (!nx || nx.nodeType !== 3) continue;
      var mm = /^[、。，．！？）」』]+/.exec(nx.textContent); if (!mm) continue;
      nx.textContent = nx.textContent.slice(mm[0].length); y.appendChild(D.createTextNode(mm[0]));
    }
    var a = D.querySelectorAll(".dl-l3");
    for (i = 0; i < a.length; i++) {
      var x = a[i], lt = x.lastChild; if (!lt || lt.nodeType !== 3 || lt.textContent.trim() !== "▶") continue;
      var b = lt.previousSibling; while (b && b.nodeType === 3 && !b.textContent.trim()) b = b.previousSibling;
      if (!b || b.nodeType !== 1 || b.tagName !== "B" || b.parentElement.classList.contains("tz-nw2")) continue;
      var w = D.createElement("span"); w.className = "tz-nw2"; w.style.whiteSpace = "nowrap"; x.insertBefore(w, b); w.appendChild(b); w.appendChild(D.createTextNode("\u00a0")); w.appendChild(D.createTextNode("▶")); x.removeChild(lt);
    }
  }
  /* 43t14：1つのかたまりを、言葉の単位の小さいかたまりに分ける。中に要素があるもの（吹き出しの禁則の span など）は分けない */
  function subSplit(e) {
    if (!SEG || e.children.length || e.closest("#bubble-text, .qz-q, .oj-bub")) return false;
    var t = e.textContent; if (!t || t.length < 3) return false;
    var a = [], it, q; try { it = SEG.segment(t)[Symbol.iterator](); for (q = it.next(); !q.done; q = it.next()) a.push(q.value.segment); } catch (x) { return false; }
    var out = [];
    a.forEach(function (g) {
      var prev = out.length ? out[out.length - 1] : null;
      if (prev != null && (g.length <= 1 || /^[、。，．！？ー）」』]/.test(g) || /^[0-9０-９]+$/.test(prev) || /[（「『]$/.test(prev))) out[out.length - 1] = prev + g; else out.push(g);
    });
    if (out.length < 2) return false;
    var host = e.parentElement; if (!host) return false;
    /* もとに戻せるように：サイトの .ph などは data-tzp に元の文を残す（tz-nw は親が元を持っている） */
    if (!e.classList.contains("tz-nw")) { if (!e.getAttribute("data-tzp")) e.setAttribute("data-tzp", t); e.textContent = ""; spans(out, e); return true; }
    spans(out, host, e); host.removeChild(e); return true;
  }
  function fitChunks() {
    kinso(); var l = D.querySelectorAll(".tz-nw, .dl-card .ph:not([data-tzp]), .phr > .ph:not([data-tzp]), .qz-furi, .dl-l3 b, span.bk"), i, e, k, need = [];
    /* いったん全部の「縮める・折る」を外して、ほんとうの幅で測り直す（途中の一瞬の幅で決めない）。画面には描かない（同じ処理の中で戻す） */
    for (i = 0; i < l.length; i++) { if (l[i].classList.contains("tz-brk")) l[i].classList.remove("tz-brk"); if (l[i].hasAttribute("data-tzs")) { l[i].style.removeProperty("font-size"); l[i].removeAttribute("data-tzs"); } }
    /* 1行に並べたときの、ほんとうの幅を測るため、一時的に折り返しを止める */
    for (i = 0; i < l.length; i++) l[i].style.setProperty("white-space", "nowrap", "important");
    for (i = 0; i < l.length; i++) {
      e = l[i]; var p = e.parentElement; if (!p || !e.getClientRects().length) continue;
      /* 動き（拡大・移動）に左右されない、レイアウト上の幅で比べる */
      var blk = p; while (blk && blk !== D.body && /^inline/.test(getComputedStyle(blk).display)) blk = blk.parentElement;
      var avail = blk ? blk.clientWidth : innerWidth, ls = null;
      if (blk) { var cs = getComputedStyle(blk); avail -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0); ls = blk.getBoundingClientRect().left + (parseFloat(cs.paddingLeft) || 0); }
      var cd = e.closest(".dl-card");
      if (cd && ls != null) { avail = Math.min(avail, cd.getBoundingClientRect().right - 4 - ls); }
      var w = e.offsetWidth;
      if (w > avail + 1) need.push([e, avail, w]);
    }
    for (i = 0; i < l.length; i++) l[i].style.removeProperty("white-space");
    for (k = 0; k < need.length; k++) {
      var n = need[k], ratio = n[1] / n[2];
      /* 少し縮めれば入るときは縮める（言葉の途中で折らない）。縮めても入らない（7割より小さくなる）ときだけ折る */
      if (ratio >= .7 && ratio > 0) { n[0].style.setProperty("font-size", (Math.floor(ratio * 1000) / 10) + "%", "important"); n[0].setAttribute("data-tzs", 1); continue; }
      /* 43t14：縮めても入らないときは、まず言葉の単位（Intl.Segmenter）で小さいかたまりに分け直す（1文字・助詞は前につなぐ）。次の測り直しで、それぞれを測る */
      if (subSplit(n[0])) continue;
      /* 分けられない1語（カタカナの長い言葉など）は、55%まで縮める。それでも入らないときだけ折る */
      if (ratio >= .55) { n[0].style.setProperty("font-size", (Math.floor(ratio * 1000) / 10) + "%", "important"); n[0].setAttribute("data-tzs", 1); }
      else n[0].classList.add("tz-brk");
    }
    try {
      var nav = D.getElementById("pop-nav"); if (nav && nav.getClientRects().length) H.style.setProperty("--tznav", Math.ceil(nav.getBoundingClientRect().height) + "px");
      var x = D.querySelector(".pop-close"); if (x && x.getClientRects().length) H.style.setProperty("--tzx", Math.ceil(x.getBoundingClientRect().width) + "px");
    } catch (e2) {}
  }
  function guard() {
    try { fitChunks(); } catch (e) {}
    try { bubUnder(); } catch (e) {}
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
/* 第43版t14：ホームの縦の並びを「文字・絵の端」でそろえる。
   上の帯（協議会の名前）の文字の下の端→題、題・日時・会場→海、海→おじさんと吹き出し、→メニュー、→通り道、→LINE の間を同じにする。
   箱の間は CSS（row-gap＋margin-top:auto）で等分し、箱と中の文字・絵の端のずれの分だけ、各ブロックの margin-bottom で打ち消す。 */
(function () {
  var D = document, H = D.documentElement, W = window;
  if (!H.classList.contains("dev-sp")) return;
  function U(a, b) { if (!a) return b; if (!b) return a; return { t: Math.min(a.t, b.t), b: Math.max(a.b, b.b) }; }
  function box(e) { if (!e || !e.getClientRects().length) return null; var c = getComputedStyle(e); if (c.display === "none" || c.visibility === "hidden") return null; var r = e.getBoundingClientRect(); if (r.width < .5 || r.height < .5) return null; return { t: r.top, b: r.bottom }; }
  function txt(e) {
    if (!e) return null; var r = null, tw = D.createTreeWalker(e, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; var p = n.parentElement; if (!p || !p.getClientRects().length || p.closest(".sr-only,[aria-hidden=true]")) continue; var cs = getComputedStyle(p); if (cs.visibility === "hidden" || +cs.opacity === 0) continue; var rg = D.createRange(); rg.selectNodeContents(n); var rs = rg.getClientRects(); for (var i = 0; i < rs.length; i++) { var x = rs[i]; if (x.width < .5 || x.left < -500) continue; r = U(r, { t: x.top, b: x.bottom }); } }
    var im = e.querySelectorAll("img"); for (var j = 0; j < im.length; j++) r = U(r, box(im[j]));
    return r;
  }
  var q = function (s) { return D.querySelector(s); }, last = null;
  function fit() {
    try {
      if (innerWidth >= 900) return;
      var g = q("#hero .hero-grid"), br = q(".brand"); if (!g || !br) return;
      var hg = parseFloat(getComputedStyle(g).rowGap) || 0, gt = g.getBoundingClientRect().top;
      var tn = q("#event-name"), tb = box(tn), ti = txt(tn) || tb, bk = txt(br) || box(br);
      var B = [
        { el: q("#event-venue"), base: 0, ink: U(U(txt(q("#event-venue")), box(q("#event-venue .mv-btn-in"))), null) },
        { el: q("#hero .sea-zone"), base: 0 },
        { el: q("#stage"), base: 0, ink: U(box(q("#stage .bubble")), box(q("#stage .oji-pic"))) },
        { el: q("#cards-strip"), base: 0, ink: box(q("#hero .menu43-open")) },
        { el: q("#hero .run-lane"), base: 0, ink: U(box(q("#hero .run-lane")), box(q("#hero .run-lane .fx-bud"))) },
        { el: q("#hero .hero-toc"), base: null, ink: U(box(q("#hero .hero-toc .toc-line")), box(q("#hero .hero-toc .toc-smile"))) }
      ];
      var want = { pt: null, mb: [] };
      if (bk && tb && ti) want.pt = Math.round(bk.b - gt + hg - (ti.t - tb.t));
      for (var i = 0; i < B.length; i++) { var x = B[i]; x.bx = box(x.el); if (!x.ink) x.ink = x.bx; }
      for (var k = 0; k < B.length - 1; k++) {
        var a = B[k], b = B[k + 1]; if (!a.bx || !b.bx || !a.ink || !b.ink) { want.mb.push(null); continue; }
        var dB = a.bx.b - a.ink.b, dT = b.ink.t - b.bx.t;
        /* もとの margin（base）から、ずれの分だけ足し引きする（今の値に重ねない） */
        var wmb = Math.round((a.base - (dB + dT)) * 2) / 2;
        /* 43t16（係長13）：会場の押せる範囲（a.dv-vn の44px）が、文字の端でそろえた間隔だけだと海に0pxで接する（375×553）。押せる範囲の下端から海まで、最低4pxは空ける（高さ600px以下の短い画面だけ。ふつうの高さは、文字の端でそろえた等しい間隔のまま） */
        if (k === 0 && innerHeight <= 600) { var hit = box(q("#event-venue a.dv-vn")); if (hit) { var mn = Math.round((hit.b - a.bx.b + 4) * 2) / 2; if (mn > wmb) wmb = mn; } }
        want.mb.push(wmb);
      }
      /* 動きの途中で測った値は使わない：値ごとに、2回続けて（1px以内で）同じときだけ入れる */
      var pv = last || { pt: null, mb: [] }; last = want;
      if (want.pt != null && pv.pt != null && Math.abs(want.pt - pv.pt) <= 1 && want.pt > 0 && want.pt < 400) { var cp = parseFloat(H.style.getPropertyValue("--bal-pt")); if (isNaN(cp) || Math.abs(cp - want.pt) >= 1) H.style.setProperty("--bal-pt", want.pt + "px"); }
      for (var m = 0; m < want.mb.length; m++) { var v = want.mb[m], v0 = pv.mb[m]; if (v == null || v0 == null || Math.abs(v - v0) > 1 || Math.abs(v) > 60) continue; var e = B[m].el, c = parseFloat(getComputedStyle(e).marginBottom) || 0; if (Math.abs(c - v) >= 1) e.style.setProperty("margin-bottom", v + "px", "important"); }
    } catch (e) { W.__bal14err = String(e); }
  }
  fit(); D.addEventListener("DOMContentLoaded", fit); addEventListener("load", fit); addEventListener("resize", function () { last = null; fit(); });
  setInterval(fit, 300);
  W.__bal14 = fit;
})();
