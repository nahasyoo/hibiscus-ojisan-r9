/* 43t24：吹き出しの見張り（安全装置）。場面ごとの穴ふさぎではなく、全部の吹き出しを毎フレーム同じ決まりで見張る。
   対象：常駐 #bubble／走る .lane-say／ギャグ .g43-say／のぞき .peek-say／つぼみ・flyer の .fx-say。
   毎フレーム（requestAnimationFrame）、次の3つを確かめ、1つでも満たさなければ、その吹き出しを同じフレームで visibility:hidden（!important の class。WAAPI の visibility より強い）にする。条件が戻れば class を外すだけ（ほかの JS の inline style には触らない）。
     ① 持ち主のおじさんの絵が complete で naturalWidth>0
     ② 持ち主の絵の visibility が visible・（親を含む）opacity が0.5以上・画面に入っている面積が60%以上
     ③ 項目・絵日記・メニューが開いていない（pop-open／menu43-on／alb-view-on／#menu43.is-on）、持ち主が透明・しゃがみ（g43-hide／g43-duck）でない
   43t24：のぞき(.peek-say)にも①②（絵が complete・表示・画面に入る面積）は必ずかける。③の『項目が開いている』だけは、のぞきのあいさつが項目を開いたときに出る演出なので、かけない（かけるとあいさつが一度も出ない）。さらに、吹き出し自体が画面の外に切れるときは内側へ寄せる（CSS の translate。transform のアニメーションとは別）。
   吹き出しの形・しっぽ・点線・「タップで次へ ▶」・文字は触らない。window.__gd43 に数（見た・隠した・切り替わり・理由）を残す。 */
