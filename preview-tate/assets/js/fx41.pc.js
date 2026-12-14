/* 第41版：日時・会場のかたまり（7・9・14）、LINEで送る（4）、アルバムの入口（16）、毎月咲く花のおじさん（15）、切れた飾り、ほか */
(function () {
  "use strict";
  var C = window.HP_COPY || {};
  var PUBLIC_URL = "https://nahasyoo.github.io/hibiscus-ojisan-r9/?openExternalBrowser=1"; /* 第43版f13（やすさん了承）：LINEで送るURLに最初から openExternalBrowser=1 を付け、LINEの中で開いても外のブラウザで開く */
  function mob() { return true; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* ---------- 7) 日時・会場：「日時：」「会場：」の見出し、3行同じ大きさ、日・曜日・時刻が縦一直線 ---------- */
  function parts() {
    var d = String(C.eventDays || "11月17日（水）14:00〜18日（木）〜11:00");
    var m = d.match(/^(\d+月)(\d+日)(（.）)(\d{1,2}:\d{2})〜(\d+月)?(\d+日)(（.）)〜?(\d{1,2}:\d{2})/);
    if (!m) m = [0, "11月", "17日", "（水）", "14:00", "", "18日", "（木）", "11:00"];
    return { y: C.eventYear || "令和9年（2027年）", m1: m[1], d1: m[2], w1: m[3], t1: m[4], m2: m[5] || "", d2: m[6], w2: m[7], t2: m[8] };
  }
  function dateHTML() {
    var p = parts();
    return '<span class="dv41 dv-date"><span class="dv-h">日時：</span><span class="dv-g">' +
      '<span class="dv-y">' + esc(p.y) + '</span>' +
      '<span class="dv-m">' + esc(p.m1) + '</span><span class="dv-d">' + esc(p.d1) + '</span><span class="dv-w">' + esc(p.w1) + '</span><span class="dv-t">' + esc(p.t1) + '</span><span class="dv-s">から</span>' +
      '<span class="dv-m">' + esc(p.m2) + '</span><span class="dv-d">' + esc(p.d2) + '</span><span class="dv-w">' + esc(p.w2) + '</span><span class="dv-t">' + esc(p.t2) + '</span><span class="dv-s">まで</span>' +
      '</span></span>';
  }
  function venueHTML(btn) {
    var vn = C.venue || "沖縄ハーバービューホテル", url = C.venueUrl || "";
    var name = url ? '<a class="dv-vn mv-big mv-link" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="' + esc(vn) + '（公式サイト・新しいタブで開きます）">' + esc(vn) + '</a>' : '<span class="dv-vn">' + esc(vn) + '</span>';
    var b = url && btn !== false ? '<a class="mv-btn dv-btn" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="ホテルを見る：' + esc(vn) + 'の公式サイト（新しいタブで開きます）"><span class="mv-btn-in">ホテルを見る<span aria-hidden="true"> ↗</span></span></a>' : "";
    return '<span class="dv41 dv-venue"><span class="dv-h">会場：</span><span class="dv-v">' + name + b + '</span></span>';
  }
  function put(el, html, key) { if (!el) return; if (el.getAttribute("data-dv41") === key && el.querySelector(".dv41")) return; el.innerHTML = html; el.setAttribute("data-dv41", key); }
  function renderDates() {
    /* 入口（参加・不参加の上）：最優先 */
    var gd = document.getElementById("gate-date");
    if (gd) { put(gd, dateHTML(), "d"); var gv = document.querySelector(".gate-q .gq-venue"); if (gv) put(gv, venueHTML(false), "v"); }
    /* ホーム */
    put(document.getElementById("event-date"), dateHTML(), "d");
    put(document.getElementById("event-venue"), venueHTML(true), "v");
    /* 日時と会場のポップアップ・ゴールの標識（fun.js が作り直しても、こちらで同じ形にそろえる） */
    [].slice.call(document.querySelectorAll(".goal-sign")).forEach(function (s) {
      var yy = s.querySelector(".gs-year"); if (yy) yy.hidden = true;
      var dd = s.querySelector(".gs-date"); put(dd, dateHTML(), "d");
      var vv = s.querySelector(".gs-venue"); put(vv, venueHTML(true), "v");
    });
  }
  renderDates();
  document.addEventListener("DOMContentLoaded", renderDates);
  [0, 200, 800, 2000].forEach(function (ms) { setTimeout(renderDates, ms); });
  setInterval(renderDates, 1500);
  window.__fx41 = { renderDates: renderDates };

  /* ---------- 4) LINEで送る（スマホ版だけ。送り先はLINEの「送信先を選択」画面で選ぶ） ---------- */
  function lineBtn() {
    var toc = document.getElementById("hero-toc"); if (!toc || toc.querySelector(".toc-line")) return;
    var shareUrl = PUBLIC_URL + (PUBLIC_URL.indexOf("?") >= 0 ? "&" : "?") + "entry=gate";
    var txt = "沖縄で会いましょう！ 研修会まであと何日？ ハイビスカスおじさんのカウントダウン " + shareUrl;
    var a = document.createElement("a"); a.className = "toc-line"; a.href = "https://line.me/R/share?text=" + encodeURIComponent(txt);
    a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", "LINEで送る（送り先を選ぶ画面が開きます）");
    a.innerHTML = '<span class="tl-ico" aria-hidden="true">LINE</span><span class="tl-t">で送る</span>';
    /* 10:23 やすさん：LINEの左に「皆様をハイビスカスのような笑顔に→」（このHPのために描いた飾り文字＋小さなハイビスカス） */
    if (window.__SMILE41 && !toc.querySelector(".toc-smile")) { var sm = document.createElement("span"); sm.className = "toc-smile"; sm.setAttribute("role", "img"); sm.setAttribute("aria-label", "皆様をハイビスカスのような笑顔に"); sm.innerHTML = window.__SMILE41; toc.appendChild(sm); }
    toc.appendChild(a);
  }
  [0, 300, 1200, 3000].forEach(function (ms) { setTimeout(lineBtn, ms); });

  /* ---------- 16) どのポップアップでも、最初の表示の下に「おじさんのアルバム（○月）▶」 ---------- */
  var go = document.createElement("button"); go.type = "button"; go.className = "alb-go"; go.hidden = true;
  document.body.appendChild(go);
  function curAlbum() {
    var id = window.__ojiPop && window.__ojiPop.current && window.__ojiPop.current();
    var host = id === "info" ? document.getElementById("pop-info") : id === "list" ? document.getElementById("pop-list") : document.querySelector(".chapter.pop-on");
    return { id: id, host: host, box: host && host.querySelector(".fx-album") };
  }
  function scroller(el) { while (el && el !== document.body) { var o = getComputedStyle(el).overflowY; if ((o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight + 2) return el; el = el.parentElement; } return null; }
  function albGo() {
    go.hidden = true; return; /* 第41版 9:53：アルバムの入口は花のページの「アルバムの窓」だけ。ほかのページの案内は出さない */
    var open = document.body.classList.contains("pop-open"), a = open ? curAlbum() : null;
    if (!a || !a.box) { go.hidden = true; return; }
    var m = a.box.getAttribute("data-month") || "";
    var lab = "おじさんのアルバム（" + m + "月）";
    if (go.getAttribute("data-l") !== lab) { go.innerHTML = '<img src="assets/img/emoji/emo_hibiscus.webp" alt="" width="22" height="22">' + lab + ' <span aria-hidden="true">▶</span>'; go.setAttribute("data-l", lab); go.setAttribute("aria-label", lab + "へ"); }
    var r = a.box.getBoundingClientRect(), seen = r.top < innerHeight - 90;
    go.hidden = seen;
    var nav = document.getElementById("pop-nav"), nr = nav && !nav.hidden ? nav.getBoundingClientRect() : null;
    go.style.bottom = (nr && nr.height ? Math.round(innerHeight - nr.top + 8) : 16) + "px";
  }
  go.addEventListener("click", function () {
    var a = curAlbum(); if (!a || !a.box) return;
    var sc = scroller(a.box);
    if (sc) { var top = a.box.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 12; sc.scrollTo({ top: top, behavior: "smooth" }); }
    else a.box.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  setInterval(albGo, 2000);
  document.addEventListener("scroll", albGo, true);
  window.addEventListener("oji:popopen", function () { [60, 400, 1200].forEach(function (ms) { setTimeout(albGo, ms); }); });

  /* ---------- 15) 毎月咲く花：「第3章」の題が最上段。おじさんは題の下で、花に添える ---------- */
  function gardenOji() {
    var g = document.getElementById("garden"), st = g && g.querySelector(".oj-garden"), bodyEl = g && g.querySelector(".ch-body"), ttl = document.getElementById("ch3-title");
    if (!st || !bodyEl || !ttl || g.querySelector(".g-row41")) return;
    var row = document.createElement("div"); row.className = "g-row41";
    ttl.parentNode.insertBefore(row, ttl.nextSibling);
    var days = document.getElementById("garden-days"); if (days) row.appendChild(days);
    st.classList.add("g-oji41"); row.appendChild(st); /* 第42版：花ページのおじさんは第41版どおり出す（吹き出しだけ外し、絵日記のリンクは題の下） */
  }
  gardenOji(); setTimeout(gardenOji, 500);

  /* ---------- 「次のお届け」：フクギの章の一覧（#wait-list）を、お届け一覧の上の欄へ ---------- */
  function nextList() {
    var dn = document.getElementById("dn-list"), wl = document.getElementById("wait-list");
    if (dn && wl && wl.parentNode !== dn) dn.appendChild(wl);
  }
  nextList(); setTimeout(nextList, 600);

  /* ---------- 画面の端で切れた飾り（左下のつぼみ等）は出さない ---------- */
  function cutDeco() {
    [].slice.call(document.querySelectorAll(".fx-bud, .fx-emo, .deco-item, .deco i, .deco img")).forEach(function (e) {
      if (e.closest(".run-lane")) return;
      var r = e.getBoundingClientRect(); if (!r.width) return;
      var cut = r.left < 0 || r.right > innerWidth || r.bottom > innerHeight + 1 && r.top < innerHeight;
      e.classList.toggle("cut41", cut);
    });
  }
  setInterval(cutDeco, 1000);

  /* ---------- 吹き出しの書き出し：「？」「！」だけが次の行へ落ちないように（禁則） ---------- */
  function kinsoku() {
    [].slice.call(document.querySelectorAll(".bl-lead")).forEach(function (l) {
      if (l.getAttribute("data-k41") || l.getAttribute("data-ts43")) return; l.setAttribute("data-k41", "1");  /* 第43版d：文節で区切った見出し（data-ts43）は作り直さない */
      var t = l.textContent, m = t.match(/^(.*?)([^？！?!。、]{1,2}[？！?!。、]+)$/);
      if (m && m[1]) { l.textContent = ""; l.appendChild(document.createTextNode(m[1])); var s = document.createElement("span"); s.className = "kin41"; s.textContent = m[2]; l.appendChild(s); }
    });
  }
  document.addEventListener("oji:say", function () { setTimeout(kinsoku, 0); });
  setInterval(kinsoku, 2000);

  /* 係長の第40版検算（注意）：走るおじさん・顔チラッの吹き出しが画面の端で切れない */
  function clampSay() {
    /* 第41版：毎回いったん元の位置で測ってから、画面の中へ寄せる（動きの途中で寄せたまま残らない） */
    [].slice.call(document.querySelectorAll(".peek-say")).forEach(function (b) {
      /* 第43版：のぞきの吹き出し（.pk43）は、置く前に画面に収まる位置を計算して決めてあるので、あとから動かさない（顔と一緒に動く） */
      if (b.closest && b.closest(".pk43")) return;
      b.style.translate = ""; var r = b.getBoundingClientRect(); if (!r.width) return;
      var nx = 0;
      if (r.right > innerWidth - 4) nx = -(r.right - (innerWidth - 4));
      if (r.left + nx < 4) nx = 4 - r.left;
      b.style.setProperty("--cx", Math.round(nx) + "px"); if (nx) b.style.translate = Math.round(nx) + "px 0";
    });
  }
  setInterval(clampSay, 250);

  /* お祝い（ぜんぶ見てくれた）は、項目にかかる帯ではなく、顔だけチラッと（約2秒） */
  setInterval(function () {
    var b = document.querySelector(".fx-banner:not([data-f41])"); if (!b) return;
    b.setAttribute("data-f41", "1");
    if (window.__fx40 && window.__fx40.peekFace) setTimeout(function () { window.__fx40.peekFace({ text: "ぜんぶ見てくれた！ にふぇーでーびる！", dur: 2000 }); }, 2300);
  }, 300);

  /* 係長の第40版検算(b)・意見8①：ごあんないの吹き出しは、日時・会場の枠と「開催まで あと…」より下に置く（しっぽはおじさんの口へ） */
  function infoBub() {
    var pi = document.getElementById("pop-info"); if (!pi || pi.hidden) return;
    var st = document.getElementById("pi-stand"), b = st && st.querySelector(".oj-bub"), sg = pi.querySelector(".goal-sign"), ct = document.getElementById("pi-count");
    if (!b || !sg) return;
    if (b.style.getPropertyValue("--sy")) b.style.removeProperty("--sy");
    if (b.style.getPropertyValue("--sx")) b.style.removeProperty("--sx");
    /* 第43版e（PCだけ）：PCは文字が左・おじさんが右の並び。吹き出しが日時の枠と「開催まで」の文字に重ならないなら、顔の横（CSSの位置）のままにする */
    if (document.documentElement.classList.contains("dev-pc")) {
      var keep = b.style.getPropertyValue("top"); if (keep) b.style.removeProperty("top");
      var r0 = b.getBoundingClientRect(), hit = false;
      [sg, ct].forEach(function (el) { if (!el || !el.offsetParent) return; var rg = document.createRange(); rg.selectNodeContents(el); var q = el === sg ? el.getBoundingClientRect() : rg.getBoundingClientRect();
        if (q.right > r0.left - 8 && q.left < r0.right + 8 && q.bottom > r0.top - 8 && q.top < r0.bottom + 8) hit = true; });
      if (!hit) return;
      if (keep) b.style.setProperty("top", keep, "important");
    }
    var low = Math.max(sg.getBoundingClientRect().bottom, ct && ct.offsetParent ? ct.getBoundingClientRect().bottom : 0) + 12;
    var sr = st.getBoundingClientRect(), br = b.getBoundingClientRect();
    if (br.top < low - 1 || br.top > low + 40) { var cur = br.top - sr.top; b.style.setProperty("top", Math.round(cur + (low - br.top)) + "px", "important"); }
  }
  setInterval(infoBub, 400);
  window.addEventListener("oji:popopen", function () { [50, 300, 900].forEach(function (ms) { setTimeout(infoBub, ms); }); });
})();

/* 第41版：画面に固定されたおじさん（.oj-stand）の上から指で上下になぞっても、うしろのページがスクロールするようにする */
(function () {
  var sc = null, y0 = 0, t0 = 0;
  function host(el) {
    var s = el.closest && el.closest(".oj-stand"); if (!s) return null;
    var p = s.parentElement;
    while (p && p !== document.body) { var o = getComputedStyle(p).overflowY; if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight + 2) return p; p = p.parentElement; }
    return null;
  }
  document.addEventListener("touchstart", function (e) {
    sc = e.touches.length === 1 ? host(e.target) : null;
    if (sc) { y0 = e.touches[0].clientY; t0 = sc.scrollTop; }
  }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (!sc || e.touches.length !== 1) return;
    sc.scrollTop = t0 + (y0 - e.touches[0].clientY);
  }, { passive: true });
  document.addEventListener("touchend", function () { sc = null; }, { passive: true });
  document.addEventListener("touchcancel", function () { sc = null; }, { passive: true });
})();
