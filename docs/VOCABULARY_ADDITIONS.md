# 追加語彙一覧（自動生成）

`node tools/vocab-report.mjs` で生成。手で編集しないこと。

旧工房の語彙は ID・日本語名・英語を変えずに使う。足りないものだけを `cb_` で始まるIDで追加した。

## 件数

| 区分 | 件数 |
|---|---:|
| 単品衣服（新規の衣服名） | 45 |
| 部位タイプ（新設：胴部・パンツの形・フード） | 3 |
| 部位の値（段数・襟の大きさ・フード等） | 17 |
| 装飾の位置 | 6 |
| 装飾の配置 | 8 |
| 層（中間着） | 1 |
| 衣服種別 | 16 |
| 被覆範囲 | 2 |
| ベース選択の分類 | 6 |
| 様式の絞り込み | 5 |
| **新規ID 合計** | **109** |

旧語彙への英語の付け足し（IDは旧のまま、修飾語として前に置く形などを新設）：

| 区分 | 件数 |
|---|---:|
| 部位の値の修飾語形・後置句・名詞形 | 51 |
| 丈の修飾語形 | 18 |
| シルエットの修飾語形 | 15 |
| 素材を後置する指定 | 7 |

単品衣服カタログは計 **123件**（旧語彙から 78件、新規 45件）。セット衣装は **125件**（旧「基本衣装」184件のうち単品へ移した 59件を除いたもの）。

## 単品衣服カタログ

「由来」が旧のものは日本語名・英語とも旧辞書のまま。

