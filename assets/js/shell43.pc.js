/* 第43版a PC専用の外枠。PCではスマホ版と同じ縦長の列（幅430px基準）を画面の中央に置き、窓の高さに合わせて拡大・縮小する。
   列の中身は iframe の中の同じページ（PC用ファイルはスマホ版の配置の写し）。左右は背景をぼかして薄く広げるだけで、文字やボタンは置かない。
   拡大率：高さ÷760。小さすぎて読めない（本文15px・タップ44px以上）・大きすぎて間延びしないよう 1.2〜1.6 に制限する（幅が足りないときだけ幅に合わせる）。 */
(function () {
  function build() {
  var root = document.documentElement;
  var BASE = (window.__B || "");
  function kk() {
    var q = /[?&]k43=([\d.]+)/.exec(location.search), lo = 1.2, hi = 1.6;
    var k = q ? parseFloat(q[1]) : Math.max(lo, Math.min(hi, (window.innerHeight || 900) / 760));
    var w = window.innerWidth || 1280;
    if (430 * k > w) k = w / 430;
    return k;
  }
  function setK() { root.style.setProperty("--k43", kk().toFixed(4)); }
  setK();
  var head = document.head || root.appendChild(document.createElement("head"));
  var body = document.body || root.appendChild(document.createElement("body"));
  var bg = document.createElement("div"); bg.id = "s43-bg";
  var v = document.createElement("video"); v.className = "s43-blur"; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute("aria-hidden", "true");
  v.poster = BASE + "assets/slots/hero_poster_v42i.webp"; v.src = BASE + "assets/slots/hero_loop_v42i.mp4";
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
