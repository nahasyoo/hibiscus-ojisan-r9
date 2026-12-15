/* 43t25：吹き出しの見張り（安全装置）。場面ごとの穴ふさぎではなく、全部の吹き出しを毎フレーム同じ決まりで見張る。
   対象：常駐 #bubble／走る .lane-say／ギャグ .g43-say／のぞき .peek-say／つぼみ・flyer の .fx-say。
   毎フレーム（requestAnimationFrame）に1回、次の3つを確かめ、1つでも満たさなければ、その吹き出しを同じフレームで visibility:hidden（!important の class。WAAPI の visibility より強い）にする。条件が戻れば class を外すだけ（ほかの JS の inline style には触らない）。
     ① 持ち主のおじさんの絵が complete で naturalWidth>0
     ② 持ち主の絵の visibility が visible・（親を含む）opacity が0.5以上・画面に入っている面積が60%以上
     ③ 項目・絵日記・メニューが開いていない（pop-open／menu43-on／alb-view-on／#menu43.is-on）、持ち主が透明・しゃがみ（g43-hide／g43-duck）でない
   のぞき(.peek-say)にも①②は必ずかける。③の『項目が開いている』だけは、のぞきのあいさつが項目を開いたときに出る演出なので、かけない。
   吹き出し自体が画面の外に切れるときは内側へ寄せる（CSS の translate）。のぞきは端から12px内側、そのほかは4px内側。
   43t25（係長の43t24検算：読み込み直後にページが固まる）の直し：
     原因＝大きさ0（display:none）の吹き出しの位置を『今の位置−前に寄せた量』で測っていたため、寄せるたびに「-寄せた量」が増え、寄せる→style が変わる→MutationObserver が拾って check→また寄せる…が止まらなかった。
     直し：①大きさ0・表示なしの吹き出しは寄せない（寄せた分は戻す）②寄せる量は画面の幅を超えない・値が変わるときだけ・1フレームに1回まで・1つの吹き出しで40回を超えたら寄せず隠す
          ③見張りが自分で書いた class・style は MutationObserver に拾わせない（check の最後に takeRecords で捨てる、check の中では再入しない）
          ④MutationObserver は『吹き出し・持ち主の絵・開閉の印』の変化だけに反応し、1フレームに1回まで（ほかは次の rAF で見る）。setTimeout の2回目の check はやめた
          ⑤1回の check の中で、不透明度・絵の判定を使い回す（同じ要素を何度も測らない）
   43t26（吹き出しだけが数コマ残る）の直し：43t25で第2の check（setTimeout 0）を外したため、衣装の絵の差し替え（img.src）の直後、ブラウザが complete=false にするのが通知の検査より後になり、次の rAF まで吹き出しだけが見えた。
     直し：持ち主の絵の src／srcset が書き換わったら、すぐ後（microtask）と次のタスクでもう1度 check する（見張りは src を書かないので再発火の輪にならない）。
   43t26（係長の注意）：寄せ回数の上限40回は『1回の表示・1回の場面ごと』に数え直す（表示されていなかった吹き出しがまた表示される・台詞が替わる・項目／絵日記／メニューの開閉やおじさんの出入りがあるたびに 0 へ戻す）。長く使っても上限に届かない。
   43t27（係長の43t26検算：WebKit SP 320 の G8 で .g43-say の右端が 323）：寄せを translate → margin-left に変更。translate は G8 の吹き出しのアニメーションが使うので、見張りの寄せが効かなかった。
   43t29（係長の43t28検算：G8 の表示時間が574→145msに減った／lane-say が動いている間だけ右端で8コマ切れる）：『先に隠す』は最後の手段（端から8px超）にして、
     G8 の動きの終点を gag43 側で画面内に抑える（表示時間を戻す）。寄せた直後の1回だけ、残りの切れを3回まで追い込む（lane-say）。#g43 が空のときは img を探さない。
     寄せが効いたかの2回目の確認は、動いている吹き出しの1コマの動き（約8px）を許す（再表示直後に小さな寄せが『効いていない』と数えられ、40回より前に隠れていた）。
   43t28（係長の43t27検算）：寄せを『インライン !important の margin（右基準は margin-right）』にし（#bubble・peek-side の CSS margin !important に勝つ）、寄せが効かない吹き出し（超えた量が2回続けて半分以下に減らない）は隠す。
     40回の上限は書く前に隠す（41回目を書かない）。動いている最中の g43-say（G8）は、次のコマで端を超えそうなら先に隠す。
   吹き出しの形・しっぽ・点線・「タップで次へ ▶」・文字は触らない。window.__gd43 に数（見た・隠した・切り替わり・理由）を残す。 */