| ID | 日本語名 | 英語 | 分類 | 種別 | 被覆 | 層（既定） | 様式 | 由来 |
|---|---|---|---|---|---|---|---|---|
| `cb_dress` | ワンピース | dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代・歴史・ファンタジー | 新規 |
| `shirt_dress` | シャツワンピース | shirt dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代 | 旧 garments/shirt_dress |
| `knit_dress` | ニットワンピース | knit dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代 | 旧 garments/knit_dress |
| `tshirt_dress` | Tシャツワンピース | t-shirt dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代 | 旧 garments/tshirt_dress |
| `wrap_dress` | ラップドレス | wrap dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代 | 旧 garments/wrap_dress |
| `slip_dress_outer` | スリップドレス | slip dress | 全身 | キャミソール・スリップ | 上半身＋下半身 | 主層 | 現代 | 旧 garments/slip_dress_outer |
| `cocktail_dress` | カクテルドレス | cocktail dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代 | 旧 garments/cocktail_dress |
| `mod_shift_dress` | シフトドレス | mod shift dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代・歴史 | 旧 garments/mod_shift_dress |
| `pinafore_dress` | ピナフォアドレス | pinafore dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 中間着 | 現代・歴史 | 旧 garments/pinafore_dress |
| `ball_gown` | ボールガウン | ball gown | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 歴史・ファンタジー・舞台・仮装 | 旧 garments/ball_gown |
| `pannier_court_gown` | パニエのコートガウン | pannier court gown | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 歴史 | 旧 garments/pannier_court_gown |
| `gothic_dress` | ゴシックドレス | gothic dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | ファンタジー | 旧 garments/gothic_dress |
| `lolita_dress` | ロリータドレス | lolita dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代・ファンタジー | 旧 garments/lolita_dress |
| `witch_coat_dress` | 魔女のコートドレス | witch coat dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | ファンタジー | 旧 garments/witch_coat_dress |
| `nurse_dress` | ナース風ワンピース | nurse-style dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 現代・舞台・仮装 | 旧 garments/nurse_dress |
| `flamenco` | フラメンコ衣装 | flamenco dress | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 和装・民族・舞台・仮装 | 旧 garments/flamenco |
| `classical_tutu` | クラシックチュチュ | classical ballet tutu | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 舞台・仮装 | 旧 garments/classical_tutu |
| `qipao` | 旗袍（チャイナドレス） | qipao | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/qipao |
| `cb_kirtle` | カートル（中世の長衣ドレス） | kirtle | 全身 | ワンピース・ドレス | 上半身＋下半身 | 主層 | 歴史・ファンタジー | 新規 |
| `cb_jumpsuit` | ジャンプスーツ | jumpsuit | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 主層 | 現代 | 新規 |
| `utility_romper` | ユーティリティロンパース | utility romper | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 主層 | 現代 | 旧 garments/utility_romper |
| `work_coveralls` | 作業つなぎ | work coveralls | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 主層 | 現代 | 旧 garments/work_coveralls |
| `bib_overalls` | オーバーオール | bib overalls | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 中間着 | 現代 | 旧 garments/bib_overalls |
| `flight_suit` | フライトスーツ | zip-front flight coveralls with reinforced knees and cargo pockets | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 主層 | 現代 | 旧 garments/flight_suit |
| `costume_jumpsuit` | 仮装ジャンプスーツ | costume jumpsuit | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 主層 | 舞台・仮装 | 旧 garments/costume_jumpsuit |
| `stage_unitard` | ステージユニタード | stage unitard | 全身 | ボディスーツ・水着 | 上半身＋下半身 | 主層 | 舞台・仮装 | 旧 garments/stage_unitard |
| `cb_leotard` | レオタード | leotard | 全身 | ボディスーツ・水着 | 上半身＋下半身 | 主層 | 舞台・仮装 | 新規 |
| `classic_one_piece` | ワンピース水着 | classic one-piece swimsuit | 全身 | ボディスーツ・水着 | 上半身＋下半身 | 主層 | 現代 | 旧 garments/classic_one_piece |
| `competition_swimsuit` | 競泳水着 | competition swimsuit | 全身 | ボディスーツ・水着 | 上半身＋下半身 | 主層 | 現代 | 旧 garments/competition_swimsuit |
| `full_wetsuit` | フルウェットスーツ | full wetsuit | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 主層 | 現代 | 旧 garments/full_wetsuit |
| `pressure_suit` | 環状関節の圧力スーツ | pressure suit | 全身 | つなぎ・ジャンプスーツ | 上半身＋下半身 | 外層・羽織り | ファンタジー | 旧 garments/pressure_suit |
| `kimono` | 着物 | kimono | 全身 | 和装 | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/kimono |
| `furisode` | 振袖 | furisode | 全身 | 和装 | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/furisode |
| `yukata` | 浴衣 | yukata | 全身 | 和装 | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/yukata |
| `changshan` | 長衫 | changshan | 全身 | コート・ローブ | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/changshan |
| `kaftan` | カフタン | kaftan | 全身 | コート・ローブ | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/kaftan |
| `deel` | デール | deel | 全身 | コート・ローブ | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/deel |
| `boubou` | ブーブー | boubou | 全身 | コート・ローブ | 上半身＋下半身 | 主層 | 和装・民族 | 旧 garments/boubou |
| `cassock` | カソック | cassock | 全身 | コート・ローブ | 上半身＋下半身 | 主層 | 歴史 | 旧 garments/cassock |
| `houppelande` | ウップランド | houppelande | 全身 | コート・ローブ | 上半身＋下半身 | 主層 | 歴史 | 旧 garments/houppelande |
| `priest_robe` | 司祭風ローブ | priest-style robe | 全身 | コート・ローブ | 上半身＋下半身 | 主層 | ファンタジー | 旧 garments/priest_robe |
| `cb_blouse` | ブラウス | blouse | 上半身 | トップス | 上半身 | 主層 | 現代・歴史 | 新規 |
| `cb_shirt` | シャツ | shirt | 上半身 | トップス | 上半身 | 主層 | 現代・歴史 | 新規 |
| `dress_shirt` | ドレスシャツ | crisp dress shirt | 上半身 | トップス | 上半身 | 主層 | 現代 | 旧 parts.inner_shirt/dress_shirt |
| `casual_shirt` | カジュアルシャツ | casual shirt | 上半身 | トップス | 上半身 | 主層 | 現代 | 旧 parts.inner_shirt/casual_shirt |
| `poet_shirt` | ポエットシャツ | poet shirt | 上半身 | トップス | 上半身 | 主層 | 歴史・ファンタジー | 旧 parts.inner_shirt/poet_shirt |
| `pleated_front_shirt` | プリーツ胸当てシャツ | pleated-front shirt | 上半身 | トップス | 上半身 | 主層 | 現代・歴史 | 旧 parts.inner_shirt/pleated_front_shirt |
| `bib_front_shirt` | ビブフロントシャツ | bib-front shirt | 上半身 | トップス | 上半身 | 主層 | 歴史 | 旧 parts.inner_shirt/bib_front_shirt |
| `cb_tshirt` | Tシャツ | T-shirt | 上半身 | トップス | 上半身 | 主層 | 現代 | 新規 |
| `cb_tank_top` | タンクトップ | tank top | 上半身 | トップス | 上半身 | 主層 | 現代 | 新規 |
| `cb_sweater` | セーター・ニット | sweater | 上半身 | トップス | 上半身 | 主層 | 現代 | 新規 |
| `virgin_killer_sweater` | 童貞を殺すセーター | virgin killer sweater with a completely open back and a ribbon tie at the nape | 上半身 | トップス | 上半身 | 主層 | 現代 | 旧 garments/virgin_killer_sweater |
| `cb_sweatshirt` | スウェット | sweatshirt | 上半身 | トップス | 上半身 | 主層 | 現代 | 新規 |
| `cb_hoodie` | パーカー | hoodie | 上半身 | トップス | 上半身 | 主層 | 現代 | 新規 |
| `cb_tunic` | チュニック | tunic | 上半身 | トップス | 上半身＋下半身 | 主層 | 歴史・ファンタジー・和装・民族 | 新規 |
| `cb_doublet` | ダブレット | doublet | 上半身 | ジャケット | 上半身 | 主層 | 歴史・ファンタジー | 新規 |
| `overbust_corset` | オーバーバストコルセット | overbust corset | 上半身 | ベスト・コルセット | 上半身 | 中間着 | 歴史・ファンタジー | 旧 garments/overbust_corset |
| `tailored_vest` | 仕立てベスト | tailored vest | 上半身 | ベスト・コルセット | 上半身 | 中間着 | 現代・歴史 | 旧 parts.vest/tailored_vest |
| `double_breasted_vest` | ダブルのベスト | double-breasted vest | 上半身 | ベスト・コルセット | 上半身 | 中間着 | 現代・歴史 | 旧 parts.vest/double_breasted_vest |
| `brocade_vest` | 織柄ベスト | brocade vest | 上半身 | ベスト・コルセット | 上半身 | 中間着 | 歴史・ファンタジー | 旧 parts.vest/brocade_vest |
| `longline_vest` | ロングベスト | longline vest | 上半身 | ベスト・コルセット | 上半身 | 中間着 | 現代 | 旧 parts.vest/longline_vest |
| `knitted_vest` | ニットベスト | knitted vest | 上半身 | ベスト・コルセット | 上半身 | 中間着 | 現代 | 旧 parts.vest/knitted_vest |
| `utility_vest` | ユーティリティベスト | utility vest | 上半身 | ベスト・コルセット | 上半身 | 中間着 | 現代 | 旧 parts.vest/utility_vest |
| `quilted_gambeson` | キルティング胴着（ガンベゾン） | quilted gambeson | 上半身 | 鎧・胴衣 | 上半身 | 中間着 | 歴史・ファンタジー | 旧 garments/quilted_gambeson |
| `chainmail_tunic` | チェーンメイルのチュニック | chainmail tunic | 上半身 | 鎧・胴衣 | 上半身 | 外層・羽織り | 歴史・ファンタジー | 旧 garments/chainmail_tunic |
| `cb_breastplate` | 胸当て（鎧） | breastplate | 上半身 | 鎧・胴衣 | 上半身 | 外層・羽織り | 歴史・ファンタジー | 新規 |
| `armored_vest` | 装甲ベスト | armored vest | 上半身 | 鎧・胴衣 | 上半身 | 外層・羽織り | ファンタジー | 旧 parts.vest/armored_vest |
| `cb_skirt` | スカート | skirt | 下半身 | スカート | 下半身 | 主層 | 現代・歴史・ファンタジー | 新規 |
| `cb_kilt` | キルト | kilt | 下半身 | スカート | 下半身 | 主層 | 和装・民族 | 新規 |
| `sarong` | パレオ | sarong | 下半身 | スカート | 下半身 | 主層 | 現代・和装・民族 | 旧 parts.cover_up/sarong |
| `cb_trousers` | パンツ・トラウザーズ | trousers | 下半身 | パンツ | 下半身 | 主層 | 現代・歴史 | 新規 |
| `cb_jeans` | ジーンズ | jeans | 下半身 | パンツ | 下半身 | 主層 | 現代 | 新規 |
| `cargo_pants` | カーゴパンツ | cargo pants | 下半身 | パンツ | 下半身 | 主層 | 現代 | 旧 parts.bottoms/cargo_pants |
| `joggers` | ジョガーパンツ | joggers | 下半身 | パンツ | 下半身 | 主層 | 現代 | 旧 parts.bottoms/joggers |
| `culottes` | キュロット | culottes | 下半身 | パンツ | 下半身 | 主層 | 現代 | 旧 parts.bottoms/culottes |
| `shorts` | ショートパンツ | shorts | 下半身 | パンツ | 下半身 | 主層 | 現代 | 旧 parts.bottoms/shorts |
| `tailored_shorts` | 仕立てのよいショーツ | tailored shorts | 下半身 | パンツ | 下半身 | 主層 | 現代・歴史 | 旧 parts.bottoms/tailored_shorts |
| `cb_leggings` | レギンス | leggings | 下半身 | パンツ | 下半身 | 内側 | 現代 | 新規 |
| `cb_breeches` | ブリーチズ（膝丈ズボン） | breeches | 下半身 | パンツ | 下半身 | 主層 | 歴史・ファンタジー | 新規 |
| `cb_hakama` | 袴 | hakama | 下半身 | パンツ | 下半身 | 主層 | 和装・民族 | 新規 |
| `swim_trunks` | サーフトランクス | board shorts | 下半身 | パンツ | 下半身 | 主層 | 現代 | 旧 garments/swim_trunks |
| `cb_jacket` | ジャケット | jacket | アウター | ジャケット | 上半身 | 外層・羽織り | 現代・歴史・ファンタジー | 新規 |
| `cb_blazer` | ブレザー | blazer | アウター | ジャケット | 上半身 | 外層・羽織り | 現代 | 新規 |
| `cb_biker_jacket` | ライダースジャケット | biker jacket | アウター | ジャケット | 上半身 | 外層・羽織り | 現代 | 新規 |
| `cb_denim_jacket` | デニムジャケット | denim jacket | アウター | ジャケット | 上半身 | 外層・羽織り | 現代 | 新規 |
| `cb_bomber_jacket` | ボンバージャケット | bomber jacket | アウター | ジャケット | 上半身 | 外層・羽織り | 現代 | 新規 |
| `cb_puffer_jacket` | ダウンジャケット | puffer jacket | アウター | ジャケット | 上半身 | 外層・羽織り | 現代 | 新規 |
| `cb_bolero` | ボレロ | bolero | アウター | ジャケット | 上半身 | 外層・羽織り | 現代・和装・民族・舞台・仮装 | 新規 |
| `cb_cardigan` | カーディガン | cardigan | アウター | ジャケット | 上半身 | 中間着 | 現代 | 新規 |
| `cb_tailcoat` | 燕尾服の上着 | tailcoat | アウター | コート・ローブ | 上半身 | 外層・羽織り | 歴史・舞台・仮装 | 新規 |
| `cb_frock_coat` | フロックコート | frock coat | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 歴史・ファンタジー | 新規 |
| `sherwani` | シェルワニ | sherwani | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 和装・民族 | 旧 garments/sherwani |
| `long_coat` | ロングコート | long coat | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 現代・ファンタジー | 旧 garments/long_coat |
| `trench_coat` | トレンチコート | trench coat | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 現代 | 旧 garments/trench_coat |
| `cb_peacoat` | ピーコート | peacoat | アウター | コート・ローブ | 上半身 | 外層・羽織り | 現代 | 新規 |
| `cape_coat` | ケープコート | cape coat | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 現代・歴史 | 旧 garments/cape_coat |
| `fur_coat` | ファーコート | fur coat | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 現代・歴史 | 旧 garments/fur_coat |
| `technical_anorak` | テクニカルアノラック | technical anorak | アウター | ジャケット | 上半身 | 外層・羽織り | 現代 | 旧 garments/technical_anorak |
| `fishtail_parka` | モッズパーカ | fishtail parka | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 現代 | 旧 garments/fishtail_parka |
| `cb_lab_coat` | 白衣 | lab coat | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | 現代 | 新規 |
| `mage_robe` | 魔術師のローブ | mage robe | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | ファンタジー | 旧 garments/mage_robe |
| `traveling_robe` | 旅装ローブ | traveling robe | アウター | コート・ローブ | 上半身＋下半身 | 外層・羽織り | ファンタジー | 旧 garments/traveling_robe |
| `cb_cape` | ケープ | cape | アウター | ケープ・外套 | 上半身 | 外層・羽織り | 歴史・ファンタジー・舞台・仮装 | 新規 |
| `cb_cloak` | マント・外套 | cloak | アウター | ケープ・外套 | 上半身＋下半身 | 外層・羽織り | 歴史・ファンタジー | 新規 |
| `venetian_carnival_cloak` | ヴェネツィアの仮面祭クローク | Venetian carnival cloak | アウター | ケープ・外套 | 上半身＋下半身 | 外層・羽織り | 歴史・舞台・仮装 | 旧 garments/venetian_carnival_cloak |
| `woven_poncho` | 織りのポンチョ | woven poncho | アウター | ケープ・外套 | 上半身 | 外層・羽織り | 和装・民族・現代 | 旧 garments/woven_poncho |
| `cb_haori` | 羽織 | haori jacket | アウター | 和装 | 上半身 | 外層・羽織り | 和装・民族 | 新規 |
| `happi_coat` | 法被 | happi coat | アウター | 和装 | 上半身 | 外層・羽織り | 和装・民族 | 旧 garments/happi_coat |
| `kariginu` | 狩衣 | kariginu | アウター | 和装 | 上半身＋下半身 | 外層・羽織り | 和装・民族・歴史 | 旧 garments/kariginu |
| `cb_tabard` | タバード | tabard | アウター | エプロン・タバード | 上半身＋下半身 | 外層・羽織り | 歴史・ファンタジー | 新規 |
| `cb_surcoat` | サーコート | surcoat | アウター | エプロン・タバード | 上半身＋下半身 | 外層・羽織り | 歴史・ファンタジー | 新規 |
| `cb_apron` | エプロン | apron | アウター | エプロン・タバード | 上半身＋下半身 | 外層・羽織り | 現代・歴史・舞台・仮装 | 新規 |
| `cb_camisole` | キャミソール | camisole | インナー | キャミソール・スリップ | 上半身 | 内側 | 現代 | 新規 |
| `cb_slip` | スリップ（下着） | slip | インナー | キャミソール・スリップ | 上半身＋下半身 | 内側 | 現代・歴史 | 新規 |
| `chemise` | シュミーズ | chemise | インナー | キャミソール・スリップ | 上半身＋下半身 | 内側 | 歴史 | 旧 garments/chemise |
| `sleeveless_inner_shirt` | ノースリーブのインナーシャツ | sleeveless inner shirt | インナー | トップス | 上半身 | 内側 | 現代 | 旧 parts.inner_shirt/sleeveless_inner_shirt |
| `lace_bodysuit` | レースボディスーツ | lace bodysuit | インナー | ボディスーツ・水着 | 上半身＋下半身 | 内側 | 現代 | 旧 garments/lace_bodysuit |
| `babydoll` | ベビードール | babydoll | インナー | キャミソール・スリップ | 上半身＋下半身 | 内側 | 現代 | 旧 garments/babydoll |
| `cooling_undersuit` | 冷却チューブの宇宙アンダースーツ | cooling-tube undersuit | インナー | ボディスーツ・水着 | 上半身＋下半身 | 内側 | ファンタジー | 旧 garments/cooling_undersuit |
| `cb_petticoat` | ペチコート | petticoat | インナー | ペチコート | 下半身 | 内側 | 歴史・現代・舞台・仮装 | 新規 |
| `cb_hoop_skirt` | パニエ・フープスカート | hoop skirt | インナー | ペチコート | 下半身 | 内側 | 歴史・舞台・仮装 | 新規 |
| `cb_bloomers` | ドロワーズ | bloomers | インナー | パンツ | 下半身 | 内側 | 歴史 | 新規 |
| `cb_nagajuban` | 長襦袢 | nagajuban underkimono | インナー | 和装 | 上半身＋下半身 | 内側 | 和装・民族 | 新規 |

