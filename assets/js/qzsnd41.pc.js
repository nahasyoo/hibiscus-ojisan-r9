/* 第41版 5)：クイズのページだけのBGMと効果音。
   BGM：Drive の「ハイビスカスおじさんのテーマ①」（出題中）と「ハイビスカスおじさんのテーマ ②」（結果発表）。HPのテーマ曲とは曲調が違う別バージョン。
   効果音：この版のために作った自作音（商用可・クレジット不要）。音ボタン（ミュート）に従い、最初のタップから鳴る（iPhone の自動再生制限のため） */
(function () {
  var BGM = { play: "assets/audio/quiz/qz_bgm_play.mp3", result: "assets/audio/quiz/qz_bgm_result.mp3" };
  var SRC = {don: "assets/audio/quiz/sfx_don.mp3", tap: "assets/audio/quiz/sfx_tap.mp3", ok: "assets/audio/quiz/sfx_ok.mp3", ng: "assets/audio/quiz/sfx_ng.mp3", explain: "assets/audio/quiz/sfx_explain.mp3", drumroll: "assets/audio/quiz/sfx_drumroll.mp3", fan1: "assets/audio/quiz/sfx_fan1.mp3", fan2: "assets/audio/quiz/sfx_fan2.mp3", fan3: "assets/audio/quiz/sfx_fan3.mp3", perfect: "assets/audio/quiz/sfx_perfect.mp3", shine: "assets/audio/quiz/sfx_shine.mp3", cont: "assets/audio/quiz/sfx_cont.mp3", sad: "assets/audio/quiz/sfx_sad.mp3"};
  var SFX = Object.keys(SRC);
  var BGM_VOL = 0.42, SFX_VOL = 0.3;
  var tracks = {}, mode = "play", on = false, pool = {};
  function track(m) {
    if (!tracks[m]) { var a = new Audio(); a.src = BGM[m]; a.loop = true; a.preload = "auto"; a.volume = 0; tracks[m] = a; }
    return tracks[m];
  }
  function wanted() { return !!(window.__hpQuizBgm && window.__hpQuizBgm.wanted()); }
  function fade(a, to, ms, done) {
    clearInterval(a._f); var from = a.volume, t0 = Date.now();
    a._f = setInterval(function () { var k = Math.min(1, (Date.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k >= 1) { clearInterval(a._f); if (done) done(); } }, 40);
  }
  function playCur() {
    if (!on || !wanted()) return;
    var a = track(mode);
    Object.keys(tracks).forEach(function (m) { var b = tracks[m]; if (b !== a && !b.paused) fade(b, 0, 300, function () { b.pause(); }); });
    if (a.paused) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
    fade(a, BGM_VOL, 700);
    setTimeout(function () { if (window.__hpQuizBgm) window.__hpQuizBgm.render(); }, 120);
  }
  function stopAll() {
    Object.keys(tracks).forEach(function (m) { var b = tracks[m]; if (!b.paused) fade(b, 0, 300, function () { b.pause(); }); });
  }
  function sfx(name) {
    if (!wanted() || SFX.indexOf(name) < 0) return;
    var list = pool[name] || (pool[name] = []), a = null;
    for (var i = 0; i < list.length; i++) if (list[i].paused || list[i].ended) { a = list[i]; break; }
    if (!a) { if (list.length >= 3) return; a = new Audio(SRC[name]); list.push(a); }
    try { a.currentTime = 0; } catch (e) {}
    a.volume = SFX_VOL; var p = a.play(); if (p && p.catch) p.catch(function () {});
  }
  function hardPause() {
    var st = { mode: mode, on: on, times: {} };
    Object.keys(tracks).forEach(function (m) {
      var b = tracks[m];
      clearInterval(b._f);
      st.times[m] = { t: b.currentTime || 0, playing: !b.paused && !b.ended };
      try { b.pause(); } catch (e) {}
    });
    Object.keys(pool).forEach(function (name) {
      (pool[name] || []).forEach(function (a) { try { a.pause(); } catch (e) {} });
    });
    return st;
  }
  function hardResume(st) {
    if (!st || !st.on || !wanted()) return;
    on = true;
    if (st.mode && BGM[st.mode]) mode = st.mode;
    var t = st.times && st.times[mode];
    var a = track(mode);
    if (t && t.playing) {
      try { a.currentTime = t.t || 0; } catch (e) {}
    }
    playCur();
  }
  function allPaused() {
    var bgmOk = Object.keys(tracks).every(function (m) { return tracks[m].paused || tracks[m].ended; });
    var sfxOk = Object.keys(pool).every(function (name) { return (pool[name] || []).every(function (a) { return a.paused || a.ended; }); });
    return bgmOk && sfxOk;
  }
  window.__qzSnd = {
    bgmOn: function () { on = true; playCur(); },
    bgmOff: function () { on = false; stopAll(); },
    mode: function (m) { if (BGM[m] && m !== mode) { mode = m; playCur(); } return mode; },
    sfx: sfx,
    playing: function () { return Object.keys(tracks).some(function (m) { return !tracks[m].paused; }); },
    hardPause: hardPause,
    hardResume: hardResume,
    allPaused: allPaused,
    _els: function () {
      var out = [];
      Object.keys(tracks).forEach(function (m) { out.push(tracks[m]); });
      Object.keys(pool).forEach(function (name) { (pool[name] || []).forEach(function (a) { out.push(a); }); });
      return out;
    },
    list: function () { return { bgm: BGM, sfx: SFX.map(function (n) { return SRC[n]; }) }; }
  };
  function isQuiz() { return document.body.getAttribute("data-pop") === "quiz" && document.body.classList.contains("pop-open"); }
  function sync() { if (window.__hpQuizBgm) window.__hpQuizBgm.hold(isQuiz()); }
  window.addEventListener("oji:popopen", function (e) { if (e.detail && e.detail.id === "quiz") { mode = "play"; if (window.__hpQuizBgm) window.__hpQuizBgm.hold(true); } else sync(); });
  new MutationObserver(function () { sync(); /* 閉じた操作と同じ流れで鳴らし直す（iPhone の自動再生制限） */ }).observe(document.body, { attributes: true, attributeFilter: ["data-pop", "class"] });
  /* iPhone：止められていたら、クイズの中の最初のタップで鳴らし直す */
  document.addEventListener("pointerdown", function () { if (isQuiz() && on && wanted() && !window.__qzSnd.playing()) playCur(); }, true);
})();
