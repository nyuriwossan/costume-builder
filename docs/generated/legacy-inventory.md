# 参照元データの実測結果（自動生成）

- 参照元: `nyuriwossan/outfit-prompt-workshop` `068b1892dc209afb300b8a4eddaa62f825f9f2e0`（2026-12-08 15:31:52 +0900「装飾ごとの配色と基本画面からの編集に対応」）
- スキーマ: 0.6
- 生成: `node tools/legacy/inventory.cjs <参照元のパス>`。手で編集しないこと。
- 読込時エラー: palette-picker.js: Cannot read properties of null (reading 'addEventListener')（DOMのないNode環境での読込。データ層・generatorは全件読込済み）

## 主要件数

| 項目 | 件数 |
|---|---:|
| garments | 184 |
| garmentCategories | 11 |
| partSlots | 41 |
| presets | 210 |
| decorations | 89 |
| patterns | 35 |
| colors | 128 |
| materials | 50 |
| inspiredSubjects | 471 |
| rules | 58 |
| styling | 34 |
| conditions | 53 |
| motifs | 47 |
| decorationPlacements | 14 |

## 辞書ごとの件数と品質

| 辞書 | 件数 | 種別 | ID重複 | 英語空 | 日本語空 |
|---|---:|---|---|---|---|
| colors | 128 |  | — | — | — |
| colorSchemes | 10 |  | — | monochrome, base_and_accent, auto | — |
| colorRoles | 5 |  | — | — | — |
| garmentCategories | 11 |  | — | — | — |
| garments | 184 |  | — | — | — |
| wearRoles | 5 |  | — | — | — |
| partLayers | 3 |  | — | — | — |
| materials | 50 |  | — | — | — |
| transparency | 3 |  | — | — | — |
| surfaces | 4 |  | — | — | — |
| thickness | 3 |  | — | — | — |
| patterns | 35 |  | — | — | — |
| decorations | 89 |  | — | — | — |
| decorationPlacements | 14 |  | — | — | — |
| decorationRoles | 3 |  | — | — | — |
| decorationSizes | 3 |  | — | — | — |
| decorationQuantities | 3 |  | — | — | — |
| decorationDensity | 6 |  | — | — | — |
| styling | 34 |  | — | — | — |
| conditions | 53 |  | — | — | — |
| conditionSeverities | 3 |  | — | — | — |
| conditionExtents | 4 |  | — | — | — |
| conditionPlacements | 18 |  | — | — | — |
| motifs | 47 |  | — | — | — |
| attributes | 9 |  | — | — | — |
| worldviews | 15 |  | — | — | — |
| eras | 25 |  | — | — | — |
| occasions | 35 |  | — | — | — |
| seasons | 4 |  | — | — | — |
| roles | 56 |  | — | — | — |
| styles | 54 |  | — | — | — |
| presets | 210 |  | — | — | — |
| rules | 58 |  | — | — | — |
| silhouette.fit | 15 |  | — | — | — |
| silhouette.upperVolume | 9 |  | — | — | — |
| silhouette.lowerVolume | 9 |  | — | — | — |
| silhouette.waist | 10 |  | — | — | — |
| silhouette.length | 18 |  | — | — | — |
| silhouette.symmetry | 7 |  | — | — | — |
| parts.neckline | 25 | single | — | — | — |
| parts.collar | 25 | single | — | — | — |
| parts.shoulders | 14 | single | — | — | — |
| parts.sleeves | 32 | single | — | — | — |
| parts.cuffs | 15 | single | — | — | — |
| parts.waist | 17 | single | — | — | — |
| parts.skirt_shape | 16 | single | — | — | — |
| parts.hem | 21 | single | — | — | — |
| parts.bottoms | 16 | single | — | — | — |
| parts.inner_shirt | 10 | single | — | — | — |
| parts.vest | 9 | single | — | — | — |
| parts.handwear.type | 5 | composite | — | — | — |
| parts.handwear.material | 7 | composite | — | — | — |
| parts.handwear.length | 4 | composite | — | — | — |
| parts.handwear.fingertips | 3 | composite | — | — | — |
| parts.legwear | 5 | multi | — | — | — |
| parts.footwear | 11 | single | — | — | — |
| parts.headwear | 20 | single | — | — | — |
| parts.swim_form | 3 | single | — | — | — |
| parts.straps | 4 | single | — | — | — |
| parts.back | 3 | single | — | — | — |
| parts.leg_opening | 3 | single | — | — | — |
| parts.coverage | 3 | single | — | — | — |
| parts.cover_up | 8 | single | — | — | — |
| parts.lingerie_form | 2 | single | — | — | — |
| parts.top_structure | 4 | single | — | — | — |
| parts.bottom_structure | 4 | single | — | — | — |
| parts.garter | 3 | single | — | — | — |
| parts.mermaid_tail_form | 6 | single | — | — | — |
| parts.closure | 22 | single | — | — | — |
| parts.cutout | 21 | multi | — | — | — |
| parts.construction_detail | 21 | single | — | — | — |
| parts.asymmetry_detail | 17 | single | — | — | — |
| parts.creature_motif | 31 | single | — | — | — |
| parts.animal_hood | 4 | single | — | — | — |
| parts.kigurumi_padding | 4 | single | — | — | — |
| parts.kigurumi_hands | 5 | single | — | open_cuffs | — |
| parts.kigurumi_feet | 4 | single | — | open_ankle_hem | — |
| parts.costume_tail | 4 | single | — | — | — |
| parts.mascot_head | 4 | single | — | — | — |
| parts.mascot_body | 5 | single | — | — | — |
| parts.mascot_hands | 6 | single | — | — | — |
| parts.mascot_feet | 6 | single | — | — | — |
| parts.mascot_vision | 4 | single | — | vision_hidden | — |
| specialParts.wings.type | 13 | composite | — | — | — |
| specialParts.wings.size | 4 | composite | — | — | — |
| specialParts.wings.spread | 4 | composite | — | — | — |
| specialParts.wings.count | 3 | composite | — | — | — |
| specialParts.wings.texture | 6 | composite | — | — | — |
| specialParts.wings.color | 3 | composite | — | — | — |
| specialParts.horns.type | 11 | composite | — | — | — |
| specialParts.horns.count | 3 | composite | — | — | — |
| specialParts.horns.size | 3 | composite | — | — | — |
| specialParts.horns.direction | 4 | composite | — | — | — |
| specialParts.horns.material | 4 | composite | — | — | — |
| specialParts.horns.color | 3 | composite | — | — | — |
| specialParts.halo.type | 10 | composite | — | — | — |
| specialParts.halo.position | 3 | composite | — | — | — |
| specialParts.halo.form | 3 | composite | — | — | — |
| specialParts.halo.glow | 2 | composite | — | — | — |
| specialParts.halo.color | 3 | composite | — | — | — |
| specialParts.tail.type | 12 | composite | — | — | — |
| specialParts.tail.count | 3 | composite | — | — | — |
| specialParts.tail.length | 3 | composite | — | — | — |
| specialParts.tail.thickness | 2 | composite | — | — | — |
| specialParts.tail.tip | 4 | composite | — | — | — |
| specialParts.tail.color | 3 | composite | — | — | — |
| specialParts.decorativeChains | 4 |  | — | — | — |
| specialParts.restraintChains | 4 |  | — | — | — |
| specialParts.floating | 5 |  | — | — | — |
| specialParts.magical | 5 |  | — | — | — |