## 衣服種別と出せる部位

初期表示＝待ち針を最初から出す部位、展開＝「ほかの部位」から出す部位。

| 種別 | 初期表示 | 展開 | 丈の候補 |
|---|---|---|---|
| `cb_kind_top` トップス | 襟・首元・袖・胴部・裾 | 肩・開閉・ウエスト・背中・開口・フード | cb_len_top |
| `cb_kind_dress` ワンピース・ドレス | 襟・首元・袖・胴部・ウエスト・スカート形状・裾 | 肩・肩紐・開閉・背中・開口 | cb_len_skirt |
| `cb_kind_jumpsuit` つなぎ・ジャンプスーツ | 襟・首元・袖・ウエスト・パンツの形 | 肩・肩紐・胴部・開閉・背中・開口・裾 | cb_len_pants |
| `cb_kind_leotard` ボディスーツ・水着 | 首元・袖・肩紐・背中 | 襟・胴部・開閉・開口・肩 | — |
| `cb_kind_skirt` スカート | ウエスト・スカート形状・裾 | 開閉・開口 | cb_len_skirt |
| `cb_kind_pants` パンツ | ウエスト・パンツの形・裾 | 開閉・開口 | cb_len_pants |
| `cb_kind_vest` ベスト・コルセット | 襟・首元・胴部・開閉・裾 | 肩紐・背中・ウエスト | cb_len_top |
| `cb_kind_jacket` ジャケット | 襟・袖・開閉・裾 | 肩・胴部・ウエスト・背中・フード | cb_len_top |
| `cb_kind_coat` コート・ローブ | 襟・袖・開閉・ウエスト・裾 | 肩・胴部・背中・フード | cb_len_coat |
| `cb_kind_cape` ケープ・外套 | 襟・開閉・裾・フード | 肩 | cb_len_coat |
| `cb_kind_kimono` 和装 | 襟・袖・ウエスト・裾 | 胴部 | cb_len_coat |
| `cb_kind_overlay` エプロン・タバード | 首元・ウエスト・裾 | 胴部・開閉・肩紐 | cb_len_coat |
| `cb_kind_slip` キャミソール・スリップ | 首元・肩紐・裾 | 胴部・背中 | cb_len_skirt |
| `cb_kind_underskirt` ペチコート | ウエスト・スカート形状・裾 | — | cb_len_skirt |
| `cb_kind_armor` 鎧・胴衣 | 胴部・肩・開閉 | 裾・襟・袖 | cb_len_top |
| `cb_kind_ensemble` セット衣装 | 旧大分類から導出 | — | cb_len_coat |

