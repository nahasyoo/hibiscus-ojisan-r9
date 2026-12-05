/* 第32版：お届け一覧とポップアップ。
   ・第1画面の下に「▶ 第1回を見る」（押すとポップアップ）。第1画面のすぐ下に「お届け一覧」のカード。
   ・ポップアップ（<dialog>）の中で、全編の動画・圏域の抜粋・説明を見る。閉じる：「閉じる」ボタン／Escキー／外側を押す。
   ・開いている間は後ろのページを動かさない（スマホも）。閉じたら、押したボタンへフォーカスを戻す。
   ・中身は episodes-data.js だけを見る。第1回ページ（episodes/001/index.html）は、これまでどおり直接開ける。 */
(function () {
  "use strict";
  var data = window.HP_EPISODES || {};
  var eps = (data.episodes || []).filter(function (e) { return e && e.published !== false; })
    .sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
  var latest = eps[eps.length - 1];
  var dlg = document.getElementById("ep-modal");
  var canModal = !!(dlg && typeof dlg.showModal === "function");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- 第1画面の下の「▶ 第1回を見る」 ---------- */
  var toc = document.getElementById("hero-toc");
  if (toc && latest) {
    var a = el("a", "toc-ep");
    a.href = latest.href;
    a.setAttribute("data-ep", latest.id);
    a.innerHTML = '<span class="toc-play" aria-hidden="true">▶</span>';
    /* 第33版：スマホ（〜899px）では「：41市町村の風景」を隠して、横に「お届け一覧」を並べる（読み上げは全文） */
    var tt = el("span", "toc-text");
    tt.appendChild(el("span", "toc-main", (latest.label || "") + "を見る"));
    tt.appendChild(el("span", "toc-sub", "：" + (latest.title || "")));
    a.appendChild(tt);
    a.setAttribute("aria-label", (latest.label || "") + "を見る：" + (latest.title || ""));
    toc.appendChild(a);
    var more = el("a", "toc-more");
    more.innerHTML = '<span class="toc-list" aria-hidden="true"></span><span class="toc-more-t">お届け一覧</span>';
    more.href = "#deliveries";
    toc.appendChild(more);
  }

  /* 第1画面の数字（開催まで）と「▶ 第1回を見る」が重なる低い画面では、第1画面のおじさんの絵だけを少しずつ小さくする（形・衣装は変えない） */
  function fitToc() {
    /* ①数字と「▶ 第1回を見る」が重ならない ②吹き出しとおじさん（弾む高さ 7px＋傾きを含む）が重ならない、まで、おじさんの絵だけを少しずつ小さくする */
    var oj = document.getElementById("ojisan"), t = toc && toc.querySelector(".toc-ep"), bub = document.getElementById("bubble");
    if (!oj) return;
    oj.style.maxHeight = "";
    var cells = document.querySelectorAll(".count-cell"), n = 0, mob = window.innerWidth < 900;
    function rest(r) { /* アニメの途中でも、止まった形の矩形で測る */
      var cs = getComputedStyle(oj), m = cs.transform; if (!m || m === "none") return r;
      var mm = new DOMMatrix(m); return { top: r.top - mm.m42, bottom: r.bottom - mm.m42, left: r.left - mm.m41, right: r.right - mm.m41, height: r.height };
    }
    function over() {
      var o = 0;
      if (mob && t) {
        var b = 0; for (var i = 0; i < cells.length; i++) b = Math.max(b, cells[i].getBoundingClientRect().bottom);
        o = Math.max(o, b + (window.innerHeight <= 600 ? 6 : 10) - t.getBoundingClientRect().top);
      }
      if (!mob && bub && !bub.hidden && bub.getBoundingClientRect().width > 2) {
        var br = bub.getBoundingClientRect(), orr = rest(oj.getBoundingClientRect());
        var horiz = br.left < orr.right && br.right > orr.left;
        if (horiz) o = Math.max(o, br.bottom + 6 - (orr.top - 12));
      }
      return o;
    }
    while (over() > 0 && n < 30) {
      var h = rest(oj.getBoundingClientRect()).height;
      if (h < 80) break;
      oj.style.maxHeight = Math.round(h - 8) + "px"; n += 1;
    }
    if (toc) toc.setAttribute("data-fit", String(n));
  }
  window.__hpFitHero = fitToc;
  /* PC：吹き出しを、おじさんの頭の左横に置く（おじさんに重ならない）。台詞が変わって大きさが変わっても、おじさんの大きさは変えない */
  function placeBubble() {
    var oj = document.getElementById("ojisan"), bub = document.getElementById("bubble"), st = document.getElementById("stage");
    if (!oj || !bub || !st) return;
    if (window.innerWidth < 900) { bub.classList.remove("bubble-side"); bub.style.left = bub.style.top = bub.style.maxWidth = bub.style.width = ""; return; }
    var sr = st.getBoundingClientRect(), r = oj.getBoundingClientRect();
    var m = getComputedStyle(oj).transform, dy = 0, dx = 0;
    if (m && m !== "none") { var mm = new DOMMatrix(m); dx = mm.m41; dy = mm.m42; }
    var ojL = r.left - dx - sr.left, ojT = r.top - dy - sr.top;
    var room = ojL - 22 - 16;
    var w = Math.max(180, Math.min(300, room + Math.max(0, sr.left - 8) ));
    bub.classList.add("bubble-side");
    bub.style.width = "auto"; bub.style.maxWidth = w + "px";
    /* 左の文字（日付・会場など）にもかからない幅にする */
    var minL = -1e9;
    [].forEach.call(document.querySelectorAll(".catchphrase, .event-name-vis, .meta-date .md-big, .meta-date .md-small, .meta-venue .mv-big, .meta-venue .mv-small, .theme-label"), function (e) { var q = e.getBoundingClientRect(); if (q.width > 1) minL = Math.max(minL, q.right - sr.left + 14); });
    /* おじさんは±1.6度ゆれるので、すき間は 34px とる。折り返さない語（.bk）がはみ出さない幅を必ず確保する */
    var GAP = 34;
    bub.classList.remove("bubble-sm");
    function need() { return Math.max(bub.offsetWidth, bub.scrollWidth); }
    var bw = need();
    if (ojL - GAP - bw < minL) {
      bub.style.maxWidth = Math.max(140, ojL - GAP - minL) + "px"; bw = need();
      if (ojL - GAP - bw < minL) { bub.classList.add("bubble-sm"); bw = need(); }
    }
    bub.style.width = bw + "px"; bub.style.maxWidth = "none";
    bub.style.left = (ojL - GAP - bw) + "px";
    bub.style.top = Math.max(-sr.top + 70, ojT + 4) + "px";
  }
  window.__hpPlaceBubble = placeBubble;
  placeBubble();
  window.addEventListener("resize", placeBubble);
  window.addEventListener("load", placeBubble);
  (function () {
    var bt = document.getElementById("bubble-text");
    if (bt && window.MutationObserver) new MutationObserver(function () { placeBubble(); }).observe(bt, { childList: true, characterData: true, subtree: true });
  })();
  fitToc();
  window.addEventListener("load", function () { fitToc(); placeBubble(); });
  window.addEventListener("resize", function () { window.clearTimeout(fitToc.t); fitToc.t = window.setTimeout(fitToc, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitToc(); placeBubble(); });

  /* ---------- お届け一覧のカード ---------- */
  /* 第33版（主任⑨）：タイルの文字は文節で折り返す。「|」の位置だけで折り返し、ほかは折り返さない（PC・スマホとも） */
  var PH = {
    "全編（約2分41秒）と、5つの圏域の抜粋。": "全編|（約2分41秒）と、|5つの|圏域の|抜粋。",
    "第2回以降は、順次お届けします": "第2回以降は、|順次|お届けします",
    "毎月1回、順次お届けします": "毎月1回、|順次|お届けします",
    "カードを押すと、動画がこの画面に開きます。": "カードを|押すと、|動画が|この画面に|開きます。",
    "毎月1輪、咲いていく。": "毎月1輪、|咲いていく。",
    "ゴールは、沖縄。": "ゴールは、|沖縄。",
    "開催日と会場": "開催日と|会場",
    "41市町村の風景": "41市町村の|風景"
  };
  function phr(cls, text) {
    var e = el("span", cls + " phr"), parts = String(PH[text] || text).split("|");
    parts.forEach(function (t) { e.appendChild(el("span", "ph", t)); });
    return e;
  }
  var CNT = window.__hpCounts ? window.__hpCounts() : null;
  var grid = document.getElementById("dl-grid");
  if (grid) {
    eps.slice().reverse().forEach(function (ep) {
      var li = el("li", "dl-card is-live");
      var b = el("a", "dl-open");
      b.href = ep.href; b.setAttribute("data-ep", ep.id);
      var th = el("span", "dl-thumb");
      if (ep.poster) { var im = el("img"); im.src = ep.poster; im.alt = ""; im.width = 320; im.height = 180; im.loading = "lazy"; th.appendChild(im); }
      th.appendChild(el("span", "dl-play", "▶"));
      th.lastChild.setAttribute("aria-hidden", "true");
      b.appendChild(th);
      var tx = el("span", "dl-text");
      tx.appendChild(el("span", "dl-label", ep.label || ""));
      tx.appendChild(phr("dl-name", ep.title || ""));
      if (ep.lead) tx.appendChild(phr("dl-lead", ep.lead));
      tx.appendChild(el("span", "dl-cta", "ひらく"));
      b.appendChild(tx);
      li.appendChild(b);
      grid.appendChild(li);
    });
    if (data.upcomingNote) {
      var later = el("li", "dl-card dl-later");
      later.appendChild(el("span", "dl-label", "第2回以降"));
      later.appendChild(phr("dl-name", data.upcomingNote));
      /* 第33版（主任⑩）：予告の絵（おじさんのシルエットと鍵）。帯や太い線は使わない */
      var art = el("span", "dl-art");
      art.setAttribute("aria-hidden", "true");
      art.innerHTML = '<span class="dl-sil"></span><svg class="dl-lock" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/><circle cx="12" cy="15.2" r="1.7" fill="#2b0840"/></svg><span class="dl-q">？</span>';
      later.appendChild(art);
      grid.appendChild(later);
    }
    [["#garden", "花のカウント", "毎月1輪、咲いていく。"], ["#ch-goal", "開催日と会場", "ゴールは、沖縄。"]].forEach(function (s) {
      if (!document.querySelector(s[0])) return;
      var li = el("li", "dl-card is-jump");
      var j = el("a", "dl-jump"); j.href = s[0];
      j.appendChild(phr("dl-label", s[1]));
      j.appendChild(phr("dl-name", s[2]));
      /* 第33版（主任⑩）：今の輪数／あと○日 */
      if (CNT) {
        var st = el("span", "dl-stat");
        if (s[0] === "#garden") { st.appendChild(el("span", "ds-pre", "いま")); st.appendChild(el("span", "ds-num", String(CNT.bloomed))); st.appendChild(el("span", "ds-unit", "／" + CNT.total + "輪")); }
        else if (CNT.phase === "before") { st.appendChild(el("span", "ds-pre", "あと")); st.appendChild(el("span", "ds-num", String(CNT.days))); st.appendChild(el("span", "ds-unit", "日")); }
        else st.appendChild(el("span", "ds-unit", CNT.phase === "during" ? "開催中" : "開催しました"));
        j.appendChild(st);
      }
      /* 第33版（主任⑧）：下へ飛ぶだけのタイルは「↓ 下で見る」と書く（ポップアップの「ひらく」とは別の合図） */
      j.appendChild(el("span", "dl-down", "↓ 下で見る"));
      li.appendChild(j); grid.appendChild(li);
    });
    /* スマホ：カードの並びの最後の1枠に、指さしのおじさん（左のカードを指す）。PC では出さない */
    var sl = el("li", "dl-card is-oji");
    sl.setAttribute("aria-hidden", "true");
    sl.innerHTML = '<span class="oj-stand oj-dl2" id="oj-dl2"><img src="assets/img/oji_illust_point.webp" width="247" height="520" alt="" decoding="async"></span>';
    grid.appendChild(sl);
  }

  /* ---------- 主任④：トップの短い映像の地名を、映像の下に HTML の文字で出す ---------- */
  (function () {
    if (!latest || !latest.previewPlaces) return;
    var v = document.querySelector("#episode-feature video.js-preview");
    if (!v) return;
    var media = v.closest(".feature-preview");
    var cap = el("p", "pv-place");
    cap.setAttribute("aria-live", "off");
    var nm = el("span", "pv-name"), pl = el("span", "pv-spot"), ds = el("span", "pv-desc", latest.previewNote || "");
    cap.appendChild(nm); cap.appendChild(pl); cap.appendChild(ds);
    media.parentNode.insertBefore(cap, media.nextSibling);
    var last = -1;
    function sync() {
      var t = v.currentTime || 0, k, P = latest.previewPlaces;
      for (k = 0; k < P.length; k++) if (t >= P[k].from && t < P[k].to) break;
      if (k >= P.length) k = 0;
      if (k === last) return;
      last = k; nm.textContent = P[k].name; pl.textContent = P[k].place;
      cap.setAttribute("data-k", String(k));
      /* 文字の幅が変わるので、「はじめに戻る」と音ボタンの位置をすぐ測り直す */
      if (window.__placeFloats) window.__placeFloats();
    }
    sync();
    ["timeupdate", "seeked", "loadeddata", "play"].forEach(function (t) { v.addEventListener(t, sync); });
    window.setInterval(function () { if (!v.paused) sync(); }, 200);
  })();

  if (!canModal) return;

  /* ---------- ポップアップ ---------- */
  var body = document.getElementById("ep-modal-body");
  var ttl = document.getElementById("ep-modal-title");
  var lbl = document.getElementById("ep-modal-label");
  var closeBtn = document.getElementById("ep-modal-close");
  var opener = null, savedY = 0, held = false, vid = null;
  function epById(id) { for (var i = 0; i < eps.length; i++) if (String(eps[i].id) === String(id)) return eps[i]; return latest; }
  /* 第35版：動画はいつも消音。テーマ曲は止めない（hold は何もしない） */
  function hold() { }
  function release() { if (held) { held = false; if (window.__hpResumeBgm) window.__hpResumeBgm(); } }
  function build(ep) {
    lbl.textContent = ep.label || "";
    ttl.textContent = ep.title || "";
    body.textContent = "";
    /* 第34版（主任⑥：320で「抜／粋。」と割れた）：説明文も文節で折り返す */
    if (ep.lead) body.appendChild(phr("em-lead", ep.lead));
    var wrap = el("div", "em-player");
    vid = el("video", "em-video");
    vid.controls = true; vid.setAttribute("playsinline", ""); vid.preload = "metadata"; vid.muted = true; vid.setAttribute("muted", "");
    if (ep.poster) vid.poster = ep.poster;
    vid.src = ep.video || ep.preview || "";
    vid.addEventListener("playing", function () { if (!vid.muted && vid.volume > 0) hold(); });
    vid.addEventListener("volumechange", function () { if (vid.muted || vid.volume === 0) release(); else if (!vid.paused) hold(); });
    vid.addEventListener("pause", release);
    vid.addEventListener("ended", release);
    wrap.appendChild(vid);
    body.appendChild(wrap);
    body.appendChild(el("p", "em-mute", "再生すると動画の音が流れます（テーマ曲はいったん止まり、動画を止めると戻ります）。音ボタンで音を止めている時は、音なしで流れます。"));
    var now = el("p", "em-now", "いま：全編（" + (ep.videoDuration || "") + "）");
    now.setAttribute("aria-live", "polite");
    body.appendChild(now);
    if (ep.districts && ep.districts.length) {
      body.appendChild(el("h3", "em-sub", "圏域の抜粋（音はありません）"));
      var chips = el("div", "em-chips");
      var munis = el("p", "em-munis");
      function pick(btn, src, name, d) {
        [].forEach.call(chips.querySelectorAll("button"), function (x) { x.setAttribute("aria-current", x === btn ? "true" : "false"); });
        vid.pause(); vid.src = src; vid.load();
        now.textContent = "いま：" + name;
        munis.textContent = d ? d.name + "の市町村：" + d.munis.join("、") : "";
        if (d) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
      }
      var all = el("button", "em-chip", "全編"); all.type = "button"; all.setAttribute("aria-current", "true");
      all.addEventListener("click", function () { pick(all, ep.video, "全編（" + (ep.videoDuration || "") + "）", null); });
      chips.appendChild(all);
      ep.districts.forEach(function (d) {
        var c = el("button", "em-chip", d.name); c.type = "button"; c.setAttribute("aria-current", "false");
        c.addEventListener("click", function () { pick(c, d.src, d.name + "（" + (d.duration || "") + "）", d); });
        chips.appendChild(c);
      });
      body.appendChild(chips);
      body.appendChild(munis);
    }
    var go = el("a", "em-page", (ep.label || "この回") + "のページで見る");
    go.href = ep.href;
    body.appendChild(go);
  }
  function lockScroll() {
    savedY = window.pageYOffset || 0;
    document.documentElement.classList.add("modal-open");
    document.body.style.top = (-savedY) + "px";
  }
  function unlockScroll() {
    document.documentElement.classList.remove("modal-open");
    document.body.style.top = "";
    var h = document.documentElement, sb = h.style.scrollBehavior;
    h.style.scrollBehavior = "auto";
    window.scrollTo(0, savedY);
    h.style.scrollBehavior = sb;
  }
  function open(ep, from) {
    opener = from || document.activeElement;
    build(ep);
    lockScroll();
    dlg.showModal();
    try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); }
  }
  dlg.addEventListener("close", function () {
    if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); }
    release();
    body.textContent = "";
    unlockScroll();
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) { opener.focus(); } }
  });
  closeBtn.addEventListener("click", function () { dlg.close(); });
  /* 第33版（係長の第32版検算：Tab を25回押すと外に出た）。開いている間は、Tab／Shift+Tab のフォーカスをダイアログの中でめぐらせる */
  function focusables() {
    return [].filter.call(dlg.querySelectorAll('a[href], button:not([disabled]), video[controls], input, select, textarea, [tabindex]:not([tabindex="-1"])'), function (e) {
      return e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
    });
  }
  dlg.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" || !dlg.open) return;
    var f = focusables(); if (!f.length) { e.preventDefault(); return; }
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    var inside = dlg.contains(a);
    if (e.shiftKey && (a === first || !inside)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !inside)) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener("focusin", function (e) {
    if (dlg.open && !dlg.contains(e.target)) { try { closeBtn.focus({ preventScroll: true }); } catch (x) { closeBtn.focus(); } }
  });
  /* 外側（暗い部分）を押したら閉じる */
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  window.__hpOpenEpisode = function (id) { open(epById(id || (latest && latest.id)), null); };

  function hook(a, id) {
    a.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      open(epById(id), a);
    });
  }
  [].forEach.call(document.querySelectorAll("a.toc-ep, a.dl-open"), function (a) { hook(a, a.getAttribute("data-ep")); });
  var fl = document.querySelector("#episode-feature a.feature-link");
  if (fl && latest) hook(fl, latest.id);
  [].forEach.call(document.querySelectorAll("#wait-list a.wait-link"), function (a) {
    var m = /episodes\/(\d+)\//.exec(a.getAttribute("href") || ""); if (m) hook(a, m[1]);
  });
})();
