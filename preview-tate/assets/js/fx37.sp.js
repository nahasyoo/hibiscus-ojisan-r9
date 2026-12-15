/* 第37版：画面ぜんたいの演出（やすさんの意見 B1〜B3・B7〜B9・B11・B12）。
   ・金のきらめき・舞う花びら・光（B1）／いつもどこかが動いている（B3）
   ・おじさんが画面の端から飛びこむ・横切って飛ぶ・くるくる回って花をまく（B7）… 新しく描いたコマの動く絵（oji_*_anim.webp）
   ・ポップアップが開くとき：花びらが舞い、おじさんが飛んできてあいさつ（B8）、開けるたびに小さなお祝い（B9）。5つ全部開けたら大きなお祝い
   ・つぼみ：カーソルを当てる（スマホはタップ）と、おじさんが飛び出す（B2）
   ・オリジナル絵文字（ハイビスカス・三線・シーサー・紅いもで乾杯 など。画像生成で一から作った）を画面に浮かべる（B12）
   ・ポップアップの中に、写真・動画・おじさんの場面を足す（B11）
   動きを減らす設定（prefers-reduced-motion）・hp-calm=1 では、飛ぶ・舞う演出は出さない（文字と写真は出す）。
   演出の層（#fx37）は pointer-events:none なので、吹き出し・ボタンのタップをじゃましない。 */
