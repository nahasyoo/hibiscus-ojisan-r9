/* 第35版：第1画面の最初の3秒と、旅の見せ方。
   ①「開催まで ○日」の数字が0から数え上がる（約0.8秒）②おじさんが下から飛びこむ
   ③おじさんの台詞が横に流れる行（文字だけ）④上の細い線に4つの章の点（いまの章が光る）
   ⑤花畑の花が1輪ずつ咲く ⑥エンドロールの音ボタン（表示は右上の音ボタンと同じ） */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var html = document.documentElement;
  var T = window.__ojiTalk;
  /* ③ 台詞が流れる行 */
  var track = document.getElementById("ot-track");
  if (track && T) {
    var lines = T.order("hero").slice(0, 12);
    var mk = function () {
      var f = document.createDocumentFragment();
      lines.forEach(function (l) { var s = document.createElement("span"); s.className = "ot-item"; s.textContent = l; f.appendChild(s); });
      return f;
    };
    track.appendChild(mk()); track.appendChild(mk());
  }
  /* ①② 入口が閉じたら（入口がないときは読み込み時に）始める */
  var started = false;
  function intro() {
    if (started) return; started = true;
    var stage = document.getElementById("stage");
    if (stage && !reduce) { stage.classList.add("v35-enter"); window.setTimeout(function () { stage.classList.remove("v35-enter"); }, 1700); }
    var el = document.querySelector('#countdown [data-unit="days"]');
    if (!el || reduce) return;
    var t0 = performance.now(), dur = 800;
    (function step(now) {
      var TG = Date.parse(window.HP_CONFIG && window.HP_CONFIG.target);
      var target = Math.floor(Math.max(0, TG - Date.now()) / 86400000);
      if (isNaN(target)) return;
      var p = Math.min(1, (now - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - p, 3)));
      el.setAttribute("data-countup", "1");
      el.textContent = String(v);
      if (p < 1) requestAnimationFrame(step); else { el.removeAttribute("data-countup"); el.textContent = String(target); }
    })(t0);
  }
  if (!html.classList.contains("gate-on")) window.setTimeout(intro, 60);
  else new MutationObserver(function (m, o) { if (!html.classList.contains("gate-on")) { o.disconnect(); window.setTimeout(intro, 120); } }).observe(html, { attributes: true, attributeFilter: ["class"] });

  /* ④ 旅の地図：上の細い線に、4つの章の位置の点 */
  var prog = document.getElementById("progress");
  var chs = [].slice.call(document.querySelectorAll(".chapter"));
  if (prog && chs.length) {
    var dots = chs.map(function (c, i) { var d = document.createElement("i"); d.className = "pg-dot"; d.setAttribute("data-ch", String(i + 1)); prog.appendChild(d); return d; });
    var place = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight, y = window.pageYOffset, cur = -1;
      chs.forEach(function (c, i) {
        var top = c.getBoundingClientRect().top + y;
        dots[i].style.left = (max > 0 ? Math.min(100, Math.max(0, top / max * 100)) : 0).toFixed(2) + "%";
        if (y + window.innerHeight * 0.5 >= top) cur = i;
      });
      dots.forEach(function (d, i) { d.classList.toggle("is-here", i === cur); d.classList.toggle("is-past", i < cur); });
    };
    var tick = false;
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; place(); }); } }, { passive: true });
    window.addEventListener("resize", place); window.addEventListener("load", place); place();
  }
  /* ⑤ 花畑：画面に入ったら、咲いた花が1輪ずつ開く */
  var months = document.getElementById("months");
  if (months && !reduce && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { months.classList.add("v35-bloom"); o.disconnect(); } }); }, { threshold: 0.25 }).observe(months);
  }
  /* ⑥ エンドロールの音ボタン：押すと右上の音ボタンと同じ働き。文字も同じにそろえる */
  var er = document.getElementById("er-sound"), cap = document.getElementById("st-cap"), tg = document.getElementById("sound-toggle");
  if (er && tg) {
    er.addEventListener("click", function (e) { e.stopPropagation(); tg.click(); });
    var sync = function () { var c = cap ? cap.textContent : "♪ 音を出す"; if (er.textContent !== c) er.textContent = c; };
    sync();
    if (cap) new MutationObserver(sync).observe(cap, { childList: true, characterData: true, subtree: true });
  }
})();
