/* 第41版hotfix：LINEの中ブラウザを閉じても音が鳴り続けないようにする。
   画面が隠れた・pagehide・freeze で、ページ内のすべての audio/video と
   new Audio() で作った音・AudioContext を止める。戻ったら、元々鳴っていたものだけ、
   消音の人は消音のまま、続きから再開する。 */
(function () {
  "use strict";
  if (window.__hpQuiet) return;
  var tracked = [];
  function track(m) {
    if (!m || tracked.indexOf(m) >= 0) return m;
    tracked.push(m);
    return m;
  }
  var NativeAudio = window.Audio;
  if (NativeAudio && !NativeAudio.__hp41q) {
    function HookedAudio(src) {
      var a = src !== undefined ? new NativeAudio(src) : new NativeAudio();
      track(a);
      return a;
    }
    HookedAudio.prototype = NativeAudio.prototype;
    try { Object.setPrototypeOf(HookedAudio, NativeAudio); } catch (e) {}
    HookedAudio.__hp41q = true;
    window.Audio = HookedAudio;
  }
  if (!window.__hpCtx) window.__hpCtx = [];
  function hookAC(name) {
    var Native = window[name];
    if (!Native || Native.__hp41q) return;
    function Hooked(opts) {
      var c = opts !== undefined ? new Native(opts) : new Native();
      window.__hpCtx.push(c);
      return c;
    }
    Hooked.prototype = Native.prototype;
    try { Object.setPrototypeOf(Hooked, Native); } catch (e) {}
    Hooked.__hp41q = true;
    window[name] = Hooked;
  }
  hookAC("AudioContext");
  hookAC("webkitAudioContext");

  function allMedia() {
    var out = [], seen = [];
    function add(m) {
      if (!m || seen.indexOf(m) >= 0) return;
      seen.push(m); out.push(m);
    }
    tracked.forEach(add);
    if (document && document.querySelectorAll) {
      document.querySelectorAll("audio, video").forEach(add);
    }
    return out;
  }
  function soundWanted() {
    try { if (localStorage.getItem("hibiscus-hp-sound") === "off") return false; } catch (e) {}
    try {
      if (window.__hpQuizBgm && typeof window.__hpQuizBgm.wanted === "function") {
        return !!window.__hpQuizBgm.wanted();
      }
    } catch (e2) {}
    return true;
  }

  var quiet = false, mem = null;
  function onHide() {
    if (quiet) return;
    quiet = true;
    var rec = { media: [], ctx: [] };
    allMedia().forEach(function (m) {
      var s = { el: m, playing: !m.paused && !m.ended, muted: !!m.muted, t: 0 };
      try { s.t = m.currentTime || 0; } catch (e) {}
      rec.media.push(s);
      try { m.pause(); } catch (e2) {}
    });
    (window.__hpCtx || []).forEach(function (c) {
      if (c && c.state === "running") {
        rec.ctx.push(c);
        try {
          var p = c.suspend();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      }
    });
    mem = rec;
  }
  function onShow() {
    if (!quiet) return;
    if (document.hidden || document.visibilityState === "hidden") return;
    quiet = false;
    var rec = mem || { media: [], ctx: [] };
    mem = null;
    var wanted = soundWanted();
    rec.media.forEach(function (s) {
      if (!s.playing || !s.el) return;
      /* 消音の動画（飾り）は再開。音が出るものは、消音設定の人には再開しない */
      if (!s.muted && !wanted) return;
      try {
        var p = s.el.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    });
    if (wanted) {
      rec.ctx.forEach(function (c) {
        try {
          var p = c.resume();
          if (p && p.catch) p.catch(function () {});
        } catch (e2) {}
      });
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden || document.visibilityState === "hidden") onHide();
    else onShow();
  });
  window.addEventListener("pagehide", onHide);
  window.addEventListener("freeze", onHide);
  window.addEventListener("pageshow", onShow);
  window.addEventListener("resume", onShow);

  window.__hpQuiet = {
    pause: onHide,
    resume: onShow,
    isQuiet: function () { return quiet; },
    snapshot: function () {
      return {
        quiet: quiet,
        hidden: !!document.hidden,
        vis: document.visibilityState,
        wanted: soundWanted(),
        media: allMedia().map(function (m) {
          var src = "";
          try { src = (m.currentSrc || m.src || ""); } catch (e) {}
          return { id: m.id || "", src: src.slice(-48), tag: m.tagName, paused: !!m.paused, muted: !!m.muted, ended: !!m.ended };
        }),
        ctx: (window.__hpCtx || []).map(function (c) { return c && c.state; })
      };
    }
  };
})();