(function () {
  "use strict";
  function readMs(s) { return Math.max(2500, 2200 + String(s == null ? "" : s).length * 130); }
  var html = document.documentElement, body = document.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try { if (sessionStorage.getItem("hp-calm") === "1") reduce = true; } catch (e) {}
  var SP = html.classList.contains("sp") || window.innerWidth < 600;
  var IMG = {
    wave: "assets/img/oji_wave_anim.webp", jump: "assets/img/oji_jump_anim.webp", scatter: "assets/img/oji_scatter_anim.webp",
    face: "assets/img/oji_face_illust.webp"
  };
  var EMO = {
    hibiscus: ["assets/img/emoji/emo_hibiscus.webp", "にこにこハイビスカス"],
    sanshin: ["assets/img/emoji/emo_sanshin.webp", "三線をひくおじさん"],
    shisa: ["assets/img/emoji/emo_shisa.webp", "ウインクするシーサー"],
    beniimo: ["assets/img/emoji/emo_beniimo.webp", "紅いもで乾杯"],
    jinbei: ["assets/img/emoji/emo_jinbei.webp", "ごきげんジンベエザメ"],
    good: ["assets/img/emoji/emo_good.webp", "おじさんのグッド"],
    andagi: ["assets/img/emoji/emo_andagi.webp", "にっこりサーターアンダギー"],
    party: ["assets/img/emoji/emo_party.webp", "クラッカーでお祝い"]
  };
  var EMO_KEYS = Object.keys(EMO);
  window.__fx37 = { emo: EMO, img: IMG, reduce: reduce, log: [] };
  function log(k) { window.__fx37.log.push([k, Date.now()]); }
  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- B4：第1画面の「今月のお届け」を大きな1枚に ---------- */
  (function () {
    var c = document.querySelector(".card-sea"); if (!c || c.querySelector(".cd-big")) return;
    var eps = (window.HP_EPISODES && window.HP_EPISODES.episodes || []).filter(function (e) { return e.published !== false; });
    var ep = eps[eps.length - 1] || {};
    var add = function (cls, txt, tag) { var x = el(tag || "span", cls, c); if (txt) x.textContent = txt; return x; };
    add("cd-badge", "NEW").setAttribute("aria-hidden", "true");
    var em = add("cd-emo", "", "img"); em.src = "assets/img/emoji/emo_party.webp"; em.alt = ""; em.setAttribute("aria-hidden", "true");
    add("cd-big", "今月のお届け");
    add("cd-big-place", "海の入り口");  /* 第40版 17)：景色の名前は小さな添え字 */
    add("cd-ep", (ep.label || "") + (ep.title ? "「" + ep.title + "」" : ""));
    add("cd-play", "\u25B6").setAttribute("aria-hidden", "true");
    c.setAttribute("aria-label", "今月のお届け：" + (ep.label || "") + (ep.title || "") + "（押すと大きく開きます）");
  })();

  /* ---------- 演出の層（いちばん上・押せない） ---------- */
  var layer = el("div", "fx37-layer", body); layer.id = "fx37"; layer.setAttribute("aria-hidden", "true");

  /* ---------- B1・B3：金のきらめき（画面のあちこちで、ずっと瞬く） ---------- */
  var sky = el("div", "fx37-sky", body); sky.setAttribute("aria-hidden", "true");
  var NS = SP ? 14 : 24;
  for (var i = 0; i < NS; i++) {
    var s = el("i", "fx-spark" + (i % 3 === 0 ? " fx-spark-big" : ""), sky);
    s.style.left = rnd(2, 98).toFixed(1) + "%"; s.style.top = rnd(2, 96).toFixed(1) + "%";
    s.style.animationDelay = (-rnd(0, 4)).toFixed(2) + "s"; s.style.animationDuration = rnd(2.2, 4.2).toFixed(2) + "s";
  }

  /* ---------- 花びら・紙ふぶき・金の粉 ---------- */
  var COLORS = ["#ffd54a", "#ff4f8b", "#ff8a3d", "#3ad1c4", "#fff3b0", "#c86bff"];
  function burst(x, y, n, opt) {
    if (reduce) return; opt = opt || {};
    for (var k = 0; k < n; k++) {
      var kind = k % 3 === 0 ? "fx-conf" : (k % 3 === 1 ? "fx-pet" : "fx-gold");
      var p = el("i", kind, layer), sz = kind === "fx-pet" ? rnd(14, 26) : rnd(6, 12);
      p.style.left = x + "px"; p.style.top = y + "px"; p.style.width = sz + "px"; p.style.height = (kind === "fx-conf" ? sz * 0.5 : sz) + "px";
      if (kind === "fx-conf") p.style.background = pick(COLORS);
      var ang = (opt.up ? rnd(-160, -20) : rnd(0, 360)) * Math.PI / 180, dist = rnd(80, opt.far || 320);
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
      var a = p.animate([
        { transform: "translate(-50%,-50%) rotate(0deg) scale(.4)", opacity: 1 },
        { transform: "translate(calc(-50% + " + dx.toFixed(0) + "px), calc(-50% + " + dy.toFixed(0) + "px)) rotate(" + rnd(180, 720).toFixed(0) + "deg) scale(1)", opacity: 1, offset: 0.55 },
        { transform: "translate(calc(-50% + " + (dx * 1.15).toFixed(0) + "px), calc(-50% + " + (dy + rnd(120, 260)).toFixed(0) + "px)) rotate(" + rnd(720, 1080).toFixed(0) + "deg) scale(.8)", opacity: 0 }
      ], { duration: rnd(1300, 2300), easing: "cubic-bezier(.15,.7,.4,1)", delay: rnd(0, opt.spread || 160) });
      a.onfinish = (function (q) { return function () { q.remove(); }; })(p);
    }
  }
  window.__fx37.burst = burst;

  /* ---------- しゃべる小さな吹き出し（演出用） ---------- */
  /* 43t16：吹き出しは、おじさんの絵が「読み込めていて」「画面に minFrac 以上入っている」あいだだけ見せる（毎コマ確かめる）。絵が画面の端の外・未読み込み・大きさ0なら、吹き出しだけが動かないよう visibility:hidden にする */
  function guardBub(b, im, minFrac) {
    if (!b || !im) return;
    (function tick() {
      if (!b.isConnected) return;
      var ok = false;
      try {
        if (im.isConnected && im.complete && im.naturalWidth > 0) {
          var r = im.getBoundingClientRect(), vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight;
          var w = Math.min(r.right, vw) - Math.max(r.left, 0), h = Math.min(r.bottom, vh) - Math.max(r.top, 0);
          var fr0 = (r.width > 2 && r.height > 2 && w > 0 && h > 0) ? (w * h) / (r.width * r.height) : 0, frN = fr0 + (fr0 - (b._gfr != null ? b._gfr : fr0)); b._gfr = fr0; /* 43t16：次のコマの見込み（いまの減り方を1コマ先へ延ばす）も条件にする。コマ落ちの多い端末で、関門が1コマ遅れて半分以上かくれたおじさんに吹き出しが残るのを防ぐ */
          ok = fr0 >= minFrac && frN >= minFrac;
          if (ok) { var eo = 1; for (var pp = im; pp && pp.nodeType === 1; pp = pp.parentElement) { eo *= parseFloat(getComputedStyle(pp).opacity); if (eo < .7) break; } if (!(eo >= .7)) ok = false; } /* 43t16：おじさんの不透明度が0.7未満のとき（ふわっと出る・消える途中）も、吹き出しは出さない（0.5で切ると、1コマ前後でずれて半透明の吹き出しだけが見えることがあるため余裕を持たせる） */
        }
      } catch (e) {}
      if (ok) b.style.removeProperty("visibility"); else b.style.setProperty("visibility", "hidden", "important");
      requestAnimationFrame(tick);
    })();
  }
  function say(host, text, side) {
    var b = el("span", "fx-say" + (side ? " fx-say-" + side : ""), host);
    try { guardBub(b, host.querySelector && host.querySelector("img"), 0.62); } catch (eG) {}
    var m = String(text).match(/^[^、。！？\s]{1,9}[！？]+/);
    if (m) { var l = el("b", "fx-say-lead", b); l.textContent = m[0]; el("span", "", b).textContent = text.slice(m[0].length).replace(/^\s+/, ""); }
    else b.textContent = text;
    return b;
  }

  /* ---------- B7：おじさんの大きな動き（第1画面） ---------- */
  function heroVisible() {
    var h = document.getElementById("hero"); if (!h) return false;
    var r = h.getBoundingClientRect(); return r.bottom > innerHeight * 0.45 && r.top < innerHeight * 0.5;
  }
  function busyNow() { return body.classList.contains("pop-open") || html.classList.contains("gate-on") || document.hidden; }
  var flying = false;
  function flyer(src, w) {
    var f = el("span", "fx-flyer", layer), im = el("img", "", f);
    im.src = src; im.alt = ""; im.width = w; im.style.width = w + "px"; im.decoding = "async";
    return f;
  }
  var HELLO = ["やっほー！", "はいさーい！", "見てる？", "めんそーれ！", "いぇーい！", "楽しいねえ！", "えっ！ おじさん飛べるの？", "くるくる〜！"];
  var MOVES = {
    /* 画面の左はしから飛びこんで、弧をえがいて右上へ飛んでいく */
    across: function (done) {
      var W = innerWidth, H = innerHeight, w = SP ? 110 : 170, line = pick(HELLO), f = flyer(IMG.jump, w), b = say(f, line, "r");
      var y0 = H * (SP ? 0.42 : 0.5), y1 = H * 0.12;
      var a = f.animate([
        { transform: "translate(" + (-w - 20) + "px," + y0 + "px) rotate(-20deg)" },
        { transform: "translate(" + (W * 0.3) + "px," + (H * 0.18) + "px) rotate(8deg)", offset: 0.4 },
        { transform: "translate(" + (W * 0.62) + "px," + (H * 0.22) + "px) rotate(-6deg)", offset: 0.7 },
        { transform: "translate(" + (W + 40) + "px," + y1 + "px) rotate(25deg)" }
      ], { duration: Math.max(SP ? 3600 : 4200, readMs(line)), easing: "ease-in-out", fill: "both" });
      a.id = "fx-across";
      var tr = setInterval(function () { var r = f.getBoundingClientRect(); burst(r.left + r.width / 2, r.bottom - 10, 3, { far: 90, spread: 0 }); }, 180);
      a.onfinish = function () { clearInterval(tr); f.remove(); done(); };
      log("across");
    },
    /* 画面の右はしから半分だけのぞいて、手をふって、引っこむ */
    peek: function (done) {
      var peekLine = pick(SP ? ["ばあ！", "のぞき見！", "こっちこっち！", "ここだよー！"] : ["のぞいちゃった！", "ばあ！", "こっちこっち！", "おじさん、ここだよー！"]);
      var W = innerWidth, H = innerHeight, w = SP ? (H < 700 ? 92 : 120) : 180, f = flyer(IMG.wave, w), b = say(f, peekLine, "l");
      var st = document.getElementById("stage"), sr = st ? st.getBoundingClientRect() : null;
      var y = SP && sr && sr.top > 0 ? Math.min(H - w * 1.8, sr.top + 10) : H * 0.28;
      /* スマホ：おじさんの吹き出し（#bubble）にかぶらない高さを選ぶ */
      var bb = document.getElementById("bubble"), br = bb ? bb.getBoundingClientRect() : null, fh = w * 2.2;
      if (SP && br && br.height > 4 && y < br.bottom + 6 && y + fh > br.top - 6) {
        if (br.bottom + 6 + fh < H) y = br.bottom + 6; else if (br.top - 6 - fh > 0) y = br.top - 6 - fh; else y = 4;
      }
      var a = f.animate([
        { transform: "translate(" + (W + 10) + "px," + y + "px) rotate(-18deg)" },
        { transform: "translate(" + (W - w * 0.78) + "px," + y + "px) rotate(-14deg)", offset: 0.18 },
        { transform: "translate(" + (W - w * 0.82) + "px," + (y - 10) + "px) rotate(-10deg)", offset: 0.5 },
        { transform: "translate(" + (W - w * 0.78) + "px," + y + "px) rotate(-14deg)", offset: 0.82 },
        { transform: "translate(" + (W + 10) + "px," + y + "px) rotate(-18deg)" }
      ], { duration: Math.max(3600, readMs(peekLine)), easing: "cubic-bezier(.3,1.4,.5,1)", fill: "both" });
      if (SP) { b.style.bottom = "auto"; b.style.top = "44%"; b.style.whiteSpace = "nowrap"; }
      try { b.animate([{ visibility: "hidden" }, { visibility: "hidden", offset: .18 }, { visibility: "visible", offset: .19 }, { visibility: "visible", offset: .81 }, { visibility: "hidden", offset: .82 }, { visibility: "hidden" }], { duration: a.effect.getTiming().duration, easing: a.effect.getTiming().easing, fill: "both" }); } catch (eV) {} /* 43t16：のぞきの吹き出しは、おじさんが止まってのぞいている間（動きの18%〜82%）だけ。おじさんと同じ時間・同じ速さの変化で決めるので、コマ落ちしても引っこむおじさんに残らない */
      a.id = "fx-peek"; a.onfinish = function () { f.remove(); done(); }; log("peek");
    },
    /* くるくる回りながら花をまく（画面の上のほう、文字の少ない所） */
    spin: function (done) {
      var spinLine = pick(["花をどうぞー！", "くるくる〜！", "お祝いさー！", "ハイビスカス、まくよー！"]);
      var W = innerWidth, H = innerHeight, w = SP ? 130 : 190, f = flyer(IMG.scatter, w), b = say(f, spinLine, "r");
      var x = SP ? W * 0.5 - w / 2 : W * 0.58, y = SP ? H * 0.16 : H * 0.08;
      var a = f.animate([
        { transform: "translate(" + x + "px," + (-w * 2) + "px) rotate(0deg) scale(.5)" },
        { transform: "translate(" + x + "px," + y + "px) rotate(360deg) scale(1)", offset: 0.3 },
        { transform: "translate(" + x + "px," + y + "px) rotate(720deg) scale(1.08)", offset: 0.6 },
        { transform: "translate(" + x + "px," + y + "px) rotate(720deg) scale(1)", offset: 0.8 },
        { transform: "translate(" + x + "px," + (-w * 2) + "px) rotate(1080deg) scale(.5)" }
      ], { duration: Math.max(4200, readMs(spinLine)), easing: "ease-in-out", fill: "both" });
      a.id = "fx-spin";
      setTimeout(function () { var r = f.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.3, SP ? 26 : 40, { up: true, far: 260 }); }, 1300);
      setTimeout(function () { var r = f.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.3, SP ? 18 : 30, { far: 300 }); }, 2400);
      a.onfinish = function () { f.remove(); done(); }; log("spin");
    }
  };
  window.__fx37.moves = MOVES;
  var order = ["peek", "across", "spin"], mi = 0;
  function bigMove(name) {
    if (flying || reduce) return false; flying = true;
    MOVES[name || order[mi++ % order.length]](function () { flying = false; });
    return true;
  }
  window.__fx37.bigMove = bigMove;
  if (!reduce) {
    setTimeout(function () { if (!busyNow() && heroVisible()) bigMove("peek"); }, 2600);
    setInterval(function () { if (!busyNow() && heroVisible()) bigMove(); }, SP ? 6500 : 6000);
  }

  /* ---------- 空いている所を探す（文字・ボタン・吹き出し・おじさん・カウントダウンにかからない） ---------- */
  var AVOID = ".site-header, .brand, .catchphrase, .event-name, .meta-date, .meta-venue, .oji-ticker, .cards-strip, .countdown, .count-head, #ojisan, #bubble, .tap-tip, .tap-finger, .hero-toc, .sound-toggle, #st-cap, #sound-hint, .sea-zone .oj-window, .fx-emo, .fx-bud, .back-top, .sound-dock, header";
  /* 第41版（係長(d)：360幅で×が2〜5秒）：よける物の四角は1回だけ測って使い回す（以前は1点ごとに全部を測り直し、数千回になっていた） */
  var avoidCache = null, avoidCacheNo = null;
  var AVOID_NO = AVOID.replace(".fx-emo, .fx-bud, ", "").replace("#bubble, ", ""); /* 置き済みの絵は吹き出しの下に入ってよい（吹き出しが上＝z-index 5）。出たり消えたりさせない */
  function avoidRects(no) {
    if (no ? avoidCacheNo : avoidCache) return no ? avoidCacheNo : avoidCache;
    var out = [];
    [].slice.call(document.querySelectorAll(no ? AVOID_NO : AVOID)).forEach(function (e) {
      var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      var cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") return;
      /* 文字の行（見出し・日付・会場）は、文字そのものの四角だけをよける（行の右の空きは使える） */
      if (/^(H1|H2|P)$/.test(e.tagName)) { var rg = document.createRange(); rg.selectNodeContents(e); [].slice.call(rg.getClientRects()).forEach(function (q) { if (q.width > 1) out.push(q); }); }
      else out.push(r);
    });
    return out;
  }
  /* 第42版：置いてある絵・つぼみが今も空きにいるか（文字・ボタン・おじさんにかかっていないか）。自分自身の四角は含めずに測る */
  function stillFree(e) {
    var r = e.getBoundingClientRect(); if (r.width < 4) return false;
    var pad = SP ? 3 : 10, L = r.left - pad, R = r.right + pad, T = r.top - pad, B = r.bottom + pad;
    return !avoidRects(true).some(function (q) { return L < q.right && R > q.left && T < q.bottom && B > q.top; });
  }
  function freeBox(x, y, s) {
    var pad = SP ? 3 : 10, L = x - s / 2 - pad, R = x + s / 2 + pad, T = y - s / 2 - pad, B = y + s / 2 + pad;
    var ok = !avoidRects().some(function (q) { return L < q.right && R > q.left && T < q.bottom && B > q.top; });
    if (!ok) return false;
    var e = document.elementFromPoint(x, y); return !!e && !(e.closest && e.closest("a, button, .bubble"));
  }
  function findSpots(host, n, s, taken, minY) {
    var r = host.getBoundingClientRect(), out = [], tries = 0;
    var top = Math.max(r.top, 0, minY || 0), bot = Math.min(r.bottom, innerHeight);
    while (out.length < n && tries < 900) {
      tries++;
      var x = rnd(r.left + s, r.right - s), y = rnd(top + s, bot - s);
      if (x < s || x > innerWidth - s) continue;
      if (!freeBox(x, y, SP ? s : s + 12)) continue;
      var far = true; out.concat(taken || []).forEach(function (q) { if (Math.hypot(q[0] - x, q[1] - y) < s * 2.2) far = false; });
      if (far) out.push([x, y]);
    }
    return out.map(function (q) { return [q[0] - r.left, q[1] - r.top]; });
  }

  /* ---------- B12：絵文字が第1画面に浮かぶ ／ B2：つぼみからおじさんが飛び出す ---------- */
  var hero = document.getElementById("hero"), placed = [];
  var buds = [], found = 0;
  var noAutoUntil = 0; /* 第43版f20：タップで咲かせた直後は、8秒ごとの自動の咲きを止める（タップと自動が重なって同時に2つ咲いていた） */
  var autoCloser = null; /* いま出ている自動のポップを引っこめる関数 */
  var anyCloser = null; /* 第43版f22：いま出ている飛び出し（自動・タップとも）を引っこめる関数 */
  function popBud(b, auto) {
    if (b._open) return;
    if (!auto && autoCloser) { try { autoCloser(); } catch (e) {} } /* タップした瞬間に自動のポップが出ていたら、先にそちらを閉じて同時に2つ咲かせない */
    if (anyCloser) { try { anyCloser(); } catch (eA) {} } /* 第43版f22：タップで咲いた飛び出しが残っているときも、先に閉じる（飛び出しは同時に1つだけ） */ b._open = true; b.classList.add("is-open"); found++;
    var r = b.getBoundingClientRect();
    var pop = el("span", "fx-budpop", b), im = el("img", "", pop); im.src = IMG.jump; im.alt = "";
    var budLine = pick(["ばあ！ 見つかった！", "えっ！ ここにいたの？", "みっけ！", "わあ！ びっくりした？", "はいさい！ つぼみの中から"]);
    var t = say(pop, budLine, "r");
    /* 43t11：飛び出したおじさんと吹き出しが画面の端で切れないよう、最初に動きを止めた形で幅を測り、いちばん大きくなるとき（1.15倍）でも入るだけ内側へずらす */
    try { (function () { pop.style.animation = "none"; var pr = pop.getBoundingClientRect(), l = pr.left - pr.width / 2, rr = pr.right - pr.width / 2, tp = pr.top, ox = pr.left; [].forEach.call(pop.querySelectorAll(".fx-say"), function (e) { var q = e.getBoundingClientRect(); if (q.width < 2) return; l = Math.min(l, q.left - pr.width / 2); rr = Math.max(rr, q.right - pr.width / 2); tp = Math.min(tp, q.top); }); pop.style.animation = ""; var cx = ox, sc = 1.15; l = cx + (l - cx) * sc; rr = cx + (rr - cx) * sc; var dx = 0, dy = 0; if (l < 4) dx = 4 - l; else if (rr > innerWidth - 4) dx = innerWidth - 4 - rr; if (tp < 4) dy = 4 - tp; if (dx || dy) pop.style.translate = Math.round(dx) + "px " + Math.round(dy) + "px";
      /* 動きの途中で大きくなって端にかかったら、かかった分だけさらに内側へ（戻さない＝行ったり来たりしない） */
      var keep = setInterval(function () { if (!pop.isConnected) { clearInterval(keep); return; } var L = 1e9, Rr = -1e9, T = 1e9; [pop].concat([].slice.call(pop.querySelectorAll(".fx-say"))).forEach(function (e) { var q = e.getBoundingClientRect(); if (q.width < 2) return; L = Math.min(L, q.left); Rr = Math.max(Rr, q.right); T = Math.min(T, q.top); }); if (L > 1e8) return; var ch = false; if (L < 3) { dx += 3 - L; ch = true; } else if (Rr > innerWidth - 3 && dx <= 0) { dx -= Rr - (innerWidth - 3); ch = true; } if (T < 3) { dy += 3 - T; ch = true; } if (ch) pop.style.translate = Math.round(dx) + "px " + Math.round(dy) + "px"; }, 30); })(); } catch (eK) {}
    /* 第43版f22：飛び出しの予定（引っこむ時刻）を、走るおじさんの側から読めるようにする。おじさんは止めず、速さを変えるか、飛び出しを待たせる・早めに引っこめる */
    var P = b._pop = { t0: performance.now(), closeAt: performance.now() + readMs(budLine), closed: false, waiting: false };
    var endT = 0;
    function schedClose(ms) { clearTimeout(endT); endT = setTimeout(function () { clearInterval(gi2); closePop(); }, Math.max(0, ms)); }
    P.closeBy = function (tAt) { if (P.closed || tAt >= P.closeAt) return; P.closeAt = tAt; schedClose(tAt - performance.now()); };
    P.wait = function () {
      if (P.waiting || P.closed) return; P.waiting = true; pop.style.visibility = "hidden"; pop.style.opacity = "0"; clearTimeout(endT);
      var wi = setInterval(function () { if (P.closed) { clearInterval(wi); return; } if (!document.querySelector(".lane-runner")) { clearInterval(wi); P.show(); } }, 60);
      P._wi = wi;
    };
    P.show = function () {
      if (!P.waiting || P.closed) return; P.waiting = false; clearInterval(P._wi); pop.style.visibility = ""; pop.style.opacity = "";
      t0pop = Date.now(); P.t0 = performance.now(); P.closeAt = P.t0 + readMs(budLine); schedClose(readMs(budLine));
    };
    var myCloser = function () { closePop(); }; anyCloser = myCloser;
    try { if (window.__fx40 && window.__fx40.guard) window.__fx40.guard(); } catch (eG) {} /* 第43版f22：飛び出しを出したその場で、走るおじさんとの順番を決める（おじさんの速さ・飛び出しを待たせる） */
    if (!auto) noAutoUntil = Math.max(noAutoUntil, Date.now() + readMs(budLine) + 5000); /* ポップが出ている間＋その後5秒 */
    burst(r.left + r.width / 2, r.top + r.height / 2, reduce ? 0 : 22, { up: true, far: 180 });
    log("bud");
    /* 第43版f14：飛び出したおじさんが第1画面の吹き出しに重なる間は、その吹き出しを一時的に引っこめる（走るおじさんのときと同じ） */
    var mb = document.getElementById("bubble"), hid = false, clear0 = 0, t0pop = Date.now();
    var gi = setInterval(function () {
      if (!pop.isConnected || !mb) { clearInterval(gi); return; }
      if (P.waiting) return;
      var q = im.getBoundingClientRect(), r2 = mb.getBoundingClientRect();
      /* 第43版f17：通り道（.run-lane、overflow:hidden）の中の飛び出しは、通り道の外には見えない。見えている範囲（通り道で切り取った矩形）だけで重なりを見る。
         以前は絵の箱ぜんぶで見ていたので、f14の大きさに戻すと、見えていない部分で吹き出しを引っこめていた */
      var ln = pop.closest && pop.closest(".run-lane");
      if (ln && getComputedStyle(ln).overflow !== "visible") {
        var lr = ln.getBoundingClientRect();
        q = { left: Math.max(q.left, lr.left), right: Math.min(q.right, lr.right), top: Math.max(q.top, lr.top), bottom: Math.min(q.bottom, lr.bottom) };
        q.width = Math.max(0, q.right - q.left);
      }
      /* 第43版f19：絵と吹き出しが縦にも横にも0.5px以上かかったら、その吹き出しを引っこめる（以前は6px以上・出はじめの0.3秒は数えなかったので、かすめた分が「重なり」として残った）。おじさんの絵は消さない */
      var ovx = Math.min(q.right, r2.right) - Math.max(q.left, r2.left), ovy = Math.min(q.bottom, r2.bottom) - Math.max(q.top, r2.top);
      /* 第43版f20：引っこめるのは、重なっている間だけ。重ならなくなって0.25秒たったら、吹き出しを戻す（以前は飛び出しの間じゅう、吹き出しを隠したままにして、台詞が3秒ほど見えなかった） */
      var ovl = q.width > 2 && ovx > 0.5 && ovy > 0.5;
      /* 第43版f21：メインの吹き出しは隠さない。重なったら、つぼみ側（飛び出し）を引っこめる（自動の咲きはすぐ、タップの咲きは出てから0.7秒たったら） */
      if (ovl) { if (auto || Date.now() - t0pop > 700) { closePop(); return; } }
      else if (hid) { if (!clear0) clear0 = Date.now(); else if (Date.now() - clear0 > 250) { hid = false; clear0 = 0; mb.classList.remove("bud-hide43"); } }
    }, 16);
    var closed = false, ovMs = 0, lastT = Date.now();
    function onSay43() { setTimeout(function () { if (!closed && auto && hid) closePop(); }, 60); } /* 台詞が替わった直後に、新しい吹き出しに重なっていたら、すぐ引っこめる */
    document.addEventListener("oji:say", onSay43);
    function closePop() { if (closed) return; closed = true; P.closed = true; clearTimeout(endT); clearInterval(P._wi); if (b._pop === P) b._pop = null; if (anyCloser === myCloser) anyCloser = null; if (autoCloser === closePop) autoCloser = null; document.removeEventListener("oji:say", onSay43); b.classList.remove("is-open"); pop.remove(); b._open = false; clearInterval(gi); if (hid && mb) mb.classList.remove("bud-hide43"); }
    /* 第43版f20：自動で咲いたつぼみの飛び出しが、台詞が変わったあとの吹き出しに1.2秒以上重なり続けるときは、その飛び出しを早めに引っこめる（吹き出しが数秒隠れたままにならないように） */
    if (auto) autoCloser = closePop;
    var gi2 = setInterval(function () { if (closed) { clearInterval(gi2); return; } var nw = Date.now(); if (auto && hid) ovMs += nw - lastT; else ovMs = 0; lastT = nw; if (ovMs > 1200) { clearInterval(gi2); closePop(); } }, 100);
    if (!P.waiting && !closed) schedClose(P.closeAt - performance.now());
  }
  window.__fx37.popBud = function (i) { if (buds[i]) popBud(buds[i]); return !!buds[i]; };
  function place() {
    if (!hero || html.classList.contains("flat-mode")) return;
    if (document.body.classList.contains("pop-open")) return;  /* ポップアップの下では置き直さない */
    avoidCache = null; avoidCacheNo = null;
    try { placeIn(); } finally { avoidCache = null; avoidCacheNo = null; }
  }
  function placeIn() {
    /* 第42版：place() のたびに全部消して置き直すと、絵（シーサー等）が消えては別の場所に出る＝ちらつく。
       今も空きにいるものは動かさず残し、かぶってしまったものだけ消して、足りない分だけ足す（個数は第41版と同じ上限） */
    if (scrollY > 40) return;
    var es = SP ? 40 : 70, bs = SP ? 44 : 48, nB = SP ? 2 : 4, nE = SP ? 4 : 6;
    var keepB = [], keepE = [], taken = [];
    avoidCacheNo = null; avoidCacheNo = avoidRects(true);
    [].slice.call(hero.querySelectorAll(".fx-emo, .fx-bud")).forEach(function (e) {
      var isB = e.classList.contains("fx-bud"), ok = e._open || e.classList.contains("is-open") || stillFree(e);
      if (ok && (isB ? keepB : keepE).length < (isB ? nB : nE)) {
        (isB ? keepB : keepE).push(e); var r = e.getBoundingClientRect(); taken.push([r.left + r.width / 2, r.top + r.height / 2]);
      } else e.remove();
    });
    buds = keepB; placed = [];
    var hr = hero.getBoundingClientRect();
    avoidCache = null; avoidCache = avoidRects();
    var bspots = keepB.length < nB ? findSpots(hero, nB - keepB.length, bs, taken, SP ? 0 : 210) : [];
    /* 狭い画面で見つからないときは、上から順に細かく探して置く。
       第43版f16：ランダムな探し方で1つしか見つからなかったときも、足りない分（毎回2個）を、すでにあるつぼみから離れた空きに置く */
    if (bspots.length + keepB.length < nB) {
      var top = Math.max(hr.top, 0) + bs / 2, bot = Math.min(hr.bottom, innerHeight) - bs / 2;
      var have = taken.concat(bspots.map(function (q) { return [q[0] + hr.left, q[1] + hr.top]; }));
      for (var gap = bs * 2.2; gap >= bs * 1.05 && bspots.length + keepB.length < nB; gap *= 0.8) {
        for (var yy = top; yy < bot && bspots.length + keepB.length < nB; yy += 6) for (var xx = innerWidth - bs / 2 - 2; xx > bs / 2; xx -= 6) {
          if (!freeBox(xx, yy, bs - 4)) continue;
          var farB = true; have.forEach(function (q) { if (Math.hypot(q[0] - xx, q[1] - yy) < gap) farB = false; });
          if (farB) { bspots.push([xx - hr.left, yy - hr.top]); have.push([xx, yy]); break; }
        }
      }
      /* スマホでは、つぼみは通り道の中へ移される（fx40）ので、空きが見つからなくても数は減らさない */
      while (SP && bspots.length + keepB.length < nB) bspots.push([hr.width / 2 + (bspots.length + keepB.length) * bs, hr.height - bs]);
    }
    bspots.forEach(function (p) {
      var b = el("button", "fx-bud", hero); b.type = "button"; b.setAttribute("aria-label", "つぼみ（押すと、おじさんが飛び出す）");
      b.style.left = (p[0] - bs / 2) + "px"; b.style.top = (p[1] - bs / 2) + "px";
      b.innerHTML = '<svg class="fb-bud" viewBox="0 0 100 100" aria-hidden="true"><use href="#hp-bud"/></svg><svg class="fb-open" viewBox="0 0 100 100" aria-hidden="true"><use href="#hib3d"/></svg>';
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") popBud(b); });
      b.addEventListener("click", function (e) { e.stopPropagation(); popBud(b); });
      buds.push(b); taken.push([p[0] + hr.left, p[1] + hr.top]);
    });
    avoidCache = null; avoidCache = avoidRects();
    var spots = keepE.length < nE ? findSpots(hero, nE - keepE.length, es, taken) : [];
    var keys = EMO_KEYS.slice().sort(function () { return Math.random() - 0.5; });
    spots.forEach(function (p, k) {
      var m = el("img", "fx-emo", hero); m.src = EMO[keys[k % keys.length]][0]; m.alt = ""; m.setAttribute("aria-hidden", "true");
      m.style.left = (p[0] - es / 2) + "px"; m.style.top = (p[1] - es / 2) + "px"; m.style.width = es + "px"; m.style.height = es + "px";
      m.style.animationDelay = (-rnd(0, 3)).toFixed(2) + "s"; m.setAttribute("data-emo", keys[k % keys.length]);
      placed.push([p[0], p[1]]);
    });
  }
  window.__fx37.place = place;
  /* スマホ版（ホバーがない）：ときどき、つぼみが勝手に開いておじさんが飛び出す */
  /* 第43版f15：勝手に開くつぼみは、8秒に1回（第41版と同じ回数）。走るおじさんが通りがかっている間も、走る側がすでに通り過ぎたつぼみ、または遠くにいる間なら開く
     （以前は「走っている間は開かない」で、スマホで通り道が出るようになってから回数が減っていた） */
  var lastAutoBud = 0;
  if (html.classList.contains("sp") && !reduce) setInterval(function () {
    if (busyNow() || !heroVisible() || !buds.length || document.querySelector(".face-peek") || document.querySelector(".fx-budpop") || Date.now() < noAutoUntil || Date.now() - lastAutoBud < 8000) return;
    var run = document.querySelector(".lane-runner img"), cand = buds;
    /* 第43版f20：自動で咲かせるつぼみは、飛び出した絵が第1画面の吹き出しに重なる位置のものを選ばない（重なると吹き出しが数秒隠れていた） */
    var mbA = document.getElementById("bubble");
    if (mbA && mbA.offsetParent !== null) {
      var mq = mbA.getBoundingClientRect();
      var okc = cand.filter(function (b) { var q = b.getBoundingClientRect(), cx = q.left + q.width / 2; return !(cx + 50 > mq.left - 6 && cx - 50 < mq.right + 6 && q.bottom + 80 > mq.top - 6 && q.top - 50 < mq.bottom + 6); });
      cand = okc;
    }
    /* 第43版f21：走るおじさんが画面にいて、そのつぼみの範囲に1.5秒以内に入る・入っているなら、自動では咲かせない（通り過ぎてから咲かせる） */
    if (run && window.__fx40 && window.__fx40.near) cand = cand.filter(function (b) { return !window.__fx40.near(b, 4400); }); /* 第43版f22：飛び出しが出ている間（最長約4秒）に走るおじさんが着くつぼみは選ばない */
        if (run) { var rr = run.getBoundingClientRect(), rsay = run.parentNode && run.parentNode.querySelector(".lane-say"), sq = rsay ? rsay.getBoundingClientRect() : null; cand = cand.filter(function (b) { var q = b.getBoundingClientRect(); return (rr.left > q.right + 12 && (!sq || sq.width < 3 || sq.left > q.right + 60)) || rr.right < q.left - 300; }); } /* 43t8：後ろに付いている吹き出しも通り過ぎてから咲かせる（吹き出しが出てすぐ消えるのを防ぐ） */
    else if (flying) return;
    if (!cand.length) return;
    lastAutoBud = Date.now(); popBud(pick(cand), true);
  }, 1000);
  var pt = 0;
  function schedulePlace() { clearTimeout(pt); pt = setTimeout(place, 900); }
  function schedulePlaceSoon() { clearTimeout(pt); pt = setTimeout(place, 60); }
  if (document.readyState === "complete") setTimeout(place, 1600); else window.addEventListener("load", function () { setTimeout(place, 1600); });
  window.addEventListener("resize", schedulePlace);
  /* 第39版：吹き出しの大きさが変わったら、そのたびにつぼみがよける */
  document.addEventListener("oji:say", schedulePlaceSoon);
  if (window.ResizeObserver) {
    var budRo = new ResizeObserver(function () { schedulePlaceSoon(); });
    function hookBudBubble() {
      var bb = document.getElementById("bubble");
      if (bb && bb._budRo !== budRo) { try { budRo.observe(bb); bb._budRo = budRo; } catch (e2) {} }
    }
    hookBudBubble();
    setInterval(hookBudBubble, 2000);
  }

  /* ---------- B8・B9：ポップアップが開くとき ---------- */
  var GREET = {
    info: ["いつ・どこ？ ここで分かるよ！", "来てくれてありがとう！ ごあんないするね"],
    sea: ["今月のお届け、届いたよー！", "えっ！ 開けてくれたの？ うれしい！"],
    fukugi: ["並木道、いっしょに歩こう！", "次のお届け、楽しみにしててね！"],
    garden: ["花、咲いてるかな？ 見て見て！", "知ってた？ 毎月1輪ずつ咲くんだよ"],
    goal: ["ゴールは沖縄！ 待ってるね！", "やったー！ 首里まで来たね！"]
  };
  var seen = {};
  try { seen = JSON.parse(sessionStorage.getItem("hp-seen37") || "{}"); } catch (e) {}
  function celebrateAll() {
    var W = innerWidth, H = innerHeight;
    var ban = el("div", "fx-banner", layer);
    ban.innerHTML = '<img src="assets/img/emoji/emo_party.webp" alt=""><span><b>ぜんぶ見てくれた！</b>にふぇーでーびる！</span>';
    var f = flyer(IMG.scatter, SP ? 150 : 220); f.classList.add("fx-big");
    f.animate([{ transform: "translate(" + (W / 2 - 110) + "px," + H + "px) scale(.4)" }, { transform: "translate(" + (W / 2 - 110) + "px," + (H * 0.35) + "px) rotate(720deg) scale(1)", offset: 0.4 }, { transform: "translate(" + (W / 2 - 110) + "px," + (H * 0.35) + "px) rotate(720deg) scale(1)", offset: 0.8 }, { transform: "translate(" + (W / 2 - 110) + "px," + (-H) + "px) scale(.4)" }], { duration: 4200, easing: "ease-in-out" }).onfinish = function () { f.remove(); };
    for (var k = 0; k < 4; k++) setTimeout(function () { burst(rnd(W * 0.2, W * 0.8), rnd(H * 0.2, H * 0.5), SP ? 30 : 46, { far: 380 }); }, 400 + k * 450);
    setTimeout(function () { ban.classList.add("is-out"); setTimeout(function () { ban.remove(); }, 600); }, 3600);
    log("all");
  }
  window.addEventListener("oji:popopen", function (e) {
    var d = e.detail || {}, id = d.id, W = innerWidth, H = innerHeight;
    var first = !seen[id]; seen[id] = 1; try { sessionStorage.setItem("hp-seen37", JSON.stringify(seen)); } catch (x) {}
    log("open:" + id);
    if (id === "quiz") return; /* 第41版：クイズは自分のおじさんがしゃべるので、あいさつの顔は出さない */
    /* 第1画面の大きな動き（のぞく・横切る・回る）は、ポップアップが開いたら片づける */
    [].slice.call(layer.querySelectorAll(".fx-flyer:not(.fx-greet):not(.fx-big)")).forEach(function (f) { f.getAnimations().forEach(function (a) { try { a.finish(); } catch (x) {} }); f.remove(); });
    [].slice.call(layer.querySelectorAll(".fx-greet")).forEach(function (f) { f.remove(); });
    flying = false;
    if (reduce) return;
    var r = d.rect && d.rect.width > 2 ? d.rect : { left: W / 2 - 40, top: H / 2 - 40, width: 80, height: 80 };
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (d.first) {
      /* 花が開く：カードの所から花びらが四方へ舞い、金の粉が散る */
      burst(cx, cy, SP ? 36 : 56, { far: Math.max(W, H) * 0.55, spread: 300 });
      var ring = el("i", "fx-bloom", layer); ring.style.left = cx + "px"; ring.style.top = cy + "px";
      ring.animate([{ transform: "translate(-50%,-50%) scale(.2) rotate(0deg)", opacity: 0.95 }, { transform: "translate(-50%,-50%) scale(" + (Math.max(W, H) / 60).toFixed(1) + ") rotate(90deg)", opacity: 0 }], { duration: 1100, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = function () { ring.remove(); };
    } else burst(W / 2, H * 0.3, SP ? 16 : 24, { far: 220 });
    /* おじさんが画面の端から飛んできて、あいさつ（B8）。開けるたびにお祝い（B9） */
    /* 第39版：絵だけ回し、台詞の文字は正立のまま。着地は画面の上の端で、本文に重ねない */
    /* 第40版（係長の第39版検算②・意見19）：あいさつは、飛んでくる全身ではなく、画面の端から顔だけチラッと（約2秒・下の文字は読める・押せる） */
    if (window.__fx40 && window.__fx40.peekFace) {
      var pl = pick(GREET[id] || ["ようこそ！"]);
      setTimeout(function () { window.__fx40.peekFace({ text: pl, dur: 2000, y: Math.round(H * (SP ? 0.62 : 0.55)) }); }, d.first ? 500 : 150);
      var allP = ["info", "sea", "garden"].every(function (k) { return seen[k]; });
      if (allP && first) setTimeout(celebrateAll, 1400);
      return;
    }
    var w = SP ? 92 : 140, fromLeft = Math.random() < 0.5, from = fromLeft ? -w - 20 : W + 20;
    var x = fromLeft ? (SP ? 8 : 24) : (W - w - (SP ? 8 : 24));
    var y = SP ? 140 : 160;
    var f = flyer(pick([IMG.jump, IMG.wave]), w); f.classList.add("fx-greet");
    var im = f.querySelector("img");
    var line = pick(GREET[id] || ["ようこそ！"]);
    var greetText = (first ? "" : "また来たね！ ") + line;
    var b = say(f, greetText, fromLeft ? "r" : "l");
    var delay = d.first ? 260 : 60;
    var greetDur = Math.max(3400, readMs(greetText));
    var a = f.animate([
      { transform: "translate(" + from + "px," + (y - 40) + "px)" },
      { transform: "translate(" + x + "px," + y + "px)", offset: 0.25 },
      { transform: "translate(" + x + "px," + y + "px)", offset: 0.86 },
      { transform: "translate(" + from + "px," + (y - 80) + "px)" }
    ], { duration: greetDur, easing: "ease-in-out", delay: delay });
    a.id = "fx-greet";
    if (im && im.animate) {
      im.animate([
        { transform: "rotate(" + (fromLeft ? -30 : 30) + "deg) scale(.6)" },
        { transform: "rotate(" + (fromLeft ? 360 : -360) + "deg) scale(1.05)", offset: 0.25 },
        { transform: "rotate(" + (fromLeft ? 360 : -360) + "deg) scale(1)", offset: 0.3 },
        { transform: "rotate(" + (fromLeft ? 360 : -360) + "deg) scale(1)", offset: 0.86 },
        { transform: "rotate(" + (fromLeft ? 300 : -300) + "deg) scale(.6)" }
      ], { duration: greetDur, easing: "ease-in-out", delay: delay });
    }
    setTimeout(function () { var q = f.getBoundingClientRect(); burst(q.left + q.width / 2, q.top + 20, SP ? 14 : 22, { up: true, far: 160 }); }, delay + 1100);
    a.onfinish = function () { f.remove(); };
    var all = ["info", "sea", "garden"].every(function (k) { return seen[k]; });
    if (all && first) setTimeout(celebrateAll, 1400);
  });
  /* ポップアップを閉じたら、演出の残りを片づける */
  window.addEventListener("keydown", function () {}, true);

  /* ---------- B11：ポップアップの中に、写真・動画・おじさんの場面を足す ---------- */
  function album(chId, items) {
    var ch = document.getElementById(chId); if (!ch) return;
    var bodyEl = ch.querySelector(".ch-body") || ch.querySelector(".pi-body") || (chId === "deliveries" ? ch : null); if (!bodyEl || bodyEl.querySelector(".fx-album")) return;
    var box = el("div", "fx-album", bodyEl); box.setAttribute("aria-label", "おじさんのアルバム");
    var h = el("p", "fx-album-h", box); h.innerHTML = '<img src="assets/img/emoji/emo_hibiscus.webp" alt="" width="34" height="34">おじさんのアルバム';
    var ul = el("ul", "fx-album-list", box);
    items.forEach(function (it) {
      var li = el("li", "fx-al fx-al-" + it.t, ul), fig = el("figure", "", li);
      if (it.t === "photo") { var im = el("img", "", fig); im.src = it.src; im.alt = it.alt || ""; im.loading = "lazy"; im.decoding = "async"; }
      else if (it.t === "video") { var v = el("video", "", fig); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.preload = "none"; v.setAttribute("data-src", it.src); v.setAttribute("aria-hidden", "true"); }
      else if (it.t === "oji") { var o = el("img", "fx-al-oji", fig); o.src = it.src; o.alt = it.alt || ""; o.decoding = "async"; }
      else if (it.t === "emo") { var e2 = el("img", "fx-al-emo", fig); e2.src = EMO[it.k][0]; e2.alt = EMO[it.k][1]; }
      var cap = el("figcaption", "", fig); cap.textContent = it.cap;
    });
  }
  /* 第40版 13)：アルバムは月替わり（日本時間の月。カウントダウン・台詞と同じ）。同じ月の中は同じ中身 */
  var ALB = window.__ALBUM40 || {}, ALB_IDS = { garden: "garden" };  /* 第41版 9:53 やすさん：アルバムは「毎月咲く花」のページ（アルバムの窓）だけに集約 */  /* 第41版 9:36 やすさん：お届け一覧のページにはアルバムを出さない */
  function albMonth() { return new Date((window.__ALB_NOW || Date.now()) + 9 * 3600000).getUTCMonth() + 1; }
  function albRender(m) {
    var d = ALB[String(m)]; if (!d) return;
    Object.keys(ALB_IDS).forEach(function (k) {
      var ch = document.getElementById(ALB_IDS[k]); if (!ch || !d[k]) return;
      var old = ch.querySelector(".fx-album"); if (old) old.remove();
      album(ALB_IDS[k], d[k].items.map(function (it) { var o = {}; for (var q in it) o[q] = it[q]; if (it.img) o.src = IMG[it.img]; return o; }));
      var box = ch.querySelector(".fx-album"); if (!box) return;
      box.setAttribute("data-month", String(m));
      var h = box.querySelector(".fx-album-h"); if (h) h.insertAdjacentHTML("beforeend", '<span class="fx-album-m">' + m + "月</span>");
      var w = document.createElement("p"); w.className = "fx-album-word"; w.textContent = "「" + d[k].word + "」"; h.insertAdjacentElement("afterend", w);
    });
  }
  albRender(albMonth());
  /* 第41版（係長の第40版検算・注意）：開いたまま月をまたいでも、アルバムを今の月にかえる */
  var albCur = albMonth();
  function albCheck() { var m = albMonth(); if (m !== albCur) { albCur = m; albRender(m); } }
  setInterval(albCheck, 5000);
  window.addEventListener("oji:popopen", albCheck);
  window.__album40 = { month: albMonth, render: albRender, data: ALB };
  /* アルバムの動画は、ポップアップが開いている間だけ読みこんで流す（軽くするため） */
  function vids() {
    var open = body.classList.contains("pop-open");
    [].slice.call(document.querySelectorAll(".fx-album video")).forEach(function (v) {
      var on = open && v.closest(".pop-on, #pop-info:not([hidden]), #pop-list:not([hidden])");
      if (on) { if (!v.src) v.src = v.getAttribute("data-src"); if (!reduce) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
      else if (!v.paused) v.pause();
    });
  }
  window.addEventListener("oji:popopen", function () { vids(); setTimeout(vids, 80); setTimeout(vids, 400); });
  setInterval(vids, 1500);
})();