## 部位の編集軸

旧スロットの選択肢を、意味ごとの軸（形状・長さ・幅・構造など）へ振り分けた。`mod` 等が付いた値は、旧IDの英語に加えて新しい英語の形を定義したもの。

### 襟（`collar`）

英語の芯：`collar`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 形状 | 形状（名詞句） | `high_standing_collar` | 立ち襟 | high standing collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `stand_collar` | 低い立ち襟 | stand collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `detachable_standing_collar` | 取り外し立ち襟 | detachable standing collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `sailor_collar` | セーラー襟 | sailor collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `ruffled_collar` | フリル襟 | ruffled collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `point_collar` | 標準のシャツ襟 | point collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `spread_collar` | 開きの広いシャツ襟 | spread collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `button_down_collar` | ボタンダウン襟 | button-down collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `band_collar` | バンドカラー | band collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `mandarin_collar` | マンダリンカラー | mandarin collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `wing_collar` | ウィングカラー | wing collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `open_collar` | 開襟 | open collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `peter_pan_collar` | ピーターパンカラー | Peter Pan collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `rounded_collar` | 丸い襟先 | rounded collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `shawl_collar` | ショールカラー | shawl collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `wide_lapel` | 広いラペル | wide lapels |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `narrow_lapels` | 細いラペル | narrow lapels |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `notched_lapels` | ノッチドラペル | notched lapels |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `peak_lapels` | ピークドラペル | peak lapels |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `shawl_lapels` | ショールラペル | shawl lapels |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `lace_collar` | レース襟 | lace collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `fur_trimmed_collar` | 毛皮縁の襟 | fur-trimmed collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `split_collar` | 切り込みのある襟 | split collar |  | 旧 parts.collar |
| 形状 | 形状（名詞句） | `asymmetric_lapels` | 左右非対称のラペル | asymmetric lapels |  | 旧 parts.asymmetry_detail |
| 形状 | 形状（名詞句） | `offset_collar` | 位置をずらした襟 | offset collar |  | 旧 parts.asymmetry_detail |
| 形状 | 形状（名詞句） | `no_collar` | 襟なし | collarless | noun: no collar / 「なし」 | 旧 parts.collar |
| 大きさ | 修飾語 | `cb_collar_small` | 小さめ |  | mod: small | 新規 |
| 大きさ | 修飾語 | `cb_collar_large` | 大きめ |  | mod: large | 新規 |
| 大きさ | 修飾語 | `oversized_collar` | 大きな襟 | oversized collar | mod: oversized | 旧 parts.collar |

### 首元（`neckline`）

英語の芯：`neckline`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 形状 | 形状（名詞句） | `crew_neck` | クルーネック | crew neck |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `round_neck` | ラウンドネック | round neck |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `v_neck` | Vネック | V-neck |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `deep_v_neck` | 深いVネック | deep V-neck |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `scoop_neck` | 深い丸首 | scoop neck |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `boat_neck` | ボートネック | boat neck |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `square_neckline` | 角襟 | square neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `sweetheart_neckline` | ハートカット | sweetheart neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `high_neckline` | 詰まった胸元 | high neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `mock_neck` | 低めの立ち首 | mock-neck opening |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `funnel_neck` | ファネルネック | funnel neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `wide_neckline` | 広い胸元 | wide neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `keyhole_neckline` | キーホール | keyhole neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `illusion_neckline` | イリュージョン | illusion neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `plunging_neckline` | 深いV | plunging neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `halter_neckline` | ホルターネック | halter neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `one_shoulder_neckline` | ワンショルダー | one-shoulder neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `asymmetric_neckline` | 非対称の胸元 | asymmetric neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `off_center_neckline` | 中心をずらした胸元 | off-center neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `wrap_neckline` | 巻き合わせの胸元 | wrap neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `surplice_neckline` | 交差する打ち合わせ | surplice neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `cowl_neckline` | たるみのある胸元 | cowl neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `split_neckline` | 切り込み入りの胸元 | split neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `notch_neckline` | 小さな角切りの胸元 | notch neckline |  | 旧 parts.neckline |
| 形状 | 形状（名詞句） | `open_neckline` | 開いたシャツの胸元 | open neckline |  | 旧 parts.neckline |

### 肩（`shoulders`）

英語の芯：`shoulders`／左右を分けられる

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 形状 | 形状（名詞句） | `natural_shoulders` | 自然な肩 | natural shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `fitted_shoulders` | 肩に沿う | fitted shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `structured_shoulders` | 構築的な肩 | structured shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `padded_shoulders` | 肩パッド | padded shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `broad_shoulders` | 広い肩幅 | broad shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `puff_shoulders` | パフ | puffed shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `gathered_shoulders` | ギャザー入りの肩 | gathered shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `dropped_shoulders` | ドロップショルダー | dropped shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `raglan_shoulders` | ラグランの肩 | raglan shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `cape_shoulders` | ケープ状の肩 | cape shoulders |  | 旧 parts.shoulders |
| 形状 | 形状（名詞句） | `epaulettes` | 肩章 | epaulettes |  | 旧 parts.shoulders |
| 肩の出し方 | 独立句 | `off_shoulder` | オフショルダー | off-shoulder | noun: an off-shoulder cut | 旧 parts.shoulders |
| 肩の出し方 | 独立句 | `one_shoulder` | 片肩 | one-shoulder design |  | 旧 parts.shoulders |
| 肩の出し方 | 独立句 | `cold_shoulder` | 肩あき | cold-shoulder design |  | 旧 parts.shoulders |

