/* 第41版：クイズの「場面 → おじさんの絵」は、ここ1か所だけで決める。
   ・絵は _work/oji12/final_01〜12（やすさんOK済み）を、白背景を透過・余白を切って高さ600pxの WebP にした物（cut_oji12.py）。絵そのものは直していない。
   ・各場面に複数枚書くと、その中からランダム（アニメWebPも可）。ファイルは assets/img/quiz/ に置いて名前を足すだけ。
   ・空の場面は代わりの場面の絵を使う（think→ask、explain→ask、shy→ng、surprise→ok、clap→result、result→ok、perfect→clap、cheer→ok、sad→ng、dance→ok） */
window.QZ_IMG = {
  ask:      ["assets/img/quiz/oji_q01_ask.webp"],      /* 出題 */
  think:    ["assets/img/quiz/oji_q02_think.webp"],    /* 選択前の考え中（問題ごとに ask と交互） */
  ok:       ["assets/img/quiz/oji_q03_ok.webp"],       /* 正解 */
  ng:       ["assets/img/quiz/oji_q04_ng.webp"],       /* 不正解（ズコッ） */
  explain:  ["assets/img/quiz/oji_q05_explain.webp"],  /* 解説中 */
  shy:      ["assets/img/quiz/oji_q06_shy.webp"],      /* 結果1〜2問 */
  surprise: ["assets/img/quiz/oji_q07_surprise.webp"], /* むずかしい問題に正解・連続正解 */
  clap:     ["assets/img/quiz/oji_q08_clap.webp"],     /* 結果3〜4問 */
  perfect:  ["assets/img/quiz/oji_q09_perfect.webp"],  /* 全問正解（花を渡す） */
  cheer:    ["assets/img/quiz/oji_q10_cheer.webp"],    /* つづけて5問の開始・節目 */
  sad:      ["assets/img/quiz/oji_q11_sad.webp"],      /* 結果0問 */
  dance:    ["assets/img/quiz/oji_q12_dance.webp"],    /* 結果5問のあと・節目 */
  result:   ["assets/img/quiz/oji_q08_clap.webp"]      /* 予備（どれにも当たらない結果） */
};
