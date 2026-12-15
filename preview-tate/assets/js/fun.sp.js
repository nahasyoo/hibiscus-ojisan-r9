/* トップページの「楽しさ」担当：吹き出し、花畑、花びら、毎月のお届け。
   セリフ・日付の基準は ../../hp-config.js、回の一覧は episodes-data.js だけを見る。 */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CFG = window.HP_CONFIG || {};
  var LINES = window.HP_LINES || { general: ["はいさい！"], byDays: [], garden: [], monthly: [], tap: [] };
  var TARGET = Date.parse(CFG.target);
  var START = Date.parse(CFG.start);
  var END = Date.parse(CFG.end);
  /* before＝開催前、during＝開催中（11月17日14:00〜18日11:00）、after＝開催後 */
  function phase() { var n = Date.now(); return n < TARGET ? "before" : (n < END ? "during" : "after"); }
  var DAY = 86400000;

  function daysLeft() { return Math.max(0, Math.floor((TARGET - Date.now()) / DAY)); }
  function totalDays() { return Math.round((TARGET - START) / DAY); }
  function bloomed() {
    var n = Math.floor((Date.now() - START) / DAY) + 1;
    return Math.max(0, Math.min(totalDays(), n));
  }
  /* 花畑の「毎月1輪（12輪）」に合わせた輪数。吹き出しの {n} はこちらを使う */
  function bloomedMonths() {
    var list = monthList();
    var now = Date.now(), n = 0, i;
    for (i = 0; i < list.length; i++) if (now >= list[i].start) n += 1;
    return n;
  }
  function fill(t) { return String(t).replace(/\{d\}/g, daysLeft()).replace(/\{n\}/g, bloomedMonths()); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- 吹き出し：何も操作しなくても、次々に流れる ---------- */
  function dayLine() {
    if (phase() === "during") return LINES.duringEvent || "きょうは、研修会の日さー";
    if (phase() === "after") return LINES.afterEvent || "ありがとうございました";
    var d = daysLeft(), list = LINES.byDays || [], i;
    for (i = 0; i < list.length; i++) { if (d <= list[i].max) return list[i].text; }
    return "あと{d}日";
  }
  function dayNo() { return Math.floor((Date.now() + 9 * 3600000) / DAY); }
  /* 日替わりで順番を入れ替える（同じ日は同じ並び） */
  function dailyOrder(list) {
    var a = list.slice(), seed = dayNo() * 2654435761 % 4294967296, i, j, t;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* 「、」「。」「！」「？」と空白のところだけで折り返す（言葉の途中で折れない） */
  function chunked(node, text) {
    if (window.TS43) { window.TS43.chunk(node, text); return; }
    node.textContent = "";
    /* 第33版：長いまとまりは、台詞の中の「|」（文節の切れ目）でも折り返せる。「|」は表示しない（空白も入れず <wbr> にする） */
    text.replace(/([、。！？])/g, "$1\u0001").split(/\u0001| /).forEach(function (c) {
      if (!c) return;
      c.split("|").forEach(function (part, k) {
        if (!part) return;
        if (k > 0) node.appendChild(document.createElement("wbr"));
        var sp = document.createElement("span");
        sp.className = "bk";
        sp.textContent = part;
        node.appendChild(sp);
      });
      node.appendChild(document.createTextNode(" "));
    });
  }
  function readMs(s) { return Math.max(2500, 2200 + String(s == null ? "" : s).length * 130); }
  function makeTalker(bubbleId, textId, pool, interval, shuffle) {
    var b = document.getElementById(bubbleId), t = document.getElementById(textId);
    if (!b || !t) return null;
    var idx = 0, timer = null, order = null, orderDay = -1;
    function say(text) {
      b.classList.remove("is-pop");
      void b.offsetWidth;
      chunked(t, fill(text));
      b.classList.add("is-pop");
    }
    function list() {
      if (!shuffle) return pool();
      if (orderDay !== dayNo() + phase() || !order) {
        /* 第34版（主任⑨）：第1画面の吹き出しから「あと○日」を外す（日数は大きな数字に任せる）。7種すべてで日数を言わない */
        var nd = function (x) { return String(x).replace(/あと\{d\}日[。！、]?\s*/g, "").trim(); };
        order = dailyOrder(pool().filter(function (x) { return x !== dayLine(); }).map(nd));
        order.splice(1, 0, nd(dayLine()));
        order = order.filter(function (x) { return !!x; });
        orderDay = dayNo() + phase();
      }
      return order;
    }
    function next() {
      var l = list();
      if (!l.length) return;
      var line = l[idx % l.length];
      say(line);
      idx += 1;
      if (timer) { clearTimeout(timer); timer = null; }
      timer = setTimeout(next, readMs(line));
    }
    function start() { if (!timer) next(); }
    function stop() { if (timer) { clearTimeout(timer); timer = null; } }
    function skip() { if (timer) { clearTimeout(timer); timer = null; } next(); }
    return { say: say, start: start, stop: stop, skip: skip };
  }

  var heroTalk = makeTalker("bubble", "bubble-text", function () {
    /* 開催前だけ general。開催中・開催後は専用の台詞だけ（未来形・カウントダウンの台詞を出さない） */
    var ph = phase();
    if (ph === "during") return (LINES.duringLines || [LINES.duringEvent || "きょうは、研修会の日さー"]).slice();
    if (ph === "after") return (LINES.afterLines || [LINES.afterEvent || "ありがとうございました"]).slice();
    return (LINES.general || []).slice();
  }, 4800, true);
  /* 第35版：第1画面の吹き出しは talk.js（oji-lines.js の1,057通り）が受け持つ */
  if (window.OJI_LINES) heroTalk = { start: function () {}, stop: function () {}, skip: function () {}, say: function () {} };
  var monthTalk = makeTalker("bubble-monthly", "bubble-monthly-text", function () { return LINES.monthly || []; }, 4200);

  /* 画面に見えているあいだだけ流す */
  function watch(target, talker) {
    if (!target || !talker) return;
    if (!("IntersectionObserver" in window)) { talker.start(); target.classList.add("is-up"); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { talker.start(); e.target.classList.add("is-up"); } else talker.stop();
      });
    }, { threshold: 0.3 }).observe(target);
  }
  watch(document.getElementById("stage"), heroTalk);
  watch(document.getElementById("peek"), monthTalk);
  /* 第2章の案内役：残り日数で台詞が変わる（hp-config.js の byDays） */
  var gt = document.getElementById("guide-text");
  var gdays = document.getElementById("goal-days"), gkey = "";
  /* 第4章の一文と案内役の台詞：読み込み時だけでなく、日付や開催前後が変わったら（0:00をまたいでも）更新する */
  function refreshGoal() {
    var key = phase() + daysLeft();
    if (key === gkey) return; gkey = key;
    if (gt && !window.OJI_LINES) { gt.textContent = ""; chunked(gt, fill(dayLine())); }
    /* 第4章の「この先は…」は開催前だけ。開催中・開催後は専用の一文（hp-config.js の closingDuring / closingAfter） */
    var cln = document.getElementById("closing-line");
    if (cln) {
      var ph = phase(), base = cln.getAttribute("data-before");
      cln.textContent = "「" + (ph === "during" ? (LINES.closingDuring || base) : (ph === "after" ? (LINES.closingAfter || base) : base)) + "」";
    }
    if (gdays) gdays.textContent = phase() === "before" ? "開催まで、あと" + daysLeft() + "日" : (phase() === "during" ? "研修会、開催中" : "研修会は終わりました。ありがとうございました");
  }
  refreshGoal(); setInterval(refreshGoal, 20000);

  /* 吹き出しかおじさんをタップすると、次の一言へ */
  var stageEl = document.getElementById("stage");
  if (stageEl && heroTalk) {
    stageEl.addEventListener("click", function () {
      heroTalk.skip();
      var oj = document.getElementById("ojisan");
      if (oj) { oj.classList.remove("is-poke"); void oj.offsetWidth; oj.classList.add("is-poke"); }
    });
  }

  /* 動画じゃない、動く画像（遅延読み込み） */
  var lazyImgs = [].slice.call(document.querySelectorAll("img[data-src]"));
  function loadImg(i) { if (i.getAttribute("data-src")) { i.src = i.getAttribute("data-src"); i.removeAttribute("data-src"); } }
  if ("IntersectionObserver" in window) {
    var li = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { loadImg(e.target); li.unobserve(e.target); } });
    }, { rootMargin: "500px 0px" });
    lazyImgs.forEach(function (i) { li.observe(i); });
  } else { lazyImgs.forEach(loadImg); }

  /* ---------- 表示の切り替え（HP_SWITCH）。日付・会場の前後に付ける文字はここだけで一括（第33版は何も付けない） ---------- */
  function withPlan(s) {
    var SW = window.HP_SWITCH || {};
    return (SW.datePrefix || "") + (s || "") + (SW.dateSuffix || "");
  }
  (function () {
    var SW = window.HP_SWITCH || {};
    var c = window.HP_COPY || {};
    /* 43t15：日時・会場は index.html に最終の形（dv41）で直接書いてある。ある場合は作り直さない（旧表記が一瞬出るのを防ぐ） */
    function fin41(e) { return !!(e && e.getAttribute("data-dv41") && e.querySelector(".dv41")); }
    var d = document.getElementById("event-date");
    if (d && !fin41(d)) {
      d.textContent = "";
      var ds = document.createElement("span"); ds.className = "md-small";
      ds.textContent = (SW.datePrefix || "") + (c.eventYear || "令和9年（2027年）");
      var db = document.createElement("span"); db.className = "md-big";
      /* 第34版（やすさん15:04）：「11月17日（水）14:00〜」「18日（木）11:00」の2つの中では折り返さない */
      /* 第34版（やすさん15:06）：1行目「11月17日（水）14:00〜」、2行目「18日（木）〜11:00」。改行はこの位置だけ */
      var dtx = String((c.eventDays || "11月17日（水）14:00〜18日（木）〜11:00") + (SW.dateSuffix || "")), dcut = dtx.indexOf("〜");
      (dcut > 0 ? [dtx.slice(0, dcut + 1), dtx.slice(dcut + 1)] : [dtx]).forEach(function (part, k) {
        var nw = document.createElement("span"); nw.className = "nw dl" + (k + 1); nw.textContent = part; db.appendChild(nw);
      });
      d.appendChild(ds); d.appendChild(db);
    }
    var v = document.getElementById("event-venue");
    if (v && !fin41(v)) {
      if (SW.venueVisible === false) v.hidden = true;
      else {
        var vn = String(c.venue || "沖縄ハーバービューホテル"), sp = vn.indexOf(" ");
        v.textContent = "";
        var vs = document.createElement("span"); vs.className = "mv-small";
        /* 第34版（やすさん15:05）：会場は正式名称で、公式サイトへのリンク（別タブ） */
        var vb = document.createElement(c.venueUrl ? "a" : "span"); vb.className = "mv-big" + (c.venueUrl ? " mv-link" : "");
        if (c.venueUrl) { vb.href = c.venueUrl; vb.target = "_blank"; vb.rel = "noopener"; vb.setAttribute("aria-label", vn + "（公式サイト・新しいタブで開きます）"); }
        vs.textContent = (SW.datePrefix || "") + (sp > 0 ? vn.slice(0, sp) : "");
        vb.textContent = sp > 0 ? vn.slice(sp + 1) : vn;
        if (!vs.textContent) vs.textContent = "会場";
        v.appendChild(vs);
        v.appendChild(vb);
        /* 第40版 16)：リンクだと分かりにくいので、会場名の横に「ホテルを見る」の小さなボタン（押せる大きさ44px以上・行き先は同じ） */
        if (c.venueUrl) {
          var vbtn = document.createElement("a"); vbtn.className = "mv-btn"; vbtn.href = c.venueUrl; vbtn.target = "_blank"; vbtn.rel = "noopener";
          vbtn.setAttribute("aria-label", "ホテルを見る：" + vn + "の公式サイト（新しいタブで開きます）");
          vbtn.innerHTML = '<span class="mv-btn-in">ホテルを見る<span aria-hidden="true"> ↗</span></span>';
          v.appendChild(vbtn);
        }
      }
    }
    /* 第4章のゴールの標識（日程・会場は第1画面と同じ値・同じスイッチ） */
    var gd = document.getElementById("goal-date"), gv = document.getElementById("goal-venue");
    var gy = document.getElementById("goal-year");
    if (gy) gy.textContent = (SW.datePrefix || "") + (c.eventYear || "令和9年（2027年）");
    if (gd && !fin41(gd)) {
      /* 日程は「・」の前後で2つに分け、PCでは2行に（首里城の屋根にかからないように）。スマホでは1行 */
      var ed = c.eventDays || "11月17日（水）14:00〜18日（木）〜11:00", cut = ed.indexOf("〜");
      gd.textContent = "";
      if (cut > 0) {
        var ga = document.createElement("span"); ga.className = "gd-a";
        /* 第34版：時刻（14:00）は別の箱にして、PCでは日付の次の行へ（首里城の屋根にかからないように、字は大きいまま） */
        var head = ed.slice(0, cut), tm = head.match(/^(.*?)(\d{1,2}:\d{2})$/);
        if (tm) { ga.appendChild(document.createTextNode(tm[1])); var gt = document.createElement("span"); gt.className = "gd-time"; gt.textContent = tm[2]; ga.appendChild(gt); }
        else ga.textContent = head;
        /* 2行目は中黒を付けず「11月18日（木）」から始める。スマホでは1行のまま「・」でつなぐ */
        var gdot = document.createElement("span"); gdot.className = "gd-dot"; gdot.textContent = "〜"; gdot.setAttribute("aria-hidden", "false");
        var gb = document.createElement("span"); gb.className = "gd-b";
        var rest = ed.slice(cut + 1), mo = ed.match(/^\d+月/);
        if (false && mo && !/^\d+月/.test(rest)) { var gm = document.createElement("span"); gm.className = "gd-mo"; gm.textContent = mo[0]; gb.appendChild(gm); }
        gb.appendChild(document.createTextNode(rest + (SW.dateSuffix || "")));
        gd.appendChild(ga); gd.appendChild(gdot); gd.appendChild(gb);
      } else gd.textContent = ed + (SW.dateSuffix || "");
    }
    if (gv && !fin41(gv)) {
      if (SW.venueVisible === false) gv.hidden = true;
      else {
        gv.textContent = "";
        var gva = document.createElement(c.venueUrl ? "a" : "span"); gva.className = "gv-link"; gva.textContent = withPlan(c.venue || "沖縄ハーバービューホテル");
        if (c.venueUrl) { gva.href = c.venueUrl; gva.target = "_blank"; gva.rel = "noopener"; gva.setAttribute("aria-label", gva.textContent + "（公式サイト・新しいタブで開きます）"); }
        gv.appendChild(gva);
      }
    }
    var m = document.getElementById("hp-description");
    if (m && c.catchphrase) {
      m.setAttribute("content", c.catchphrase + " " + withPlan(c.eventDate || "") + "、" + ((SW.venueVisible === false) ? "" : (withPlan(c.venue || "") + "にて。")));
    }
  })();

  /* ---------- 花のカレンダー：1か月に1輪（12輪）。毎日の花（351輪）は、開くまで出さない ---------- */
  var SVGNS = "http://www.w3.org/2000/svg";
  function useIcon(href) {
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("aria-hidden", "true");
    var u = document.createElementNS(SVGNS, "use"); u.setAttribute("href", href);
    svg.appendChild(u); return svg;
  }
  /* 日本時間の「その月の1日0時」 */
  function monthStartJST(y, m) { return Date.UTC(y, m, 1) - 9 * 3600000; }
  function monthList() {
    var st = new Date(START + 9 * 3600000), en = new Date(TARGET + 9 * 3600000 - 1);
    var y = st.getUTCFullYear(), m = st.getUTCMonth(), out = [];
    while (y < en.getUTCFullYear() || (y === en.getUTCFullYear() && m <= en.getUTCMonth())) {
      out.push({ y: y, m: m, start: monthStartJST(y, m) });
      m += 1; if (m > 11) { m = 0; y += 1; }
    }
    return out;
  }
  /* 第33版：お届け一覧のタイル（花のカウント・開催日と会場）に、今の輪数と「あと○日」を出すため、modal.js から読めるようにする */
  window.__hpCounts = function () { var l = monthList(), now = Date.now(), c = 0, i; for (i = 0; i < l.length; i++) if (now >= l[i].start) c += 1; return { bloomed: c, total: l.length, days: daysLeft(), phase: phase() }; };
  var monthsEl = document.getElementById("months");
  var daysEl = document.getElementById("garden-days");
  function renderMonths() {
    var list = monthList(), now = Date.now(), cur = -1, i;
    for (i = 0; i < list.length; i++) if (now >= list[i].start) cur = i;
    if (monthsEl) {
      monthsEl.textContent = "";
      list.forEach(function (mo, k) {
        var li = el("li", "mo " + (k <= cur ? "is-open" : "is-bud") + (k === cur ? " is-now" : ""));
        li.style.setProperty("--i", String(k));
        /* 弧に並べる位置：PCは12輪を1本の弧、スマホは6輪ずつ2段（CSSがどちらかを使う） */
        var tt = k / 11, t6 = (k % 6) / 5;
        li.style.setProperty("--x", (5 + 78 * tt).toFixed(1) + "%");
        li.style.setProperty("--y", Math.sin(Math.PI * tt).toFixed(3));
        li.style.setProperty("--mx", (6 + 56 * t6).toFixed(1) + "%");
        li.style.setProperty("--my", Math.sin(Math.PI * t6).toFixed(3));
        li.style.setProperty("--mr", k < 6 ? "1" : "0");
        li.appendChild(useIcon(k <= cur ? "#hib3d" : "#bud"));
        li.appendChild(el("span", "mo-label", (mo.m + 1) + "月"));
        monthsEl.appendChild(li);
      });
      monthsEl.setAttribute("aria-label", "12月から11月まで、1か月に1輪。いま" + (cur + 1) + "輪が咲いています");
    }
    if (daysEl) {
      daysEl.textContent = "";
      daysEl.appendChild(el("span", "gd-pre", list.length + "輪のうち"));
      daysEl.appendChild(el("span", "gd-num", String(cur + 1)));
      daysEl.appendChild(el("span", "gd-unit", "輪、咲いたよ"));
    }
  }
  renderMonths();
  setInterval(renderMonths, 60000);

  /* 毎日の花（351輪）：開いたときだけ作る */
  var field = document.getElementById("field");
  var allDays = document.getElementById("all-days");
  function buildField() {
    if (!field || field.getAttribute("data-built") === String(bloomed())) return;
    var total = totalDays(), open = bloomed(), i;
    field.textContent = "";
    var frag = document.createDocumentFragment();
    for (i = 1; i <= total; i++) {
      var cell = el("span", "fl");
      var isOpen = i <= open;
      cell.className = "fl " + (isOpen ? "is-open" : "is-bud") + (i === open ? " is-today" : "");
      cell.style.setProperty("--i", String(i % 17));
      cell.style.setProperty("--rot", ((i * 37) % 24 - 12) + "deg");
      cell.appendChild(useIcon(isOpen ? "#hib3d" : "#bud"));
      if (i === total) { cell.className += " is-last"; cell.appendChild(el("span", "fl-day", "11/17")); }
      frag.appendChild(cell);
    }
    field.appendChild(frag);
    field.setAttribute("data-built", String(open));
    field.classList.add("is-bloom");
  }
  if (allDays) allDays.addEventListener("toggle", function () { if (allDays.open) buildField(); });

  /* ---------- 毎月のお届け ---------- */
  var data = window.HP_EPISODES || {};
  var published = (data.episodes || []).filter(function (e) { return e && e.published !== false; })
    .sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); });
  var feature = document.getElementById("episode-feature");
  var latest = published[0];
  if (feature && latest) {
    feature.hidden = false;
    feature.setAttribute("aria-label", latest.label || "");
    var link = el("a", "feature-link");
    link.href = latest.href;
    if (!latest.preview && latest.poster) {
      var pm = el("div", "feature-preview");
      var pimg = el("img");
      pimg.src = latest.poster; pimg.alt = "";
      pimg.style.cssText = "width:100%;height:100%;object-fit:cover;display:block";
      pm.appendChild(pimg);
      link.appendChild(pm);
    }
    if (latest.preview) {
      var media = el("div", "feature-preview");
      var vid = el("video", "js-preview");
      vid.muted = true; vid.defaultMuted = true;
      vid.setAttribute("muted", ""); vid.setAttribute("playsinline", ""); vid.setAttribute("loop", "");
      vid.setAttribute("preload", "none");
      vid.setAttribute("data-src", latest.preview);
      if (latest.poster) vid.setAttribute("poster", latest.poster);
      media.appendChild(vid);
      link.appendChild(media);
    }
    var body = el("div", "feature-body");
    /* 第31版：「第1回」と「41市町村の風景」は1つの見出し行（ep-cap）にまとめ、ボタンとは別の行にする */
    var cap = el("div", "ep-cap");
    cap.appendChild(el("p", "ep-index", latest.label || ""));
    if (latest.month) cap.appendChild(el("p", "ep-month", latest.month));
    if (latest.title) cap.appendChild(el("h3", "ep-title", latest.title));
    body.appendChild(cap);
    body.appendChild(el("p", "ep-more", (latest.label || "この回") + "を見る"));
    link.appendChild(body);
    feature.appendChild(link);
  }
  /* 公開済みのほかの回（第2回以降が増えたら、ここに並ぶ） */
  var wait = document.getElementById("wait-list");
  if (wait) {
    /* 第42版：届いた回はすべてお届け一覧（#dl-grid）に出す。wait-list には「次は何が届くかな？」だけ（公開済みの第1回を重ねて出さない） */
    /* 第41版 9:55 やすさん「次届けるものは事前には知らせない」：まだの回は中身を出さず、ひとことだけ */
    var tease = el("li", "wait-card is-tease"); tease.appendChild(el("p", "wait-tease", "次は何が届くかな？ お楽しみに")); wait.appendChild(tease);
    if (false && data.upcomingNote) {
      var later = el("li", "wait-card is-later");
      later.appendChild(el("p", "wait-later", data.upcomingNote));
      wait.appendChild(later);
    }
    (false ? data.upcoming || [] : []).forEach(function (u, i) {
      var li = el("li", "wait-card c" + (i % 3));
      li.appendChild(el("span", "wait-num", u.label || ""));
      li.appendChild(el("span", "wait-title", "公開をお待ちください"));
      li.appendChild(el("span", "wait-line", "「" + (u.line || "") + "」"));
      wait.appendChild(li);
    });
    if (data.closing) {
      var cl = el("li", "wait-card is-closing");
      if (data.closing.label) cl.appendChild(el("span", "wait-num", data.closing.label));
      if (data.closing.name) cl.appendChild(el("span", "wait-title", data.closing.name));
      if (data.closing.note) cl.appendChild(el("span", "wait-date", withPlan(data.closing.note)));
      if (data.closing.line) {
        var cline = el("span", "wait-line", "「" + data.closing.line + "」");
        cline.id = "closing-line"; cline.setAttribute("data-before", data.closing.line);
        cl.appendChild(cline);
      }
      var SW0 = window.HP_SWITCH || {};
      var ct = String(SW0.contact || "").replace(/^\s+|\s+$/g, "");
      if (ct) {
        var cw = el("span", "wait-contact");
        cw.appendChild(document.createTextNode((SW0.contactLabel || "お問い合わせ") + "："));
        var href = /^https?:/i.test(ct) || /^mailto:/i.test(ct) || /^tel:/i.test(ct) ? ct
          : (/^[^\s@]+@[^\s@]+$/.test(ct) ? "mailto:" + ct : (/^[0-9+\-() ]{6,}$/.test(ct) ? "tel:" + ct.replace(/[^0-9+]/g, "") : ""));
        if (href) { var ca = el("a", "", ct.replace(/^mailto:|^tel:/i, "")); ca.href = href; cw.appendChild(ca); }
        else cw.appendChild(document.createTextNode(ct));
        cl.appendChild(cw);
      }
      (document.getElementById("closing-list") || wait).appendChild(cl);
      if (typeof refreshGoal === "function") { gkey = ""; refreshGoal(); }
    }
  }

  /* ---------- 動画スロット（hp-config.js の HP_SLOTS） ---------- */
  var SL = window.HP_SLOTS || {};
  var liteNow = (function () {
    /* 第40版：スマホでもメイン画面におじさん動画を薄く流す（スマホ版は軽い版に置きかえ済み）。通信を減らす設定・遅い回線のときだけ止める */
    var c = navigator.connection;
    return !!(c && (c.saveData || /^(slow-2g|2g|3g)$/.test(String(c.effectiveType || ""))));
  })();
  function slotVideo(box, vid, src, lazy) {
    if (!vid || !src || document.documentElement.getAttribute("data-local") === "1") return;
    if (box) box.hidden = false;
    vid.muted = true;
    function heroGated() {
      return vid.id === "slot-hero" && document.documentElement.classList.contains("gate-on");
    }
    function prepHero() {
      if (vid.id !== "slot-hero") return;
      vid.muted = true;
      vid.defaultMuted = true;
      vid.setAttribute("muted", "");
      vid.playsInline = true;
      vid.setAttribute("playsinline", "");
      vid.setAttribute("webkit-playsinline", "");
      vid.loop = true;
      vid.setAttribute("loop", "");
      if (!vid.getAttribute("src")) vid.src = src;
      try { vid.preload = "auto"; } catch (eP) {}
    }
    function heroOnScreen() {
      if (vid.id !== "slot-hero") return true;
      try {
        var r = vid.getBoundingClientRect(), vh = window.innerHeight || 0;
        return r.bottom > 8 && r.top < vh - 8 && r.width > 2 && r.height > 2;
      } catch (eR) { return true; }
    }
    /* 第42u版：参加／不参加のあとに止まっていたら、シークを待たずに再生し、canplay・次の操作・visibility・短い間隔で再試行する。 */
    function tryPlay() {
      if (reduce) return;
      if (heroGated()) {
        try { vid.pause(); } catch (e) {}
        return;
      }
      if (document.hidden || document.visibilityState === "hidden") return;
      if (vid.id === "slot-hero") {
        prepHero();
        if (!heroOnScreen()) return;
      }
      if (vid.readyState < 1) {
        vid.addEventListener("loadedmetadata", function () { tryPlay(); }, { once: true });
        vid.addEventListener("canplay", function () { tryPlay(); }, { once: true });
        return;
      }
      if (!vid.paused && !vid.ended) return;
      var p = vid.play();
      if (p && p.catch) p.catch(function () { armUnlock(); keepHeroPlaying(); });
      else if (vid.paused) { armUnlock(); keepHeroPlaying(); }
    }
    function startHeroFromTop() {
      if (reduce) return;
      if (heroGated()) {
        try { vid.pause(); } catch (e) {}
        return;
      }
      prepHero();
      /* 操作の直後にまず再生する（currentTime=0 のシークで play の許可を失わない）。頭に戻すのは再生が始まってから。 */
      tryPlay();
      function rewind() {
        if (heroGated() || reduce) return;
        try {
          if (vid.readyState >= 1 && vid.currentTime > 0.08) vid.currentTime = 0;
        } catch (eS) {}
      }
      if (vid.readyState >= 1) rewind();
      else vid.addEventListener("loadedmetadata", rewind, { once: true });
      keepHeroPlaying();
    }
    function keepHeroPlaying() {
      if (vid.id !== "slot-hero") return;
      if (vid.getAttribute("data-keep-hero") === "1") return;
      vid.setAttribute("data-keep-hero", "1");
      var tries = 0;
      var tick = setInterval(function () {
        tries += 1;
        if (!heroGated() && vid.paused) tryPlay();
        if (tries >= 24) clearInterval(tick); /* 約7秒 */
      }, 300);
      function onVis() { if (!document.hidden && !heroGated() && vid.paused) tryPlay(); }
      document.addEventListener("visibilitychange", onVis);
      window.addEventListener("pageshow", onVis);
      document.addEventListener("pointerdown", function () { if (!heroGated() && vid.paused) tryPlay(); }, { capture: true, passive: true });
      vid.addEventListener("canplay", function () { if (!heroGated() && vid.paused) tryPlay(); });
      vid.addEventListener("canplaythrough", function () { if (!heroGated() && vid.paused) tryPlay(); });
    }
    function armUnlock() {
      if (vid.getAttribute("data-arm-play") === "1") return;
      vid.setAttribute("data-arm-play", "1");
      /* ヒーローは画面全体を覆う透明の捕捉を置かない（カードやメニューが押せなくなるため）。次のタップは capture で再生だけ再開する。 */
      if (vid.id === "slot-hero") {
        keepHeroPlaying();
        return;
      }
      function once() {
        tryPlay();
        document.removeEventListener("touchstart", once, true);
        document.removeEventListener("click", once, true);
      }
      document.addEventListener("touchstart", once, { capture: true, passive: true });
      document.addEventListener("click", once, { capture: true });
    }
    function go() {
      if (!vid.getAttribute("src")) vid.src = src;
      if (vid.id === "slot-hero") {
        prepHero();
        if (heroGated()) {
          try { vid.pause(); } catch (e) {}
          function pin() { try { vid.currentTime = 0; } catch (e2) {} }
          if (vid.readyState >= 1) pin();
          else vid.addEventListener("loadedmetadata", pin, { once: true });
          return;
        }
        startHeroFromTop();
        return;
      }
      tryPlay();
    }
    if (vid.id === "slot-hero") {
      if (!vid.getAttribute("poster")) vid.setAttribute("poster", "assets/slots/hero_poster_v42i.webp?v=43t24");
      vid.setAttribute("preload", "auto");
      prepHero();
      window.__hpStartHeroFromTop = startHeroFromTop;
      window.__hpEnsureHeroPlaying = function () { if (!heroGated()) tryPlay(); };
      keepHeroPlaying();
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (!vid.getAttribute("src")) go(); else tryPlay(); }
          else if (vid.id === "slot-hero") {
            /* 入口が閉じた直後や、先頭にいるのに交差判定が0になる一瞬では止めない */
            if (heroGated()) { try { vid.pause(); } catch (eH) {} return; }
            if ((window.scrollY || 0) < 40) { tryPlay(); return; }
            if ((e.intersectionRatio || 0) === 0) { try { vid.pause(); } catch (eP) {} }
          } else {
            vid.pause();
          }
        });
      }, { threshold: vid.id === "slot-hero" ? [0, 0.01, 0.1] : 0.1 }).observe(box || vid);
    }
    if (vid.id === "slot-hero" || !("IntersectionObserver" in window)) go();
    vid.addEventListener("error", function () { if (box) box.hidden = true; });
  }
  if (!reduce) {
    if (!liteNow) slotVideo(null, document.getElementById("slot-hero"), SL.heroLoop && SL.heroLoop.src);
    var wbox = document.getElementById("slot-window");
    if (wbox) slotVideo(wbox, wbox.querySelector("video"), SL.window && SL.window.src);
    var ibox = document.getElementById("slot-insert");
    if (ibox) slotVideo(ibox, ibox.querySelector("video"), SL.insert && SL.insert.src);
  }

  /* ---------- スクロールでおじさんが次の場面に出てくる ---------- */
  var meet = document.getElementById("scroll-meet");
  if (meet) {
    function showMeet() { meet.classList.add("is-in"); }
    if (!("IntersectionObserver" in window)) showMeet();
    else new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { showMeet(); } });
    }, { threshold: 0.28 }).observe(meet);
  }

  /* ---------- 時間と音に合わせた小さな動き ---------- */
  var cta = document.getElementById("sound-toggle");
  setInterval(function () {
    if (!cta) return;
    document.body.classList.toggle("sound-on", !cta.classList.contains("is-off"));
  }, 400);


  /* ---------- 花びらが舞う ---------- */
  var cv = document.getElementById("petals");
  if (cv && cv.getContext && !reduce) {
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, dpr = 1, ps = [], running = false, raf = 0;
    var COLORS = ["#ff2d55", "#ff5a3c", "#ff8fb1", "#ffb627", "#e5173f"];
    /* 第40版 11)：スマホではオレンジの丸い粒がゴミに見えたので、ピンクの花びらだけ・数を減らす */
    var PINK = ["#ff8fb1", "#ff6f9a", "#ffb3c9"];
    function size() {
      var r = cv.getBoundingClientRect();
      /* 第41版hotfix：スマホではキャンバスを画面の実ピクセルの2倍にしない（重い・チカチカの原因） */
      dpr = W < 900 || (r.width < 900) ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      if (W < 900) dpr = 1;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function mk(initial) {
      return {
        x: Math.random() * W, y: initial ? Math.random() * H : -30,
        s: 9 + Math.random() * 16, vy: 0.5 + Math.random() * 1.1, vx: -0.3 + Math.random() * 0.9,
        r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.05, sw: Math.random() * 6.28,
        c: (W < 900 ? PINK : COLORS)[Math.floor(Math.random() * (W < 900 ? PINK : COLORS).length)]
      };
    }
    function init() {
      size();
      var n = W < 600 ? 7 : (W < 900 ? 10 : 30);
      ps = [];
      for (var i = 0; i < n; i++) ps.push(mk(true));
    }
    var tr = [], trAt = 0;
    var TSEL = ".theme-label,.catchphrase,.event-name,.meta-date,.meta-venue,.bubble,.count-label,.count-num,.count-unit";
    function textRects() {
      var now = Date.now();
      if (now - trAt < 400) return tr;
      trAt = now; tr = [];
      var cr = cv.getBoundingClientRect();
      var els = document.querySelectorAll(TSEL);
      for (var k = 0; k < els.length; k++) {
        var r = els[k].getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        tr.push([r.left - cr.left - 26, r.top - cr.top - 20, r.right - cr.left + 26, r.bottom - cr.top + 20]);
      }
      return tr;
    }
    var lastDraw = 0;
    function frame(now) {
      if (running) raf = requestAnimationFrame(frame);
      /* スマホは約30fps。走る／顔出しのあいだは描かず、動きを譲る */
      if (W < 900) {
        if (now && now - lastDraw < 33) return;
        /* 第42版：走る間に描くのをやめると、花びらがその場で固まって止まり、終わると動き出して点滅に見える。止めずに描き続ける */
      }
      lastDraw = now || performance.now();
      ctx.clearRect(0, 0, W, H);
      var rects = textRects();
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        p.sw += 0.02; p.x += p.vx + Math.sin(p.sw) * 0.7; p.y += p.vy; p.r += p.vr;
        if (p.y > H + 30 || p.x > W + 40 || p.x < -40) ps[i] = mk(false);
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.sw)));
        ctx.fillStyle = p.c;
        var near = false;
        for (var q = 0; q < rects.length; q++) { var R = rects[q]; if (p.x > R[0] && p.x < R[2] && p.y > R[1] && p.y < R[3]) { near = true; break; } }
        var amax = W < 900 ? 0.8 : 1;
        p.a = (p.a == null ? amax : p.a) + ((near ? 0.12 : amax) - (p.a == null ? amax : p.a)) * 0.12;
        if (W < 900) ctx.scale(0.62, 1.15);
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.moveTo(0, -p.s);
        ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.6, p.s * 0.8, p.s * 0.6, 0, p.s * 0.8);
        ctx.bezierCurveTo(-p.s * 0.8, p.s * 0.6, -p.s * 0.9, -p.s * 0.6, 0, -p.s);
        ctx.fill();
        ctx.restore();
      }
    }
    function go() { if (running) return; running = true; raf = requestAnimationFrame(frame); }
    function halt() { running = false; cancelAnimationFrame(raf); }
    init();
    window.addEventListener("resize", function () { init(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) go(); else halt(); }); }).observe(cv);
    } else { go(); }
    document.addEventListener("visibilitychange", function () { if (document.hidden) halt(); else go(); });
    window.__hpPetals = { go: go, halt: halt };
  }
})();