## 参照整合性

参照切れ 0件（カテゴリ→スロット、基本衣装→カテゴリ/スロット、色→推奨色・HEX形式、装飾→推奨位置、プリセット210件→基本衣装・色・素材・装飾・位置・部位値）

## 複数の辞書・スロットで共有されるID

新規側で `slotId:optionId` の複合キーが必要な根拠。

- `straight_skirt`: parts.skirt_shape / parts.bottoms
- `pleated_skirt`: parts.skirt_shape / parts.bottoms
- `wrap_skirt`: parts.skirt_shape / parts.bottoms
- `open_back`: parts.back / parts.cutout
- `lace_up_back`: parts.back / parts.closure
- `corset_lacing`: parts.closure / decorations
- `frog_closures`: parts.closure / decorations
- `knot_buttons`: parts.closure / decorations
- `asymmetric_cutout`: parts.cutout / parts.asymmetry_detail
- `pom_pom_tail`: parts.costume_tail / decorations

## 大分類×部位スロット（R=必須 r=推奨 o=任意）

| スロット | top_bottom | dress | uniform | robe | wafuku | chinese | swimwear | merfolk | lingerie | kigurumi | full_mascot |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| neckline（襟・胸元） | r | r |  | o |  | o | r | r | r |  |  |
| collar（襟の形） | o | o | r | r | r | R |  | o | r |  |  |
| shoulders（肩） | o | o | o | o |  | o |  | o | o |  |  |
| sleeves（袖） | R | r | r | R | r | r |  | o | r |  |  |
| cuffs（袖口） | o | o | o | o |  | o |  | o | o | o |  |
| waist（ウエスト） | r | r | r | r | R | r | o | r | o |  |  |
| skirt_shape（スカート形状） |  | R |  |  |  |  |  |  |  |  |  |
| hem（裾） | r | r |  | r | r | r |  |  |  |  |  |
| bottoms（ボトムス） |  |  | R |  |  |  |  |  |  |  |  |
| inner_shirt（シャツ） |  |  | r |  |  |  |  |  |  |  |  |
| vest（ベスト） |  |  | o |  |  |  |  |  |  |  |  |
| handwear（手袋・ハンドウェア） | o | o | o | o | o | o |  | o | r | o |  |
| legwear（レッグウェア） | o | r | o | o | o | o |  |  | r | o |  |
| footwear（靴） | r | r | r | r | r | r | o |  | o | o |  |
| headwear（頭部） | o | o | o | o | o | o | o | r |  | o |  |
| swim_form（水着の型） |  |  |  |  |  |  | R |  |  |  |  |
| straps（肩紐・ストラップ） |  |  |  |  |  |  | r |  | o |  |  |
| back（背中） |  |  |  |  |  |  | r |  |  |  |  |
| leg_opening（脚ぐり） |  |  |  |  |  |  | o |  |  |  |  |
| coverage（カバー範囲） |  |  |  |  |  |  | r |  |  |  |  |
| cover_up（羽織り） | o | o | o | o |  | o | o | o | o |  | o |
| lingerie_form（下着の型） |  |  |  |  |  |  |  |  | R |  |  |
| top_structure（上半身構造） |  |  |  |  |  |  |  |  | o |  |  |
| bottom_structure（下半身構造） |  |  |  |  |  |  |  |  | o |  |  |
| garter（ガーター） |  |  |  |  |  |  |  |  | o |  |  |
| mermaid_tail_form（尾の形） |  |  |  |  |  |  |  | R |  |  |  |
| closure（開閉・留め方） | o | o | o | o |  | o |  | o | o | o |  |
| cutout（カットアウト・開口） | o | o | o | o |  | o | o | o | o |  |  |
| construction_detail（仕立て・構造） | o | o | o | o | o | o | o | o | o | o | o |
| asymmetry_detail（非対称構造） | o | o | o | o | o | o | o | o | o |  |  |
| creature_motif（着ぐるみの題材） |  |  |  |  |  |  |  |  |  | R | R |
| animal_hood（動物フード（顔出し）） |  |  |  |  |  |  |  |  |  | r |  |
| kigurumi_padding（詰め物・体形） |  |  |  |  |  |  |  |  |  | o |  |
| kigurumi_hands（手元（着ぐるみ）） |  |  |  |  |  |  |  |  |  | o |  |
| kigurumi_feet（足元（着ぐるみ）） |  |  |  |  |  |  |  |  |  | r |  |
| costume_tail（衣装の尾） |  |  |  |  |  |  |  |  |  | r | o |
| mascot_head（マスコット頭部） |  |  |  |  |  |  |  |  |  |  | r |
| mascot_body（マスコット胴体） |  |  |  |  |  |  |  |  |  |  | r |
| mascot_hands（マスコットの手） |  |  |  |  |  |  |  |  |  |  | r |
| mascot_feet（マスコットの足） |  |  |  |  |  |  |  |  |  |  | r |
| mascot_vision（視界・通気の見せ方） |  |  |  |  |  |  |  |  |  |  | o |