### 袖（`sleeves`）

英語の芯：`sleeves`／左右を分けられる

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 長さ | 修飾語 | `sleeveless` | 袖なし | sleeveless | noun: no sleeves / 「なし」 | 旧 parts.sleeves |
| 長さ | 修飾語 | `short_sleeves` | 半袖 | short sleeves | mod: short | 旧 parts.sleeves |
| 長さ | 修飾語 | `elbow_sleeves` | 肘丈の袖 | elbow-length sleeves | mod: elbow-length | 旧 parts.sleeves |
| 長さ | 修飾語 | `three_quarter_sleeves` | 七分袖 | three-quarter sleeves | mod: three-quarter-length | 旧 parts.sleeves |
| 長さ | 修飾語 | `long_sleeves` | 長袖 | long sleeves | mod: long | 旧 parts.sleeves |
| 長さ | 修飾語 | `extra_long_sleeves` | 長く余る袖 | extra-long sleeves | mod: extra-long | 旧 parts.sleeves |
| 長さ | 修飾語 | `hand_covering_sleeves` | 手を覆う袖 | hand-covering sleeves | mod: hand-covering | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `puff_sleeves` | パフスリーブ | puff sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `balloon_sleeves` | バルーンスリーブ | balloon sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `bishop_sleeves` | ビショップスリーブ | bishop sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `lantern_sleeves` | ランタンスリーブ | lantern sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `leg_of_mutton_sleeves` | レッグオブマトンスリーブ | leg-of-mutton sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `bell_sleeves` | ベル袖 | bell sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `trumpet_sleeves` | トランペットスリーブ | trumpet sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `flared_sleeves` | フレアスリーブ | flared sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `kimono_sleeves` | 身頃続きの広袖 | kimono sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `raglan_sleeves` | ラグラン袖 | raglan sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `dolman_sleeves` | ドルマン袖 | dolman sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `batwing_sleeves` | 深い袖ぐりの袖 | batwing sleeves |  | 旧 parts.sleeves |
| 形状 | 形状（名詞句） | `cap_sleeves` | ごく短い袖 | cap sleeves |  | 旧 parts.sleeves |
| 幅・ボリューム | 修飾語 | `fitted_sleeves` | 体に沿う袖 | fitted sleeves | mod: fitted | 旧 parts.sleeves |
| 幅・ボリューム | 修飾語 | `straight_sleeves` | まっすぐな袖 | straight sleeves | mod: straight | 旧 parts.sleeves |
| 幅・ボリューム | 修飾語 | `tapered_sleeves` | 先細りの袖 | tapered sleeves | mod: tapered | 旧 parts.sleeves |
| 幅・ボリューム | 修飾語 | `wide_sleeves` | 広袖 | wide flowing sleeves | mod: wide | 旧 parts.sleeves |
| 構造（複数） | 修飾語 | `slit_sleeves` | 細いスリット入りの袖 | slit sleeves | mod: slit | 旧 parts.sleeves |
| 構造（複数） | 修飾語 | `split_sleeves` | 大きく割れた袖 | split sleeves | mod: split | 旧 parts.sleeves |
| 構造（複数） | 修飾語 | `layered_sleeves` | 重ね袖 | layered sleeves | mod: layered | 旧 parts.sleeves |
| 構造（複数） | 修飾語 | `detached_sleeves` | 付け袖 | detached sleeves | mod: detached | 旧 parts.sleeves |
| 構造（複数） | 修飾語 | `overlay_sleeves` | 透ける重ね袖 | transparent overlay sleeves | mod: sheer-overlay | 旧 parts.sleeves |
| 袖口 | 下位の部位 | `plain_cuffs` | 無地 | plain cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `lace_cuffs` | レース | lace-trimmed cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `ruffled_cuffs` | フリル袖口 | ruffled cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `buttoned_cuffs` | ボタン付き袖口 | buttoned cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `french_cuffs` | ダブルカフス | French cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `folded_cuffs` | 折り返し袖口 | folded cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `rolled_cuffs` | ロール状の袖口 | rolled cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `wide_cuffs` | 広い袖口 | wide cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `narrow_cuffs` | 細い袖口 | narrow cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `flared_cuffs` | 広がる袖口 | flared cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `ornate_cuffs` | 装飾的 | ornate cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `buckled_cuffs` | バックル | buckled cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `elastic_cuffs` | ゴム入り袖口 | elastic cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `ribbed_cuffs` | リブ袖口 | ribbed cuffs |  | 旧 parts.cuffs |
| 袖口 | 下位の部位 | `split_cuffs` | スリット袖口 | split cuffs |  | 旧 parts.cuffs |

### 胴部（`cb_bodice`） — 新設

英語の芯：`bodice`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 構造（複数） | 独立句 | `princess_seams` | プリンセスライン | princess seams |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `panel_construction` | パネル仕立て | panel construction |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `shaped_seams` | 立体的な切り替え | shaped seams |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `contrast_seams` | 配色の切り替え線 | contrast seams |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `decorative_seams` | 装飾的な縫い目 | decorative seams |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `topstitched` | ステッチを見せる仕立て | topstitched construction |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `quilted_panels` | キルティングパネル | quilted panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `pleated_panels` | プリーツパネル | pleated panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `gathered_panels` | ギャザーパネル | gathered panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `ruched_construction` | ルーシュ仕立て | ruched construction |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `shirred_construction` | シャーリング仕立て | shirred construction |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `draped_panels` | ドレープパネル | draped panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `wrapped_panels` | 巻き付けパネル | wrapped panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `layered_panels` | 重ねパネル | layered panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `overlapping_panels` | 重なり合うパネル | overlapping panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `corseted_structure` | コルセット構造 | corseted structure |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `boned_structure` | ボーン入り構造 | boned structure |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `reinforced_structure` | 補強された構造 | reinforced structure |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `unstructured` | 柔らかな非構築仕立て | soft unstructured construction |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `modular_panels` | モジュール式パネル | modular panels |  | 旧 parts.construction_detail |
| 構造（複数） | 独立句 | `detachable_panels` | 着脱式パネル | detachable panels |  | 旧 parts.construction_detail |
| 左右差（複数） | 独立句 | `diagonal_draping` | 斜めのドレープ | diagonal draping |  | 旧 parts.asymmetry_detail |
| 左右差（複数） | 独立句 | `one_sided_pleating` | 片側のプリーツ | one-sided pleating |  | 旧 parts.asymmetry_detail |
| 左右差（複数） | 独立句 | `one_sided_ruffles` | 片側のラッフル | one-sided ruffles |  | 旧 parts.asymmetry_detail |
| 左右差（複数） | 独立句 | `one_sided_ornamentation` | 片側に集めた装飾 | one-sided ornamentation |  | 旧 parts.asymmetry_detail |
| 左右差（複数） | 独立句 | `side_focused_design` | 片側に寄せた構成 | side-focused design |  | 旧 parts.asymmetry_detail |

