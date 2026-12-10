/* 第43版d：外枠は窓いっぱいのiframe（拡大のためだけに使う）。以下は第43版aの説明。
   第43版a PC専用の外枠。PCではスマホ版と同じ縦長の列（幅430px基準）を画面の中央に置き、窓の高さに合わせて拡大・縮小する。
   列の中身は iframe の中の同じページ（PC用ファイルはスマホ版の配置の写し）。左右は背景をぼかして薄く広げるだけで、文字やボタンは置かない。
   拡大率：高さ÷760。小さすぎて読めない（本文15px・タップ44px以上）・大きすぎて間延びしないよう 1.2〜1.6 に制限する（幅が足りないときだけ幅に合わせる）。 */
(function () {
  function build() {
  var root = document.documentElement;
  var BASE = (window.__B || "");
  /* 第43版d：列をやめ、窓いっぱいに中身を出す。拡大率は 幅÷1280（1.1〜1.6、中の幅は900px以上）。中身の幅は pc.css 側で画面の約9割に広げる */
  /* 第43版f5：広い画面（1920・2560）の「案2」＝拡大の上限を CAP45 倍にして、中身を中央に置き、左右は背景（ぼかした映像）を見せる。
     やすさんのOK待ちのため既定は 0（切）。試すときは URL に ?k43cap=1.25 を付ける。入れるときは CAP45 = 1.25 にするだけ。 */
  var CAP45 = 0;
  var qc = /[?&]k43cap=([\d.]+)/.exec(location.search); if (qc) CAP45 = parseFloat(qc[1]) || 0;
  function kk() {
    /* 第43版f6：上限 1.6→2.0。2560×1440 でも中の画面が 1280×720（1920と同じ配置）になり、字も絵も画面いっぱいに大きく出る。
       ただし高さが足りない横長の窓では、中の高さが 620px を切らないところまで（2560×1080 など） */
    var q = /[?&]k43=([\d.]+)/.exec(location.search), lo = 1.1, hi = 2.0;
    var w = window.innerWidth || 1280, h = window.innerHeight || 720;
    hi = Math.min(hi, Math.max(lo, h / 620, 1.6));
    /* 中の幅が 900px を切らないようにする（全身のおじさんの絵は幅900px以上で出るため） */
    var k = q ? parseFloat(q[1]) : Math.min(hi, w / 900, Math.max(lo, w / 1280));
    if (CAP45 && !q && k > CAP45) k = CAP45;
    return k;
  }
  function setK() {
    var k = kk(), w = window.innerWidth || 1280;
    root.style.setProperty("--k43", k.toFixed(4));
    var capped = CAP45 && w > 1280 * k + 1;
    root.classList.toggle("s43-cap", !!capped);
    root.style.setProperty("--s43w", capped ? Math.round(1280 * k) + "px" : "100%");
  }
  setK();
  var head = document.head || root.appendChild(document.createElement("head"));
  var body = document.body || root.appendChild(document.createElement("body"));
  var bg = document.createElement("div"); bg.id = "s43-bg";
  var v = document.createElement("video"); v.className = "s43-blur"; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute("aria-hidden", "true");
  v.poster = BASE + "assets/slots/hero_poster_v42i.webp?v=43f20"; v.src = BASE + "assets/slots/hero_loop_v43e.mp4?v=43f20";
  bg.appendChild(v);
  var col = document.createElement("div"); col.id = "s43-col";
  var fr = document.createElement("iframe"); fr.id = "s43-fr"; fr.title = document.title || "ハイビスカスおじさん";
  fr.setAttribute("allow", "autoplay; fullscreen; clipboard-write");
  fr.src = window.__ORIG || (location.pathname + location.search + location.hash);
  col.appendChild(fr); body.appendChild(bg); body.appendChild(col);
  try { v.play(); } catch (e2) {}
  window.addEventListener("resize", setK);
  fr.addEventListener("load", function () {
    try { fr.contentWindow.focus(); } catch (e3) {}
    try { if (fr.contentDocument && fr.contentDocument.title) document.title = fr.contentDocument.title; } catch (e4) {}
  });
  /* 列の外（左右の余白）でホイールを回したときも、列の中をスクロールする */
  window.addEventListener("wheel", function (e) {
    if (e.target === fr) return;
    try { fr.contentWindow.scrollBy({ top: e.deltaY, left: 0, behavior: "auto" }); } catch (e5) {}
  }, { passive: true });
  window.addEventListener("keydown", function (e) { try { fr.contentWindow.focus(); } catch (e6) {} });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