(function () {
  "use strict";
  var D = document, H = D.documentElement, W = window;
  var SEL = "#bubble, .lane-say, .g43-say, .peek-say, .fx-say";
  var OWN = ".lane-runner, .face-peek, #g43, .fx-flyer, .fx-budpop, #ojisan, #stage, #menu43";
  var MINF = 0.6, MINO = 0.5, EXITP = 0.48;
  var G = W.__gd43 = { frames: 0, shown: {}, hid: {}, tog: {}, why: {}, last: {} };
  var memoOp = null, memoImg = null;
  function op(e) {
    if (!e || e.nodeType !== 1) return 1;
    if (memoOp && memoOp.has(e)) return memoOp.get(e);
    var s = getComputedStyle(e), v = s.display === "none" ? 0 : parseFloat(s.opacity) * op(e.parentElement);
    if (memoOp) memoOp.set(e, v);
    return v;
  }
  function frac(im) {
    var r = im.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return 0;
    var vw = H.clientWidth || W.innerWidth, vh = W.innerHeight;
    var w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)), h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    return w * h / (r.width * r.height);
  }
  function imgOk0(im) {
    if (!im || !im.isConnected) return "gone";
    if (im.tagName === "IMG" && !(im.complete && im.naturalWidth > 0)) return "incomplete";
    if (getComputedStyle(im).visibility !== "visible") return "invisible";
    if (op(im) < MINO) return "transparent";
    if (frac(im) < MINF) return "offscreen";
    return "";
  }
  function imgOk(im) {
    if (memoImg && memoImg.has(im)) return memoImg.get(im);
    var v = imgOk0(im); if (memoImg) memoImg.set(im, v); return v;
  }
  /* translate をアニメーションが動かしている要素には、translate で寄せない（アニメの値に上書きされる） */
  function animT(el) { try { var an = el.getAnimations ? el.getAnimations() : []; for (var i = 0; i < an.length; i++) { var kf = an[i].effect && an[i].effect.getKeyframes ? an[i].effect.getKeyframes() : []; for (var j = 0; j < kf.length; j++) if (kf[j].translate != null) return true; } } catch (e) {} return false; }
  function mainOji() { var o = D.getElementById("ojisan"); return o ? (o.tagName === "IMG" ? o : (o.querySelector("img") || o)) : null; }
  function mainHidden() { var m = D.getElementById("ojisan"); return !!(m && (m.classList.contains("g43-hide") || m.classList.contains("g43-duck"))); }
  function opened() { return H.classList.contains("pop-open") || (D.body && D.body.classList.contains("pop-open")) || H.classList.contains("menu43-on") || H.classList.contains("alb-view-on") || !!D.querySelector("#menu43.is-on"); }
  /* 吹き出しごとに「種類」と「持ち主の絵（候補）」を返す。候補のどれか1つが条件を満たせばよい（2人で去る・つぼみなど） */
  function owners(b, mh, mo, g43imgs) {
    var c = b.classList, h;
    if (c.contains("lane-say")) { h = b.closest(".lane-runner"); return ["lane", h ? [].slice.call(h.querySelectorAll("img")) : [], true]; }
    if (c.contains("peek-say")) { h = b.closest(".face-peek"); return ["peek", h ? [].slice.call(h.querySelectorAll("img")) : [].slice.call(D.querySelectorAll(".face-peek img")), false]; }
    if (c.contains("fx-say")) { h = b.closest(".fx-flyer, .fx-budpop"); return ["fx", h ? [].slice.call(h.querySelectorAll("img")) : [], true]; }
    if (c.contains("g43-say")) { var l = g43imgs.slice(); if (!mh && mo) l.unshift(mo); return ["g43", l, true]; }
    if (b.id === "bubble") { return ["stage", (mo && !mh) ? [mo] : [], true]; }
    return ["?", [], true];
  }
  /* 数え用：見張りの class を一瞬外して、吹き出し自身の表示（アニメーション含む）が「見える」状態かを見る（G.count が true のときだけ） */
  function shown(b) {
    var had = b.classList.contains("gd43-off"); if (had) b.classList.remove("gd43-off");
    var s = getComputedStyle(b), r = b.getBoundingClientRect(), v = s.display !== "none" && s.visibility === "visible" && r.width > 2 && r.height > 2;
    if (had) b.classList.add("gd43-off"); return v;
  }
  var wasOff = new WeakMap(), MO = null, shift = new WeakMap(), lastF = new WeakMap(), wrote = new WeakMap(), wcount = new WeakMap(), wasShown = new WeakMap(), lastTxt = new WeakMap(), wcEp = new WeakMap();
  var scene = 0, lastOp1 = null, lastMh = null;
  var lastRN = new WeakMap(), lastLN = new WeakMap(), lastFr = new WeakMap(), ovWrote = new WeakMap(), meth = new WeakMap(), orig = new WeakMap(), ownT = new WeakMap(), noeff = new WeakMap(), pendV = new WeakMap();
  var inChk = false, mutBudget = 1;
  function run() {
    G.checks = (G.checks || 0) + 1;
    memoOp = new Map(); memoImg = new Map();
    var op1 = opened(), mh = mainHidden(), mo = mainOji(), g43l = D.getElementById("g43"), g43imgs = (g43l && g43l.firstChild) ? [].slice.call(g43l.querySelectorAll("img")) : []; /* 43t29：#g43 が空のときは img を探さない */
    var bs = D.querySelectorAll(SEL), vw = H.clientWidth || W.innerWidth, vh = W.innerHeight;
    /* 場面が替わったら（項目・絵日記・メニューの開閉、おじさんの出入り）、寄せ回数の数え直しの合図 */
    if (op1 !== lastOp1 || mh !== lastMh) { scene++; lastOp1 = op1; lastMh = mh; }
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], o = owners(b, mh, mo, g43imgs), k = o[0], why = "";
      if (o[2] && op1) why = "opened";
      else if (mh && k === "stage") why = "uncle-hidden";
      else {
        var ims = o[1]; if (!ims.length) why = "no-owner";
        else { var best = "x"; for (var j = 0; j < ims.length; j++) { var w = imgOk(ims[j]); if (!w) { best = ""; break; } if (best === "x") best = w; } why = best; }
      }
      /* 吹き出し自体が画面の外に切れていたら、内側へ寄せる（大きさ0・表示なしのものは測れないので寄せない） */
      var dx = 0, prev = shift.get(b) || 0;
      /* 43t29b：自分が書いた寄せ（translate／margin）がまだ付いているかを、書いた値そのもので確かめる。ページが style を書き替えて消えていたら『消えた』と見て、寄せ前から数え直す（隠さない） */
      var mm = meth.get(b);
      if (prev) {
        var inl = mm === "T" ? b.style.getPropertyValue("translate") : b.style.getPropertyValue(mm === "R" ? "margin-right" : "margin-left");
        if (!inl) { shift.delete(b); prev = 0; ownT.delete(b); pendV.delete(b); noeff.delete(b); }
      }
      var shownNow = false;
      if (!why) {
        var rb = b.getBoundingClientRect(), rendered = rb.width > 2 && rb.height > 2;
        shownNow = rendered;
        if (rendered) {
          var l0 = rb.left - prev, r0 = rb.right - prev, wd = r0 - l0;
          var M = (k === "peek") ? 12 : 4;
          if (wd > vw - 2 * M) why = "too-wide";
          else if (r0 > vw - M) dx = (vw - M) - r0;
          else if (l0 < M) dx = M - l0;
          dx = Math.round(dx);
          if (Math.abs(dx) > vw) dx = 0;
          /* 43t28：寄せが本当に効いたかを、書いた次のコマで実測する。効いていない（超えている量が半分以下に減らない）のが2回続いたら、寄せずに隠す
             （CSS の !important・アニメーションなどに負けて動かない吹き出しを、はみ出したまま見せない） */
          if (pendV.get(b) && G.frames > (wrote.get(b) || 0)) {
            pendV.delete(b);
            /* 43t29b：効いているかは『書いた値が計算値にそのまま出ているか』で見る。幅・位置がページの動きで毎コマ変わっても、効いていないとは見ない */
            var cs = W.getComputedStyle(b), cv = mm === "T" ? (parseFloat(cs.translate) || 0) : mm === "R" ? -(parseFloat(cs.marginRight) || 0) : (parseFloat(cs.marginLeft) || 0);
            if (prev && Math.abs(cv - prev) > 1) noeff.set(b, (noeff.get(b) || 0) + 1); else noeff.delete(b);
          }
          if ((noeff.get(b) || 0) >= 2) { why = "edge-noeffect"; dx = prev; }
          /* 動いている最中の「いってきまーす」（g43-say）：43t29 からは最後の手段。寄せ・動きの終点の抑え（gag43 G[8]）で収めるので、次のコマで画面の外（端から8px以上）へ出るほど暴れたときだけ隠す */
          var fnow = G.frames, lf = lastFr.get(b);
          if (k === "g43" && !why) {
            if (lf != null && fnow > lf) {
              var dfr = fnow - lf, vr = (r0 - lastRN.get(b)) / dfr, vl = (l0 - lastLN.get(b)) / dfr;
              if ((vr > 0.5 && r0 + 1.5 * vr > vw + 8) || (vl < -0.5 && l0 + 1.5 * vl < -8)) { why = "moving-edge"; dx = prev; }
            }
          }
          if (lf == null || fnow > lf) { lastRN.set(b, r0); lastLN.set(b, l0); lastFr.set(b, fnow); }
          if (!why && k === "peek") {
            if (rb.bottom > vh - 1 || rb.top < 0) why = "bubble-cut";
            /* のぞきの吹き出しは、アニメの進み具合が EXITP を過ぎたら（顔が外へ動き出す前に）消す */
            if (!why) {
              try { var an = b.getAnimations ? b.getAnimations() : []; for (var ai = 0; ai < an.length; ai++) { var tm = an[ai].effect && an[ai].effect.getComputedTiming ? an[ai].effect.getComputedTiming() : null; if (tm && tm.duration > 0 && an[ai].currentTime != null && an[ai].currentTime / tm.duration > EXITP) { why = "leaving"; break; } } } catch (eA) {}
            }
            /* のぞきの顔が画面の外へ向かって動き始めたら（帰りぎわ）、吹き出しは先に消す */
            if (!why && o[1].length) {
              var fr2 = frac(o[1][0]), prevF = lastF.get(b);
              if (prevF != null && fr2 < prevF - 0.004 && fr2 < 0.995) why = "leaving";
              lastF.set(b, fr2);
            }
          }
        }
      }
      /* 寄せ回数の上限（40回）は『1回の表示・1回の場面ごと』：表示されていなかった吹き出しがまた表示される、台詞が替わる、場面が替わるたびに 0 へ戻す */
      var txt = b.textContent;
      if (shownNow !== (wasShown.get(b) || false) || lastTxt.get(b) !== txt || wcEp.get(b) !== scene) {
        if (shownNow && !(wasShown.get(b) || false) || lastTxt.get(b) !== txt || wcEp.get(b) !== scene) wcount.set(b, 0); noeff.delete(b);
        wasShown.set(b, shownNow); lastTxt.set(b, txt); wcEp.set(b, scene);
      }
      /* 寄せる量は、値が変わるときだけ・1フレームに1回まで・1つの吹き出しで40回まで。
         40回に届くときは、40回目を超える書き込みはしない（書く前に隠す）。寄せは margin（左基準は margin-left、右基準＝left:auto は margin-right）を
         インラインの !important で書く（CSS の margin !important・WAAPI の translate と取り合わない） */
      if (dx !== prev) {
        if ((wcount.get(b) || 0) >= 40) { if (dx && !why) why = "edge"; dx = prev; }
        else if (wrote.get(b) === G.frames) { dx = prev; }
        else {
          /* 43t28：寄せは書いた直後に『本当に動いたか』を測る。左基準は margin-left、右基準（right 指定・left:auto）は margin-right の方が効く。
             覚えている方で書き、動いた量が頼んだ量の半分に満たなければ、もう一方で書く。どちらも動かなければ寄せずに隠す（はみ出したまま見せない） */
          var want = dx - prev, e0 = rb ? (want < 0 ? rb.right : rb.left) : null, e1 = rb ? (want < 0 ? rb.left : rb.right) : null, okm = "";
          /* 寄せ方の候補。#bubble（常駐の吹き出し）は grid の子で、margin だと幅が伸び縮みして動かないので translate を先に試す
             （#bubble の translate は他に誰も書かない）。それ以外は margin（左基準 L・右基準 R）。translate は fx40・fx41 が自分で使うので触らない */
          var order = (k === "stage" || k === "lane") ? ["T", "L", "R"] : ["L", "R"];
          var m0 = meth.get(b); if (m0 && order.indexOf(m0) > 0) order = [m0].concat(order.filter(function (x) { return x !== m0; }));
          var clr = function () {
            b.style.removeProperty("margin-left"); b.style.removeProperty("margin-right");
            var og = orig.get(b); if (og) { if (og.ml) b.style.setProperty("margin-left", og.ml, og.mlp); if (og.mr) b.style.setProperty("margin-right", og.mr, og.mrp); }
            if (ownT.get(b)) { b.style.removeProperty("translate"); ownT.delete(b); }
          };
          if (!orig.has(b)) orig.set(b, { ml: b.style.getPropertyValue("margin-left"), mlp: b.style.getPropertyPriority("margin-left"), mr: b.style.getPropertyValue("margin-right"), mrp: b.style.getPropertyPriority("margin-right") });
          if (dx === 0 || e0 == null) { clr(); }
          else {
            for (var mi = 0; mi < order.length && !okm; mi++) {
              clr();
              if (order[mi] === "L") b.style.setProperty("margin-left", dx + "px", "important");
              else if (order[mi] === "R") b.style.setProperty("margin-right", (-dx) + "px", "important");
              else { if (animT(b) || b.style.getPropertyValue("translate")) continue; b.style.setProperty("translate", dx + "px 0px", "important"); ownT.set(b, 1); }
              var q = b.getBoundingClientRect(), mv = (want < 0 ? q.right : q.left) - e0, mv2 = (want < 0 ? q.left : q.right) - e1;
              if (Math.abs(mv - want) <= Math.max(1, Math.abs(want) * 0.5) || (order[mi] !== "T" && Math.abs(mv2 - want) <= Math.max(1, Math.abs(want) * 0.5))) okm = order[mi];
            }
            if (okm) {
              meth.set(b, okm);
              /* 43t29：寄せた直後の1回だけ、まだ切れている分を同じ手段で追い込む（動いている lane-say は、端で幅が変わり、1回の寄せでは足りない）。測るのは寄せたときだけ */
              for (var it = 0; it < 3; it++) {
                var q2 = b.getBoundingClientRect(), rem = want < 0 ? q2.right - (vw - M) : M - q2.left;
                if (!(rem > 0.5) || q2.width < 2) break;
                var nd = Math.round(dx + (want < 0 ? -rem : rem)); if (Math.abs(nd) > vw) break; dx = nd;
                if (okm === "L") b.style.setProperty("margin-left", dx + "px", "important");
                else if (okm === "R") b.style.setProperty("margin-right", (-dx) + "px", "important");
                else b.style.setProperty("translate", dx + "px 0px", "important");
              }
            }
            else { clr(); if (!why) why = "edge-noeffect"; dx = 0; }
          }
          if (dx) shift.set(b, dx); else shift.delete(b);
          if (dx) { ovWrote.set(b, Math.max(0, Math.abs(dx))); pendV.set(b, 1); } else { pendV.delete(b); noeff.delete(b); }
          wrote.set(b, G.frames); wcount.set(b, (wcount.get(b) || 0) + 1);
        }
      }
      var off = !!why, was = wasOff.get(b) || false;
      /* 見えているか（class を外した状態で）は、ふだんの表示を壊していないかの数え用 */
      var disp = false; if (G.count) { try { disp = shown(b); } catch (e) {} }
      if (G.count && disp) G.shown[k] = (G.shown[k] || 0) + 1;
      var has = b.classList.contains("gd43-off");
      if (off) { if (!has) b.classList.add("gd43-off"); if (disp) { G.hid[k] = (G.hid[k] || 0) + 1; var kk = k + ":" + why; G.why[kk] = (G.why[kk] || 0) + 1; } }
      else if (has) b.classList.remove("gd43-off");
      if (off !== was) { G.tog[k] = (G.tog[k] || 0) + 1; wasOff.set(b, off); }
    }
    memoOp = null; memoImg = null;
  }
  /* 自分の書き込み（class・style）は、MutationObserver に拾わせない：check の中では再入せず、終わりに溜まった記録を捨てる */
  function check() {
    if (inChk) return; inChk = true;
    try { run(); } catch (e) { memoOp = null; memoImg = null; G.err = (G.err || 0) + 1; G.errMsg = String(e && e.message || e).slice(0, 120); }
    inChk = false;
    if (MO) { try { MO.takeRecords(); } catch (e2) {} }
  }
  function tick() { G.frames++; mutBudget = 1; check(); W.requestAnimationFrame(tick); }
  /* 吹き出し・持ち主の絵・開閉の印が変わった「その場」（描く前）に、1フレームに1回だけ、もう一度かける。それ以外の変化（飾り・数字・絵文字など）は次の rAF で見る */
  function relevant(recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i], t = r.target;
      if (!t || t.nodeType !== 1) continue;
      if (r.type === "childList") {
        for (var a = 0; a < r.addedNodes.length; a++) { var n = r.addedNodes[a]; if (n.nodeType === 1 && ((n.matches && n.matches(SEL)) || (n.querySelector && n.querySelector(SEL)))) return true; }
        continue;
      }
      if (t === H || t === D.body) { if (r.attributeName === "class") return true; continue; }
      if (t.matches(SEL)) return true;
      if (t.tagName === "IMG" && t.closest(OWN)) return true;
      if (r.attributeName === "class" && t.closest(OWN)) return true;
    }
    return false;
  }
  var pendSrc = false;
  function srcChanged(recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i], t = r.target, a = r.attributeName;
      if (r.type === "attributes" && (a === "src" || a === "srcset") && t && t.nodeType === 1 && (t.tagName === "IMG" || t.tagName === "SOURCE") && t.closest && t.closest(OWN)) return true;
    }
    return false;
  }
  try {
    MO = new MutationObserver(function (recs) {
      G.mut = (G.mut || 0) + 1;
      /* 43t27：持ち主の絵の src が書き換わった直後は、ブラウザが「読み込み中（complete=false）」に変えるのが、この通知より後になる。
         通知の中の検査では「完了」に見えて素通りし、吹き出しだけが数コマ残るので、絵の差し替えのあとに、すぐ後（microtask）と次のタスクでもう1度見る。
         見張り自身は src を書かないので、これで再発火の輪にはならない（check は再入しない・終わりに takeRecords で捨てる） */
      if (!pendSrc && srcChanged(recs)) {
        pendSrc = true;
        try { Promise.resolve().then(function () { check(); }); } catch (e3) {}
        W.setTimeout(function () { pendSrc = false; check(); }, 0);
      }
      if (inChk || mutBudget <= 0) return;
      if (!relevant(recs)) return;
      mutBudget--; check();
    });
    MO.observe(D.documentElement, { subtree: true, attributes: true, attributeFilter: ["class", "src", "srcset", "style", "hidden"], childList: true });
  } catch (eM) {}
  D.addEventListener("load", check, true); D.addEventListener("error", check, true);
  W.requestAnimationFrame(tick);
})();
