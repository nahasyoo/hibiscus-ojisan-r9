(function () {
  "use strict";
  /* 第42版 F：AudioContext を覚えておき、画面が隠れたら suspend する */
  if (!window.__hpCtx) window.__hpCtx = [];
  function hookAC(name) {
    var Native = window[name];
    if (!Native || Native.__hp42) return;
    function Hooked() {
      var c = new Native(arguments.length ? arguments[0] : undefined);
      window.__hpCtx.push(c);
      return c;
    }
    Hooked.prototype = Native.prototype;
    try { Object.setPrototypeOf(Hooked, Native); } catch (e) {}
    Hooked.__hp42 = true;
    window[name] = Hooked;
  }
  hookAC("AudioContext");
  hookAC("webkitAudioContext");

  document.documentElement.classList.add("js");

  var TARGET = Date.parse(window.HP_CONFIG && window.HP_CONFIG.target);
  var STORAGE_KEY = "hibiscus-hp-sound";
  var HINT_KEY = "hibiscus-hp-hint";
  var LOOP_FADE = 0.9;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isLocal = document.documentElement.getAttribute("data-local") === "1";
  var isEpisode = document.body && document.body.classList.contains("page-episode");

  function isLitePlayback() {
    try {
      if (window.matchMedia("(max-width: 768px)").matches) return true;
    } catch (err) {}
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      if (conn.saveData) return true;
      var typ = String(conn.effectiveType || "").toLowerCase();
      if (typ === "slow-2g" || typ === "2g" || typ === "3g") return true;
    }
    return false;
  }
  var lite = isLitePlayback();

  var gestured = false;
  var pageQuiet = false;
  var quietMem = null;
  var soundWanted = localStorage.getItem(STORAGE_KEY) !== "off";
  var autoplayBlocked = false;
  var bgmStarted = false;
  var loopFading = false;
  var fullHoldingBgm = false;
  var activeDistrict = null;
  var bgmTarget = 1;
  /* 第42版：ホームのBGM（テーマ曲のくり返し）の音量。ふだんの1.0を0.75に（やすさん 12/5「メインのbgmの音量を少し下げて」）。曲そのもの・クイズBGM・動画・テーマ曲ボタンの音量は変えない */
  var BGM_HOME_VOL = 0.75;

  var bgm = document.getElementById("bgm");
  // 第34版（係長検算②）：入口が出ているときは、曲を先に読み込んでおく（初回だけ「参加」から鳴り出すまで約1.5秒かかっていたため）
  setTimeout(function () {
    var g = document.getElementById("gate");
    if (!bgm || !g || g.hidden || getComputedStyle(g).display === "none") return;
    try { bgm.preload = "auto"; ensureSrc(bgm); } catch (e) {}
  }, 0);
  var toggle = document.getElementById("sound-toggle");
  var hint = document.getElementById("sound-hint");
  var mainVideo = document.getElementById("episode-main") || document.getElementById("full-pv");

  function mediaCandidates(el) {
    if (!el) return [];
    var file = el.getAttribute("data-file") || "";
    var src = el.getAttribute("data-src") || el.getAttribute("src") || "";
    var out = [];
    if (isLocal && file) out.push(file);
    if (src && out.indexOf(src) < 0) out.push(src);
    if (file && out.indexOf(file) < 0) out.push(file);
    return out;
  }

  function ensureSrc(el) {
    if (!el) return "";
    if (el.getAttribute("src") && el.currentSrc) return el.currentSrc || el.getAttribute("src");
    var list = mediaCandidates(el);
    if (!list.length) return "";
    el.setAttribute("src", list[0]);
    if (list.length > 1 && !el._fallbackBound) {
      el._fallbackBound = true;
      el.addEventListener("error", function () {
        var current = el.getAttribute("src") || "";
        var i = list.indexOf(current);
        if (i >= 0 && i < list.length - 1) {
          el.setAttribute("src", list[i + 1]);
          if (typeof el.load === "function") el.load();
        }
      });
    }
    return el.getAttribute("src");
  }

  function showFallback(el, file) {
    var box = el && el.parentNode && el.parentNode.querySelector(".media-fallback");
    if (!box) return;
    box.hidden = false;
    box.textContent =
      "映像ファイルが見つかりませんでした。同じフォルダに「" +
      (file || "") +
      "」を置いてから、このページを開き直してください。";
  }

  function fadeTo(el, target, ms, done) {
    if (!el) { if (done) done(); return; }
    if (el._fadeRaf) cancelAnimationFrame(el._fadeRaf);
    var start = typeof el.volume === "number" ? el.volume : 0;
    var t0 = performance.now();
    bgmTarget = target;
    function step(now) {
      var p = ms <= 0 ? 1 : Math.min(1, (now - t0) / ms);
      el.volume = Math.max(0, Math.min(1, start + (target - start) * p));
      if (p < 1) el._fadeRaf = requestAnimationFrame(step);
      else if (done) done();
    }
    el._fadeRaf = requestAnimationFrame(step);
  }

  function setBgmState(state) {
    if (bgm) bgm.setAttribute("data-state", state);
  }

  function isBgmAudible() {
    /* 第35版（係長の注意①）：表示は「曲が実際に鳴っているか」（再生中・止まっていない・音を止める途中でない）で決める */
    if (qzHold && soundWanted && window.__qzSnd && window.__qzSnd.playing()) return true;
    return !!(
      bgm &&
      !bgm.paused &&
      !bgm.ended &&
      soundWanted &&
      (bgm.currentSrc || bgm.src)
    );
  }

  function isVideoAudible() {
    /* 第35版：動画はいつも消音なので、音ボタンの表示はテーマ曲だけで決める */
    /* 第41版：動画の音を出しているあいだは「音あり」 */
    if (vidHeld && !vidHeld.paused && !vidHeld.muted) return true;
    return false && !!(
      mainVideo &&
      !mainVideo.paused &&
      !mainVideo.ended &&
      !mainVideo.muted &&
      (mainVideo.currentSrc || mainVideo.src)
    );
  }

  function isSoundOn() {
    return isBgmAudible() || isVideoAudible();
  }

  function renderToggle() {
    var on = isSoundOn();
    var showHint = soundWanted && !on && autoplayBlocked && !document.documentElement.classList.contains("gate-on") && localStorage.getItem(HINT_KEY) !== "done";
    if (toggle) {
      toggle.classList.toggle("is-off", !on);
      /* 第33版（係長の第32版検算）：aria-pressed は使わない。名前は見える文字と同じ。
         第34版（主任③）：アイコンは今の状態（消音／音あり）、文字は押した結果「音を出す」／「音を止める」。トップと第1回ページで同じ */
      toggle.removeAttribute("aria-pressed");
      toggle.setAttribute("aria-label", on ? "音を止める" : "音を出す");
      toggle.setAttribute("title", on ? "音を止める" : "音を出す");
    }
    var dock = document.getElementById("sound-dock");
    if (dock) {
      /* 第32版（主任①）：状態ではなく「押すと何をするか」を書く。見える文字＝aria-label＝title。aria-pressed は使わない。 */
      var act = on ? "音を止める" : "音を出す";
      dock.classList.toggle("is-off", !on);
      dock.removeAttribute("aria-pressed");
      dock.setAttribute("aria-label", act);
      dock.setAttribute("title", act);
      var dcap = dock.querySelector(".sd-cap");
      if (dcap && dcap.textContent !== act) dcap.textContent = act;
    }
    var capEl = document.getElementById("st-cap");
    if (capEl) { var cap = on ? "♪ 音を止める" : "♪ 音を出す"; if (capEl.textContent !== cap) capEl.textContent = cap; }
    if (hint) hint.hidden = !showHint;
  }

  function afterHeroPlaying(cb) {
    var v = document.getElementById("slot-hero"), done = false;
    function go() { if (done) return; done = true; try { cb(); } catch (e) {} }
    if (!v || reduceMotionBgm() || (!v.paused && v.currentTime > 0.02 && v.readyState >= 3)) { go(); return; }
    v.addEventListener("playing", function () { setTimeout(go, 60); }, { once: true });
    /* 「playing」を取り逃がしたときのため、動画が実際に進んだかを50msごとにも見る */
    var n = 0, iv = setInterval(function () {
      n++;
      if (done || n > 30) { clearInterval(iv); return; }
      if (!v.paused && v.currentTime > 0.02) { clearInterval(iv); setTimeout(go, 60); }
    }, 50);
    setTimeout(go, 1500);
  }
  function reduceMotionBgm() { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  var qzHold = false, qzSavedT = 0; /* 第41版 5)：クイズのページだけ別のBGM（qzsnd41.js）。開いているあいだはテーマ曲を止めておく */
  function startBgm() {
    if (pageQuiet) return; /* 画面が隠れているあいだは始めない（LINEの中ブラウザを閉じたあと鳴り続けない） */
    if (qzHold) { if (soundWanted && window.__qzSnd) window.__qzSnd.bgmOn(); renderToggle(); return; }
    if (!bgm || !soundWanted || fullHoldingBgm) return;
    ensureSrc(bgm);
    if (!bgmStarted) {
      bgm.volume = 0;
      bgmStarted = true;
    }
    var p = bgm.play();
    if (p && p.then) {
      p.then(function () {
        autoplayBlocked = false;
        setBgmState("playing");
        renderToggle();
        /* 第43版：曲の再生はタップの操作のまま始める（音量0）。音が聞こえ始めるのは、背景動画が実際に進み始めてから（動画が先・曲があと）。動画が進まないときは1.5秒で曲だけ始める */
        afterHeroPlaying(function () { if (!bgm.paused) fadeTo(bgm, BGM_HOME_VOL, 800); });
      }).catch(function () {
        autoplayBlocked = true;
        bgmStarted = false;
        setBgmState("blocked");
        renderToggle();
      });
    } else if (bgm.paused) {
      autoplayBlocked = true;
      bgmStarted = false;
      setBgmState("blocked");
      renderToggle();
    } else {
      fadeTo(bgm, BGM_HOME_VOL, 800);
      setBgmState("playing");
      renderToggle();
    }
  }

  function pauseBgmForPv() {
    /* 第35版（係長の検算②）：動画はいつも消音。テーマ曲は、動画の再生中も止めない */
    renderToggle();
    return;
    if (!bgm || !bgmStarted) {
      fullHoldingBgm = true;
      renderToggle();
      return;
    }
    fullHoldingBgm = true;
    fadeTo(bgm, 0, 500, function () {
      if (fullHoldingBgm) {
        bgm.pause();
        setBgmState("paused-pv");
        renderToggle();
      }
    });
  }

  function resumeBgm() {
    fullHoldingBgm = false;
    if (soundWanted) startBgm();
    else renderToggle();
  }
  /* 第32版：ポップアップの動画を音ありで再生するあいだ、テーマ曲を止める（modal.js から呼ぶ） */
  window.__hpHoldBgm = function () { pauseBgmForPv(); };
  window.__hpResumeBgm = function () { if (fullHoldingBgm) resumeBgm(); };

  function stopBgm() {
    if (window.__qzSnd) window.__qzSnd.bgmOff();
    if (!bgm) return;
    fadeTo(bgm, 0, 400, function () {
      if (!soundWanted) {
        bgm.pause();
        setBgmState("off");
        renderToggle();
      }
    });
  }

  /* 第35版：動画はどれも、いつも消音（コントロールで消音を外されても、すぐ消音に戻す）。テーマ曲は止めない */
  function forceMute(e) {
    var v = e.target;
    if (!v || v.tagName !== "VIDEO") return;
    /* 第41版 意見11：再生中のお話の動画（BGMを止めて動画の音に切り替えた物）は消音に戻さない */
    if (typeof vidHeld !== "undefined" && vidHeld === v && soundWanted) return;
    if (!v.muted) v.muted = true;
    v.setAttribute("muted", "");
  }
  document.addEventListener("volumechange", forceMute, true);
  document.addEventListener("play", forceMute, true);
  document.addEventListener("playing", forceMute, true);
  if (bgm) {
    /* 第35版（係長の注意①）：曲が止まった・鳴り始めたら、そのたびに音ボタンの表示を直す */
    ["play", "playing", "pause", "ended", "emptied", "stalled", "error"].forEach(function (ev) { bgm.addEventListener(ev, function () { renderToggle(); }); });
  }
  if (bgm) {
    bgm.addEventListener("timeupdate", function () {
      if (loopFading || bgm.paused || fullHoldingBgm) return;
      if (bgm.duration && isFinite(bgm.duration) && bgm.currentTime >= bgm.duration - LOOP_FADE) {
        loopFading = true;
        fadeTo(bgm, 0, LOOP_FADE * 1000, function () {
          if (fullHoldingBgm || !soundWanted) {
            loopFading = false;
            renderToggle();
            return;
          }
          bgm.currentTime = 0;
          var p = bgm.play();
          if (p && p.catch) p.catch(function () {});
          fadeTo(bgm, BGM_HOME_VOL, LOOP_FADE * 1000, function () { loopFading = false; });
        });
      }
      renderToggle();
    });
    bgm.addEventListener("playing", function () {
      autoplayBlocked = false;
      renderToggle();
    });
    bgm.addEventListener("pause", renderToggle);
    bgm.addEventListener("error", function () {
      if (mediaCandidates(bgm).length <= 1) setBgmState("error");
      renderToggle();
    });
    setBgmState("idle");
  }

  /* countdown with tick motion */
  var root = document.getElementById("countdown");
  if (root) {
    var daysEl = root.querySelector('[data-unit="days"]');
    var hoursEl = root.querySelector('[data-unit="hours"]');
    var minutesEl = root.querySelector('[data-unit="minutes"]');
    var secondsEl = root.querySelector('[data-unit="seconds"]');
    function pad2(n) {
      n = String(n);
      return n.length < 2 ? "0" + n : n;
    }
    function setTick(el, val) {
      if (!el) return;
      if (el.hasAttribute("data-countup")) return; /* 第35版：数え上がりの間は待つ */
      if (el.textContent === val) return;
      el.textContent = val;
      if (!reduce) {
        el.classList.remove("is-tick");
        void el.offsetWidth;
        el.classList.add("is-tick");
      }
    }
    var END = Date.parse(window.HP_CONFIG && window.HP_CONFIG.end);
    function tick() {
      var lab = root.querySelector(".count-label");
      if (lab) { var nw = Date.now(), lt = nw < TARGET ? "開催まで" : (nw < END ? "研修会、開催中" : "ありがとうございました"); if (lab.textContent !== lt) lab.textContent = lt; }
      var diff = TARGET - Date.now();
      if (diff < 0) diff = 0;
      var total = Math.floor(diff / 1000);
      var days = Math.floor(total / 86400);
      var hours = Math.floor((total % 86400) / 3600);
      var minutes = Math.floor((total % 3600) / 60);
      var seconds = total % 60;
      setTick(daysEl, String(days));
      setTick(hoursEl, pad2(hours));
      setTick(minutesEl, pad2(minutes));
      setTick(secondsEl, pad2(seconds));
      var nw2 = Date.now();
      root.setAttribute(
        "aria-label",
        nw2 < TARGET ? "開催まで" + days + "日" + hours + "時間" + minutes + "分" + seconds + "秒"
          : (nw2 < END ? "研修会、開催中" : "ありがとうございました")
      );
    }
    tick();
    setInterval(tick, 1000);
  }

  /* catchphrase letters */
  function animateCatchphrase() {
    var el = document.getElementById("catchphrase");
    if (!el) return;
    var text = (window.HP_COPY && window.HP_COPY.catchphrase) || el.textContent || "";
    if (reduce || !text) {
      el.textContent = text;
      return;
    }
    el.textContent = "";
    el.setAttribute("aria-label", text);
    var lines = text.split("、");
    if (lines.length > 1) {
      lines[0] = lines[0] + "、";
    }
    var delay = 0, li, i, ch, next, buf, span, lineEl;
    for (li = 0; li < lines.length; li++) {
      lineEl = document.createElement("span");
      lineEl.className = "line";
      buf = "";
      for (i = 0; i < lines[li].length; i++) {
        ch = lines[li].charAt(i);
        buf += (ch === " " ? "\u00a0" : ch);
        next = lines[li].charAt(i + 1);
        if (next && "。、！？）」".indexOf(next) >= 0) continue;
        span = document.createElement("span");
        span.className = "ch";
        span.textContent = buf;
        span.style.animationDelay = (0.08 + delay * 0.07) + "s";
        lineEl.appendChild(span);
        buf = "";
        delay += 1;
      }
      el.appendChild(lineEl);
    }
  }

  animateCatchphrase();

  /* hero */
  var hero = document.getElementById("hero-video");
  if (hero) {
    if (reduce) {
      hero.removeAttribute("autoplay");
      hero.pause();
    } else {
      var hp = hero.play();
      if (hp && hp.catch) hp.catch(function () {});
    }
  }

  /* scroll reveal */
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  function publishedEpisodes() {
    var data = window.HP_EPISODES || {};
    var list = (data.episodes || []).filter(function (ep) { return ep && ep.published !== false; });
    list.sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); });
    return list;
  }

  function mediaFromTop(path) {
    if (!path) return "";
    if (!isEpisode) return path;
    return path.replace(/^episodes\/[^/]+\//, "");
  }

  /* episode page from the same data file */
  function fillEpisodePage() {
    if (!isEpisode) return;
    var id = document.body.getAttribute("data-episode") || "";
    if (!id) {
      var pm = (location.pathname || "").match(/episodes\/(\d+)/);
      if (pm) { id = pm[1]; document.body.setAttribute("data-episode", id); }
    }
    var items = publishedEpisodes();
    var ep = null;
    var idx = -1;
    items.forEach(function (e, i) {
      if (e.id === id) { ep = e; idx = i; }
    });
    if (!ep) return;

    var label = document.getElementById("ep-label");
    var month = document.getElementById("ep-month");
    var title = document.getElementById("ep-title");
    var lead = document.getElementById("ep-lead");
    if (label && ep.label) label.textContent = ep.label;
    if (month) {
      if (ep.month) { month.hidden = false; month.textContent = ep.month; }
      else { month.hidden = true; month.textContent = ""; }
    }
    if (title && ep.title) title.textContent = ep.title;
    if (lead && ep.lead) {
      if (ep.lead === "全編（約2分41秒）と、5つの圏域の抜粋。") {
        lead.innerHTML = "全編（約2分41秒）と、<wbr><span class=\"phrase-keep\">5つの圏域の抜粋。</span>";
      } else {
        lead.innerHTML = String(ep.lead).replace(/([。、])/g, "$1<wbr>");
      }
    }
    document.title = (ep.label || "回") + "｜" + ((window.HP_COPY && window.HP_COPY.catchphrase) || "かき回せ、悩みなんて。");

    if (mainVideo && ep.video) {
      mainVideo.setAttribute("data-src", mediaFromTop(ep.video));
      if (ep.poster) mainVideo.setAttribute("poster", mediaFromTop(ep.poster));
    }

    var distRoot = document.getElementById("districts");
    if (distRoot && ep.districts && ep.districts.length) {
      distRoot.hidden = false;
      distRoot.textContent = "";
      var head = document.createElement("div");
      head.className = "section-head";
      var h2 = document.createElement("h2");
      h2.textContent = "圏域の抜粋";
      var p = document.createElement("p");
      p.className = "section-lead";
      p.innerHTML = "映像は無音です。<wbr>スクロールしても<wbr>テーマ曲は<wbr>止まりません。";
      head.appendChild(h2);
      head.appendChild(p);
      distRoot.appendChild(head);

      var ul = document.createElement("ul");
      ul.className = "district-list";
      ep.districts.forEach(function (d) {
        var li = document.createElement("li");
        var dh = document.createElement("div");
        dh.className = "district-head";
        var h3 = document.createElement("h3");
        h3.textContent = d.name || "";
        var dur = document.createElement("span");
        dur.className = "district-dur";
        dur.textContent = d.duration || "";
        dh.appendChild(h3);
        dh.appendChild(dur);
        li.appendChild(dh);
        if (d.munis && d.munis.length) {
          var mun = document.createElement("p");
          mun.className = "district-muni";
          d.munis.forEach(function (name) {
            var s = document.createElement("span");
            s.textContent = name;
            mun.appendChild(s);
          });
          li.appendChild(mun);
        }
        var wrap = document.createElement("div");
        wrap.className = "district-media";
        var v = document.createElement("video");
        v.className = "js-district";
        v.muted = true;
        v.setAttribute("muted", "");
        v.setAttribute("playsinline", "");
        v.setAttribute("loop", "");
        v.setAttribute("preload", "none");
        v.setAttribute("data-src", mediaFromTop(d.src));
        var poster = d.poster || (d.src ? String(d.src).replace(/\.mp4$/i, ".jpg") : "");
        if (poster) v.setAttribute("poster", mediaFromTop(poster));
        wrap.appendChild(v);
        var fb = document.createElement("p");
        fb.className = "media-fallback";
        fb.hidden = true;
        wrap.appendChild(fb);
        li.appendChild(wrap);
        ul.appendChild(li);
      });
      distRoot.appendChild(ul);
      if (ep.districtNote) {
        var note = document.createElement("p");
        note.className = "district-note";
        if (ep.districtNote === "県内を、北部・中部・南部・宮古・八重山の5つの圏域に分けています。区分は、広域行政圏を単位とする二次医療圏に準拠しています（第8次沖縄県医療計画 第3章 表2）。久米島町・慶良間（渡嘉敷村・座間味村）・粟国村・渡名喜村・北大東村・南大東村は南部、伊江村・伊平屋村・伊是名村は北部、多良間村は宮古、竹富町・与那国町は八重山に含めています。映像は各圏域の短い抜粋で、音はありません。") {
          note.innerHTML = "県内を、北部・中部・南部・<span class=\"phrase-keep\">宮古</span>・八重山の5つの圏域に分けています。<br>"
            + "区分は、<wbr><span class=\"phrase-keep\">広域行政圏</span>を単位とする<wbr><span class=\"phrase-keep\">二次医療圏</span>に<wbr><span class=\"phrase-keep\">準拠しています（</span><wbr><span class=\"phrase-keep\">第8次沖縄県医療計画</span> <span class=\"phrase-keep\">第3章&nbsp;表2）。</span><br>"
            + "久米島町・<span class=\"phrase-keep\">慶良間（渡嘉敷村・座間味村）</span>・粟国村・渡名喜村・<span class=\"phrase-keep\">北大東村</span>・<span class=\"phrase-keep\">南大東村</span>は南部、<wbr>"
            + "伊江村・伊平屋村・伊是名村は北部、多良間村は<span class=\"phrase-keep\">宮古</span>、竹富町・与那国町は八重山に含めています。<wbr>"
            + "映像は各圏域の短い抜粋で、音はありません。";
        } else {
          note.innerHTML = String(ep.districtNote).replace(/([。、])/g, "$1<wbr>");
        }
        distRoot.appendChild(note);
      }
      /* 圏域ブロック全体に reveal を付けたままだと、高さの12%が見えるまで透明度0のままになり、動画の下が無地に見える */
      distRoot.classList.add("is-in");
    }

    var nav = document.getElementById("ep-nav");
    if (nav) {
      nav.textContent = "";
      /* items is newest-first, so previous published is idx-1? 
         For reading order, 第1回 is oldest = last in newest-first array.
         "前の回" = older = higher index, "次の回" = newer = lower index. */
      var older = items[idx + 1];
      var newer = items[idx - 1];
      if (older) {
        var a1 = document.createElement("a");
        a1.href = older.href;
        a1.textContent = "前の回：" + (older.label || "") + (older.title ? " " + older.title : "");
        nav.appendChild(a1);
      }
      if (newer) {
        var a2 = document.createElement("a");
        a2.href = newer.href;
        a2.textContent = "次の回：" + (newer.label || "") + (newer.title ? " " + newer.title : "");
        nav.appendChild(a2);
      }
      if (!older && !newer) nav.hidden = true;
    }
  }

    fillEpisodePage();

    /* 第26版：下へスクロール中は音ボタンを隠し、上へ戻すと出す。ページ先頭付近では常に出す（トップ・第1回とも） */
    (function () {
      var lastY = window.scrollY || 0;
      var ticking = false;
      var TOP = 8; /* 第39版：20〜40px のスクロールで題にかからないよう、もう少し早く隠す */
      function apply() {
        ticking = false;
        var y = window.scrollY || 0;
        var nearTop = y <= TOP;
        if (nearTop) {
          document.body.classList.remove("sound-is-away");
        } else {
          /* 先頭付近以外では、上へ戻した直後も出さない（本文に重なるため） */
          document.body.classList.add("sound-is-away");
        }
        lastY = y;
        if (document.body.classList.contains("page-episode")) {
          document.body.classList.toggle("ep-sound-compact", window.innerWidth <= 899 && y > 8);
        }
        var st = document.getElementById("sound-toggle");
        var away = document.body.classList.contains("sound-is-away");
        if (st) {
          st.setAttribute("aria-hidden", away ? "true" : "false");
          if (away) st.setAttribute("tabindex", "-1");
          else st.removeAttribute("tabindex");
        }
        /* 先頭以外では右下の小さな音ボタンを出し、キーボードでも止められるようにする */
        var dock = document.getElementById("sound-dock");
        if (dock) dock.hidden = !away;
        /* 第1回ページにも、中ほどで先頭へ戻るボタンを出す */
        var back = document.getElementById("back-top");
        if (document.body.classList.contains("page-episode") && back) {
          var showBack = y > 80;
          if (back.hidden === showBack) back.hidden = !showBack;
          document.body.classList.toggle("has-back-top", !back.hidden);
        }
        placeDock();
        window.clearTimeout(dockSettle);
        dockSettle = window.setTimeout(function () { placeDock(); }, 420);
      }
      var dockSettle = 0;
      /* 第32版：「はじめに戻る」と小さな音ボタンを、どちらも本文の文字に1字もかからない場所へ置く。
         ・文字の矩形は、見えている文字に加え、閉じた「出典を開く」の中身など、座標だけある文字も含める（係長の測り方に合わせる）。
         ・先に「はじめに戻る」を置き（ふつうの形 → 丸い「↑」44×44 → 置けなければ隠す）、
           次に音ボタンを「はじめに戻る」から16px以上離して置く（ふつうの形 → 丸い「♪」32×32 → 置けなければ隠す）。
         ・画面の左右の端から12px以上、下の端から16px以上、上の端から12px以上あける（端のジェスチャーとぶつからないように）。 */
      var dockTimer = 0, dockLast = 0;
      function scheduleDock() {
        var now = Date.now();
        if (dockTimer) return;
        var wait = Math.max(0, 90 - (now - dockLast));
        dockTimer = window.setTimeout(function () { dockTimer = 0; dockLast = Date.now(); placeDock(); }, wait);
      }
      function textRects(vw, vh) {
        var out = [];
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
        var rng = document.createRange();
        var n;
        while ((n = walker.nextNode())) {
          if (!/\S/.test(n.nodeValue)) continue;
          var el = n.parentElement;
          if (!el || el.closest("script,style,noscript,#sound-dock,#back-top,[hidden]")) continue;
          rng.selectNodeContents(n);
          var rs = rng.getClientRects();
          for (var i = 0; i < rs.length; i++) {
            var r = rs[i];
            if (r.width < 1 || r.height < 1) continue;
            if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
            out.push([r.left, r.top, r.right, r.bottom]);
          }
        }
        /* 第34版（主任：320の一覧でカードの角と「花のカウント」の見出しにかかっていた。最後のおじさんの足元にもかかっていた）：
           文字に加え、一覧のカード・見出しの箱・見えている立ち姿の上にも置かない。置けなければ丸いアイコンだけ → 隠す */
        var boxes = document.querySelectorAll(".dl-card, .dl-head, h1, h2, h3, .oj-stand:not(.is-away) img, .hero-toc, .hero-toc a, .toc-ep, .toc-more, .er-sound");
        for (var b2 = 0; b2 < boxes.length; b2++) {
          var q2 = boxes[b2].getBoundingClientRect();
          if (q2.width < 2 || q2.height < 2 || q2.bottom < 0 || q2.top > vh) continue;
          if (boxes[b2].closest("[hidden], dialog:not([open])")) continue;
          var c2 = getComputedStyle(boxes[b2]);
          if (c2.visibility === "hidden" || c2.display === "none") continue;
          out.push([q2.left, q2.top, q2.right, q2.bottom]);
        }
        /* ハイビスカスの飾りの上にも置かない（飾りがボタンの字にかからないように） */
        var ds = document.querySelectorAll(".deco:not(.is-guarded):not(.is-tucked):not(.is-under-ui)");
        for (var k = 0; k < ds.length; k++) {
          var q = ds[k].getBoundingClientRect();
          if (q.width < 2 || q.bottom < 0 || q.top > vh) continue;
          var cs = getComputedStyle(ds[k]);
          if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") continue;
          var sh = q.width * 0.12;
          out.push([q.left + sh, q.top + sh, q.right - sh, q.bottom - sh]);
        }
        return out;
      }
      var EDGE_X = 12, EDGE_B = 16, EDGE_T = 12, G = 5, PAIR = 16;
      function findSpot(rects, vw, vh, W, H, g, cur) {
        function free(x, y) {
          if (x < EDGE_X || y < EDGE_T || x + W > vw - EDGE_X || y + H > vh - EDGE_B) return false;
          for (var i = 0; i < rects.length; i++) {
            var r = rects[i];
            if (x < r[2] + g && x + W > r[0] - g && y < r[3] + g && y + H > r[1] - g) return false;
          }
          return true;
        }
        if (cur && free(cur[0], cur[1])) return cur;
        var best = null, bestD = 1e9, x, y, d, x0 = vw - W - EDGE_X, y0 = vh - H - EDGE_B;
        for (x = x0; x >= EDGE_X; x -= 6) {
          for (y = y0; y >= EDGE_T; y -= 6) {
            d = (x0 - x) * 1.0 + (y0 - y) * 1.6;
            if (d >= bestD) continue;
            if (free(x, y)) { bestD = d; best = [x, y]; }
          }
        }
        return best;
      }
      function placeOne(el, rects, vw, vh, g, forms) {
        /* forms: [["", "full"], ["bt-compact", "compact"], …]。最後に置けなければ "none" */
        var all = forms.map(function (f) { return f[0]; }).filter(Boolean).concat(["fl-none"]);
        var wasMode = el.dataset.mode, wasPlaced = el.dataset.placed === "1";
        var cur = wasPlaced ? [parseFloat(el.style.left), parseFloat(el.style.top)] : null;
        for (var k = 0; k < forms.length; k++) {
          all.forEach(function (c) { el.classList.remove(c); });
          if (forms[k][0]) el.classList.add(forms[k][0]);
          /* 第33版（係長の第32版検算：右端に寄った位置で測ると、文字が折り返して 80×110 の縦長になり、端から0pxになっていた）。
             測る前に左上へ移し、折り返さない幅で測る */
          el.style.left = "0px"; el.style.top = "0px"; el.style.right = "auto"; el.style.bottom = "auto";
          var sz = el.getBoundingClientRect();
          var W = Math.ceil(sz.width), H = Math.ceil(sz.height);
          if (W < 2) continue;
          var spot = findSpot(rects, vw, vh, W, H, g, (wasMode === forms[k][1]) ? cur : null);
          if (spot) {
            el.style.left = spot[0] + "px"; el.style.top = spot[1] + "px";
            el.style.right = "auto"; el.style.bottom = "auto";
            el.dataset.mode = forms[k][1]; el.dataset.placed = "1";
            return [spot[0], spot[1], spot[0] + W, spot[1] + H];
          }
        }
        all.forEach(function (c) { el.classList.remove(c); });
        /* 第34版：置けずに隠すときも、左上（端から0px）には残さず、右下の端から12px・16pxの位置に置いておく（キーボードで選んだときに見える位置） */
        el.style.left = "0px"; el.style.top = "0px"; el.style.right = "auto"; el.style.bottom = "auto";
        var s0 = el.getBoundingClientRect();
        el.style.left = Math.max(EDGE_X, vw - Math.ceil(s0.width) - EDGE_X) + "px";
        el.style.top = Math.max(EDGE_T, vh - Math.ceil(s0.height) - EDGE_B) + "px";
        el.classList.add("fl-none");
        el.dataset.mode = "none"; el.dataset.placed = "1";
        return null;
      }
      function placeDock() {
        var dock = document.getElementById("sound-dock");
        var back = document.getElementById("back-top");
        var vw = document.documentElement.clientWidth, vh = window.innerHeight;
        var rects = null;
        if (back && !back.hidden) {
          rects = textRects(vw, vh);
          var br = placeOne(back, rects, vw, vh, G, [["", "full"], ["bt-compact", "compact"]]);
        } else if (back) { delete back.dataset.placed; back.classList.remove("bt-compact", "fl-none"); br = null; }
        if (dock && !dock.hidden) {
          if (!rects) rects = textRects(vw, vh);
          var r2 = rects.slice();
          if (br) r2.push([br[0] - PAIR + G, br[1] - PAIR + G, br[2] + PAIR - G, br[3] + PAIR - G]);
          var dr = placeOne(dock, r2, vw, vh, G, [["", "full"], ["dock-compact", "compact"]]);
          dock.dataset.free = dr ? "1" : "0";
        } else if (dock) { delete dock.dataset.placed; }
      }
      window.__placeFloats = placeDock;
      /* 文字が動いている最中（出現アニメ）に測った位置が、動き終わると文字にかかるのを防ぐ：
         ボタンが見えている間は 250ms ごとに測り直し、アニメーションの終わりでも測り直す */
      window.setInterval(function () {
        var dk = document.getElementById("sound-dock"), bk = document.getElementById("back-top");
        if ((dk && !dk.hidden) || (bk && !bk.hidden)) placeDock();
      }, 250);
      ["animationend", "transitionend", "toggle"].forEach(function (t) { document.addEventListener(t, function () { scheduleDock(); }, true); });
      window.__placeDock = placeDock;
      function onScroll() {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(apply);
        }
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", apply);
      apply();
    })();

    /* 第1回ページの「先頭へ戻る」 */
    (function () {
      if (!document.body.classList.contains("page-episode")) return;
      var back = document.getElementById("back-top");
      if (!back) return;
      back.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
        var cta = document.getElementById("sound-toggle");
        var n = 0;
        (function waitTop() {
          var y = window.pageYOffset || 0;
          if (y <= 24 || n > 90) {
            document.body.classList.remove("sound-is-away");
            var dock = document.getElementById("sound-dock");
            if (dock) dock.hidden = true;
            if (cta) {
              cta.removeAttribute("tabindex");
              cta.setAttribute("aria-hidden", "false");
              try { cta.focus({ preventScroll: true }); } catch (e) { cta.focus(); }
            }
            return;
          }
          n += 1;
          window.requestAnimationFrame(waitTop);
        })();
      });
    })();


  window.addEventListener("oji:popopen", function () {
    function liftHotel() {
      /* 第39版：開く動きのあとナビが下がっても、ホテルのリンクとのすき間を8px以上に保つ */
      var nav = document.querySelector(".pop-nav");
      var link = document.querySelector(".chapter.pop-on .gv-link, #pop-info:not([hidden]) .gv-link");
      if (!nav || !link || nav.hidden) return;
      var navH = nav.offsetHeight || 54;
      var safeTop = Math.min(nav.getBoundingClientRect().top, window.innerHeight - navH) - 16;
      var lr = link.getBoundingClientRect();
      if (lr.bottom <= safeTop) return;
      var need = lr.bottom - safeTop + 8;
      var el = link.parentElement;
      while (el && el !== document.body) {
        if (el.scrollHeight > el.clientHeight + 2) { el.scrollTop += need; break; }
        el = el.parentElement;
      }
      if (link.scrollIntoView) link.scrollIntoView({ block: "end", inline: "nearest" });
      lr = link.getBoundingClientRect();
      if (lr.bottom > safeTop) {
        var body = document.querySelector(".chapter-goal.pop-on .ch-open") || link.closest(".ch-open");
        if (body) {
          var prev = parseFloat((body.style.transform || "").replace(/[^0-9.\-]/g, "")) || 0;
          body.style.transform = "translateY(" + Math.round(prev + (safeTop - lr.bottom)) + "px)";
        }
      }
    }
    liftHotel();
    [80, 320, 600, 1000, 1400].forEach(function (ms) { setTimeout(liftHotel, ms); });
  });

  /* 第38版：ポップアップを開いたら、中の動画をすぐ読みこんで再生できる状態にする（IntersectionObserver だけでは、開いた直後に止まっていた） */
  window.addEventListener("oji:popopen", function () {
    var pane = document.querySelector("#story.pop-on, .chapter.pop-on, #pop-info:not([hidden])") || document.getElementById("story");
    if (!pane) return;
    [].slice.call(pane.querySelectorAll("video")).forEach(function (v) {
      try {
        if (typeof ensureSrc === "function") ensureSrc(v);
        else if (!v.getAttribute("src") && v.getAttribute("data-src")) v.setAttribute("src", v.getAttribute("data-src"));
        v.muted = true;
        if (typeof v.load === "function" && v.readyState === 0) v.load();
        var pr = v.play();
        if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
    });
  });

  /* featured preview: muted, play in view */
  var previews = Array.prototype.slice.call(document.querySelectorAll(".js-preview"));
  previews.forEach(function (v) { v.muted = true; });
  if ("IntersectionObserver" in window && previews.length) {
    var prevIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          ensureSrc(v);
          v.muted = true;
          if (!reduce) {
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          }
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.35 });
    previews.forEach(function (v) { prevIo.observe(v); });
  }

  /* district videos: muted, lazy, one at a time; NEVER touch BGM */
  var districts = Array.prototype.slice.call(document.querySelectorAll(".js-district"));
  districts.forEach(function (v) {
    v.muted = true;
    v.addEventListener("error", function () {
      showFallback(v, v.getAttribute("data-file") || v.getAttribute("data-src"));
    });
  });

  function playDistrict(v) {
    if (reduce) return;
    v.muted = true;
    ensureSrc(v);
    if (activeDistrict && activeDistrict !== v) activeDistrict.pause();
    activeDistrict = v;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  if (lite) {
    districts.forEach(function (v) {
      var wrap = v.parentNode;
      if (!wrap) return;
      wrap.classList.add("is-lite");
      var btn = wrap.querySelector(".district-play");
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "district-play";
        btn.textContent = "再生";
        wrap.appendChild(btn);
      }
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        playDistrict(v);
        wrap.classList.add("is-playing");
        btn.hidden = true;
      });
    });
  } else if ("IntersectionObserver" in window && districts.length) {
    var lazyIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          ensureSrc(e.target);
          lazyIo.unobserve(e.target);
        }
      });
    }, { rootMargin: "400px 0px" });
    districts.forEach(function (v) { lazyIo.observe(v); });

    var playIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.4) playDistrict(v);
        else {
          v.pause();
          if (activeDistrict === v) activeDistrict = null;
        }
      });
    }, { threshold: [0, 0.4, 0.6] });
    districts.forEach(function (v) { playIo.observe(v); });
  }

  /* full PV: lazy-load, autoplay when in view. Sound is the top-right pill only. */
  var pvSound = document.getElementById("pv-sound");
  var playerWrap = document.getElementById("main-player");
  var mainLoaded = false;

  function renderPvSound() {
    /* kept as a hook so existing event calls still refresh the single switch */
    if (pvSound && mainVideo) {
      var live = !mainVideo.paused && !mainVideo.muted;
      pvSound.classList.toggle("is-on", live);
      pvSound.setAttribute("aria-pressed", live ? "true" : "false");
      pvSound.textContent = live ? "♪ 音を止める" : "♪ 音を出す";
      pvSound.classList.toggle("is-off", !live);
    }
    renderToggle();
  }

  function loadMainVideo() {
    if (!mainVideo || mainLoaded) return;
    ensureSrc(mainVideo);
    mainVideo.muted = true;
    mainVideo.controls = true; /* 第34版：動画の音は、動画のコントロールで出す */
    if (typeof mainVideo.load === "function") mainVideo.load();
    mainLoaded = true;
  }

  function playMainMuted() {
    if (!mainVideo || reduce) return;
    loadMainVideo();
    /* 第34版（やすさん14:42：スクロールすると曲が頭から流れ直す）：
       画面に入って自動で再生するときは、いつも消音。動画の音（曲の頭から）に切り替えず、テーマ曲をそのまま続ける */
    mainVideo.muted = true;
    var p = mainVideo.play();
    if (p && p.catch) p.catch(function () {});
    renderPvSound();
  }

  function unmuteMain() {
    /* 第35版：動画の音は出さない。「再生」は消音のまま再生し、テーマ曲を流し続ける */
    if (mainVideo) { gestured = true; playMainMuted(); if (playerWrap) playerWrap.classList.add("is-playing"); var pb = document.getElementById("pv-play"); if (pb) pb.hidden = true; if (soundWanted && bgm && bgm.paused) startBgm(); }
    return;
    if (!mainVideo) return;
    gestured = true;
    try { localStorage.setItem(HINT_KEY, "done"); } catch (e) {}
    loadMainVideo();
    mainVideo.muted = false;
    mainVideo.controls = true;
    var pvPlayBtn = document.getElementById("pv-play");
    if (pvPlayBtn) pvPlayBtn.hidden = true;
    var p = mainVideo.play();
    if (p && p.then) {
      p.then(function () {
        pauseBgmForPv();
        if (playerWrap) playerWrap.classList.add("is-unmuted", "is-playing");
        renderPvSound();
      }).catch(function () {
        mainVideo.muted = true;
        if (playerWrap) playerWrap.classList.remove("is-unmuted");
        var q = mainVideo.play();
        if (q && q.catch) q.catch(function () {});
        renderPvSound();
      });
    } else {
      pauseBgmForPv();
      if (playerWrap) playerWrap.classList.add("is-unmuted", "is-playing");
      renderPvSound();
    }
  }

  function remuteMain() {
    if (!mainVideo) return;
    mainVideo.muted = true;
    if (playerWrap) playerWrap.classList.remove("is-unmuted");
    if (fullHoldingBgm) resumeBgm();
    renderPvSound();
  }

  if (pvSound) {
    /* 第22版：動画内の赤い「音を出す」は使わない。右上の白いピルだけがスイッチ。 */
    pvSound.hidden = true;
    pvSound.setAttribute("hidden", "");
  }

  if (mainVideo) {
    mainVideo.muted = true;
    mainVideo.addEventListener("playing", function () {
      if (!mainVideo.muted) pauseBgmForPv();
      renderPvSound();
    });
    /* 第34版：動画の音は、見る人が動画のコントロールで消音を外したときだけ出す。そのあいだテーマ曲は止め、消音・停止・画面外で、止めた位置から続ける */
    mainVideo.addEventListener("volumechange", function () {
      if (!mainVideo.muted && !mainVideo.paused) { pauseBgmForPv(); if (playerWrap) playerWrap.classList.add("is-unmuted"); }
      else if (mainVideo.muted) { if (playerWrap) playerWrap.classList.remove("is-unmuted"); if (fullHoldingBgm) resumeBgm(); }
      renderPvSound();
    });
    mainVideo.addEventListener("pause", function () {
      if (fullHoldingBgm) resumeBgm();
      renderPvSound();
    });
    mainVideo.addEventListener("ended", function () {
      mainVideo.muted = true;
      if (playerWrap) playerWrap.classList.remove("is-unmuted");
      if (fullHoldingBgm) resumeBgm();
      renderPvSound();
    });
    mainVideo.addEventListener("error", function () {
      showFallback(mainVideo, mainVideo.getAttribute("data-file") || mainVideo.getAttribute("data-src"));
    });
    renderPvSound();

    var pvPlay = document.getElementById("pv-play");
    if (lite) {
      if (playerWrap) playerWrap.classList.add("is-lite");
      if (pvPlay) {
        pvPlay.hidden = false;
        pvPlay.addEventListener("click", function (e) {
          e.stopPropagation();
          /* 「再生」を押したときは、見る人が選んだ操作なので、音ありなら動画の音で頭から流す（そのあいだ曲は止める） */
          if (soundWanted) unmuteMain(); else playMainMuted();
          pvPlay.hidden = true;
          if (playerWrap) playerWrap.classList.add("is-playing");
        });
      }
    } else if ("IntersectionObserver" in window) {
      var lazyMain = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            loadMainVideo();
            lazyMain.unobserve(e.target);
          }
        });
      }, { rootMargin: "200px 0px" });
      lazyMain.observe(mainVideo);

      var playMainIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var ratio = e.intersectionRatio || 0;
          var gone = !e.isIntersecting || ratio === 0;
          if (!gone && ratio >= 0.35) {
            playMainMuted();
          } else if (gone) {
            /* including fully off-screen while unmuted: pause and let BGM resume */
            if (mainVideo && !mainVideo.paused) mainVideo.pause();
          }
        });
      }, { threshold: [0, 0.01, 0.35, 0.6] });
      playMainIo.observe(mainVideo);
    }
  }

  /* sound toggle: preference, button shows actual playback */
  function setSoundWanted(on) {
    soundWanted = on;
    try { localStorage.setItem(STORAGE_KEY, on ? "on" : "off"); } catch (e) {}
    if (!on) {
      if (mainVideo) {
        mainVideo.muted = true;
        if (playerWrap) playerWrap.classList.remove("is-unmuted");
      }
      fullHoldingBgm = false;
      stopBgm();
      setBgmState("off");
      renderToggle();
    } else {
      gestured = true;
      try { localStorage.setItem(HINT_KEY, "done"); } catch (e) {}
      /* 第34版：音ボタンはテーマ曲だけを流す（動画の音に切り替えると曲が頭に戻るため） */
      if (mainVideo && !mainVideo.muted) { mainVideo.muted = true; if (playerWrap) playerWrap.classList.remove("is-unmuted"); }
      fullHoldingBgm = false;
      startBgm();
    }
  }

  function onSoundButton(e) {
    e.stopPropagation();
    if (isSoundOn()) setSoundWanted(false);
    else setSoundWanted(true);
  }
  if (toggle) {
    renderToggle();
    toggle.addEventListener("click", onSoundButton);
  }
  var dockBtn = document.getElementById("sound-dock");
  if (dockBtn) dockBtn.addEventListener("click", onSoundButton);

  /* 第40版 12)：エンドロールの「テーマ曲」を押したら、流れているBGMを止めて、テーマ曲を頭から1回だけ流す。
     終わったら／止めたら、音ボタンが「音を出す」状態だった人にはBGMに戻す（音を止めていた人は、静かなまま）。二重には鳴らさない */
  var themeBtn = document.getElementById("er-sound"), themeTitle = document.querySelector(".er-title"), themeOn = false, themeBack = false, themeLoop = false;
  function themeLabel() {
    if (!themeBtn) return;
    var s = themeOn ? "■ テーマ曲を止める" : "♪ テーマ曲を頭から聴く";
    if (themeBtn.textContent !== s) themeBtn.textContent = s;
    themeBtn.setAttribute("aria-pressed", themeOn ? "true" : "false");
  }
  function themeEnd(resume) {
    if (!themeOn) return;
    themeOn = false; document.body.classList.remove("theme-on");
    if (bgm) bgm.loop = themeLoop;
    if (resume && themeBack) { soundWanted = true; try { bgm.currentTime = 0; } catch (e) {} startBgm(); }
    else { soundWanted = themeBack; if (bgm) bgm.pause(); setBgmState("off"); }
    themeLabel(); renderToggle();
  }
  function themeStart() {
    if (!bgm) return;
    themeBack = soundWanted && isSoundOn();
    themeLoop = bgm.loop;
    try { bgm.pause(); } catch (e) {}
    document.querySelectorAll("video, audio").forEach(function (m) { if (m !== bgm && !m.muted && !m.paused) { try { m.pause(); } catch (e) {} } });
    themeOn = true; document.body.classList.add("theme-on");
    soundWanted = true; gestured = true; fullHoldingBgm = false;
    ensureSrc(bgm);
    bgm.loop = false;
    try { bgm.currentTime = 0; } catch (e) {}
    bgm.volume = 1; bgmStarted = true;
    var p = bgm.play(); if (p && p.catch) p.catch(function () { themeEnd(false); });
    setBgmState("playing"); themeLabel(); renderToggle();
  }
  function onTheme(e) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); if (themeOn) themeEnd(true); else themeStart(); }
  if (themeBtn) themeBtn.addEventListener("click", onTheme, true);
  if (themeTitle) { themeTitle.setAttribute("role", "button"); themeTitle.setAttribute("tabindex", "0"); themeTitle.style.cursor = "pointer"; themeTitle.addEventListener("click", onTheme, true);
    themeTitle.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") onTheme(e); }); }
  if (bgm) bgm.addEventListener("ended", function () { if (themeOn) themeEnd(true); });
  /* 音ボタンで止めたら、テーマ曲も止める（BGMには戻さない） */
  [toggle, dockBtn].forEach(function (b) { if (b) b.addEventListener("click", function (e) {
    if (!themeOn) return;
    e.stopImmediatePropagation(); e.stopPropagation();
    themeOn = false; document.body.classList.remove("theme-on"); if (bgm) bgm.loop = themeLoop;
    setSoundWanted(false); themeLabel();
  }, true); });
  window.__hpTheme = { on: function () { return themeOn; }, start: themeStart, stop: function () { themeEnd(true); } };
  /* 第41版 11)：第1回などの動画を再生したら、サイトのBGM（テーマ曲）を止めて動画の音に切り替える。
     一時停止・終わり・閉じるでBGMに戻す。音ボタンが「止める」状態（音なし）の人は、動画も音なしのまま。同時に2つ鳴らない */
  var vidHeld = null, vidBack = false;
  function isEpVideo(v) { return v && v.tagName === "VIDEO" && !v.hasAttribute("aria-hidden") && (v.controls || v.id === "episode-main" || v.classList.contains("em-video")); }
  function vidHold(v) {
    if (!soundWanted) { v.muted = true; return; }
    if (vidHeld !== v) { vidBack = vidHeld ? vidBack : (themeOn || (bgm && !bgm.paused)); }
    vidHeld = v;
    if (themeOn) { themeOn = false; document.body.classList.remove("theme-on"); if (bgm) bgm.loop = themeLoop; themeLabel(); }
    if (bgm && !bgm.paused) { try { bgm.pause(); } catch (e) {} setBgmState("paused-pv"); }
    document.querySelectorAll("video").forEach(function (m) { if (m !== v && !m.muted && !m.paused) { try { m.pause(); } catch (e) {} } });
    v.muted = false; v.removeAttribute("muted"); if (v.volume === 0) v.volume = 1;
    renderToggle();
  }
  function vidRelease(v) {
    if (vidHeld !== v) return;
    vidHeld = null;
    if (vidBack && soundWanted) { startBgm(); }
    vidBack = false; renderToggle();
  }
  document.addEventListener("play", function (e) { if (isEpVideo(e.target)) vidHold(e.target); }, true);
  document.addEventListener("pause", function (e) { if (isEpVideo(e.target)) vidRelease(e.target); }, true);
  document.addEventListener("ended", function (e) { if (isEpVideo(e.target)) vidRelease(e.target); }, true);
  document.addEventListener("emptied", function (e) { if (isEpVideo(e.target)) vidRelease(e.target); }, true);
  /* BGMを鳴らし始める処理が動画の再生中に走っても、動画の音と重ねない */
  if (bgm) bgm.addEventListener("play", function () { if (vidHeld && !vidHeld.paused && !vidHeld.muted) { vidHeld.muted = true; vidHeld.pause(); } });
  /* 音ボタンで止めたら、動画の音も止める。出す側に押したら、再生中の動画の音を出す（BGMは動画が止まってから） */
  if (toggle) toggle.addEventListener("click", function () { setTimeout(function () {
    var v = vidHeld; if (!v || v.paused) return;
    if (!soundWanted) { v.muted = true; vidBack = false; }
    else { v.muted = false; if (bgm && !bgm.paused) { try { bgm.pause(); } catch (e) {} } vidBack = true; }
    renderToggle();
  }, 0); });
  window.__hpVid = { held: function () { return vidHeld; }, back: function () { return vidBack; } };
  themeLabel();
  function gateOn() { return document.documentElement.classList.contains("gate-on"); }
  /* 第32版：入口の「参加」「やっぱり参加する」から呼ぶ（押した操作の中で曲を始める） */
  window.__hpStartBgm = function () { setSoundWanted(true); };
  window.__hpQuizBgm = {
    wanted: function () { return soundWanted; },
    hold: function (on) {
      if (on === qzHold) return; qzHold = on;
      /* 10:13 やすさん：クイズを閉じたら、音を出していた人には、ふつうのBGMを止めた所の続きから鳴らす（消音の人は消音のまま。クイズ中に切り替えたらその最新の状態） */
      if (on) {
        if (bgm) { qzSavedT = bgm.currentTime || 0; }
        if (bgm && !bgm.paused) fadeTo(bgm, 0, 350, function () { if (qzHold) { qzSavedT = bgm.currentTime || qzSavedT; bgm.pause(); } });
        if (soundWanted && window.__qzSnd) window.__qzSnd.bgmOn();
      } else {
        if (window.__qzSnd) window.__qzSnd.bgmOff();
        if (soundWanted && bgm) {
          try { if (qzSavedT && Math.abs((bgm.currentTime || 0) - qzSavedT) > 1) bgm.currentTime = qzSavedT; } catch (e) {}
          fullHoldingBgm = false; startBgm();
          setTimeout(function () { if (!qzHold && soundWanted && bgm.paused) startBgm(); }, 700);
          var again = function () { document.removeEventListener("pointerdown", again, true); if (!qzHold && soundWanted && bgm.paused) startBgm(); };
          document.addEventListener("pointerdown", again, true);
        }
      }
      renderToggle();
    },
    render: function () { renderToggle(); }
  };
  function onFirstGesture(e) {
    /* 入口（参加／不参加を選ぶ画面）が出ている間は、押しても曲を始めない（不参加の画面では流さない） */
    if (gateOn()) return;
    if (e && e.target) {
      var st = document.getElementById("sound-toggle");
      /* 第35版：下の音ボタン（#sound-dock）・エンドロールの音ボタン（#er-sound）も、ボタン自身が曲を出す／止める。
         ここで先に曲を始めると、ボタンが「鳴っている」と見て止めてしまい、曲は鳴るのに「音を出す」の表示になっていた */
      if ((st && (e.target === st || (st.contains && st.contains(e.target)))) || (e.target.closest && e.target.closest("#sound-dock,#er-sound"))) {
        /* the pill handles start/stop itself */
        gestured = true;
        return;
      }
    }
    if (gestured && isSoundOn()) return;
    gestured = true;
    try { localStorage.setItem(HINT_KEY, "done"); } catch (e) {}
    if (soundWanted && !isSoundOn() && !fullHoldingBgm) startBgm();
    /* LINEは最初のタップの直後に play() が失敗することがあるので、同じ操作の中でもう一度 */
    if (soundWanted && !fullHoldingBgm) {
      setTimeout(function () { if (soundWanted && !pageQuiet && !fullHoldingBgm && bgm && bgm.paused) startBgm(); }, 0);
    }
    if (hint) hint.hidden = true;
  }

  ["click", "keydown", "touchend", "pointerup", "pointerdown"].forEach(function (type) {
    document.addEventListener(type, onFirstGesture, { capture: true, passive: true });
  });

  renderToggle();
  if (soundWanted && !gateOn()) {
    /* Try immediately. If the browser blocks it, we wait for a gesture. */
    startBgm();
  }

  /* 第42版 F：LINEの中ブラウザを閉じても曲が鳴り続けないよう、
     画面が隠れた・freeze・pagehide ではすべての音をすぐ止める。戻ったら消音設定を守って続きから再開。 */
  function mediaList() {
    var out = [], seen = [];
    function add(m) {
      if (!m || seen.indexOf(m) >= 0) return;
      seen.push(m); out.push(m);
    }
    document.querySelectorAll("audio, video").forEach(add);
    if (bgm) add(bgm);
    if (window.__qzSnd && window.__qzSnd._els) window.__qzSnd._els().forEach(add);
    return out;
  }
  function hardPauseAll() {
    if (pageQuiet) return;
    pageQuiet = true;
    if (bgm && bgm._fadeRaf) { cancelAnimationFrame(bgm._fadeRaf); bgm._fadeRaf = 0; }
    var mem = { media: [], ctx: [], qz: null };
    mediaList().forEach(function (m) {
      var rec = { el: m, playing: !m.paused && !m.ended, muted: !!m.muted, t: 0 };
      try { rec.t = m.currentTime || 0; } catch (e) {}
      mem.media.push(rec);
      try { m.pause(); } catch (e) {}
    });
    if (window.__qzSnd && window.__qzSnd.hardPause) mem.qz = window.__qzSnd.hardPause();
    (window.__hpCtx || []).forEach(function (c) {
      if (c && c.state === "running") {
        mem.ctx.push(c);
        try { var p = c.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      }
    });
    quietMem = mem;
  }
  function hardResumeAll() {
    if (!pageQuiet) return;
    pageQuiet = false;
    var mem = quietMem || { media: [], ctx: [], qz: null };
    quietMem = null;
    var wanted = soundWanted && localStorage.getItem(STORAGE_KEY) !== "off";
    mem.media.forEach(function (s) {
      if (!s.playing || !s.el) return;
      if (s.el === bgm || (s.el.id === "bgm")) {
        if (wanted && !qzHold) startBgm();
        return;
      }
      if (!s.muted && !wanted) return;
      var p = s.el.play();
      if (p && p.catch) p.catch(function () {});
    });
    if (wanted && qzHold && window.__qzSnd && window.__qzSnd.hardResume) window.__qzSnd.hardResume(mem.qz);
    if (wanted) {
      mem.ctx.forEach(function (c) { try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} });
    }
  }
  function onHide() { hardPauseAll(); }
  function onShow() { if (!document.hidden && document.visibilityState !== "hidden") hardResumeAll(); }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden || document.visibilityState === "hidden") onHide();
    else onShow();
  });
  window.addEventListener("pagehide", onHide);
  window.addEventListener("freeze", onHide);
  window.addEventListener("pageshow", onShow);
  window.addEventListener("resume", onShow);
  window.__hpPageQuiet = {
    pause: hardPauseAll,
    resume: hardResumeAll,
    isQuiet: function () { return pageQuiet; },
    snapshot: function () {
      return {
        quiet: pageQuiet,
        hidden: !!document.hidden,
        vis: document.visibilityState,
        wanted: soundWanted,
        media: mediaList().map(function (m) {
          return { id: m.id || m.src || "", tag: m.tagName, paused: !!m.paused, muted: !!m.muted };
        }),
        qzPaused: window.__qzSnd && window.__qzSnd.allPaused ? window.__qzSnd.allPaused() : true,
        ctx: (window.__hpCtx || []).map(function (c) { return c.state; })
      };
    }
  };
})();
