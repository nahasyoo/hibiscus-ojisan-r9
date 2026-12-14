/* 第35版：おじさんは全員しゃべる。
   ・台詞は oji-lines.js（1,057通り）。章ごとに、時間帯・曜日・季節・開催までの残り日数で出し分ける。
   ・開催中（11月17日14:00〜18日11:00）と開催後は、その専用の台詞だけ。
   ・スクロールするたび・タップするたびに次の一言へ。何もしなくても数秒ごとに変わる。件数・順番は画面に出さない。 */
(function () {
  "use strict";
  var D = window.OJI_LINES;
  if (!D) return;
  var CFG = window.HP_CONFIG || {};
  var TARGET = Date.parse(CFG.target || "2027-11-17T14:00:00+09:00");
  var END = Date.parse(CFG.end || "2027-11-18T11:00:00+09:00");
  var DAY = 86400000;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function jst() { return new Date(Date.now() + 9 * 3600000); }
  function phase() { var n = Date.now(); return n < TARGET ? "before" : (n < END ? "during" : "after"); }
  /* 第43版f4：風景は 17:00〜3:59 が夜。台詞の時間帯も合わせる（朝 4〜9時台、昼 10〜15時台、夕方の台詞は日が沈む前の16時台、夜 17〜23時台、夜中 0〜3時台） */
  function todKey(h) { return h < 0 ? "shift" : h >= 4 && h < 10 ? "morning" : h >= 10 && h < 16 ? "day" : h === 16 ? "evening" : h >= 17 ? "night" : "late"; }
  /* 第43版f5（係長f4⑧・⑥）：台詞の時間帯は、時計ではなく「いま見えている風景」に合わせる。
     夜の時刻でも風景がまだ昼（開いた直後・17:00をまたいだ直後・日の入りの途中）や、朝の時刻でも風景がまだ夜（4:00をまたいだ直後・日の出の途中）のあいだは、
     時間帯のことば（朝・昼・夕・夜・星など）が入らない台詞だけを出す（-1＝移り目）。移り終わったら、その時間帯の台詞に戻る。 */
  function sceneHour() {
    var h = jst().getUTCHours(), R = document.documentElement, tod = R.getAttribute("data-tod");
    var nightClock = h >= 17 || h < 4;
    var moving = R.classList.contains("dn-pending") || R.classList.contains("dn-dusk-run") || R.classList.contains("dn-dawn-run");
    if (!tod) return h;
    if (moving) return -1;
    if (nightClock && tod !== "night") return -1;
    if (!nightClock && tod === "night") return -1;
    return h;
  }
  function seasonKey(m) { return m >= 3 && m <= 5 ? "spring" : m >= 6 && m <= 8 ? "summer" : m >= 9 && m <= 11 ? "autumn" : "winter"; }
  /* 第36版：残り日数は「沖縄時間のカレンダーの日」で数える。days:0 は、当日の0:00から開始（14:00）の前まで。前日は days:1（1〜6日の帯） */
  function dayDiff() {
    var td = Math.floor((TARGET + 9 * 3600000) / DAY), nd = Math.floor((Date.now() + 9 * 3600000) / DAY);
    return Math.max(0, td - nd);
  }
  function bandKey(d) {
    var b = [300, 200, 100, 60, 30, 14, 7, 1];
    for (var i = 0; i < b.length; i++) if (d >= b[i]) return String(b[i]);
    return "0";
  }
  function conditionKeys() {
    var t = jst(), d = dayDiff();
    return { tod: "tod:" + todKey(sceneHour()), wd: "wd:" + t.getUTCDay(), season: "season:" + seasonKey(t.getUTCMonth() + 1), days: "days:" + bandKey(d) };
  }
  /* 第36版：台詞のことばが、いまの時間帯・月と合うものだけを出す（「夕日」を夜に、「夏」を冬に出さない）。
     曜日・残り日数は出す条件（キー）で分けてある。ここは、文のなかの時間帯・季節・月のことば。 */
  function fits(line, hour, month) {
    var t = String(line).replace(/毎朝/g, "");
    var tk = todKey(hour), ok = true, any = false;
    if (/朝/.test(t)) { any = true; if (tk === "morning") ok = true; else ok = false; }
    var tm = false;
    if (/昼|ランチ/.test(t)) { tm = tm || tk === "day"; any = true; }
    if (/夕/.test(t)) { tm = tm || tk === "evening"; any = true; }
    if (/夜|星|早く寝|早めに寝/.test(t)) { tm = tm || tk === "night" || tk === "late"; any = true; }
    if (/朝/.test(t)) tm = tm || tk === "morning";
    if (any && !tm) return false;
    var seasons = [];
    if (/春/.test(t)) seasons.push([3, 4, 5]);
    if (/夏/.test(t)) seasons.push([6, 7, 8]);
    if (/秋/.test(t)) seasons.push([9, 10, 11]);
    if (/冬/.test(t)) seasons.push([12, 1, 2]);
    if (seasons.length && !seasons.some(function (m) { return m.indexOf(month) >= 0; })) return false;
    var mo = null;
    if (/年末年始/.test(t)) mo = [12, 1];
    else if (/年末|年の瀬|クリスマス/.test(t)) mo = [12];
    else if (/お正月/.test(t)) mo = [1];
    else if (/新年度|新しい年度/.test(t)) mo = [4, 5]; /* 第38版：3月は出さない（4月の新年度から） */
    else if (/梅雨/.test(t)) mo = [5, 6];
    else if (/ヒカンザクラ/.test(t)) mo = [1, 2];
    else if (/11月/.test(t) && /もうすぐ|近い|近づ|あっという/.test(t)) mo = [5, 6, 7, 8, 9, 10];
    if (mo && mo.indexOf(month) < 0) return false;
    return ok;
  }
  function seeded(list, seed) {
    var a = list.slice(), s = (seed * 2654435761) % 4294967296, i, j, x;
    function r() { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  /* 章の台詞の並び：最初は時間帯のあいさつ。そのあとは、条件に合う台詞と「いつでも」の台詞を交互に */
  function order(ch) {
    var L = D[ch] || {}, ph = phase(), seed = Math.floor((Date.now() + 9 * 3600000) / DAY) + ch.length * 97;
    if (ph === "during") return seeded(L.during || [], seed);
    if (ph === "after") return seeded(L.after || [], seed);
    var k = conditionKeys(), jt = jst(), hr = sceneHour(), mn = jt.getUTCMonth() + 1;
    var F = function (a) { return (a || []).filter(function (x) { return fits(x, hr, mn); }); };
    var first = seeded(F(L[k.tod]), seed);
    var spec = seeded([].concat(first.slice(1), F(L[k.wd]), F(L[k.season]), F(L[k.days])), seed + 1);
    var any = seeded(F(L.any), seed + 2), out = first.slice(0, 1), i = 0, j = 0;
    while (i < spec.length || j < any.length) {
      if (i < spec.length) out.push(spec[i++]);
      if (j < any.length) out.push(any[j++]);
      if (j < any.length) out.push(any[j++]);
    }
    return out;
  }
  /* 「、」「。」「！」「？」・空白、それに「ひらがな＋漢字などの境目」だけで折り返す */
  function chunked(node, text) {
    if (window.TS43) { window.TS43.chunk(node, text); return; }
    node.textContent = "";
    String(text).replace(/([、。！？])/g, "$1\u0001").split(/\u0001| /).forEach(function (c) {
      if (!c) return;
      var parts = c.length > 9 ? c.replace(/([はをにでともがのへや])(?=[^\u3041-\u309f、。！？ー…）])/g, "$1\u0002").replace(/（/g, "\u0002（").split("\u0002") : [c];
      /* 第35版：まだ長い（8字以上）ところは、「ひらがな→漢字・カタカナ」の境目でも折り返せるようにする（狭い画面で吹き出しが画面の外へ出ないように） */
      parts = [].concat.apply([], parts.map(function (p) {
        return p.length > 7 ? p.replace(/([\u3041-\u3093])(?=[\u4e00-\u9fff\u30a1-\u30f6])/g, "$1\u0002").split("\u0002") : [p];
      }));
      parts.forEach(function (p, k) {
        if (!p) return;
        if (k > 0) node.appendChild(document.createElement("wbr"));
        /* 9字以上のかたまり（ひらがなだけの方言・長いカタカナなど）は、ふつうの文字として置き、吹き出しの幅で折り返す */
        if (p.length > 8) { node.appendChild(document.createTextNode(p)); return; }
        var sp = document.createElement("span"); sp.className = "bk"; sp.textContent = p; node.appendChild(sp);
      });
      node.appendChild(document.createTextNode(" "));
    });
  }
  var talkers = [];
  function visible(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (r.bottom < 0 || r.top > window.innerHeight) return false;
    var s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none";
  }
  function clamp(t) {
    if (!t.clampEl) return;
    var b = t.clampEl;
    /* 弾んで出る途中（拡大・縮小中）は大きさが正しく測れないので、弾み終わってから測り直す */
    if (b.getAnimations) b.getAnimations().forEach(function (a) { if (/^pop(37|42)$/.test(a.animationName) && a.playState === "running" && !a._cl) { a._cl = 1; a.finished.then(function () { clamp(t); }, function () {}); } });
    b.style.setProperty("--bx", "0px");
    var r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, dx = 0;
    if (r.width < 2) return;
    if (r.right > vw - 8) dx = (vw - 8) - r.right;
    if (r.left + dx < 8) dx = 8 - r.left;
    b.style.setProperty("--bx", Math.round(dx) + "px");
    /* 第37版：吹き出しが画面の下（ポップアップの操作バー）に入らない */
    b.style.setProperty("--by", "0px");
    var nav = document.getElementById("pop-nav"), lim = window.innerHeight - 8;
    if (nav && !nav.hidden && document.body.classList.contains("pop-open")) {
      lim = nav.getBoundingClientRect().top - 8;
      /* 第43版f14：「前へ」「次へ」のボタンは操作バーの上端より上にはみ出しているので、ボタンの上端でも測る（吹き出しの「ポンと出る」動き（pop42）も、出きってから測り直す） */
      [].forEach.call(nav.querySelectorAll("a, button, .pn-dots"), function (q) { var qr = q.getBoundingClientRect(); if (qr.width > 2 && qr.height > 2) lim = Math.min(lim, qr.top - 8); });
    }
    r = b.getBoundingClientRect();
    /* 縦のずらしはポップアップを開いている間だけ（縦にならべる表示では、画面の外の吹き出しを動かさない） */
    if (document.body.classList.contains("pop-open") && r.bottom > lim && r.top > 70) b.style.setProperty("--by", Math.round(Math.max(lim - r.bottom, 70 - r.top)) + "px");
    /* 第39版：一覧の吹き出しは、画面の上端・見出し・案内・カウントの単位・カードにかからない */
    function addBy(d) {
      if (!d) return;
      b.style.setProperty("--by", ((parseFloat(getComputedStyle(b).getPropertyValue("--by")) || 0) + d) + "px");
    }
    r = b.getBoundingClientRect();
    if (r.top < 8) addBy(8 - r.top);
    var stand = b.closest && (b.closest("#oj-dl") || b.closest("#oj-dl2"));
    if (stand) {
      if (stand.id === "oj-dl") {
        r = b.getBoundingClientRect();
        var cap = document.querySelector(".dl-note") || document.querySelector(".dl-title");
        if (cap) {
          var cr = cap.getBoundingClientRect();
          if (r.top < cr.bottom + 6 && r.left < cr.right && r.right > cr.left) addBy(cr.bottom + 6 - r.top);
        }
      }
      var avoid = [];
      if (stand.id === "oj-dl") {
        [".dl-title", ".dl-note", ".countdown", ".count-unit", ".count-num"].forEach(function (sel) {
          [].slice.call(document.querySelectorAll(sel)).forEach(function (el) { avoid.push(el); });
        });
      }
      [].slice.call(document.querySelectorAll("#dl-grid .dl-card:not(.is-oji)")).forEach(function (el) { avoid.push(el); });
      avoid.forEach(function (el) {
        if (!el) return;
        var er = el.getBoundingClientRect();
        if (er.width < 2 || er.height < 2) return;
        r = b.getBoundingClientRect();
        if (!(r.left < er.right && r.right > er.left && r.top < er.bottom && r.bottom > er.top)) return;
        var mid = stand.getBoundingClientRect();
        if (er.top >= mid.top + mid.height * 0.35) {
          var floor = 8;
          if (stand.id === "oj-dl") {
            var cap = document.querySelector(".dl-note") || document.querySelector(".dl-title");
            if (cap) floor = Math.max(floor, cap.getBoundingClientRect().bottom + 6);
          }
          var up = Math.min(r.bottom - er.top + 6, r.top - floor);
          if (up > 0) addBy(-up);
        } else {
          addBy(er.bottom - r.top + 6);
        }
      });
      r = b.getBoundingClientRect();
      if (r.top < 8) addBy(8 - r.top);
    }
  }
  var SHAPES = ["bs-jag", "bs-cloud", "bs-heart", "bs-flower", "bs-round"];
  function leadOf(line) {
    var m = String(line).match(/^[^、。！？\s]{1,9}[！？]+/) || String(line).match(/^(?:ねえねえ|あのね|じつはね|ここだけの話)、/) || String(line).match(/^(?:うふふ)。/);
    return m && m[0].length < line.length - 3 ? m[0] : "";
  }
  function shapeOf(line, i) {
    return "bs-round"; /* 第42版 件E：吹き出しはハイビスカスのピンク1種に統一（変えるのは動きだけ） */
    if (/^(えっ|ついに|いよいよ|やったー|わあ|カウントダウン|もうすぐ|ほら見て)/.test(line)) return "bs-jag";
    if (/^(知ってた|じつはね|ここだけの話|ねえねえ|あのね|数えてる)/.test(line) || /？$/.test(line)) return "bs-cloud";
    if (/ありがとう|にふぇーでーびる|うれしい|好き|大好き|仲間|きょうだい|会えば/.test(line)) return "bs-heart";
    return i % 2 ? "bs-flower" : "bs-round";
  }
  function makeTalker(o) {
    var t = { poke: o.poke, ch: o.ch, bubble: o.bubble, text: o.text, watch: o.watch || o.bubble, clampEl: o.clamp ? o.bubble : null, idx: 0, list: null, key: "", last: 0 };
    t.next = function (forceLine) {
      var key = phase() + conditionKeys().days + conditionKeys().tod + Math.floor((Date.now() + 9 * 3600000) / DAY);
      if (key !== t.key || !t.list) { t.list = order(t.ch); t.key = key; t.idx = 0; }
      if (!t.list.length) return;
      var line = (typeof forceLine === "string" && forceLine) ? forceLine : t.list[t.idx % t.list.length];
      if (line !== forceLine) t.idx += 1;
      t.bubble.classList.remove("is-pop"); void t.bubble.offsetWidth;
      /* 第37版：書き出し（「えっ！」「知ってた？」など）は大きく太い字で1行目に。吹き出しの形は台詞の気分で変える */
      var lead = leadOf(line);
      chunked(t.text, lead ? line.slice(lead.length).replace(/^\s+/, "") : line);
      if (lead) { var ld = document.createElement("span"); ld.className = "bl-lead"; if (window.TS43) { try { window.TS43.chunk(ld, lead, { max: 5 }); } catch (eL) { ld.textContent = lead; } } else ld.textContent = lead; t.text.insertBefore(ld, t.text.firstChild); }  /* 第43版d：太字の1行目も文節で折る */
      SHAPES.forEach(function (c) { t.bubble.classList.remove(c); });
      t.bubble.classList.add(shapeOf(line, t.idx));
      t.bubble.setAttribute("data-line", line);
      /* 第41版hotfix：表示は読み終える長さ（最低2.5秒、または 2.2秒＋1文字0.13秒の大きい方） */
      t.dur = Math.max(2500, 2200 + String(line).length * 130);
      if (!reduce) t.bubble.classList.add("is-pop");
      t.last = Date.now();
      /* 第37版：台詞の総数（n／○）は出さない。点滅する「タップで次へ ▶」だけ残す（何もしなくても数秒ごとに次へ流れる） */
      var m = t.bubble.querySelector(".bub-meta");
      if (!m) { m = document.createElement("span"); m.className = "bub-meta"; m.setAttribute("aria-hidden", "true"); m.innerHTML = '<span class="bm-next">タップで次へ <b>\u25B6</b></span>'; t.bubble.appendChild(m); }
      var len = t.list.length, n = ((t.idx - 1) % len) + 1;
      t.n = n; t.total = len;
      clamp(t);
      setTimeout(function () { clamp(t); }, 60);
      setTimeout(function () { clamp(t); if (window.__fx37 && window.__fx37.place) try { window.__fx37.place(); } catch (e1) {} }, 220);
      try { if (window.__fx37 && window.__fx37.place) window.__fx37.place(); } catch (e0) {}
      /* 第43版f19：表示した最初のフレームから最終の改行にする。
         これまでは、2字だけの行を直す処理（TS43.fix）を0〜1000ms後に、「ぐるぐる」の改行を1200ms・2400ms後に動かしていたので、最初は古い改行で出てしまった。
         ここで同じ順番に今すぐ動かす（直したあと、もう一度直す）。吹き出しの幅は、拡大の動きの途中でも変わらない offsetWidth で測る */
      try { if (window.TS43 && window.TS43.fix) window.TS43.fix(t.text); } catch (eF0) {}
      if (t.ch === "hero") { try { fixGuruguru(t); } catch (eG) {} }
      /* ホームの吹き出しは、場所に入りきらないとき文字を少し小さくする（fx40 の fitBubble）。これも30ms後ではなく今動かす */
      try { if (t.ch === "hero" && window.__fx40 && window.__fx40.aimAll) window.__fx40.aimAll(); } catch (eA) {}
      try { if (window.TS43 && window.TS43.fix) window.TS43.fix(t.text); } catch (eF1) {}
      t.said = (t.said || 0) + 1;
      if (t.said > 1 || t.forceMove) { try { document.dispatchEvent(new CustomEvent("oji:say", { detail: { talker: t, n: n, total: len, line: line, count: t.said } })); } catch (e) {} }
    };
    t.next();
    [o.bubble].concat(o.tap || []).forEach(function (el) {
      if (!el) return;
      el.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a,button:not(.oj-tap)")) return; t.next(); poke(o.poke); });
    });
    talkers.push(t);
    return t;
  }
  function fixGuruguru(t) {
    var tx = t.text; if (!tx || tx.id !== "bubble-text") return;
    if (tx.textContent.indexOf("ぐるぐるかき回して") < 0) { if (t.bubble && t.bubble._gw18) { t.bubble.style.removeProperty("min-width"); t.bubble._gw18 = 0; } return; }
    var bks = [].filter.call(tx.children, function (c) { return c.classList && c.classList.contains("bk"); });
    var i = -1, k;
    for (k = 1; k < bks.length; k++) if (bks[k].textContent.indexOf("ぐるぐる") === 0) { i = k; break; }
    if (i < 1) return;
    var pv = bks[i].previousSibling;
    if (pv && pv.nodeName === "BR") return;
    var b = t.bubble, w0 = b.offsetWidth;
    if (w0 > 2) { b.style.setProperty("min-width", Math.ceil(w0) + "px", "important"); b._gw18 = 1; }
    var br = document.createElement("br");
    if (pv && pv.nodeType === 1 && pv.nodeName === "WBR") pv.parentNode.replaceChild(br, pv); else bks[i].parentNode.insertBefore(br, bks[i]);
    tx.style.setProperty("align-self", "stretch", "important");
  }
  function poke(el) { if (!el || reduce) return; el.classList.remove("is-poke"); void el.offsetWidth; el.classList.add("is-poke"); }
  function bubbleIn(stand, ch, side) {
    if (!stand || stand.querySelector(".oj-bub")) return;
    var b = document.createElement("div");
    b.className = "bubble oj-bub" + (side ? " oj-bub-" + side : "");
    var p = document.createElement("p"); b.appendChild(p);
    stand.appendChild(b);
    stand.classList.add("is-talk");
    return makeTalker({ ch: ch, bubble: b, text: p, watch: stand, clamp: true, tap: [stand.querySelector("img")], poke: stand });
  }
  /* 第43版f4：決まった一言を、いまの吹き出しにすぐ出す（夜の「昼に見てくれたら…」用）。並びの位置は進めない */
  function sayNow(ch, line) { for (var i = 0; i < talkers.length; i++) { if (talkers[i].ch === ch) { talkers[i].next(line); return true; } } return false; }
  window.__ojiTalk = { sayNow: sayNow, make: makeTalker, fits: fits, order: order, conditionKeys: conditionKeys, phase: phase, talkers: talkers, bubbleIn: bubbleIn };

  /* --- 第1画面（#bubble）・第2章（#guide-bubble）・各立ち姿・走る姿・第1回ページ --- */
  var hb = document.getElementById("bubble"), ht = document.getElementById("bubble-text");
  if (hb && ht) makeTalker({ ch: "hero", bubble: hb, text: ht, watch: document.getElementById("stage"), tap: [document.getElementById("ojisan")], poke: document.getElementById("ojisan") });
  /* 第35版：PCで少し下へスクロールすると、おじさんの体は見えているのに頭の横の吹き出しだけ画面の外へ出る。
     そのときは、吹き出しをおじさんの体の横まで下げて、黙って見えないようにする */
  var hoj = document.getElementById("ojisan");
  if (hb && hoj) {
    var follow = function () {
      if (getComputedStyle(hb).position !== "absolute") { hb.style.translate = ""; return; }
      hb.style.transition = "none"; hb.style.translate = "";
      var r = hb.getBoundingClientRect(), o = hoj.getBoundingClientRect(), dy = 0;
      if (r.top < 8 && o.bottom > 0) dy = Math.max(0, Math.min(8 - r.top, o.bottom - 60 - r.bottom));
      hb.style.translate = dy ? "0 " + Math.round(dy) + "px" : "";
    };
    var fq = false;
    window.addEventListener("scroll", function () { if (fq) return; fq = true; requestAnimationFrame(function () { fq = false; follow(); }); }, { passive: true });
    window.addEventListener("resize", follow);
  }
  var gb = document.getElementById("guide-bubble"), gt = document.getElementById("guide-text");
  if (gb && gt) makeTalker({ ch: "fukugi", bubble: gb, text: gt, watch: gb, tap: [document.querySelector(".guide-oji")], poke: document.querySelector(".oj-s2") });
  bubbleIn(document.getElementById("oj-dl"), "list", "l");
  var seaT = bubbleIn(document.getElementById("oj-sea"), "sea", "r");
  /* スマホ：第1章の吹き出しは、動画のキャプションと重ならないよう、動画の右上に出す（マンガのふきだしのように） */
  var feat = document.getElementById("episode-feature");
  function placeSea() {
    if (!seaT) return;
    var mob = false, b = seaT.bubble; /* 第35版：動画の右上だと、おじさんだけ見えて吹き出しが画面外になるため、おじさんの右（ボタンの下）に出す */
    if (mob && feat && !feat.hidden && b.parentNode !== feat) { feat.appendChild(b); b.classList.add("oj-bub-over"); seaT.watch = b; seaT.clampEl = null; }
    else if (!mob && b.parentNode === feat) { document.getElementById("oj-sea").appendChild(b); b.classList.remove("oj-bub-over"); seaT.watch = document.getElementById("oj-sea"); seaT.clampEl = b; }
  }
  setTimeout(placeSea, 0); window.addEventListener("resize", placeSea);
  bubbleIn(document.querySelector(".oj-garden"), "garden", "l");
  bubbleIn(document.querySelector(".oj-goal"), "goal", "l");
  bubbleIn(document.getElementById("pi-stand"), "hero", "l");
  var runner = document.getElementById("runner");
  if (runner) bubbleIn(runner, "hero", "r");
  var epo = document.querySelector(".ep-ojisan");
  if (epo && !document.getElementById("ep-bubble")) {
    /* 第1回ページ：右上のおじさんの台詞。説明文のすぐ下に、右寄せで出す（しっぽは右上のおじさんへ） */
    var eb = document.createElement("div"); eb.className = "bubble oj-bub ep-bubble"; eb.id = "ep-bubble";
    var ep = document.createElement("p"); eb.appendChild(ep);
    var lead = document.getElementById("ep-lead");
    if (lead && lead.parentNode) lead.parentNode.insertBefore(eb, lead.nextSibling); else epo.parentNode.appendChild(eb);
    epo.style.pointerEvents = "auto"; epo.style.cursor = "pointer";
    makeTalker({ ch: "ep1", bubble: eb, text: ep, watch: eb, tap: [epo], poke: epo });
  }
  /* ポップアップの中のおじさん（modal.js が後から作る #oj-dl2） */
  if ("MutationObserver" in window) {
    new MutationObserver(function () {
      var s = document.getElementById("oj-dl2");
      if (s && !s.querySelector(".oj-bub")) bubbleIn(s, "ep1", "l");
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* スクロールしたら、見えているおじさんが次の一言へ（画面の高さの約4分の1ごと・0.9秒あけて）
     第41版hotfix：幅が変わらない高さだけの小さな resize / スクロール（LINEの上下バーの出入り）では次へ進めない */
  var lastY = window.pageYOffset, acc = 0;
  var vpW = window.innerWidth, vpH = window.innerHeight, hOnlyAt = 0;
  function noteViewport() {
    var w = window.innerWidth, h = window.innerHeight;
    if (w === vpW && h !== vpH) hOnlyAt = Date.now();
    if (w !== vpW) { acc = 0; lastY = window.pageYOffset; }
    vpW = w; vpH = h;
  }
  if (window.visualViewport) {
    var vvW = window.visualViewport.width, vvH = window.visualViewport.height;
    window.visualViewport.addEventListener("resize", function () {
      if (Math.abs(window.visualViewport.width - vvW) < 2 && Math.abs(window.visualViewport.height - vvH) > 0) hOnlyAt = Date.now();
      vvW = window.visualViewport.width; vvH = window.visualViewport.height;
    });
  }
  function isHeightOnlyShift() { return Date.now() - hOnlyAt < 500; }
  function onScroll() {
    noteViewport();
    if (isHeightOnlyShift()) { lastY = window.pageYOffset; return; }
    var y = window.pageYOffset; acc += Math.abs(y - lastY); lastY = y;
    var step = Math.max(140, window.innerHeight * 0.25);
    if (acc < step) return;
    acc = 0;
    talkers.forEach(function (t) { if (Date.now() - t.last > 900 && visible(t.watch)) t.next(); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  /* 何もしなくても、見えている吹き出しは数秒ごとに次へ */
  setInterval(function () {
    if (document.hidden) return;
    /* 第40版（係長の第39版検算③）：1つの吹き出しでつまずいても、ほかの吹き出し（第1画面）はすぐ替える。切り替わりは 200ms ごとに見る */
    var key = phase() + conditionKeys().days + conditionKeys().tod + Math.floor((Date.now() + 9 * 3600000) / DAY);
    var hero = talkers.filter(function (t) { return t.ch === "hero"; }), rest = talkers.filter(function (t) { return t.ch !== "hero"; });
    hero.concat(rest).forEach(function (t) {
      try {
        if (key !== t.key) { t.next(); return; } /* 第38版：開催前／中／後が切り替わったら、前の台詞を残さずすぐ替える */
        if (Date.now() - t.last > (t.dur || 2500) && visible(t.watch)) t.next();
      } catch (e) {}
    });
  }, 200);
  window.addEventListener("resize", function () {
    noteViewport();
    talkers.forEach(clamp);
  });
  /* 第37版：ポップアップが開いたら（開く動きで大きさが変わるので）、動きのあとにも吹き出しの位置を画面の中に直す */
  window.addEventListener("oji:popopen", function () {
    [0, 120, 400, 1050, 1600].forEach(function (ms) { setTimeout(function () { talkers.forEach(function (t) { if (t.clampEl && visible(t.watch)) clamp(t); }); }, ms); });
  });
})();
