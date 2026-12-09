/* 第41版：おじさんの沖縄クイズ（中身は quiz-data.js ＝ quiz.json から自動生成）。
   1回5問 → 4択 → 正誤の掛け声＋おじさんの解説 → 次へ → 5問後に正解数（数え上げ）と結果のひとこと → 「つづけて5問」「最初から」。
   出た問題は端末に覚えておき、全問ひとまわりするまでできるだけ出さない。解いた数が50・100・150問の節目で特別なひとこと。
   絵は既存のおじさん素材＋CSSだけ。出典・全体の問題数は画面に出さない */

/* 場面 → おじさんの絵 は quiz-img.js（ここより先に読む）で指定。無いときだけ下の既定 */
window.QZ_IMG = window.QZ_IMG || { ask: ["assets/img/oji_illust_point.webp"] };
/* ===== 節目のひとこと（解いた数の通算。台詞一覧xlsxにも載せる）===== */
window.QZ_MILESTONE = window.QZ_MILESTONE || {
  50:  ["50問も挑戦したね！ おじさん、うれしくて三線ひきたくなったさー"],
  100: ["100問突破！ もう立派な沖縄はかせさー。研修会で自慢してね〜"],
  150: ["150問も！ ここまで来た人、なかなかいないよ〜。にふぇーでーびる！"]
};
(function () {
  "use strict";
  var Q = window.__QUIZ; var host = document.getElementById("pop-quiz");
  if (!Q || !host) return;
  var N = Q.per_play || 5, KEY = "hp-quiz-seen", SKEY = "hp-quiz-stat";
  /* 第43版f12（PC版だけ）：選択肢が長い問題（is-long）の選択肢を、意味の切れ目（|）で区切って、切れ目でだけ折り返す。表に無い選択肢は今までどおり。字の中身は変えない */
  var PH = {
    "すべて県内で乳牛になる": "すべて県内で|乳牛になる", "海外の動物園へ行く": "海外の|動物園へ行く", "県外で育ちブランド牛になる": "県外で育ち|ブランド牛になる",
    "みぞれ（久米島・名護）": "みぞれ|（久米島・名護）", "雪もみぞれも、一度もない": "雪もみぞれも、|一度もない",
    "雨は冬にしかふらないから": "雨は冬にしか|ふらないから", "夏の間は雨がまったくふらないから": "夏の間は|雨がまったくふらないから", "川が短くて、雨がすぐ海へ流れるから": "川が短くて、|雨がすぐ海へ流れるから", "雨水には塩がまじっているから": "雨水には|塩がまじっているから",
    "海水の塩分が少ないから": "海水の|塩分が少ないから", "プランクトンなど、小さな生きものが少ないから": "プランクトンなど、|小さな生きものが少ないから", "川の水がたくさん流れこむから": "川の水が|たくさん流れこむから",
    "サンゴ虫という小さな動物の集まり": "サンゴ虫という|小さな動物の集まり",
    "2000年（平成12年）": "2000年|（平成12年）", "1965年（昭和40年）": "1965年|（昭和40年）", "1981年（昭和56年）": "1981年|（昭和56年）", "1945年（昭和20年）": "1945年|（昭和20年）",
    "川にすむ魚の名前": "川にすむ|魚の名前", "ヒルギの仲間を中心とした林": "ヒルギの仲間を|中心とした林", "南の島の花の名前": "南の島の|花の名前",
    "島が点々と並ぶ地域": "島が点々と|並ぶ地域", "山々が連なり、森が広がる地域": "山々が連なり、|森が広がる地域", "サトウキビ畑が続く地域": "サトウキビ畑が|続く地域",
    "「おいしい！」と思ったとき": "「おいしい！」と|思ったとき", "「いたい！」と思ったとき": "「いたい！」と|思ったとき", "「ありがとう」と言うとき": "「ありがとう」と|言うとき",
    "先祖の霊をなぐさめるため": "先祖の霊を|なぐさめるため", "船の安全を祈るため": "船の安全を|祈るため",
    "気をつけて帰ってね": "気をつけて|帰ってね", "出会えば、もう兄弟同然": "出会えば、|もう兄弟同然", "いっしょにごはんを食べよう": "いっしょに|ごはんを食べよう", "また明日会おうね": "また明日|会おうね",
    "言葉はお金を使うように大切に使おう": "言葉はお金を使うように|大切に使おう", "言葉はたくさん使うほど得をする": "言葉はたくさん|使うほど得をする", "言葉はお金で買うものだ": "言葉は|お金で買うものだ", "言葉は早口のほうがいい": "言葉は|早口のほうがいい"
  };
  function phrase(ct, c) {
    var t = PH[c]; if (!t || t.replace(/\|/g, "") !== c) return;
    ct.textContent = "";
    t.split("|").forEach(function (x) { el("span", "qz-ph", ct, x); });
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  /* 場面の絵が無ければ、代わりの場面（FALL）→ 出題 の順に使う */
  var FALL = { think: "ask", explain: "ask", shy: "ng", surprise: "ok", clap: "result", result: "ok", perfect: "clap", cheer: "ok", sad: "ng", dance: "ok" };
  function setOji(scene, extra) { oj.src = img(scene); oj.className = "qz-oji is-" + scene + (extra ? " " + extra : ""); oj.setAttribute("data-scene", scene); }
  function img(scene) { var Z = window.QZ_IMG || {}, s = scene, n = 0; while (s && !(Z[s] && Z[s].length) && n++ < 5) s = FALL[s]; return pick((Z[s] && Z[s].length) ? Z[s] : Z.ask); }
  function el(t, c, p, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (p) p.appendChild(e); return e; }
  function recent() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  /* 出た問題：全問ひとまわりしたら、また最初から（そのとき出したぶんだけ残す） */
  function remember(ids) {
    var r = recent(); ids.forEach(function (id) { if (r.indexOf(id) < 0) r.push(id); });
    if (r.length >= Q.questions.length) r = ids.slice();
    try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {}
  }
  function stat() { try { return JSON.parse(localStorage.getItem(SKEY) || "{}") || {}; } catch (e) { return {}; } }
  function saveStat(s) { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} }
  function draw() {
    /* 最近出た問題をさけ、ジャンルをばらし、exclude_with（同じ回に出さない相手）を守って5問えらぶ */
    function clash(a, b) { return (a.exclude_with || []).indexOf(b.id) >= 0 || (b.exclude_with || []).indexOf(a.id) >= 0; }
    function pickFrom(pool) {
      var out = [], used = {}, genres = {};
      var sh = pool.slice().sort(function () { return Math.random() - 0.5; });
      function ok(q) { return !used[q.id] && !out.some(function (o) { return clash(o, q); }); }
      sh.forEach(function (q) { if (out.length < N && !genres[q.genre] && ok(q)) { out.push(q); genres[q.genre] = 1; used[q.id] = 1; } });
      sh.forEach(function (q) { if (out.length < N && ok(q)) { out.push(q); used[q.id] = 1; } });
      return out;
    }
    var r = recent(), pool = Q.questions.filter(function (q) { return r.indexOf(q.id) < 0; });
    var out = pickFrom(pool);
    if (out.length < N) {  /* 残りが少ないとき：まだの問題を先に、足りないぶんは出た問題から */
      var more = pickFrom(Q.questions.filter(function (q) { return out.indexOf(q) < 0 && !out.some(function (o) { return clash(o, q); }); }));
      out = out.concat(more).slice(0, N);
    }
    return out;
  }
  /* 画面の部品 */
  var body = host.querySelector(".pq-body"); body.innerHTML = "";
  host.classList.add("qz-on");
  var top = el("div", "qz-top", body);
  el("p", "qz-title", top, Q.title || "おじさんの沖縄クイズ");
  var prog = el("ol", "qz-prog", top); prog.setAttribute("aria-label", "進み具合");
  var buds = []; for (var i = 0; i < N; i++) { var li = el("li", "qz-bud", prog); li.innerHTML = '<span class="qz-n">' + (i + 1) + '</span>'; buds.push(li); }
  var stage = el("div", "qz-stage", body);
  var oj = el("img", "qz-oji", stage); oj.alt = ""; oj.decoding = "async"; oj.src = img("ask");
  var bub = el("div", "qz-bub", stage); bub.setAttribute("data-tail", "l"); bub.setAttribute("aria-live", "polite");
  var bl = el("p", "qz-lead", bub), bq = el("p", "qz-q", bub);
  var genre = el("p", "qz-genre", stage);
  var ch = el("div", "qz-choices", body); ch.setAttribute("role", "group"); ch.setAttribute("aria-label", "答えをえらぶ");
  var foot = el("div", "qz-foot", body);
  var nextB = el("button", "qz-next", foot, "次へ ▶"); nextB.type = "button"; nextB.hidden = true;
  var res = el("div", "qz-result", body); res.hidden = true;
  /* 第41版 5)：下の余白を華やかに。空いている高さだけ使う台（金のメダル＋金色に光って舞い上がる花）。ボタン・問題文・選択肢には重ねない */
  var deco = el("div", "qz-deco", body); deco.setAttribute("aria-hidden", "true"); deco.hidden = true;
  function snd(n) { try { if (window.__qzSnd) window.__qzSnd.sfx(n); } catch (e) {} }
  function bgmMode(m) { try { if (window.__qzSnd) window.__qzSnd.mode(m); } catch (e) {} }
  var set = [], k = 0, score = 0, answered = false, runN = 0, runOk = 0, thinkT = 0, msHit = null, streak = 0, cheerNext = false;
  try { var rs = JSON.parse(sessionStorage.getItem("hp-quiz-run") || "null"); if (rs) { runN = rs.n || 0; runOk = rs.ok || 0; } } catch (e) {}
  function saveRun() { try { sessionStorage.setItem("hp-quiz-run", JSON.stringify({ n: runN, ok: runOk })); } catch (e) {} }
  function aimTail() {
    var o = oj.getBoundingClientRect(), b = bub.getBoundingClientRect(); if (!o.width || !b.height) return;
    var my = o.top + o.height * 0.16, tp = Math.max(16, Math.min(b.height - 16, my - b.top));
    bub.style.setProperty("--tp", Math.round(tp) + "px"); bub.style.setProperty("--to", "12px");
    var side = o.right <= b.left + 2 ? "l" : (o.left >= b.right - 2 ? "r" : (o.top >= b.bottom - 2 ? "b" : "t"));
    if (!bub.classList.contains("has-shape42") && bub.getAttribute("data-tail") !== side) bub.setAttribute("data-tail", side);
    if (side === "t" || side === "b") bub.style.setProperty("--tp", Math.round(Math.max(16, Math.min(b.width - 16, o.left + o.width / 2 - b.left))) + "px");
  }
  function fit() {
    /* スマホ：見えている高さに問題と選択肢が収まるよう、字を少しずつ小さくする */
    bub.style.fontSize = ""; ch.style.fontSize = ""; var fs = parseFloat(getComputedStyle(bub).fontSize) || 15;
    var limit = innerHeight - 8, n = 0;
    function bottom() { var r = (res.hidden ? (nextB.hidden ? ch : foot) : res).getBoundingClientRect(); return r.bottom; }
    deco.hidden = true;
    while (bottom() > limit && n < 8) { fs -= 0.75; bub.style.fontSize = fs + "px"; ch.style.fontSize = (fs - 0.5) + "px"; n++; }
    placeDeco(bottom());
    aimTail();
  }
  function placeDeco(b) {
    var sp = Math.min(innerHeight, host.getBoundingClientRect().bottom) - b - 14;
    if (sp < 96 || host.hidden) { deco.hidden = true; return; }
    if (deco.parentNode !== host) host.appendChild(deco);
    deco.hidden = false; var hr = host.getBoundingClientRect(), hh = Math.min(sp, 420, 160); /* 第43版f7（主任⑤）：コイン（通算○問正解）は選択肢のすぐ下に。間に大きな暗い空きを作らない */
    deco.style.height = hh + "px"; deco.style.top = Math.round(b + 20 - hr.top + host.scrollTop) + "px"; /* 第43版f8（主任⑥）：選択肢との間を約16px以上あける */
    deco.classList.toggle("is-tall", sp >= 200);
  }
  function fillDeco(kind) {
    var st = stat(), tot = st.ok || 0;
    var isRes = kind === "result", n = isRes ? score : 0;
    deco.className = "qz-deco is-" + kind + (isRes && score === N ? " is-perfect" : "");
    deco.innerHTML = '<div class="qd-stand"><div class="qd-medal"><span class="qd-m1">通算</span><b class="qd-m2">' + tot + '</b><span class="qd-m3">問正解</span></div></div><div class="qd-sky"></div>';
    var sky = deco.querySelector(".qd-sky");
    var many = isRes ? Math.max(n, 0) : 3;
    for (var j = 0; j < many; j++) {
      var f = el("i", "qd-fl" + (isRes ? " is-gold" : ""), sky);
      f.style.left = (isRes ? (8 + (84 / Math.max(1, many - 1 || 1)) * j + (many === 1 ? 34 : 0)) : [16, 84, 28][j % 3]) + "%"; /* 第43版f8（主任⑥）：問題中の花の飾りは、コイン（中央）から外す */
      f.style.animationDelay = (isRes ? 1.9 + j * 0.28 : j * 1.4) + "s";
    }
    for (var s2 = 0; s2 < (isRes ? 10 + n * 3 : 6); s2++) { var sp = el("i", "qd-sp", sky); sp.style.left = (Math.random() * 96) + "%"; sp.style.top = (10 + Math.random() * 70) + "%"; sp.style.animationDelay = (Math.random() * 2.4) + "s"; }
    if (isRes && score === N) for (var c = 0; c < 36; c++) { var cf = el("i", "qd-cf", deco); cf.style.left = (Math.random() * 100) + "%"; cf.style.animationDelay = (Math.random() * 2.2) + "s"; cf.style.setProperty("--h", Math.round(Math.random() * 360)); }
  }
  function show() {
    answered = false; var q = set[k];
    buds.forEach(function (b, i) { b.classList.toggle("is-now", i === k); });
    clearTimeout(thinkT);
    if (k === 0 && cheerNext) { cheerNext = false; setOji("cheer"); thinkT = setTimeout(function () { if (!answered && res.hidden) setOji("ask"); }, 1800); }
    else setOji(k % 2 ? "think" : "ask");  /* 問題ごとに ask と think を交互 */
    bgmMode("play"); snd(k === 0 && cheerNext === false && deco._cont ? "cont" : "don"); deco._cont = false; fillDeco("ask");
    bl.innerHTML = ""; var no = el("span", "qz-no", bl, "第" + (k + 1) + "問"); el("span", "qz-furi", bl, pick((Q.furi && Q.furi[String(k + 1)]) || ["いくよ〜！"]));
    bq.textContent = q.q;
    genre.textContent = q.genre + (q.level ? "・" + q.level : "");
    ch.innerHTML = ""; ch.hidden = false;
    q.choices.forEach(function (c, i) {
      var b = el("button", "qz-c", ch); b.type = "button"; b.setAttribute("data-i", i);
      b.innerHTML = '<span class="qz-k">' + "ABCD"[i] + '</span><span class="qz-ct"></span>'; b.querySelector(".qz-ct").textContent = c;
      phrase(b.querySelector(".qz-ct"), c);  /* 第43版f12：長い選択肢は意味の切れ目（文節）でだけ折り返す（PC版だけ） */
      if (c.length > 11) b.classList.add("is-long");
      b.style.animationDelay = (0.12 + i * 0.07) + "s";
      b.addEventListener("click", function () { answer(i, b); });
    });
    nextB.hidden = true; res.hidden = true; bub.classList.remove("is-ok", "is-ng");
    bub.classList.remove("qz-pop"); void bub.offsetWidth; bub.classList.add("qz-pop");
    requestAnimationFrame(fit); setTimeout(fit, 120);
  }
  function answer(i, btn) {
    if (answered) return; answered = true; clearTimeout(thinkT);
    var q = set[k], ok = i === q.answer;
    if (ok) score++;
    runN++; if (ok) runOk++; saveRun();
    var st = stat(), before = st.a || 0; st.a = before + 1; st.ms = st.ms || []; if (ok) st.ok = (st.ok || 0) + 1;
    snd("tap"); setTimeout(function () { snd(ok ? "ok" : "ng"); }, 110);
    Object.keys(window.QZ_MILESTONE || {}).forEach(function (m) { m = +m; if (before < m && st.a >= m && st.ms.indexOf(m) < 0) { st.ms.push(m); msHit = m; } });
    saveStat(st);
    var m2 = deco.querySelector(".qd-m2"); if (m2 && ok) { m2.textContent = st.ok; m2.parentNode.classList.remove("is-up"); void m2.offsetWidth; m2.parentNode.classList.add("is-up"); }
    [].slice.call(ch.children).forEach(function (b, j) {
      b.disabled = true;
      if (j === q.answer) b.classList.add("is-right");
      else if (j === i) b.classList.add("is-wrong");
      else b.classList.add("is-off");
    });
    buds[k].classList.add(ok ? "is-ok" : "is-ng"); buds[k].classList.remove("is-now");
    streak = ok ? streak + 1 : 0;
    setOji(ok ? ((q.level === "むずかしい" || streak >= 3) ? "surprise" : "ok") : "ng");
    setTimeout(function () { if (answered && res.hidden && set[k] === q) { setOji("explain"); snd("explain"); fit(); } }, 1600);
    bub.classList.add(ok ? "is-ok" : "is-ng");
    bl.textContent = pick(ok ? Q.call_ok : Q.call_ng);
    bq.textContent = ok ? q.explain_ok : q.explain_ng;
    if (ok) { burst(btn, 18); burst(buds[k], 8); }
    nextB.textContent = k < N - 1 ? "次の問題へ ▶" : "結果を見る ▶"; nextB.hidden = false;
    requestAnimationFrame(fit); setTimeout(fit, 120);
    try { nextB.focus({ preventScroll: true }); } catch (e) {}
  }
  function burst(from, n) {
    var r = from.getBoundingClientRect();
    for (var j = 0; j < n; j++) {
      var p = el("i", "qz-petal", document.body); p.style.left = (r.left + r.width / 2) + "px"; p.style.top = (r.top + r.height / 2) + "px";
      var a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 90;
      p.animate([{ transform: "translate(0,0) rotate(0) scale(.6)", opacity: 1 }, { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px) rotate(" + (Math.random() * 540) + "deg) scale(1)", opacity: 0 }], { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = (function (x) { return function () { x.remove(); }; })(p);
    }
  }
  function finish() {
    remember(set.map(function (q) { return q.id; })); clearTimeout(thinkT);
    ch.hidden = true; nextB.hidden = true;
    buds.forEach(function (b) { b.classList.remove("is-now"); });
    var perfect = score === N;
    var ms0 = msHit;
    bgmMode("result"); snd("drumroll");
    setTimeout(function () { if (!res.hidden) { snd(perfect ? "perfect" : (score === 0 ? "sad" : (score <= 2 ? "fan1" : (score <= 4 ? "fan2" : "fan3")))); if (score) setTimeout(function () { snd("shine"); }, 500); } }, 1700);
    setOji(perfect ? "perfect" : (score === 0 ? "sad" : (score <= 2 ? "shy" : "clap")));
    if (perfect || ms0) { clearTimeout(thinkT); thinkT = setTimeout(function () { if (!res.hidden) { setOji(ms0 && !perfect ? "cheer" : "dance"); fit(); } }, perfect ? 3200 : 2400); }
    bl.textContent = perfect ? "全問正解〜！" : "けっか発表〜！";
    bq.textContent = pick(Q.result[String(score)] || ["またあそぼうね〜！"]);
    if (msHit && window.QZ_MILESTONE[msHit]) { var ms = el("span", "qz-ms", null, pick(window.QZ_MILESTONE[msHit])); bq.appendChild(document.createElement("br")); bq.appendChild(ms); msHit = null; }
    bub.classList.remove("is-ok", "is-ng");
    res.hidden = false; res.innerHTML = "";
    res.setAttribute("data-score", score);
    var cnt = el("p", "qz-count", res); cnt.innerHTML = '<span class="qz-of">' + N + '問中</span><b class="qz-sc">0</b><span class="qz-of">問 正解</span>';
    var sc = cnt.querySelector(".qz-sc"), t0 = 0;
    (function up(n) { sc.textContent = n; if (n < score) setTimeout(function () { up(n + 1); }, 260); else if (score) sc.classList.add("is-done"); })(0);
    if (runN > N) el("p", "qz-run", res, "これまで " + runN + "問中 " + runOk + "問 正解");
    var row = el("div", "qz-garden", res);
    for (var j = 0; j < N; j++) { var f = el("span", "qz-flower" + (j < score ? " is-bloom" : ""), row); f.style.animationDelay = (0.2 + j * 0.26) + "s"; }
    if (perfect) {
      var gift = el("div", "qz-gift", res); gift.innerHTML = '<img src="assets/img/emoji/emo_hibiscus.webp" alt="" width="96" height="96"><span>ハイビスカス、どうぞ〜！</span>';
      setTimeout(function () { burst(gift.querySelector("img"), 30); }, 1500);
    }
    var bt = el("div", "qz-btns", res);
    var again = el("button", "qz-again", bt, "つづけて5問 ▶"); again.type = "button";
    again.addEventListener("click", function () { cheerNext = true; deco._cont = true; start(); });
    var reset = el("button", "qz-reset", bt, "最初から ↻"); reset.type = "button";
    reset.addEventListener("click", function () { runN = 0; runOk = 0; saveRun(); start(); });
    fillDeco("result");
    requestAnimationFrame(fit); setTimeout(fit, 150);
  }
  nextB.addEventListener("click", function () { k++; if (k < N) show(); else finish(); });
  function start(ids) { streak = 0; set = Array.isArray(ids) ? ids.map(function (i) { return Q.questions[i]; }) : draw(); k = 0; score = 0; buds.forEach(function (b) { b.className = "qz-bud"; }); show(); }
  start();
  window.addEventListener("oji:popopen", function (e) { if (e.detail && e.detail.id === "quiz") { if (!res.hidden) start(); setTimeout(fit, 80); setTimeout(fit, 500); } });
  window.addEventListener("resize", function () { setTimeout(fit, 60); });
  setInterval(function () { if (!host.hidden) aimTail(); }, 250);
  window.__quiz41 = { start: start, set: function () { return set; }, k: function () { return k; }, score: function () { return score; }, answer: function (i) { var b = ch.children[i]; if (b) b.click(); }, next: function () { nextB.click(); }, finishWith: function (s) { set = draw(); score = s; finish(); }, fit: fit, data: Q, run: function () { return { n: runN, ok: runOk }; }, cont: function () { var b = res.querySelector(".qz-again"); if (b) b.click(); }, reset: function () { var b = res.querySelector(".qz-reset"); if (b) b.click(); }, milestone: function (m) { msHit = m; }, seen: recent };
})();