### 開閉（`closure`）

英語の芯：`closure`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 留め方 | 独立句 | `button_front` | 前ボタン | button-front closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `hidden_placket` | 隠しボタン | hidden button placket |  | 旧 parts.closure |
| 留め方 | 独立句 | `single_breasted` | シングルの打ち合わせ | single-breasted closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `double_breasted` | ダブルの打ち合わせ | double-breasted closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `zip_front` | 前ファスナー | zip-front closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `asymmetric_zipper` | 斜めのファスナー | asymmetric zipper |  | 旧 parts.closure |
| 留め方 | 独立句 | `side_zipper` | 脇ファスナー | side zipper |  | 旧 parts.closure |
| 留め方 | 独立句 | `back_zipper` | 背面ファスナー | back zipper |  | 旧 parts.closure |
| 留め方 | 独立句 | `concealed_zipper` | コンシールファスナー | concealed zipper |  | 旧 parts.closure |
| 留め方 | 独立句 | `snap_buttons` | スナップボタン | snap-button closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `hook_and_eye` | ホック | hook-and-eye closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `buckle_fastening` | バックル留め | buckle fastening |  | 旧 parts.closure |
| 留め方 | 独立句 | `multiple_buckles` | 複数バックル | multiple buckle fastenings |  | 旧 parts.closure |
| 留め方 | 独立句 | `clasp_closure` | クラスプ留め | clasp closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `fictional_clasp` | 磁力式に見える架空留め具 | magnetic-looking fictional clasp |  | 旧 parts.closure |
| 留め方 | 独立句 | `lace_up_front` | 前の編み上げ | lace-up front |  | 旧 parts.closure |
| 留め方 | 独立句 | `lace_up_back` | 後ろの編み上げ | lace-up back |  | 旧 parts.closure |
| 留め方 | 独立句 | `corset_lacing` | コルセット編み上げ | corset lacing |  | 旧 parts.closure |
| 留め方 | 独立句 | `wrap_closure` | 巻き合わせ | wrap closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `tie_front` | 前結び | tie-front closure |  | 旧 parts.closure |
| 留め方 | 独立句 | `frog_closures` | チャイナボタン | frog closures |  | 旧 parts.closure |
| 留め方 | 独立句 | `knot_buttons` | 結びボタン | knot buttons |  | 旧 parts.closure |
| 留め方 | 独立句 | `diagonal_closure` | 斜めの開閉線 | diagonal closure |  | 旧 parts.asymmetry_detail |

### ウエスト（`waist`）

英語の芯：`waist`／色・素材は「帯・ベルト（衣装付属）」に付く

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 位置・締め具合 | 独立句 | `natural_waist` | 自然 | natural waistline |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `high_waist` | 高い位置 | high waistline |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `empire_waist` | エンパイア | empire waistline |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `dropped_waist` | 低い位置 | dropped waistline |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `low_waist` | ローウエスト | low waistline |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `fitted_waist` | 絞る | fitted waist |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `cinched_waist` | 強く絞る | cinched waist |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `loose_waist` | ゆとりのある腰回り | loose waistline |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `elongated_waist` | 胴長シルエット | elongated waist |  | 旧 silhouette.waist |
| 位置・締め具合 | 独立句 | `corseted_silhouette` | コルセット状 | corseted silhouette |  | 旧 silhouette.waist |
| 構造 | 独立句 | `corset_waist` | コルセット | corseted waist |  | 旧 parts.waist |
| 構造 | 独立句 | `peplum_waist` | ペプラム | peplum waist |  | 旧 parts.waist |
| 構造 | 独立句 | `drawstring_waist` | ドローストリング | drawstring waist |  | 旧 parts.waist |
| 構造 | 独立句 | `elastic_waistband` | ゴムウエスト | elastic waistband |  | 旧 parts.waist |
| 構造 | 独立句 | `waist_panel` | 飾りウエストパネル | decorative waist panel |  | 旧 parts.waist |
| 構造 | 独立句 | `waist_harness` | ウエストハーネス | waist harness |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `sash` | 布のサッシュ | sash |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `royal_sash` | 飾り帯 | royal sash |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `obi` | 帯 | obi |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `ribbon_tie` | リボン | ribbon tied at the waist |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `bow_belt` | リボン結びのベルト | bow belt |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `leather_belt` | 革ベルト | leather belt |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `narrow_belt` | 細いベルト | narrow belt |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `wide_belt` | 幅広ベルト | wide belt |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `double_belt` | 二重ベルト | double belt |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `utility_belt` | ユーティリティベルト | utility belt |  | 旧 parts.waist |
| 帯・ベルト（衣装付属） | 独立句 | `chain_belt` | チェーンベルト | chain belt |  | 旧 parts.waist |

### スカート形状（`skirt_shape`）

英語の芯：`skirt`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 形状 | 形状（名詞句） | `a_line_skirt` | Aライン | A-line skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `straight_skirt` | ストレート | straight skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `pencil_skirt` | タイト | pencil skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `pleated_skirt` | プリーツ | pleated skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `circle_skirt` | サーキュラー | circle skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `full_skirt` | 豊かなフルスカート | full skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `gathered_skirt` | ギャザー | gathered skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `tiered_skirt` | 段フリル | tiered skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `mermaid_skirt` | マーメイド | mermaid skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `micro_mini_skirt` | マイクロミニ | micro mini skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `bubble_skirt` | バルーン | bubble skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `tulip_skirt` | チューリップ | tulip skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `wrap_skirt` | 巻きスカート | wrap skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `handkerchief_skirt` | ハンカチーフ | handkerchief skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `asymmetric_skirt` | 非対称 | asymmetric skirt |  | 旧 parts.skirt_shape |
| 形状 | 形状（名詞句） | `fishtail_skirt` | 後ろ裾が長い形 | fishtail skirt |  | 旧 parts.skirt_shape |
| 幅・ボリューム | 修飾語 | `slim` | 細身 | slim lower body | mod: slim | 旧 silhouette.lowerVolume |
| 幅・ボリューム | 修飾語 | `flared` | 広がる | flared | mod: flared | 旧 silhouette.lowerVolume |
| 幅・ボリューム | 修飾語 | `voluminous` | 大きく膨らむ | voluminous skirt | mod: voluminous | 旧 silhouette.lowerVolume |
| 幅・ボリューム | 修飾語 | `bell_volume` | ベル型 | bell-shaped volume | mod: bell-shaped | 旧 silhouette.lowerVolume |
| 段数※ | 後置句 | `cb_tiers_2` | 2段 |  | suffix: with two tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_3` | 3段 |  | suffix: with three tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_4` | 4段 |  | suffix: with four tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_5` | 5段 |  | suffix: with five tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_many` | 多段 |  | suffix: with many tiers | 新規 |
| 構造 | 独立句 | `asymmetric_skirt_panel` | 非対称のスカートパネル | asymmetric skirt panel |  | 旧 parts.asymmetry_detail |