## 基本衣装（大分類別）

### top_bottom（トップス＋ボトムス）47件

`shirt_and_trousers` シャツ＋トラウザーズ〔shirt and trousers〕 / `knit_and_skirt` ニット＋スカート〔knit top and skirt〕 / `hoodie_and_cargo` フーディ＋カーゴパンツ〔hoodie and cargo pants〕 / `simple_tshirt_and_jeans` Tシャツ＋ジーンズ〔t-shirt and jeans〕 / `simple_shirt_and_ankle_pants` シャツ＋アンクルパンツ〔shirt and ankle pants〕 / `crewneck_knit_and_chinos` クルーネックニット＋チノパン〔crewneck knit and chinos〕 / `cardigan_and_long_skirt` カーディガン＋ロングスカート〔cardigan and long skirt〕 / `sweatshirt_and_joggers` スウェット＋ジョガーパンツ〔sweatshirt and joggers〕 / `rib_knit_and_wide_pants` リブニット＋ワイドパンツ〔rib knit top and wide pants〕 / `oversized_shirt_and_leggings` オーバーサイズシャツ＋レギンス〔oversized shirt and leggings〕 / `blouse_and_tapered_pants` ブラウス＋テーパードパンツ〔blouse and tapered pants〕 / `pastel_fluffy_loungewear` パステルふわもこルームウェア〔pastel fluffy loungewear〕 / `oversized_plush_hoodie_set` オーバーサイズもこもこパーカーセット〔oversized plush hoodie set〕 / `fuzzy_cardigan_lounge_set` ふわふわカーディガンセット〔fuzzy cardigan lounge set〕 / `dreamy_pastel_pajamas` 夢かわパステルパジャマ〔dreamy pastel pajamas〕 / `side_cutout_knitwear` サイドカットアウトニット〔side-cutout knitwear〕 / `open_back_cutout_knitwear` オープンバックニット〔open-back cutout knitwear〕 / `virgin_killer_sweater` 童貞を殺すセーター〔virgin killer sweater with a completely open back and a ribbon tie at the nape〕 / `adventurer_outfit` 冒険者服〔adventurer outfit〕 / `light_combat_outfit` 軽装戦闘服〔light combat outfit〕 / `work_coveralls` 作業つなぎ〔work coveralls〕 / `hanbok` 韓服（チマチョゴリ）〔hanbok〕 / `lehenga` レヘンガ〔lehenga〕 / `ao_dai` アオザイ〔ao dai〕 / `oversized_knit_long_skirt` ゆったりニットとロングスカート〔loose knit sweater paired with a long skirt〕 / `suspender_shirt_trousers` サスペンダー付きシャツとパンツ〔shirt and trousers with suspenders〕 / `linen_shirt_wide_trousers` シャツとワイドトラウザーズ〔loose shirt and wide-leg trousers〕 / `buttoned_pajama_set` 前開きパジャマセット〔button-front pajama shirt and matching relaxed trousers〕 / `bib_overalls` オーバーオール〔bib overalls〕 / `lederhosen_set` レーダーホーゼンセット〔lederhosen outfit〕 / `elf_tunic_tights` エルフのチュニック＋タイツ〔elf tunic and tights〕 / `puffer_snow_bib_set` ダウンジャケット＋スノービブ〔puffer jacket and snow bibs〕 / `biker_jacket_set` ライダースジャケットセット〔biker jacket outfit〕 / `denim_jacket_set` デニムジャケットセット〔denim jacket outfit〕 / `bomber_jacket_set` ボンバージャケットセット〔bomber jacket outfit〕 / `track_suit` トラックスーツ〔track suit〕 / `martial_arts_gi` 武道着〔martial arts gi〕 / `cycling_kit` サイクルジャージ＋ビブショーツ〔cycling jersey and bib shorts〕 / `kilt_set` キルトの装い〔kilt outfit〕 / `kebaya_sarong` クバヤ＋サロン〔kebaya and sarong〕 / `guayabera_set` グアヤベラシャツの装い〔guayabera shirt outfit〕 / `kurta_set` クルタ＋パンツ〔kurta set〕 / `cheerleader_uniform` チアリーダー衣装〔cheerleader uniform〕 / `utility_romper` ユーティリティロンパース〔utility romper〕 / `stage_unitard` ステージユニタード〔stage unitard〕 / `costume_jumpsuit` 仮装ジャンプスーツ〔costume jumpsuit〕 / `tabard_tunic` タバード＋チュニック〔tabard over tunic〕
### dress（ドレス・ワンピース）26件

