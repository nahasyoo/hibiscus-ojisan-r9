/* 第10版：スクロールで進む旅。ページを勝手に動かさない（スクロールは奪わない）。
   ・章（.chapter）の境目を通るたびに、おじさんが画面を横切って走る（スクロール量に連動）。
   ・上の細い線＝進み具合。右下の小さなボタン＝第1画面（日程・会場・カウントダウン・音）へ戻る。
   ・prefers-reduced-motion のときは、走る・ゆれる動きを止める。 */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var story = document.getElementById("story");
  var runner = document.getElementById("runner");
  var bar = document.querySelector("#progress span");
  var back = document.getElementById("back-top");
  var btDays = document.getElementById("bt-days");
  var hero = document.getElementById("hero");
  var chapters = [].slice.call(document.querySelectorAll(".chapter"));
  if (!story) return;

  /* 章が画面に入ったら文字を出す（出たまま残す） */
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add("is-in"); });
    }, { threshold: 0.18 });
    chapters.forEach(function (c) { io.observe(c); });
  } else chapters.forEach(function (c) { c.classList.add("is-in"); });

  var tops = [], vh = window.innerHeight, ticking = false, dlFirst = false;
  function measure() {
    vh = window.innerHeight;
    /* 第32版：お届け一覧（#deliveries）の上端も、走る境目に入れる（第1画面のおじさんが消えたあと、だれもいない区間を減らす） */
    var marks = chapters.slice(); var dl = document.getElementById("deliveries"); if (dl) marks.unshift(dl); dlFirst = !!dl;
    tops = marks.map(function (c) { return c.getBoundingClientRect().top + window.pageYOffset; });
  }
  function update() {
    ticking = false;
    var y = window.pageYOffset, max = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ")";
    if (back) {
      var past = hero ? (y > hero.offsetHeight * 0.75) : (y > vh);
      if (back.hidden === past) back.hidden = !past;
      document.body.classList.toggle("has-back-top", !back.hidden);
      if (btDays) { var d = document.querySelector('#countdown [data-unit="days"]'); btDays.textContent = d && /\d/.test(d.textContent) && Date.now() < Date.parse(window.HP_CONFIG && window.HP_CONFIG.target) ? "あと" + d.textContent.trim() + "日" : ""; }
    }
    /* 立ち姿どうし（第1画面 #ojisan・場面1 #oj-sea・場面2〜4 .oj-s2/3/4・走る #runner）は同時に出さない。
       「見える」＝画面内の高さ 40px 以上（is-away を外したときの矩形で測る）。最も画面中央に近い1人だけ残す。 */
    var STAND_PX = 40;
    function visH(el) {
      if (!el) return 0;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return 0;
      var top = Math.max(r.top, 0), bot = Math.min(r.bottom, vh);
      return Math.max(0, bot - top);
    }
    function midDist(el) {
      var r = el.getBoundingClientRect();
      return Math.abs(((r.top + r.bottom) / 2) - vh / 2);
    }
    var heroOji = document.getElementById("ojisan");
    var stands = [].slice.call(document.querySelectorAll(".oj-stand"));
    /* 第36版：ポップアップを開いている間は、開いた面（#story の章・ごあんない）の中のおじさんだけを数える。第1画面・一覧のおじさんは後ろで隠れている */
    var popOpen = document.body.classList.contains("pop-open");
    if (popOpen) stands = stands.filter(function (s) { return story.contains(s) || !!s.closest("#pop-info"); });
    var i, best = null, bestD = 1e9, vhNow = popOpen ? 0 : visH(heroOji);
    if (popOpen) {
      /* 開いた面には おじさんが1人だけ。画面内の見え方に関わらず、その1人を出しつづける（第36版） */
      var act = document.querySelector("#story .chapter.pop-on");
      for (i = 0; i < stands.length; i++) {
        var mine = (act && act.contains(stands[i])) || !!stands[i].closest("#pop-info");
        if (mine) { stands[i].classList.remove("is-away"); if (!best) best = stands[i]; } else stands[i].classList.add("is-away");
      }
    } else if (vhNow >= STAND_PX) {
      for (i = 0; i < stands.length; i++) stands[i].classList.add("is-away");
    } else {
      for (i = 0; i < stands.length; i++) {
        if (visH(stands[i]) >= STAND_PX && midDist(stands[i]) < bestD) {
          best = stands[i]; bestD = midDist(stands[i]);
        }
      }
      for (i = 0; i < stands.length; i++) {
        if (stands[i] !== best) stands[i].classList.add("is-away");
        else stands[i].classList.remove("is-away");
      }
    }
    /* 第31版（係長NG2）：走る姿は、立ち姿が「出る」より先に・余裕を持って消す。
       立ち姿の判定は 40px だが、走る姿は立ち姿（第1画面のおじさんは上下にゆれて高さが±数px変わる）が
       画面に 12px 入った時点で消す。測る側の待ち時間（40ms・45ms など）には依存しない。 */
    var RUN_BLOCK_PX = 30; /* 第32版：12 → 30（12 だと、だれも見えない位置が増えたため）。40 より小さく保つ */
    var standVisible = (vhNow >= STAND_PX) || (best != null) || (!popOpen && visH(heroOji) >= RUN_BLOCK_PX);
    for (i = 0; !standVisible && i < stands.length; i++) { if (visH(stands[i]) >= RUN_BLOCK_PX) standVisible = true; }

    if (!runner || reduce) return;
    /* 境目が画面の下 80% に来てから、上 -30% に抜けるまでの間を走る（第32版：-10% → -30%。立ち姿が出るまでのすき間を埋める）。
       第33版：お届け一覧の上端だけは -40% まで（タイルが高くなり、一覧の中の立ち姿が出るまでのすき間がのびたため） */
    var p = -1, k;
    for (k = 0; k < tops.length; k++) {
      var t = (y + vh * 0.8 - tops[k]) / (vh * (k === 0 && dlFirst ? 1.2 : 1.1));
      if (t > 0 && t < 1) { p = t; break; }
    }
    if (p < 0 || standVisible) {
      runner.classList.remove("is-run");
      runner.classList.add("is-away");
      runner.style.top = "";
      runner.style.bottom = "";
      runner.style.opacity = "0";
      runner.style.visibility = "hidden";
      runner.style.transition = "none";
      return;
    }
    runner.classList.remove("is-away");
    runner.style.opacity = "";
    runner.style.visibility = "";
    runner.style.transition = "none";
    var w = window.innerWidth, rw = runner.offsetWidth || 200, rh = runner.offsetHeight || 160;
    var x = -rw + p * (w + rw * 2);
    var hop = Math.abs(Math.sin(p * Math.PI * 7)) * -14;
    var mobile = w <= 899;
    /* 文字・動画・ボタンと重ならない高さだけを使う。重なる高さしかないときは走らない。 */
    var cands = mobile
      ? [{ top: Math.round(vh * 0.08) + "px", bottom: "auto" },
         { top: Math.round(vh * 0.16) + "px", bottom: "auto" },
         { top: "8px", bottom: "auto" },
         /* 第32版：上で文字にかかるときは、画面の中ほど・下の方も試す */
         { top: Math.round(vh * 0.32) + "px", bottom: "auto" },
         { top: Math.round(vh * 0.48) + "px", bottom: "auto" },
         { top: "auto", bottom: Math.round(vh * 0.04) + "px" }]
      : [{ top: "auto", bottom: Math.round(vh * 0.022) + "px" },
         { top: "auto", bottom: Math.round(vh * 0.08) + "px" },
         { top: "auto", bottom: Math.round(vh * 0.14) + "px" },
         /* 第32版：PCでも下の高さがすべて文字にかかるときは、上の方・中ほども試す */
         { top: Math.round(vh * 0.1) + "px", bottom: "auto" },
         { top: Math.round(vh * 0.3) + "px", bottom: "auto" },
         { top: Math.round(vh * 0.5) + "px", bottom: "auto" }];
    function badOverlap() {
      var r = runner.getBoundingClientRect();
      if (r.width < 4) return false;
      var sels = "#ch-sea .ch-lead, #ch-sea .ch-title, #ch-sea .ch-step, #ch-sea .ep-more, #ch-sea .ep-title, #ch-sea .ep-index, #ch-sea .feature-preview, .ch-lead, .ch-title, .ch-step, .ep-more, .feature-preview, #guide-text, .dl-head h2, .dl-note, .dl-card, .wait-list, .g-what, .g-days, .field-note, .goal-sign, #sound-toggle, .back-top";
      var nodes = document.querySelectorAll(sels), i, el, b, cs, ox, oy;
      for (i = 0; i < nodes.length; i++) {
        el = nodes[i];
        cs = window.getComputedStyle(el);
        if (cs.visibility === "hidden" || +cs.opacity < 0.05 || cs.display === "none") continue;
        if (el.id === "sound-toggle" && document.body.classList.contains("sound-is-away")) continue;
        if (el.classList.contains("back-top") && el.hidden) continue;
        b = el.getBoundingClientRect();
        if (b.width < 2 || b.height < 2) continue;
        ox = Math.min(r.right, b.right) - Math.max(r.left, b.left);
        oy = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
        if (ox > 4 && oy > 4) return true;
      }
      return false;
    }
    var ok = false, ci;
    runner.classList.add("is-run");
    for (ci = 0; ci < cands.length; ci++) {
      runner.style.top = cands[ci].top;
      runner.style.bottom = cands[ci].bottom;
      runner.style.transform = "translate3d(" + x.toFixed(1) + "px," + hop.toFixed(1) + "px,0)";
      if (!badOverlap()) { ok = true; break; }
    }
    if (!ok) {
      runner.classList.remove("is-run");
      runner.style.top = "";
      runner.style.bottom = "";
    }
  }
  function onScroll() { update(); }
  measure(); update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { measure(); onScroll(); });
  window.addEventListener("load", function () { measure(); onScroll(); });
  setInterval(function () { measure(); }, 3000);

  /* ゆっくり奥行き（背景だけ少し遅れて動く） */
  if (!reduce) {
    var bgs = [].slice.call(document.querySelectorAll(".ch-bg"));
    window.addEventListener("scroll", function () {
      requestAnimationFrame(function () {
        bgs.forEach(function (b) {
          var r = b.parentNode.parentNode.getBoundingClientRect();
          if (r.bottom < -50 || r.top > vh + 50) return;
          b.style.transform = "translate3d(0," + (r.top * -0.08).toFixed(1) + "px,0) scale(1.08)";
        });
      });
    }, { passive: true });
  }

  /* 戻るボタン：第1画面へ。先頭に着いてから音ボタンを出し、キーボードならそこに移る */
  if (back) back.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    var cta = document.getElementById("sound-toggle");
    if (!cta) return;
    var n = 0;
    (function waitTop() {
      var y = window.pageYOffset || 0;
      if (y <= 24 || n > 90) {
        document.body.classList.remove("sound-is-away");
        cta.removeAttribute("tabindex");
        cta.setAttribute("aria-hidden", "false");
        try { cta.focus({ preventScroll: true }); } catch (e) { cta.focus(); }
        return;
      }
      n += 1;
      window.requestAnimationFrame(waitTop);
    })();
  });

  /* 場面1の立ち姿：動画の下端・左端（動画の枠の外）に置く。右隣の「第1回を見る」を指す */
  (function placeSeaStand() {
    var ch = document.getElementById("ch-sea");
    var oj = document.getElementById("oj-sea");
    if (!ch || !oj) return;
    function place() {
      var v = ch.querySelector(".feature-preview");
      if (!v || !v.offsetWidth) return;
      /* 出現アニメ（translate）の影響を受けない offset で測る。たどれないときだけ矩形で測る */
      function off(node) {
        var x = 0, y = 0, el = node;
        while (el && el !== ch) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
        if (el !== ch) {
          var c = ch.getBoundingClientRect(), r = node.getBoundingClientRect();
          x = r.left - c.left; y = r.top - c.top;
        }
        return { x: x, y: y };
      }
      var p = off(v);
      /* 第31版：立ち姿は「動画の下の見出し行（第1回 41市町村の風景）」のさらに下に立つ。頭は動画の枠の下端から 20px 以上離れる */
      var cap = ch.querySelector(".ep-cap");
      var bottom = p.y + v.offsetHeight;
      if (cap) bottom = Math.max(bottom, off(cap).y + cap.offsetHeight);
      oj.style.setProperty("--s1-left", p.x.toFixed(1) + "px");
      /* 第32版（主任⑥→I）：PC は見出し行との間を 30px（スマホ 10px）。値は CSS の --s1gap と同じ */
      var gap = parseFloat(getComputedStyle(ch).getPropertyValue("--s1gap")) || 10;
      oj.style.setProperty("--s1-top", (bottom + gap).toFixed(1) + "px");
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("load", place);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(place);
      ro.observe(ch);
      var d = document.getElementById("deliver");
      if (d) ro.observe(d);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  })();
})();