※ 段数は shape が tiered_skirt のときだけ表示・出力する。

### パンツの形（`cb_leg`） — 新設

英語の芯：衣服名へ統合

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 脚の形 | 修飾語 | `fitted_trousers` | 細身のトラウザーズ | fitted trousers | mod: fitted | 旧 parts.bottoms |
| 脚の形 | 修飾語 | `straight_trousers` | ストレートパンツ | straight trousers | mod: straight-leg | 旧 parts.bottoms |
| 脚の形 | 修飾語 | `tapered_trousers` | テーパードパンツ | tapered trousers | mod: tapered | 旧 parts.bottoms |
| 脚の形 | 修飾語 | `flared_trousers` | フレアパンツ | flared trousers | mod: flared | 旧 parts.bottoms |
| 脚の形 | 修飾語 | `wide_trousers` | ワイドパンツ | wide-leg trousers | mod: wide-leg | 旧 parts.bottoms |
| 脚の形 | 修飾語 | `cb_leg_balloon` | バルーン |  | mod: balloon-leg | 新規 |

### 裾（`hem`）

英語の芯：`hem`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 形状 | 修飾語 | `straight_hem` | 直線 | straight hem | mod: straight | 旧 parts.hem |
| 形状 | 修飾語 | `curved_hem` | 曲線の裾 | curved hem | mod: curved | 旧 parts.hem |
| 形状 | 修飾語 | `rounded_hem` | 丸い裾 | rounded hem | mod: rounded | 旧 parts.hem |
| 形状 | 修飾語 | `scalloped_hem` | スカラップ裾 | scalloped hem | mod: scalloped | 旧 parts.hem |
| 形状 | 修飾語 | `asymmetric_hem` | 非対称の裾 | asymmetric hem | mod: asymmetric | 旧 parts.hem |
| 形状 | 修飾語 | `uneven_hem` | 不揃いの裾 | uneven hem | mod: uneven | 旧 parts.asymmetry_detail |
| 形状 | 修飾語 | `handkerchief_hem` | ハンカチーフ裾 | handkerchief hem | mod: handkerchief | 旧 parts.hem |
| 形状 | 修飾語 | `high_low_hem` | 前が短く後ろが長い裾 | high-low hem | mod: high-low | 旧 parts.hem |
| 形状 | 修飾語 | `fishtail_hem` | フィッシュテール裾 | fishtail hem | mod: fishtail | 旧 parts.hem |
| 形状 | 修飾語 | `stepped_hem` | 段差のある裾 | stepped hem | mod: stepped | 旧 parts.hem |
| 形状 | 修飾語 | `trailing_hem` | 引きずる裾 | trailing hem | mod: trailing | 旧 parts.hem |
| 形状 | 修飾語 | `floor_sweeping_hem` | 床を掃く裾 | floor-sweeping hem | mod: floor-sweeping | 旧 parts.hem |
| 仕上げ | 修飾語 | `ruffled_hem` | ラッフル裾 | ruffled hem | mod: ruffled | 旧 parts.hem |
| 仕上げ | 修飾語 | `layered_hem` | 重ね裾 | layered hem | mod: layered | 旧 parts.hem |
| 仕上げ | 修飾語 | `lace_hem` | レース縁 | lace-trimmed hem | mod: lace-trimmed | 旧 parts.hem |
| 仕上げ | 修飾語 | `raw_hem` | 切りっぱなし裾 | raw hem | mod: raw | 旧 parts.hem |
| 仕上げ | 修飾語 | `torn_hem` | 破れ裾 | frayed hem | mod: frayed | 旧 parts.hem |
| 段数※ | 後置句 | `cb_tiers_2` | 2段 |  | suffix: with two tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_3` | 3段 |  | suffix: with three tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_4` | 4段 |  | suffix: with four tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_5` | 5段 |  | suffix: with five tiers | 新規 |
| 段数※ | 後置句 | `cb_tiers_many` | 多段 |  | suffix: with many tiers | 新規 |
| スリット | 後置句 | `split_hem` | 割れた裾 | split hem | suffix: with a split | 旧 parts.hem |
| スリット | 後置句 | `side_slit_hem` | 片脇スリット裾 | side-slit hem | suffix: with a side slit | 旧 parts.hem |
| スリット | 後置句 | `double_slit_hem` | 両脇スリット裾 | double-slit hem | suffix: with slits on both sides | 旧 parts.hem |
| スリット | 後置句 | `high_slit_hem` | 高いサイドスリット | high side-slit hem | suffix: with a high side slit | 旧 parts.hem |
| スリット | 後置句 | `modest_slit_hem` | 控えめなサイドスリット | modest side-slit hem | suffix: with a modest side slit | 旧 parts.hem |

※ 段数は finish が ruffled_hem・layered_hem のときだけ表示・出力する。

### 肩紐（`straps`）

英語の芯：`straps`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 種類 | 独立句 | `thin_straps` | 細い肩紐 | thin shoulder straps |  | 旧 parts.straps |
| 種類 | 独立句 | `halter_strap` | ホルターネック | halter neck straps |  | 旧 parts.straps |
| 種類 | 独立句 | `cross_back_straps` | クロスバック | cross-back straps |  | 旧 parts.straps |
| 種類 | 独立句 | `strapless` | ストラップなし | strapless | noun: a strapless cut / 「なし」 | 旧 parts.straps |

### 背中（`back`）

英語の芯：`back`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 開き | 独立句 | `covered_back` | 背中を覆う | covered back |  | 旧 parts.back |
| 開き | 独立句 | `open_back` | 背中開き | open back |  | 旧 parts.back |
| 開き | 独立句 | `low_back` | 低い背あき | low back |  | 旧 parts.cutout |
| 開き | 独立句 | `upper_back_cutout` | 背面上部の開口 | upper-back cutout |  | 旧 parts.cutout |
| 開き | 独立句 | `backless` | 背面を覆わない構造 | backless design |  | 旧 parts.cutout |

### 開口（`cutout`）

英語の芯：`cutouts`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 種類（複数） | 独立句 | `small_keyhole` | 小さなキーホール | small keyhole cutout |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `chest_keyhole` | 胸元の縦長キーホール | chest keyhole |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `shoulder_cutouts` | 肩の開口 | shoulder cutouts |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `cold_shoulder_cutouts` | 肩先の開口 | cold-shoulder cutouts |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `side_cutouts` | 脇のカットアウト | side cutouts |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `deep_side_openings` | 深い脇あき | deep side openings |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `underarm_cutouts` | 袖下のカットアウト | underarm cutouts |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `waist_cutouts` | 腰のカットアウト | waist cutouts |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `midriff_cutout` | 中央のカットアウト | midriff cutout |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `geometric_cutouts` | 幾何学カットアウト | geometric cutouts |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `diamond_cutout` | ひし形カットアウト | diamond cutout |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `circular_cutout` | 円形カットアウト | circular cutout |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `asymmetric_cutout` | 非対称カットアウト | asymmetric cutout |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `side_open_panels` | 脇が開いたパネル | side-open panels |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `open_sides` | 脇を覆わない構造 | open sides |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `layered_cutout_panels` | 重ねた開口パネル | layered cutout panels |  | 旧 parts.cutout |
| 種類（複数） | 独立句 | `mesh_inset_cutout` | メッシュ入りカットアウト | mesh-inset cutout |  | 旧 parts.cutout |

### フード（`cb_hood`） — 新設

英語の芯：`hood`

| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |
|---|---|---|---|---|---|---|
| 形状 | 形状（名詞句） | `cb_hood_plain` | 標準のフード | hood |  | 新規 |
| 形状 | 形状（名詞句） | `cb_hood_pointed` | 先の尖ったフード | pointed hood |  | 新規 |
| 形状 | 形状（名詞句） | `cb_hood_deep` | 深いフード | deep hood |  | 新規 |
| 形状 | 形状（名詞句） | `cb_hood_wide` | 襟ぐりの広いフード | wide draped hood |  | 新規 |

## 装飾の位置（新規）

| ID | 日本語名 | 英語 |
|---|---|---|
| `cb_bodice` | 胴部 | bodice |
| `cb_front` | 前身頃 | front |
| `cb_neckline` | 首元 | neckline |
| `cb_upper_sleeves` | 袖の上部 | upper sleeves |
| `cb_placket` | 前立て | front placket |
| `cb_sides` | 脇 | sides |

## 装飾の配置（新規）

`{loc}` に位置の英語が入る。位置がないときは「位置なし」の形。

| ID | 日本語名 | 位置あり | 位置なし |
|---|---|---|---|
| `cb_arr_diagonal` | 斜め | set diagonally across the {loc} | set diagonally |
| `cb_arr_edging` | 縁取り | edging the {loc} | as edging |
| `cb_arr_row` | 一列に並べる | in a row along the {loc} | in a row |
| `cb_arr_vertical` | 縦に通す | running vertically down the {loc} | running vertically |
| `cb_arr_scattered` | 散らす | scattered across the {loc} | scattered |
| `cb_arr_cluster` | 一か所に集める | clustered at the {loc} | in a cluster |
| `cb_arr_center` | 中央に置く | centered on the {loc} | at the center |
| `cb_arr_allover` | 全面 | covering the {loc} | all over |

## 丈・シルエットの修飾語形（旧IDに追加した英語）

| 旧ID | 修飾語 | 後置句 |
|---|---|---|
| `silhouette.length/micro` | micro |  |
| `silhouette.length/mini` | mini |  |
| `silhouette.length/above_knee` | above-knee |  |
| `silhouette.length/knee` | knee-length |  |
| `silhouette.length/below_knee` | below-knee |  |
| `silhouette.length/midi` | midi |  |
| `silhouette.length/calf_length` | calf-length |  |
| `silhouette.length/ankle_length` | ankle-length |  |
| `silhouette.length/maxi` | maxi |  |
| `silhouette.length/floor` | floor-length |  |
| `silhouette.length/high_low` | high-low |  |
| `silhouette.length/train` |  | with a trailing hem |
| `silhouette.length/long_train` |  | with a long train |
| `silhouette.length/ultra_cropped` | ultra-cropped |  |
| `silhouette.length/cropped` | cropped |  |
| `silhouette.length/waist_length` | waist-length |  |
| `silhouette.length/hip_length` | hip-length |  |
| `silhouette.length/upper_thigh` | upper-thigh-length |  |
| `silhouette.fit/tailored` | tailored | |
| `silhouette.fit/fitted` | body-hugging | |
| `silhouette.fit/relaxed` | relaxed | |
| `silhouette.fit/oversized` | oversized | |
| `silhouette.fit/draped` | draped | |
| `silhouette.fit/slim_fit` | slim-fit | |
| `silhouette.fit/regular_fit` | regular-fit | |
| `silhouette.fit/loose_fit` | loose | |
| `silhouette.fit/boxy` | boxy | |
| `silhouette.fit/cocoon_fit` | cocoon | |
| `silhouette.fit/tapered_fit` | tapered | |
| `silhouette.fit/structured_fit` | structured | |
| `silhouette.fit/soft_unstructured_fit` | soft unstructured | |
| `silhouette.fit/compression_fit` | compression | |
| `silhouette.fit/contoured_fit` | contoured | |

## 使わなくなった旧値（軸の再整理による）

旧JSONの取り込み時はここに書いた読み替え先へ変換する予定。

| 旧値 | 理由 |
|---|---|
| `parts.sleeves/fitted_long_sleeves` | 「幅：体に沿う」＋「長さ：長袖」の組み合わせで表す |
| `parts.sleeves/one_sleeve` | 左右の設定（片側のみ）で表す |
| `parts.sleeves/asymmetric_sleeves` | 左右の設定（左右別）で表す |
| `parts.asymmetry_detail/one_sleeve_design` | 袖の左右設定で表す |
| `parts.asymmetry_detail/mismatched_sleeves` | 袖の左右別で表す |
| `parts.asymmetry_detail/uneven_sleeve_lengths` | 袖の左右別で長さを変えて表す |
| `parts.asymmetry_detail/one_shoulder_design` | 肩の「片肩」と同義 |
| `parts.asymmetry_detail/asymmetric_cutout` | 開口の asymmetric_cutout と同義（開口側を採用） |
| `parts.asymmetry_detail/single_shoulder_guard` | 鎧の部品。初版の部位に含めない |
| `parts.asymmetry_detail/one_sided_cape` | ケープ（衣装）として追加して表す |

## 単品へ取り込まなかった旧「衣服」

| 旧値 | 理由 |
|---|---|
| `parts.bottoms/fitted_trousers`<br>`parts.bottoms/straight_trousers`<br>`parts.bottoms/tapered_trousers`<br>`parts.bottoms/flared_trousers`<br>`parts.bottoms/wide_trousers` | 「パンツ」＋部位「パンツの形」で表す |
| `parts.bottoms/cropped_trousers`<br>`parts.bottoms/ankle_pants` | 「パンツ」＋丈（クロップド丈・足首丈）で表す |
| `parts.bottoms/pleated_skirt`<br>`parts.bottoms/straight_skirt`<br>`parts.bottoms/wrap_skirt` | 「スカート」＋部位「スカート形状」で表す |
| `parts.bottoms/pleated_shorts` | 「ショートパンツ」＋胴部・構造で表す |
| `parts.inner_shirt/high_collar_shirt`<br>`parts.inner_shirt/band_collar_shirt`<br>`parts.inner_shirt/ruffled_shirt`<br>`parts.inner_shirt/sheer_overlay_shirt` | 「シャツ」＋襟・装飾・素材で表す |
| `parts.vest/cropped_vest` | 「ベスト」＋丈（クロップド丈）で表す |
| `parts.vest/no_vest`<br>`parts.cover_up/no_cover_up` | 「なし」を表す値。衣装を追加しないことで表す |
| `parts.cover_up/long_sleeved_cardigan` | 「カーディガン」＋袖で表す |
| `parts.cover_up/full_back_cape`<br>`parts.cover_up/shoulder_cape` | 「ケープ」＋丈で表す |
| `parts.cover_up/neck_scarf`<br>`parts.cover_up/sheer_cover_up`<br>`parts.cover_up/sheer_robe` | 小物・水着用の羽織りとしてPhase 2で検討 |