`ball_gown` ボールガウン〔ball gown〕 / `maid_dress` メイドドレス〔maid dress〕 / `slip_dress_outer` スリップドレス〔slip dress〕 / `classic_maid_dress` クラシックメイド〔classic maid dress〕 / `victorian_maid_dress` ヴィクトリアンメイド〔victorian maid dress〕 / `cafe_maid_outfit` カフェメイド〔cafe maid outfit〕 / `gothic_maid_dress` ゴシックメイド〔gothic maid dress〕 / `tshirt_dress` Tシャツワンピース〔t-shirt dress〕 / `cocktail_dress` カクテルドレス〔cocktail dress〕 / `shirt_dress` シャツワンピース〔shirt dress〕 / `knit_dress` ニットワンピース〔knit dress〕 / `gothic_dress` ゴシックドレス〔gothic dress〕 / `lolita_dress` ロリータドレス〔lolita dress〕 / `idol_stage_outfit` アイドル衣装〔idol stage outfit〕 / `belly_dance` ベリーダンス衣装〔belly dance costume〕 / `flamenco` フラメンコ衣装〔flamenco dress〕 / `folk` ヨーロッパ民族衣装〔European folk costume〕 / `carnival` カーニバル衣装〔carnival costume〕 / `dirndl` ディアンドル〔dirndl〕 / `witch_coat_dress` 魔女のコートドレス〔witch coat dress〕 / `wrap_dress` ラップドレス〔wrap dress〕 / `classical_tutu` クラシックチュチュ〔classical ballet tutu〕 / `pannier_court_gown` パニエのコートガウン〔pannier court gown〕 / `pinafore_dress` ピナフォアドレス〔pinafore dress〕 / `mod_shift_dress` シフトドレス〔mod shift dress〕 / `nurse_dress` ナース風ワンピース〔nurse-style dress〕
### uniform（スーツ・制服）34件

