/* 毎月のお届け一覧。新しい回を足すときは、このファイルに1件追加する（詳しくは README.md）。
   題名・説明・映像は、トップのカード／一覧と各回ページのすべてが、ここだけを見る。 */
window.HP_EPISODES = {
  episodes: [
    {
      id: "001",
      label: "第1回",
      month: "",
      title: "41市町村の風景",
      lead: "全編（約2分41秒）と、5つの圏域の抜粋。",
      href: "episodes/001/index.html",
      preview: "episodes/001/media/preview_nc.mp4",
      /* 第32版：トップの短い映像の下に、HTMLの文字で出す地名（from／to は映像の秒。映像を差し替えたらここも直す） */
      previewPlaces: [
        { from: 0, to: 1.45, name: "国頭村", place: "辺戸岬" },
        { from: 1.45, to: 4.55, name: "東村", place: "慶佐次川の河口" },
        { from: 4.55, to: 99, name: "大宜味村", place: "喜如嘉の集落と海" }
      ],
      previewNote: "沖縄県 41市町村の風景とともに",
      poster: "episodes/001/media/poster_nc.webp",
      video: "episodes/001/media/main_nc.mp4",
      videoDuration: "約2分41秒",
      published: true,
      districts: [
        {
          name: "北部",
          duration: "約10秒",
          munis: ["国頭村","東村","大宜味村","今帰仁村","本部町","名護市","伊江村","伊平屋村","伊是名村"],
          src: "episodes/001/media/district_hokubu_nl.mp4"
        },
        {
          name: "中部",
          duration: "約10秒",
          munis: ["宜野座村","金武町","恩納村","うるま市","沖縄市","読谷村","北中城村","中城村","北谷町","嘉手納町","宜野湾市"],
          src: "episodes/001/media/district_chubu_nl.mp4"
        },
        {
          name: "南部",
          duration: "約10秒",
          munis: ["西原町","那覇市","豊見城市","糸満市","八重瀬町","南城市","与那原町","南風原町","久米島町","渡嘉敷村","座間味村","粟国村","渡名喜村","北大東村","南大東村","浦添市"],
          src: "episodes/001/media/district_nanbu_nl.mp4"
        },
        {
          name: "宮古",
          duration: "約7秒",
          munis: ["宮古島市","多良間村"],
          src: "episodes/001/media/district_miyako_nl.mp4"
        },
        {
          name: "八重山",
          duration: "約8秒",
          munis: ["石垣市","竹富町","与那国町"],
          src: "episodes/001/media/district_yaeyama_nl.mp4"
        }
      ],
      districtNote: "県内を、北部・中部・南部・宮古・八重山の5つの圏域に分けています。区分は、広域行政圏を単位とする二次医療圏に準拠しています（第8次沖縄県医療計画 第3章 表2）。久米島町・慶良間（渡嘉敷村・座間味村）・粟国村・渡名喜村・北大東村・南大東村は南部、伊江村・伊平屋村・伊是名村は北部、多良間村は宮古、竹富町・与那国町は八重山に含めています。映像は各圏域の短い抜粋で、音はありません。"
    }
  ],
  /* まだ公開していない回の「お待ちください」カード。回を公開したら、その回をここから消して、上の episodes に足す。
     line はおじさんの一言（私案）。月は書かない（公開月は未定のため）。 */
  /* 第2回以降の個別カードは出さない。月は未定のため「毎月」とは書かない。 */
  upcoming: [],
  upcomingNote: "毎月1回、順次お届けします",
  /* 開催月カードは台詞だけ（日程は第1画面にあるので、ここでは繰り返さない） */
  closing: {
    line: "この先は、11月のお楽しみさー"
  }
};
