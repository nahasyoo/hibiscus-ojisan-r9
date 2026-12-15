/* 43t8：ハイビスカスおじさんの「いつ見ても何か起きる」仕掛け（12種）。
   ・開いている間、15〜40秒おきにランダムで1つ起こす。同じものは2回続けない。
   ・一時的に出る絵や字は、画面の一番上の層（#g43、pointer-events:none）に置く。下のボタンはいつでも押せる。
   ・常に出ているおじさん・吹き出しの位置と大きさは変えない（隠す・字を重ねるだけ）。
   ・ふらつきを抑える設定では、動きの少ない仕掛けだけを、ゆっくり出す。光る仕掛け（自撮り）は出さない。
   ・音はミュートの設定（hibiscus-hp-sound）に従う。
   ・確かめ用：?gag=番号 で、その仕掛けを2.5秒後に起こし、以後8秒ごとにくり返す。 */
(function () {
  "use strict";
  var D = document, H = D.documentElement, W = window;
  var reduce = false; try { reduce = W.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var B = (W.__B != null ? W.__B : (/\/episodes\//.test(location.pathname) ? "../../" : "")), IMG = B + "assets/img/";
  if (!D.getElementById("hero")) return;
  var layer = null;
  function L() { if (!layer || !layer.isConnected) { layer = D.createElement("div"); layer.id = "g43"; layer.setAttribute("aria-hidden", "true"); D.body.appendChild(layer); } return layer; }
  function $(s) { return D.querySelector(s); }
  function R(e) { return e ? e.getBoundingClientRect() : null; }
  function ok(r) { return r && r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight; }
  function mk(cls, html, css) { var e = D.createElement("div"); e.className = "g43 " + cls; if (html != null) e.innerHTML = html; if (css) for (var k in css) e.style[k] = typeof css[k] === "number" ? css[k] + "px" : css[k]; if (!STALE) L().appendChild(e); return e; }
  /* 43t28：cancelAll（項目を開いた・メニューを開いた）より前に予約された時間差の続きは、実行しても新しい吹き出し・出ていく2人・透明/しゃがみを作らない（STALE）。片付けだけは通す */
  var STALE = false, cancelAt = 0;
  function later(fn, ms) { var t0 = Date.now(); return setTimeout(function () { STALE = t0 <= cancelAt; try { fn(); } catch (e) {} STALE = false; }, ms); }
  function gone(e, ms) { later(function () { if (e && e.parentNode) e.parentNode.removeChild(e); }, ms); }
  /* 43t28：常駐のおじさんが透明・しゃがみ（g43-hide / g43-duck）のあいだは、ほかの一言（あわわ！など）を出さない。出ていく2人（.g43-buddy）がいるときだけ例外 */
  function uncleHidden() { var m = D.getElementById("ojisan"); return !!(m && (m.classList.contains("g43-hide") || m.classList.contains("g43-duck")) && !D.querySelector("#g43 .g43-buddy")); }
  function say(r, text, ms, side) { /* 小さな一言（一時的。メイン項目に数秒かかってよい） */
    if (STALE || uncleHidden() || blocked()) return D.createElement("span"); /* 43t28：項目を開いている・メニューが開いているあいだは新しい一言を出さない */
    var b = mk("g43-say" + (side === "l" ? " g43-say-l" : ""), text);
    var x = side === "l" ? r.left - 6 : r.left + r.width * 0.5, y = r.top + 4;
    /* 43t9：吹き出しの本当の幅（offsetWidth）を測り、左右とも画面の内側（4px）に収める。真ん中基準（translate -50%）なので、左端・右端では半分が切れていた */
    var bw = b.offsetWidth || 60, bh = b.offsetHeight || 24, hw = side === "l" ? bw : bw / 2;
    x = Math.max(4 + hw, Math.min(innerWidth - 4 - (side === "l" ? 0 : bw / 2), x));
    b.style.left = x + "px"; b.style.top = Math.max(4 + bh, y) + "px";
    gone(b, ms || 1600); return b;
  }
  /* 音：ミュートでないとき、すでに動いている音の仕組みがあれば小さく鳴らす */
  function snd(kind) {
    try {
      if (localStorage.getItem("hibiscus-hp-sound") === "off") return;
      var st = D.getElementById("sound-toggle"); if (st && st.classList.contains("is-off")) return;
      var c = (W.__hpCtx || []).filter(function (x) { return x && x.state === "running"; })[0]; if (!c) return;
      var t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      var f = { pop: [880, 220, 0.12], shutter: [1600, 400, 0.08], note: [660, 990, 0.18], clap: [500, 300, 0.07], achoo: [300, 120, 0.25] }[kind] || [600, 300, 0.1];
      o.type = kind === "note" ? "sine" : "triangle"; o.frequency.setValueAtTime(f[0], t); o.frequency.exponentialRampToValueAtTime(f[1], t + f[2]);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + f[2] + 0.05);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + f[2] + 0.08);
    } catch (e) {}
  }
  function oji() { var e = D.getElementById("ojisan"); var r = R(e); return ok(r) ? r : null; }
  function bub() { var e = D.getElementById("bubble"); var r = R(e); return e && e.offsetParent !== null && ok(r) && getComputedStyle(e).opacity > 0.5 ? r : null; }
  function num(u) { var e = $('.count-num[data-unit="' + u + '"]'); return e && ok(R(e)) ? e : null; }
  /* 43t9：大きさ0のもの（PCでは「メニューを見る」のボタンが display:none）は飛ばして、見えている最初のものを使う */
  function menuBtn() { var c = [".menu43-open", "#cards-strip .card-sea", "#cards-strip"]; for (var i = 0; i < c.length; i++) { var e = $(c[i]); if (e && ok(R(e))) return e; } return null; }
  /* 43t28：おじさんが透明になる・引っこむあいだ、常駐の吹き出し（#bubble）を同じ瞬間（先に）消し、おじさんが戻って見え始めてから出す（吹き出しだけが残るコマを0に） */
  function hideBub(ms) { if (STALE) return; var b = D.getElementById("bubble"); if (!b) return; b.classList.add("g43-hideb"); later(function () { b.classList.remove("g43-hideb"); }, ms + 180); }
  function hideRes(e, ms) { if (!e || STALE) return; if (e.id === "ojisan") hideBub(ms); e.classList.add("g43-hide"); later(function () { e.classList.remove("g43-hide"); }, ms); }

  var G = {};
  /* 0 カウントダウンつつき */
  G[0] = function () {
    var s = num("seconds"), o = oji(); if (!s || !o) return false; var r = R(s);
    var f = mk("g43-finger", "👉", { left: o.left - 30, top: o.top + o.height * 0.3 });
    f.animate([{ left: (o.left - 30) + "px", top: (o.top + o.height * 0.3) + "px" }, { left: (r.left - 26) + "px", top: (r.top + r.height * 0.3) + "px", offset: 0.35 }, { left: (r.left - 18) + "px", top: (r.top + r.height * 0.3) + "px", offset: 0.45 }, { left: (r.left - 26) + "px", top: (r.top + r.height * 0.3) + "px", offset: 0.55 }, { left: (r.left - 26) + "px", top: (r.top + r.height * 0.3) + "px", opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1700, easing: "ease-in-out", fill: "forwards" });
    later(function () { s.classList.add("g43-drop"); say(r, "あわわ！", 1000); }, 700);
    later(function () { s.classList.remove("g43-drop"); }, 1750);
    gone(f, 1800); return true;
  };
  /* 1 書き間違えて消しゴムで直す */
  G[1] = function () {
    var b = bub(); if (!b) return false;
    var w = Math.min(b.width - 16, 190), x = b.left + 8, y = b.top + b.height - 36;
    var n = mk("g43-memo", '<span class="g43-w g43-w1">ハイビスカヌ</span><span class="g43-w g43-w2">ハイビスカス！</span><i class="g43-eraser"></i>', { left: x, top: y, width: w });
    later(function () { n.classList.add("g43-erase"); say({ left: x + w - 30, top: y - 24, width: 30, height: 10 }, "あれっ", 900); }, 900);
    later(function () { n.classList.add("g43-fixed"); }, 1900);
    gone(n, 3400); return true;
  };
  /* 2 鼻歌の音符。1つがメニューボタンの上で跳ねる */
  G[2] = function () {
    var o = oji(), m = menuBtn(); if (!o || !m) return false; var mr = R(m); snd("note");
    var notes = ["♪", "♫", "♪"];
    notes.forEach(function (t, i) {
      var e = mk("g43-note", t, { left: o.left + o.width * (0.3 + i * 0.2), top: Math.max(o.top + 6, 70) }); /* 43t11：上へ60px上がっても画面の上で切れない高さから出す */
      e.animate([{ transform: "translate(0,0)", opacity: 0 }, { transform: "translate(" + (i * 8 - 8) + "px,-26px)", opacity: 1, offset: 0.3 }, { transform: "translate(" + (i * 14 - 10) + "px,-60px)", opacity: 0 }], { duration: 1800, delay: i * 250, fill: "both" });
      gone(e, 2300);
    });
    var j = mk("g43-note g43-note-big", "♫", { left: o.left + o.width * 0.4, top: o.top });
    var tx = mr.left + mr.width * 0.55 - (o.left + o.width * 0.4), ty = mr.top - 26 - o.top;
    j.animate([{ transform: "translate(0,0)" }, { transform: "translate(" + tx * 0.5 + "px," + (ty * 0.5 - 40) + "px)", offset: 0.3 }, { transform: "translate(" + tx + "px," + ty + "px)", offset: 0.5 }, { transform: "translate(" + (tx + 14) + "px," + (ty - 22) + "px)", offset: 0.62 }, { transform: "translate(" + (tx + 26) + "px," + ty + "px)", offset: 0.74 }, { transform: "translate(" + (tx + 36) + "px," + (ty - 10) + "px)", offset: 0.84 }, { transform: "translate(" + (tx + 44) + "px," + ty + "px)", opacity: 1, offset: 0.92 }, { transform: "translate(" + (tx + 48) + "px," + ty + "px)", opacity: 0 }], { duration: 2600, delay: 300, easing: "ease-in-out", fill: "both" });
    later(function () { say(o, "ふんふん♪", 1400); }, 100);
    gone(j, 3100); return true;
  };
  /* 3 くしゃみで花びらが3枚 */
  G[3] = function () {
    var o = oji(); if (!o) return false;
    say(o, "ハ…ハ…", 800);
    later(function () { snd("achoo"); say(o, "ハックション！", 1300); var e = D.getElementById("ojisan"); if (e && !reduce) e.classList.add("g43-shake"); later(function () { e && e.classList.remove("g43-shake"); }, 450);
      for (var i = 0; i < 3; i++) (function (i) {
        var p = mk("g43-petal", "", { left: o.left + o.width * (0.35 + i * 0.12), top: o.top + o.height * 0.62 });
        var dx = (i - 1) * 46 - 20, dy = 60 + i * 18;
        p.animate([{ transform: "translate(0,0) rotate(0deg)", opacity: 1 }, { transform: "translate(" + dx + "px," + (-20 - i * 6) + "px) rotate(" + (120 + i * 60) + "deg)", offset: 0.3 }, { transform: "translate(" + (dx * 1.6) + "px," + dy + "px) rotate(" + (300 + i * 80) + "deg)", opacity: 0 }], { duration: 2000, delay: i * 90, easing: "ease-out", fill: "both" });
        gone(p, 2300);
      })(i);
    }, 850);
    return true;
  };
  /* 4 「研修会」の1文字が傾き、おじさんがまっすぐ直す */
  var tiltCh = null;
  function tiltChar() {
    if (tiltCh && tiltCh.isConnected) return tiltCh;
    var l2 = $(".en-l2") || $("#event-name"); if (!l2) return null;
    var w = D.createTreeWalker(l2, NodeFilter.SHOW_TEXT), n, hit = null;
    while ((n = w.nextNode())) { var i = n.textContent.lastIndexOf("研修会"); if (i >= 0) hit = [n, i]; }
    if (!hit) return null;
    var tn = hit[0], k = hit[1] + 1 + Math.floor(Math.random() * 2); /* 「修」か「会」 */
    var after = tn.splitText(k); after.splitText(1);
    var sp = D.createElement("span"); sp.className = "g43-ch"; after.parentNode.insertBefore(sp, after); sp.appendChild(after);
    tiltCh = sp; return sp;
  }
  G[4] = function () {
    var c = tiltChar(); if (!c) return false; var r = R(c); if (!ok(r)) return false;
    c.classList.add("g43-tilt");
    var f = mk("g43-mini", '<img alt="" src="' + IMG + 'oji_face_illust.webp">', { left: r.right + 2, top: r.top - 6 });
    f.animate([{ transform: "translateY(-30px) scale(.5)", opacity: 0 }, { transform: "translateY(0) scale(1)", opacity: 1, offset: 0.25 }, { transform: "translateY(0) scale(1)", opacity: 1, offset: 0.8 }, { transform: "translateY(-20px) scale(.6)", opacity: 0 }], { duration: 2600, delay: 600, fill: "both" });
    later(function () { say({ left: r.left - 20, top: r.top - 22, width: 40, height: 10 }, "よいしょ", 1000); c.classList.add("g43-untilt"); }, 1500);
    later(function () { c.classList.remove("g43-tilt", "g43-untilt"); }, 2600);
    gone(f, 3400); return true;
  };
  /* 6 あくび。太陽か月もいっしょに */
  G[6] = function () {
    var o = oji(), s = $(".m43-sky"); if (!o) return false;
    say(o, "ふわぁ〜", 1600);
    if (s && ok(R(s))) {
      var sr = R(s); var m = mk("g43-yawn", "", { left: sr.left + sr.width / 2 - 8, top: sr.top + sr.height * 0.58 - 6 });
      later(function () { s.classList.add("g43-skyyawn"); say({ left: sr.left - 34, top: sr.bottom - 6, width: 30, height: 10 }, "ふぁ〜", 1300); }, 500);
      later(function () { s.classList.remove("g43-skyyawn"); }, 2100);
      m.animate([{ transform: "scale(0.2)", opacity: 0 }, { transform: "scale(1,1.4)", opacity: 0.9, offset: 0.4 }, { transform: "scale(1,1.4)", opacity: 0.9, offset: 0.7 }, { transform: "scale(0.2)", opacity: 0 }], { duration: 1600, delay: 500, fill: "both" });
      gone(m, 2300);
    }
    return true;
  };
  /* 7 サーターアンダギーのつまみ食い。見られると隠す */
  G[7] = function () {
    var o = oji(); if (!o) return false;
    var a = mk("g43-snack", '<img alt="" src="' + IMG + 'emoji/emo_andagi.webp">', { left: o.left + o.width * 0.12, top: o.top + o.height * 0.42 });
    a.animate([{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.1 }, { transform: "translate(6px,-14px) scale(1)", offset: 0.25 }, { transform: "translate(0,0) scale(1)", offset: 0.4 }, { transform: "translate(6px,-14px) scale(.9)", offset: 0.55 }, { transform: "translate(0,0) scale(.9)", opacity: 1, offset: 0.7 }, { transform: "translate(" + (o.width * 0.4) + "px,30px) scale(.3)", opacity: 0 }], { duration: 3200, fill: "both" });
    later(function () { say(o, "もぐもぐ…", 1100); }, 300);
    later(function () { var e = mk("g43-eyes", "👀", { left: Math.max(8, o.left - 46), top: o.top + 4 }); gone(e, 1200); }, 1700);
    later(function () { say(o, "な、なんでもないさー", 1300); }, 2200);
    gone(a, 3300); return true;
  };
  /* 8 2人目のおじさんとハイタッチして、2人で去る */
  G[8] = function () {
    var o = oji(), me = D.getElementById("ojisan"); if (!o || !me) return false;
    var h = o.height * 0.95, w2 = h * 0.62;
    var g = mk("g43-buddy", '<img alt="" src="' + IMG + 'oji_wave_anim.webp">', { left: innerWidth + 10, top: o.bottom - h, height: h, width: w2 });
    var tx = o.left - (innerWidth + 10) - w2 * 0.55;
    g.animate([{ transform: "translateX(0)" }, { transform: "translateX(" + tx + "px)", offset: 0.4 }, { transform: "translateX(" + tx + "px)", offset: 1 }], { duration: 1400, easing: "ease-out", fill: "forwards" });
    later(function () { snd("clap"); var c = mk("g43-clap", "✋ パチン！ ✋", { left: o.left + o.width * 0.1, top: Math.max(o.top - 4, 6) }); var cw = c.offsetWidth || 120; c.style.left = Math.max(4, Math.min(o.left + o.width * 0.1, innerWidth - 4 - cw)) + "px"; /* 43t9：画面の右にはみ出さない */ gone(c, 1100); }, 900);
    later(function () {
      hideRes(me, 3000);
      var me2 = mk("g43-buddy", '<img alt="" src="' + (me.currentSrc || me.src) + '">', { left: o.left, top: o.top, height: o.height, width: o.width });
      var dist = innerWidth - o.left + 40;
      [me2, g].forEach(function (e) { var cur = e === g ? tx : 0; e.animate([{ transform: "translateX(" + cur + "px)" }, { transform: "translateX(" + (cur + dist + w2) + "px)" }], { duration: 1400, easing: "ease-in", fill: "forwards" }); });
      later(function () { var sb = say({ left: o.left + o.width * 0.1, top: o.top - 10, width: 40, height: 10 }, "いってきまーす", 600);
        try {
          /* 43t29：吹き出しの動き（translate）の終点を、画面の内側（右端から6px）に収まるように抑える。見張りが『先に隠す』ことで表示時間を減らさず、動きの中で収める。
             動きは ease-in で、吹き出しの寿命（600ms＋遅れの余裕）のあいだに進む割合 eAt（進み具合 0.75 のとき）を求め、その時点で右端が収まるように終点を縮める */
          var eAt = (function (x) { var lo = 0, hi = 1, t = 0.5, i, X = function (u) { return 3 * (1 - u) * (1 - u) * u * 0.42 + 3 * (1 - u) * u * u * 1 + u * u * u; }, Y = function (u) { return 3 * (1 - u) * u * u * 1 + u * u * u; }; for (i = 0; i < 30; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } return Y(t); })(0.75);
          var bw8 = sb.offsetWidth || 60, x8 = parseFloat(sb.style.left) || 0, maxT = innerWidth - 6 - (x8 + bw8 / 2), end8 = dist;
          if (dist * eAt > maxT) end8 = Math.max(0, maxT) / eAt;
          sb.animate([{ translate: "0px 0px" }, { translate: end8 + "px 0px" }], { duration: 1400, easing: "ease-in", delay: -300, fill: "both" });
        } catch (eS) {} /* 43t16：吹き出しは、出ていく2人と同じ動き（同じ長さ・同じ緩急）で右へ動かし、2人が画面にいる600msだけ出す */ }, 300);
      gone(me2, 1600);
    }, 1800);
    gone(g, 3400); return true;
  };
  /* 9 「日」に虫めがね */
  G[9] = function () {
    var d = num("days"); if (!d) return false; var r = R(d), o = oji();
    var g = mk("g43-glass", '<i></i>', { left: r.left + r.width / 2 - 34, top: r.top + r.height / 2 - 34 });
    g.animate([{ transform: "translate(60px,40px) scale(.6)", opacity: 0 }, { transform: "translate(0,0) scale(1)", opacity: 1, offset: 0.25 }, { transform: "translate(6px,2px) scale(1)", offset: 0.5 }, { transform: "translate(-4px,0) scale(1)", opacity: 1, offset: 0.8 }, { transform: "translate(40px,40px) scale(.6)", opacity: 0 }], { duration: 2800, fill: "both" });
    later(function () { d.classList.add("g43-mag"); }, 600);
    later(function () { d.classList.remove("g43-mag"); }, 2300);
    later(function () { say(o || r, "まだまだ先さー", 1500); }, 900);
    gone(g, 2900); return true;
  };
  /* 10 シーサーが端からのぞき、見つめ合って2人とも引っ込む */
  G[10] = function () {
    var o = oji(), me = D.getElementById("ojisan"); if (!o || !me) return false;
    var sz = Math.min(84, o.height * 0.6), right = o.left + o.width / 2 > innerWidth / 2;
    var s = mk("g43-shisa" + (right ? "" : " g43-shisa-l"), '<img alt="" src="' + IMG + 'emoji/emo_shisa.webp">', { top: o.top + o.height * 0.2, width: sz, height: sz });
    s.style[right ? "right" : "left"] = (-sz) + "px";
    var out = right ? -1 : 1;
    s.animate([{ transform: "translateX(0)" }, { transform: "translateX(" + (out * sz * 0.75) + "px)", offset: 0.2 }, { transform: "translateX(" + (out * sz * 0.75) + "px)", offset: 0.7 }, { transform: "translateX(0)" }], { duration: 3000, easing: "ease-in-out", fill: "forwards" });
    later(function () { say(o, "……じーっ", 1100); var e = mk("g43-stare", "• •", { left: o.left + o.width * 0.3, top: o.top + o.height * 0.15 }); gone(e, 1000); }, 700);
    later(function () { if (STALE) return; hideBub(1300); me.classList.add("g43-duck"); }, 2000);
    later(function () { me.classList.remove("g43-duck"); }, 3300);
    gone(s, 3100); return true;
  };
  /* 43t9：実写の笑顔は6種類。前に出した種類とは違うものを、ランダムに選ぶ */
  var PHOTOS = ["gag/oji_selfie_real.webp", "gag/oji_selfie_v2.webp", "gag/oji_selfie_v3.webp", "gag/oji_selfie_v4.webp", "gag/oji_selfie_v5.webp", "gag/oji_selfie_v6.webp"], lastPhoto = -1;
  function pickPhoto() {
    var c = []; for (var i = 0; i < PHOTOS.length; i++) if (i !== lastPhoto) c.push(i);
    lastPhoto = c[Math.floor(Math.random() * c.length)];
    return IMG + PHOTOS[lastPhoto] + "?v=43t29";
  }
  PHOTOS.forEach(function (p) { try { var im = new Image(); im.src = IMG + p + "?v=43t29"; } catch (e) {} });
  /* 11 自撮り。カシャ→白く光る→実写の笑顔を一瞬 */
  G[11] = function () {
    var o = oji(); if (!o) return false;
    if (reduce) { /* 43t9：動きを減らす設定では、光らせず・動かさず、実写の笑顔を静止画で約1.2秒だけ出す */
      var ph0 = new Image(); ph0.src = pickPhoto();
      say({ left: o.left - 10, top: o.top - 26, width: 40, height: 10 }, "カシャ", 700);
      var p0 = mk("g43-photo", '<img alt="" src="' + ph0.src + '">'); p0.style.animation = "none"; gone(p0, 1200);
      return true;
    }
    var st = mk("g43-stick", "🤳", { left: o.left - 34, top: o.top - 10 });
    st.animate([{ transform: "rotate(-30deg) scale(.5)", opacity: 0 }, { transform: "rotate(0) scale(1)", opacity: 1, offset: 0.3 }, { transform: "rotate(0) scale(1)", opacity: 1 }], { duration: 900, fill: "both" });
    later(function () { say(o, "はい、チーズ！", 800); }, 200);
    var ph = new Image(); ph.src = pickPhoto();
    later(function () {
      snd("shutter"); say({ left: o.left - 10, top: o.top - 26, width: 40, height: 10 }, "カシャ", 700);
      var fl = mk("g43-flash", ""); gone(fl, 600);
      var p = mk("g43-photo", '<img alt="" src="' + ph.src + '">');
      p.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1250, delay: 220, fill: "both" });
      gone(p, 1550);
    }, 1000);
    gone(st, 2400); return true;
  };
  /* 12 吹き出しが風船のようにふくらんで割れる */
  G[12] = function () {
    var b = bub(), be = D.getElementById("bubble"); if (!b) return false;
    var cx = b.left + b.width / 2, cy = b.top + b.height / 2, d0 = Math.min(b.width, b.height);
    var ball = mk("g43-balloon", "", { left: cx - d0 / 2, top: cy - d0 / 2, width: d0, height: d0 });
    hideRes(be, 3200);
    ball.animate([{ transform: "scale(.7)", opacity: 0.4 }, { transform: "scale(1)", opacity: 1, offset: 0.15 }, { transform: "scale(1.25,1.2)", offset: 0.5 }, { transform: "scale(1.45,1.38)", offset: 0.85 }, { transform: "scale(1.5,1.42)", opacity: 1 }], { duration: 1300, easing: "ease-in", fill: "forwards" });
    later(function () {
      snd("pop"); if (ball.parentNode) ball.parentNode.removeChild(ball);
      var bang = mk("g43-bang", "パーン！", { left: cx, top: cy - 18 }); gone(bang, 700);
      for (var i = 0; i < 8; i++) { var q = mk("g43-bit", "", { left: cx, top: cy }); var a = i / 8 * Math.PI * 2; q.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: "translate(" + Math.cos(a) * 70 + "px," + Math.sin(a) * 50 + "px)", opacity: 0 }], { duration: 600, easing: "ease-out", fill: "both" }); gone(q, 650); }
      var t = mk("g43-shout", "ハイビスカーーース！", { left: Math.max(14, Math.min(cx - 130, innerWidth - 274)), top: cy - 16 });
      t.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.08)", opacity: 1, offset: 0.2 }, { transform: "scale(1)", opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1700, delay: 150, fill: "both" });
      gone(t, 1900);
    }, 1300);
    return true;
  };
  /* 43t8：常に出ている吹き出しが、台詞の長さや「ポン」と出る動きで、上のカウントダウン・下のメニューボタンに触れないように、
     はみ出す間だけ吹き出しを少し縮める（字の折り返し・位置は変えない。scale だけ） */
  (function guardBubble() {
    var be = D.getElementById("bubble"); if (!be) return;
    function fit() {
      try {
        if (be.offsetParent === null) { if (be.style.scale) be.style.scale = ""; return; }
        var up = $("#countdown"), dn = $(".menu43-open") || $("#cards-strip");
        var k0 = parseFloat(be.style.scale) || 1;
        var r = be.getBoundingClientRect(); if (!r.height) return;
        var c = r.top + r.height / 2, half = (be.offsetHeight || r.height / k0) / 2 * 1.03; /* 43t9：ポンと出る動きの途中の大きさではなく、動かないときの高さ（offsetHeight）で測る。動きの最後が少し大きくなっても足りるよう3%の余裕 */
        var lo = up ? R(up).bottom + 3 : -1e9, hi = dn && ok(R(dn)) ? R(dn).top - 3 : 1e9, k = 1;
        if (c + half > hi && hi > c) k = Math.min(k, (hi - c) / half);
        if (c - half < lo && lo < c) k = Math.min(k, (c - lo) / half);
        var v = k < 0.999 ? String(Math.max(0.62, Math.floor(k * 1000) / 1000)) : "";
        if (be.style.scale !== v) be.style.scale = v;
      } catch (e) {}
    }
    setInterval(fit, 40); addEventListener("resize", fit); D.addEventListener("oji:say", fit); /* 43t9：台詞が変わった瞬間にも、その場で合わせる */
    /* 台詞が変わって大きさが変わった瞬間（描く前）にも合わせる */
    try { new ResizeObserver(fit).observe(be); } catch (e) {}
    try { new MutationObserver(fit).observe(be, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] }); } catch (e) {}
    try { be.addEventListener("animationstart", fit); } catch (e) {}
  })();
  var IDS = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12];
  var CALM = [1, 4, 6, 9, 11]; /* ふらつきを抑える設定でも出すもの（ゆっくり・小さく）。43t11：動きのある7は外す */
  /* 43t28：項目を開く／メニューを開いたとき、動いている途中のギャグは「おじさん側（2人で去る・透明・しゃがみ）と吹き出し」を同じ瞬間に片づける。
     吹き出し(#g43 の .g43-say)・出ていく2人・常駐の吹き出しの隠し(g43-hideb)・おじさんの透明/しゃがみ(g43-hide/duck)を一緒に戻し、片方だけが残らないようにする */
  function cancelAll() {
    cancelAt = Date.now();
    var l = D.getElementById("g43"); if (l) { [].slice.call(l.children).forEach(function (c) { try { c.remove(); } catch (e) {} }); }
    var m = D.getElementById("ojisan"); if (m) m.classList.remove("g43-hide", "g43-duck", "g43-shake");
    var b = D.getElementById("bubble"); if (b) b.classList.remove("g43-hideb");
  }
  var wasBlocked = false;
  function watchBlocked() { var nb = blocked(); if (nb && !wasBlocked) cancelAll(); wasBlocked = nb; }
  try { var mo43 = new MutationObserver(watchBlocked); mo43.observe(H, { attributes: true, attributeFilter: ["class"] }); if (D.body) mo43.observe(D.body, { attributes: true, attributeFilter: ["class"] }); } catch (eW) {}
  var busyUntil = 0, last = -1, log = [];
  function blocked() {
    return D.hidden || H.classList.contains("menu43-on") || H.classList.contains("pop-open") || H.classList.contains("alb-view-on") || D.body.classList.contains("pop-open") || D.querySelector("#menu43.is-on") || H.classList.contains("gate-on") || D.querySelector(".lane-runner") && false;
  }
  function run(n) {
    if (Date.now() < busyUntil) return false;
    var f = G[n]; if (!f) return false;
    if (uncleHidden()) return false; /* 43t28：おじさんが戻るまで、次の仕掛けは始めない */
    var did = false; try { did = f(); } catch (e) { did = false; }
    if (did) { last = n; busyUntil = Date.now() + (n === 8 ? 5200 : 4200); /* 43t28：8（2人で去る）は、おじさんが透明な約3秒が終わるまで次を始めない */ log.push([n, Date.now(), n === 11 ? lastPhoto : -1]); }
    return did;
  }
  function pick(noSelfie) {
    var pool = (reduce ? CALM : IDS).filter(function (n) { return n !== last && !(noSelfie && n === 11); });
    for (var t = 0; t < 6; t++) { var n = pool[Math.floor(Math.random() * pool.length)]; if (run(n)) return n; pool = pool.filter(function (x) { return x !== n; }); if (!pool.length) break; }
    return -1;
  }
  var force = /[?&]gag=(\d+)/.exec(location.search);
  W.__g43 = { run: function (n) { busyUntil = 0; return run(n); }, ids: IDS, log: log, last: function () { return last; } };
  if (force) {
    var fn = +force[1];
    setTimeout(function rep() { busyUntil = 0; if (!blocked()) run(fn); setTimeout(rep, 8000); }, 2500);
    return;
  }
  /* 43t9：開いてから数秒で、最初の仕掛けは必ず自撮り（11）。そのあと、ランダムで選ぶたびに約3回に1回は自撮り（ただし2回続けては出さない） */
  /* 43t11：2回続けない決まりのもとで全体の約1/3になるよう、前が自撮りでないときは1/2で自撮り。それ以外は自撮りを除いて選ぶ */
  function pickW() {
    if (last !== 11 && Math.random() < 1 / 2) { if (run(11)) return 11; }
    return pick(true);
  }
  (function loop(first) {
    /* 43t11：1回目は、ページを開いてから3.6〜5.4秒（performance.now はページを開いた時から数える） */
    var wait = first ? Math.max(200, 3600 + Math.random() * 1800 - performance.now()) : (reduce ? 30000 : 15000) + Math.random() * (reduce ? 20000 : 25000);
    if (first && blocked()) { setTimeout(function () { loop(true); }, 1500); return; } /* 入口やメニューが開いている間は、閉じるまで待つ */
    setTimeout(function () { if (!blocked()) { if (first && last !== 11) { if (!run(11)) pickW(); } else pickW(); } loop(false); }, wait);
  })(true);
})();