`royal_uniform` 王族制服〔royal uniform〕 / `business_suit` ビジネススーツ〔tailored suit〕 / `school_uniform` 学生服〔school uniform〕 / `gakuran_uniform` 学ラン〔gakuran uniform〕 / `sailor_school_uniform` セーラー服〔sailor school uniform〕 / `school_blazer_uniform` ブレザー制服〔school blazer uniform〕 / `fictional_police_uniform` 架空の警察官風制服〔fictional police-style uniform〕 / `mafia_style_suit` マフィア風スーツ〔mafia-style suit〕 / `stage_magician_outfit` 舞台マジシャン風衣装〔stage magician outfit〕 / `mariachi` マリアッチ風衣装〔mariachi-inspired attire〕 / `apron_shirt_outfit` シャツと作業用エプロン〔shirt and trousers under a practical bib apron〕 / `flight_suit` フライトスーツ〔zip-front flight coveralls with reinforced knees and cargo pockets〕 / `stand_collar_service_uniform` 詰襟の接客制服〔stand-collar service uniform with a concealed front fastening〕 / `tailcoat_suit` 燕尾服〔tailcoat suit with a cutaway front and long split back tails〕 / `santa_suit` サンタ衣装〔santa suit〕 / `marching_band_uniform` マーチングバンド制服〔marching band uniform〕 / `tuxedo` タキシード〔tuxedo〕 / `frock_coat_suit` フロックコートの装い〔frock coat suit〕 / `pastry_chef_uniform` パティシエ制服〔pastry chef uniform〕 / `scrub_suit` スクラブ〔scrub suit〕 / `firefighter_turnout` 消防ターンアウトギア〔firefighter turnout suit〕 / `sealed_hazmat_suit` 密閉型防護服〔sealed hazmat suit〕 / `ski_race_suit` スキーレーシングスーツ〔ski racing suit〕 / `fencing_uniform` フェンシングウェア〔fencing uniform〕 / `high_visibility_workwear` 高視認性作業服〔high-visibility work outfit〕 / `quilted_gambeson` キルティング胴着（ガンベゾン）〔quilted gambeson〕 / `lamellar_armor_set` ラメラーアーマー〔lamellar armor outfit〕 / `chainmail_tunic` チェーンメイルのチュニック〔chainmail tunic〕 / `doublet_and_hose` ダブレット＋トランクホーズ〔doublet and trunk hose〕 / `cooling_undersuit` 冷却チューブの宇宙アンダースーツ〔cooling-tube undersuit〕 / `pressure_suit` 環状関節の圧力スーツ〔pressure suit〕 / `beekeeping_suit` 養蜂作業着〔beekeeping suit〕 / `blacksmith_workwear` 鍛冶の作業着〔blacksmith work outfit〕 / `sherwani` シェルワニ〔sherwani〕
### robe（ローブ・コート）24件