(function () {
  "use strict";
  var D = document, H = D.documentElement, W = window;
  var SEL = "#bubble, .lane-say, .g43-say, .peek-say, .fx-say";
  var MINF = 0.6, MINO = 0.5, EXITP = 0.48;
  var G = W.__gd43 = { frames: 0, shown: {}, hid: {}, tog: {}, why: {}, last: {} };
  function op(e) { var o = 1; for (var p = e; p && p.nodeType === 1; p = p.parentElement) { var s = getComputedStyle(p); if (s.display === "none") return 0; o *= parseFloat(s.opacity); } return o; }
  function frac(im) {
    var r = im.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return 0;
    var vw = H.clientWidth || W.innerWidth, vh = W.innerHeight;
    var w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)), h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    return w * h / (r.width * r.height);
  }
  function imgOk(im) {
    if (!im || !im.isConnected) return "gone";
    if (im.tagName === "IMG" && !(im.complete && im.naturalWidth > 0)) return "incomplete";
    if (getComputedStyle(im).visibility !== "visible") return "invisible";
    if (op(im) < MINO) return "transparent";
    if (frac(im) < MINF) return "offscreen";
    return "";
  }
  function mainOji() { var o = D.getElementById("ojisan"); return o ? (o.tagName === "IMG" ? o : (o.querySelector("img") || o)) : null; }
  function mainHidden() { var m = D.getElementById("ojisan"); return !!(m && (m.classList.contains("g43-hide") || m.classList.contains("g43-duck"))); }
  function opened() { return H.classList.contains("pop-open") || (D.body && D.body.classList.contains("pop-open")) || H.classList.contains("menu43-on") || H.classList.contains("alb-view-on") || !!D.querySelector("#menu43.is-on"); }
  /* 吹き出しごとに「種類」と「持ち主の絵（候補）」を返す。候補のどれか1つが条件を満たせばよい（2人で去る・つぼみなど） */
  function owners(b) {
    var c = b.classList, h;
    if (c.contains("lane-say")) { h = b.closest(".lane-runner"); return ["lane", h ? [].slice.call(h.querySelectorAll("img")) : [], true]; }
    if (c.contains("peek-say")) { h = b.closest(".face-peek"); return ["peek", h ? [].slice.call(h.querySelectorAll("img")) : [].slice.call(D.querySelectorAll(".face-peek img")), false]; }
    if (c.contains("fx-say")) { h = b.closest(".fx-flyer, .fx-budpop"); return ["fx", h ? [].slice.call(h.querySelectorAll("img")) : [], true]; }
    if (c.contains("g43-say")) { var l = [].slice.call(D.querySelectorAll("#g43 img")); if (!mainHidden()) { var m = mainOji(); if (m) l.unshift(m); } return ["g43", l, true]; }
    if (b.id === "bubble") { var mo = mainOji(); return ["stage", (mo && !mainHidden()) ? [mo] : [], true]; }
    return ["?", [], true];
  }
  /* 数え用：見張りの class を一瞬外して、吹き出し自身の表示（アニメーション含む）が「見える」状態かを見る（G.count が true のときだけ） */
  function shown(b) {
    var had = b.classList.contains("gd43-off"); if (had) b.classList.remove("gd43-off");
    var s = getComputedStyle(b), r = b.getBoundingClientRect(), v = s.display !== "none" && s.visibility === "visible" && r.width > 2 && r.height > 2;
    if (had) b.classList.add("gd43-off"); if (MO) MO.takeRecords(); return v;
  }
  var wasOff = new WeakMap(), MO = null, shift = new WeakMap(), lastF = new WeakMap();
  function check() {
    G.checks = (G.checks || 0) + 1;
    var op1 = opened(), bs = D.querySelectorAll(SEL);
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], o = owners(b), k = o[0], why = "";
      if (o[2] && op1) why = "opened";
      else if (mainHidden() && k === "stage") why = "uncle-hidden";
      else {
        var ims = o[1]; if (!ims.length) why = "no-owner";
        else { var best = "x"; for (var j = 0; j < ims.length; j++) { var w = imgOk(ims[j]); if (!w) { best = ""; break; } if (best === "x") best = w; } why = best; }
      }
      /* 43t24：吹き出し自体が画面の外に切れていたら、内側へ寄せる。寄せきれない（画面より大きい）ときは出さない */
      var dx = 0;
      if (!why && k === "peek") {
        /* 43t24：のぞきの吹き出しは、画面の外に1pxでも切れるなら出さない（内側へ寄せると、顔から離れて見えるため） */
        var rp = b.getBoundingClientRect(), vwp = H.clientWidth || W.innerWidth, vhp = W.innerHeight, pp = shift.get(b) || 0;
        /* 画面の端から EDGE より内側に収まるよう、はみ出す分だけ内側へ寄せる（translate）。それでも収まらないときは出さない */
        var EDGE = 12, l1 = rp.left - pp, r1 = rp.right - pp;
        if (r1 - l1 > vwp - 2 * EDGE) why = "too-wide";
        else if (r1 > vwp - EDGE) dx = (vwp - EDGE) - r1;
        else if (l1 < EDGE) dx = EDGE - l1;
        dx = Math.round(dx);
        if (!why && (rp.bottom > vhp - 1 || rp.top < 0)) why = "bubble-cut";
        /* 43t24：のぞきの吹き出しは、アニメの進み具合が EXITP を過ぎたら（顔が外へ動き出す前に）消す。位置の判定より先に効く */
        if (!why) {
          try { var an = b.getAnimations ? b.getAnimations() : []; for (var ai = 0; ai < an.length; ai++) { var tm = an[ai].effect && an[ai].effect.getComputedTiming ? an[ai].effect.getComputedTiming() : null; if (tm && tm.duration > 0 && an[ai].currentTime != null && an[ai].currentTime / tm.duration > EXITP) { why = "leaving"; break; } } } catch (eA) {}
        }
        /* 43t24：のぞきの顔が画面の外へ向かって動き始めたら（帰りぎわ）、吹き出しは先に消す。アニメの位置と見張りの判定が1コマずれる分を見込む */
        if (!why && o[1].length) {
          var fr2 = frac(o[1][0]), prevF = lastF.get(b);
          if (prevF != null && fr2 < prevF - 0.004 && fr2 < 0.995) why = "leaving";
          lastF.set(b, fr2);
        }
      }
      if (!why && k !== "peek") {
        var rb = b.getBoundingClientRect(), vw2 = H.clientWidth || W.innerWidth, M = 4;
        var prev = shift.get(b) || 0;
        var l0 = rb.left - prev, r0 = rb.right - prev;
        if (r0 - l0 > vw2 - 2 * M) why = "too-wide";
        else if (r0 > vw2 - M) dx = (vw2 - M) - r0;
        else if (l0 < M) dx = M - l0;
        dx = Math.round(dx);
      }
      if (dx) { if (shift.get(b) !== dx) { b.style.setProperty("translate", dx + "px 0px"); shift.set(b, dx); } }
      else if (shift.get(b)) { b.style.removeProperty("translate"); shift.delete(b); }
      var off = !!why, was = wasOff.get(b) || false;
      /* 見えているか（class を外した状態で）は、ふだんの表示を壊していないかの数え用 */
      var disp = false; if (G.count) { try { disp = shown(b); } catch (e) {} }
      if (G.count && disp) G.shown[k] = (G.shown[k] || 0) + 1;
      if (off) { if (!b.classList.contains("gd43-off")) b.classList.add("gd43-off"); if (disp) { G.hid[k] = (G.hid[k] || 0) + 1; var kk = k + ":" + why; G.why[kk] = (G.why[kk] || 0) + 1; } }
      else if (b.classList.contains("gd43-off")) b.classList.remove("gd43-off");
      if (off !== was) { G.tog[k] = (G.tog[k] || 0) + 1; wasOff.set(b, off); }
    }
  }
  function tick() { G.frames++; check(); W.requestAnimationFrame(tick); W.setTimeout(check, 0); }
  /* 絵の差し替え・class・style が変わった「その場」（その作業の直後・描く前）でも同じ見張りをもう一度かける。次の rAF まで待つと、同じコマの中で絵が変わった分が漏れる */
  try { MO = new MutationObserver(function () { G.mut = (G.mut || 0) + 1; check(); }); MO.observe(D.documentElement, { subtree: true, attributes: true, attributeFilter: ["class", "src", "srcset", "style", "hidden"], childList: true }); } catch (eM) {}
  D.addEventListener("load", check, true); D.addEventListener("error", check, true);
  W.requestAnimationFrame(tick);
})();