`mage_robe` 魔術師のローブ〔mage robe〕 layer=outer / `long_coat` ロングコート〔long coat〕 layer=outer / `laboratory_coat_outfit` 白衣〔laboratory coat outfit〕 layer=outer / `nun_habit` シスター服〔nun habit〕 / `trench_coat` トレンチコート〔trench coat〕 layer=outer / `cape_coat` ケープコート〔cape coat〕 layer=outer / `fur_coat` ファーコート〔fur coat〕 layer=outer / `priest_robe` 司祭風ローブ〔priest-style robe〕 / `traveling_robe` 旅装ローブ〔traveling robe〕 layer=outer / `sari` サリー〔sari〕 / `kaftan` カフタン〔kaftan〕 / `kente` ケンテ風衣装〔kente-inspired attire〕 / `venetian_carnival_cloak` ヴェネツィアの仮面祭クローク〔Venetian carnival cloak〕 / `choir_robe` 聖歌隊ローブ〔choir robe with surplice〕 / `cassock` カソック〔cassock〕 / `deel` デール〔deel〕 / `boubou` ブーブー〔boubou〕 / `chiton_himation` キトン＋ヒマティオン〔chiton and himation〕 / `houppelande` ウップランド〔houppelande〕 / `hooded_bathrobe` フード付きバスローブ〔hooded bathrobe〕 / `towel_change_poncho` タオル地の着替えポンチョ〔hooded towel poncho〕 / `technical_anorak` テクニカルアノラック〔technical anorak〕 / `fishtail_parka` モッズパーカ〔fishtail parka〕 / `woven_poncho` 織りのポンチョ〔woven poncho〕
### wafuku（和装）14件

`kimono` 着物〔kimono〕 / `yukata` 浴衣〔yukata〕 / `hakama_outfit` 袴〔hakama outfit〕 / `modern_kimono_outfit` 現代和装〔modern kimono outfit〕 / `kimono_apron` 和装風エプロン衣装〔kimono-inspired outfit under a broad waist apron〕 / `haori_hakama` 羽織と袴風衣装〔haori-style jacket over a kimono top and pleated hakama trousers〕 / `layered_ritual_robes` 薄衣を重ねた創作祭祀装束〔layered ceremonial robes with a translucent outer veil over an opaque inner robe〕 / `floating_sash_dance` 羽衣風の舞装束〔flowing dance robes with long floating shoulder sashes〕 / `happi_coat` 法被〔happi coat〕 / `jinbei` 甚平〔jinbei〕 / `furisode` 振袖〔furisode〕 / `miko_outfit` 巫女装束〔shrine maiden outfit〕 / `kariginu` 狩衣〔kariginu〕 / `shinobi_outfit` 忍装束〔shinobi outfit〕
### chinese（中華服）6件

`hanfu` 漢服〔hanfu〕 / `qipao` 旗袍（チャイナドレス）〔qipao〕 / `changshan` 長衫〔changshan〕 / `modern_chinese_outfit` 現代中華風〔modern chinese-style outfit〕 / `tang_style_outfit` 唐風衣装〔tang-style outfit〕 / `eastern_cloak_robe` 中華風長衣と外套〔long Chinese-inspired robe beneath an open sleeved outer coat〕
### swimwear（水着）11件

`classic_one_piece` ワンピース水着〔classic one-piece swimsuit〕 / `bikini` ビキニ〔bikini〕 / `swim_trunks` サーフトランクス〔board shorts〕 / `tankini` タンキニ〔tankini〕 / `monokini` モノキニ〔monokini〕 / `competition_swimsuit` 競泳水着〔competition swimsuit〕 / `rash_guard_set` ラッシュガードセット〔rash guard set〕 / `swim_dress` スイムドレス〔swim dress〕 / `high_waisted_bikini` ハイウエストビキニ〔high-waisted bikini〕 / `swim_briefs` スイムブリーフ〔swim briefs〕 / `full_wetsuit` フルウェットスーツ〔full wetsuit〕
### merfolk（人魚）3件

`mermaid_tail` 人魚の尾〔mermaid tail〕 / `shell_top_mermaid_set` 貝殻トップの人魚装〔shell-top mermaid set〕 / `sea_silk_mermaid_outfit` 海絹の人魚衣装〔sea-silk mermaid outfit〕
### lingerie（下着・ランジェリー）10件

`lace_bodysuit` レースボディスーツ〔lace bodysuit〕 / `bra_and_briefs` ブラ＋ショーツ〔bra and briefs〕 layer=inner / `overbust_corset` オーバーバストコルセット〔overbust corset〕 / `classic_bunny_suit` クラシックバニー〔classic bunny suit〕 / `reverse_bunny_suit` 逆バニー〔reverse bunny suit〕 / `open_front_reverse_bunny_suit` 前開き逆バニー〔reverse bunny suit with an open front bunnysuit design, rabbit ear hairband and wrist cuffs〕 / `camisole_set` キャミソールセット〔camisole set〕 layer=inner / `chemise` シュミーズ〔chemise〕 layer=inner / `babydoll` ベビードール〔babydoll〕 / `garter_lingerie_set` ガーター付きセット〔garter lingerie set〕 layer=inner
### kigurumi（着ぐるみ・動物服（顔出し））7件

`animal_onesie` 動物パジャマつなぎ〔animal pajama onesie〕 / `plush_padded_suit` ぬいぐるみ風スーツ（顔出し）〔plush padded costume suit〕 / `animal_hood_jacket` 動物フードジャケット＋パンツ〔animal-hood jacket and pants〕 / `animal_hood_poncho` 動物フードポンチョ〔animal-hood poncho〕 / `animal_hood_capelet` 動物フードケープ〔animal-hood capelet〕 / `animal_hood_cardigan` 動物フードカーディガン〔animal-hood cardigan〕 / `creature_sack_tunic` 袋形の動物チュニック〔creature sack tunic〕
### full_mascot（完全マスコット（顔を覆う着ぐるみ））2件

`full_mascot_suit` 完全マスコットスーツ〔full-body mascot costume〕 / `object_mascot_suit` 物体型マスコットスーツ〔object-shaped mascot costume〕

## コンセプト系（将来拡張の棚卸し）

```json
{"source":"2 keys","categories":11,"motifs":457,"directions":40,"bases":18,"placements":12,"strengths":5,"foodGroups":5,"foodApplications":8,"regions":8,"attires":14,"treatments":6,"qipaoNecklines":4,"qipaoLengths":4,"qipaoSlits":3,"qipaoDrapes":3,"idolStyles":15,"artNouveauShapes":8,"mappings":"5 keys","decorationInterpretations":"12 keys","storyStates":30,"designLanguages":26,"interpretationModes":7,"blendModes":4,"strategies":3,"randomProfiles":11,"exclusions":32,"inspired":"1 keys","exclusionRules":"32 keys"}
```

## 見せ方（将来拡張の棚卸し）

```json
{"presets":25,"poseMoods":15,"seats":21,"backgrounds":4,"subjects":5,"paints":7,"finishes":5,"lines":4,"poseChoices":52,"distances":4,"angles":7}
```
