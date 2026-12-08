# SOURCE_INVENTORY — 参照元資産の棚卸し

衣装設計工房（Costume Builder）が参照する既存資産の一覧。参照元は読み取り専用で扱い、変更していない。

## 0. 参照元の固定

| 項目 | 値 |
|---|---|
| リポジトリ | `nyuriwossan/outfit-prompt-workshop` |
| ブランチ | `main` |
| 固定SHA | `068b1892dc209afb300b8a4eddaa62f825f9f2e0` |
| コミット日時 | 2026-12-08 15:31:52 +0900 |
| コミット件名 | 装飾ごとの配色と基本画面からの編集に対応 |
| 保存スキーマ | 0.6 |
| 既存ロジックテスト | `node scripts/test.cjs` → **2,592 / 2,592 通過**（固定SHAで実行） |
| ファイル数 | 475（.git除く。約30MB、うち `verification/` 13MB） |

参照元mainは本日も更新されている。今後は上記SHAを基準とし、差分の取り込みは `tools/legacy/inventory.cjs` の再実行と比較で行う。

件数・品質・参照整合性の全表は自動生成の [generated/legacy-inventory.md](generated/legacy-inventory.md)（機械可読は [generated/legacy-inventory.json](generated/legacy-inventory.json)）。再計測は次のとおり。

```sh
node tools/legacy/inventory.cjs <参照元チェックアウトのパス>
```

Node の `vm` で参照元の `index.html` と同じ順にスクリプトを読み込み、`window.CPW.data` を直接数えている。localStorage はメモリ上の代替で、`clear()` は例外を投げる設定にしてある。DOMがないため `palette-picker.js` だけ初期化で止まるが、データ層と generator は全件読み込まれている。

## 1. README記載値と実測値

| 項目 | README（2026-10-30時点） | 実測（固定SHA） | 判定 |
|---|---:|---:|---|
| 基本衣装 | 184 | 184 | 一致 |
| 大分類 | 11 | 11 | 一致 |
| 部位スロット | 41 | 41 | 一致 |
| プリセット | 210 | 210 | 一致 |
| 装飾 | 89 | 89 | 一致 |
| 柄 | 35 | 35 | 一致 |
| Inspired題材 | 471 | 471（モチーフ457＋伝統衣装14） | 一致 |
| 色 | 128 | 128 | 一致 |
| 素材 | 50 | 50 | 一致 |
| 競合ルール | 58 | 58 | 一致 |
| 着こなし／状態・加工 | 34／53 | 34／53 | 一致 |
| 通常設計モチーフ（主テーマ） | 47 | 47 | 一致 |

## 2. データ資産

ファイルはすべて `window.CPW.data.*` に登録する素のスクリプト（IIFE、モジュール構文なし）。

### 2.1 衣装構造

| 資産 | 場所 | 件数 | 構造 | 新規側の扱い |
|---|---|---:|---|---|
| 大分類 `garmentCategories` | data/garments.js | 11 | `id, labelJa, slots[], requiredSlots[], recommendedSlots[]` | セット衣装の適用表として再利用 |
| 基本衣装 `garments` | data/garments.js, costume-expansion.js, preset-expansion.js | 184 | `id, labelJa, category, shortPrompt, detailedPrompt, tags, layer, plural, requiredSlots…, creatureShort…` | **大半が一着ではなく装い一式**（3章）。種別を分けて再利用 |
| 部位スロット `partSlots` | data/parts.js | 41 | single 37／multi 2（legwear, cutout）／composite 1（handwear）＋着ぐるみ系 | 選択肢は再利用。適用条件は衣服種別ごとに新設 |
| シルエット `silhouette` | data/parts.js | 6軸 68件 | fit 15・upperVolume 9・lowerVolume 9・waist 10・length 18・symmetry 7 | 衣装の属性として再利用 |
| 着用役割 `wearRoles` | data/garments.js | 5 | 下に着る／見せる下地／主役 ほか | 層の初期値の参考 |
| 層 `layers` / `partLayers` | data/garments.js, parts.js | 4／3 | base・inner・main・outer／inner・main・outer | 層区分の語彙として再利用 |
| `garment.layers` | app.js | — | 保存形式に存在するが常に空配列。参照箇所なし | 移植しない（休眠フィールド） |

部位スロットの内訳（選択肢数）：襟・胸元25／襟の形25／肩14／袖32／袖口15／ウエスト17／スカート形状16／裾21／ボトムス16／シャツ10／ベスト9／手袋（種類5・素材7・長さ4・指先3）／レッグウェア5／靴11／頭部20／水着の型3／肩紐4／背中3／脚ぐり3／カバー範囲3／羽織り8／下着の型2／上半身構造4／下半身構造4／ガーター3／尾の形6／開閉・留め方22／カットアウト21／仕立て・構造21／非対称構造17／着ぐるみ系11スロット（題材31ほか）。

明示的な「なし」の選択肢が辞書にある：`sleeveless`（袖なし）、`no_collar`（襟なし／collarless）、`no_vest`・`no_cover_up`・`no_headwear`（英語空＝出力しない）。未設定と「なし」を区別する根拠として使える。

### 2.2 色・素材・柄

| 資産 | 件数 | 主なフィールド | 新規側 |
|---|---:|---|---|
| 色 `colors` | 128 | `id, labelJa, promptEn, hex, family, tone, temperature, value, saturation, moods, recommendedWith, attributes, styles` | そのまま再利用。`hex` は色見本用で、出力しない約束も継承 |
| 色系統／トーン | 14／6 | | 再利用（色選択UIの分類） |
| 配色の役割 `colorRoles` | 5 | 主色70・副色20・差し色10・金属色・宝石色 | セット共通配色のスロットとして再利用 |
| 配色方式 `colorSchemes` | 10 | `monochrome`・`base_and_accent`・`auto` は英語空（意図的に出力しない） | 初版は不使用。棚卸しのみ |
| 素材 `materials` | 50 | `matClasses`（全件）, `tags`, `conflicts`, `suggestions`, `recommendedGarments` | 再利用 |
| 透け感／光沢／厚み | 3／4／3 | | 再利用 |
| 柄 `patterns` | 35 | `id, labelJa, shortPrompt, tags` | 再利用 |

HEX（palette-hex.js）：色名とHEXは独立。衣装の `palette.hexColors[role]` と装飾の `color.hex` に、ピッカーで明示したHEXだけを保存する。`normalizeHex`（全角・3桁を正規化）、`toHsv/fromHsv`、色名とHEXの乖離判定 `mismatch` は純粋関数。

### 2.3 装飾

| 資産 | 件数 | 構造 |
|---|---:|---|
| 装飾 `decorations` | 89 | `id, labelJa, shortPrompt, detailedPrompt, tags, weight, uncountable, prep（along/around/at/on）, recommendedPlacements, recommendedAttributes, groupJa` |
| 装飾位置 `decorationPlacements` | 14 | 襟・胸元・肩・袖・袖口・腰・スカート・裾・背中・ケープの縁・脚・頭部・手・全体 |
| 役割／大きさ／数量 | 3／3／3 | 主役・補助・縁取り／小中大／一点・数点・多数 |
| 装飾密度 | 6 | 最小限〜最大主義、`budget` |

装飾の保存形式（0.6）：`{type, placements[], role, size, quantity, color?}`。`color` は `{mode:'linked', role}` または `{mode:'custom', id?, hex?}`、未指定は属性なし。**1件の装飾が複数位置を持つ**ため、「胸元と袖口のリボンを別色」は別の装飾行で表す。「斜め」「縁取り」のような配置の軸は辞書に**存在しない**（`prep` は英語の前置詞であり配置の指定ではない）。「胴部（bodice）」という位置も存在しない。

### 2.4 小物になり得るもの

| 由来 | 件数 | 備考 |
|---|---:|---|
| 靴 `footwear` | 11 | `barefoot` は `wearState`（着用状態）で、靴ではない |
| 頭部 `headwear` | 20（なし含む） | 帽子・冠・耳カチューシャ・仮面 |
| 手袋 `handwear` | 複合4軸 | `requiredAxis: type`、`legacyMap` あり、`skipAxes` あり |
| レッグウェア `legwear` | 5 | 複数選択＋層 |
| ウエスト `waist` | 17 | ベルト類（leather_belt, chain_belt…）と構造（corset_waist, peplum_waist, drawstring_waist…）が**混在** |
| 羽織り `cover_up` | 8 | スカーフ（小物）とカーディガン・ケープ（衣服）が混在 |

装身具（ネックレス・イヤリング・指輪・バッグ）の辞書はない。

### 2.5 衣装以外（初版の対象外。データ資産として棚卸しのみ）

| 資産 | 件数 |
|---|---|
| 特殊パーツ（翼13・角11・光輪10・尾12の複合軸、装飾チェーン4・拘束チェーン4・浮遊5・魔法5） | — |
| 着こなし `styling`（`requiresFeature`, `exclusiveGroup`、最大2件） | 34 |
| 状態・加工 `conditions`（素材別表現 `byClass`、程度3・範囲4・部位18） | 53 |
| 主テーマ `motifs`／属性 `attributes` | 47／9 |
| 世界観・時代・場面・季節・役割・様式 | 15・25・35・4・56・54 |
| コンセプト（conceptFashion）：題材457＋伝統衣装14、方向性40、造形言語26、物語状態30、除外32 ほか | 471題材 |
| 見せ方（presentation）：プリセット25・ポーズ52・座面21・背景4・人物5・塗り7・仕上げ5・線4・距離4・角度7 | — |
| プリセット：グループ4・分類8・雰囲気8・テーマ4・行事12・着ぐるみ種別6 | 210件 |

## 3. 基本衣装184件の性質

旧工房の「基本衣装」は、大分類（`garmentCategories`）が部位スロットの一覧を持ち、その中の1件を選ぶ方式。単体の衣服と装い一式が混在している。

| 大分類 | 件数 | 性質（目視分類） |
|---|---:|---|
| top_bottom トップス＋ボトムス | 47 | ほぼ一式（`shirt_and_trousers`, `hoodie_and_cargo`…）。単体はニット類・つなぎ・ロンパース等の約8件 |
| dress ドレス・ワンピース | 26 | 単体の一着が中心。`maid_dress` 等は装い一式に近い |
| uniform スーツ・制服 | 34 | ほぼ一式（学生服・スーツ・制服）。防護服・圧力スーツ等は単体 |
| robe ローブ・コート | 24 | コート類は単体（`layer: outer` 8件） |
| wafuku 和装 | 14 | 着物・浴衣は単体、`haori_hakama` 等は一式 |
| chinese 中華服 | 6 | 混在 |
| swimwear 水着 | 11 | 単体 |
| merfolk 人魚 | 3 | 身体構造を含む特殊型 |
| lingerie 下着 | 10 | 単体・セット混在 |
| kigurumi／full_mascot | 7／2 | 着ぐるみ専用構造 |

スカート単体・ブラウス単体・ジャケット単体・パンツ単体は基本衣装にない。パンツやスカートは「ボトムス」スロット（16件、スーツ・制服のみ）、シャツは「シャツ」スロット（10件、同）、ベストは「ベスト」スロット（同）として部位扱いになっている。仕様書4.1の「セット衣装を単一衣装と誤認しないよう区別する」は、この実データに直接当てはまる。

## 4. 参照関係・ID

- 参照切れは**0件**：カテゴリ→スロット、基本衣装→カテゴリ／スロット、色→推奨色、色HEX形式、装飾→推奨位置、プリセット210件→基本衣装・色・素材・装飾・位置・部位値。
- ID重複は各辞書内で**0件**。
- 英語が空の項目は8件で、すべて意図的（出力しない値）：`colorSchemes` の monochrome / base_and_accent / auto、`kigurumi_hands.open_cuffs`、`kigurumi_feet.open_ankle_hem`、`mascot_vision.vision_hidden`、`no_*`、`barefoot`（別処理）。
- **辞書をまたいで同じIDが使われている**：`straight_skirt`・`pleated_skirt`・`wrap_skirt`（スカート形状とボトムス）、`open_back`（背中とカットアウト）、`lace_up_back`（背中と開閉）、`asymmetric_cutout`（カットアウトと非対称構造）、`corset_lacing`・`frog_closures`・`knot_buttons`（部位と装飾）、`pom_pom_tail`（部位と装飾）。新規側は `slotId` と `optionId` の組で参照する。
- 旧IDの読み替え表：`schema.LEGACY_SLOT_IDS`（camelCase→snake_case 8件）、手袋・特殊パーツの `legacyMap`、見せ方の `presentationLegacyMap` 25件。

## 5. ロジック資産

| ファイル | 行数 | 内容 | 依存 |
|---|---:|---|---|
| app.js | 3,124 | 状態・スキーマ正規化／移行・保存・ルーター・全UI | DOM, data |
| generator.js | 1,149 | 英語生成（17ブロック、短縮・詳細・Markdown） | `CPW.schema.normalize`, `slotPlan`, `structureFacts` |
| advisor.js | 1,239 | 競合判定（pair／check）、密度、補助候補、修正パッチ | 単一衣装のパス（`parts.x`, `materials.primary`…） |
| gacha.js | 485 | 部分ガチャ | advisor |
| palette-hex.js | 172 | HEX正規化・HSV・装飾色の解決 | data のみ（純粋） |
| palette-picker.js | 356 | HSVピッカーUI（外見設計工房から流用したもの） | DOM |
| decoration-editor.js | 166 | 装飾行の編集UI | DOM |
| concept-*.js | 約560 | コンセプト3案生成・検索 | advisor, generator |
| presentation*.js, pose-cards.js | 約850 | 見せ方 | generator |

generator の純粋関数（単体で移植可能）：`article`（音での a/an 例外表）、`joinAnd`、`compress`／`containsWords`（語単位の包含で重複除去）、`dropRedundant`、`singularizeLastWord`／`pluralizeLastWord`、`placementPhrase`、`tidy`（句読点正規化）、`userTags`、`schema.compositeToPhrase`（複合軸→一句）。

generator に組み込まれた規則（README「実機試行修正①」ほか、テストで固定）：carrying 禁止→`evoking a … atmosphere`／barefoot は着用状態／水着の型は核へ統合／複数形の核に `a pair of`／主テーマは `-inspired`／副素材は `with … accents`／flowing は流れる構造があるときだけ／色名末語と次語の重複回避（`garnet red red panda`）／`monochrome` を英文に出さない／濡れから透けを足さない・血は付着のみ。

競合ルール58件：`pair` はタグ・ID・パスの選択子による宣言的定義、`check` は advisor 内の関数。`sameLayerOnly` で重ね着を競合から外す仕組みがある。`resolutions` の action は単一衣装のパスを書き換える。

## 6. 保存・JSON

| キー | 種別 | 内容 |
|---|---|---|
| `cpw:draft:v1` | localStorage | 編集中の一着 |
| `cpw:library:v1` | localStorage | 保存済み一覧 |
| `cpw:lastOutputTab` | localStorage | 最後の出力タブ |
| `cpw:showPaletteHex` | localStorage | HEX併記 |
| `cpw.uiPrefs.v1` | localStorage | かんたん／こだわり |
| `cpw.presetUndo.v1` | **sessionStorage** | プリセット採用の取り消し |
| `__cpw_probe__` | localStorage | 書き込み可否の確認（直後に削除） |

接頭辞は `cpw:` と `cpw.` の2種類が混在している。`localStorage.clear()` の使用はない。

JSON書き出し：一着 `{type:'cpw-outfit', version, exportedAt, outfit}`、全件 `{type:'cpw-library', version, exportedAt, outfits[]}`。読み込み時に `schema.migrate` が 0.1〜0.5 を 0.6 へ正規化する（旧スロットID・特殊パーツ旧形式・condition/styling/inspiration 欠落の補完）。正規化は app.js（UI と同じファイル）に埋め込まれている。

## 7. テスト・検証資産

- ロジック：tests.js ほか17ファイル、2,592件。`node scripts/test.cjs`（Node のみ）。フィクスチャに 0.3／0.4／0.5 の実保存データ（tests-fixtures-03/04/05、計約0.6MB）。
- UI：scripts/ui-*.cjs 22本（Playwright／Chromium、`CPW_ENGINE=webkit` 対応）。README によれば `ui.cjs`・`ui-phase5d.cjs`・`ui-phase5e.cjs` は後のUI変更に追随しておらず、mainでも停止する。
- 監査：最大25万設計ケース・50万英文のseed固定監査スクリプト（audit*.cjs）。
- 記録：verification/ 13MB（JSON・スクリーンショット）。

## 8. 画像・ライセンス・外部依存

- 参照元に **LICENSE ファイルはない**。新規リポジトリも同じ所有者であり、複製・再構成は所有者の判断で可能。新規側のライセンス表記は未決（PHASE0_REPORT §9）。
- `assets/garment-parts/` 150点のSVGは `scripts/build-garment-plates.cjs` が型紙定義から生成した自作物。`assets/poses/` 52点は `scripts/draw-pose-plates.py` による自作。外部素材の混入は確認されない。初版はイラスト不要のため複製しない。
- `palette-picker.js` は同じ所有者の外見設計工房からの流用（コメントに明記）。
- 外部API・CDN・Webフォント・npm実行時依存は**なし**。開発時のみ Playwright。
- README は `docs/outfit-expansion/research/`（Manus調査資料の原本）に言及するが、固定SHAには存在しない。新規側では使わない。

## 9. 新規側での分類

| 分類 | 対象 |
|---|---|
| そのまま再利用（スナップショット化） | 色・色系統・トーン・配色の役割、素材・透け感・光沢・厚み、柄、装飾・大きさ・数量・役割、部位スロットの選択肢と複合軸、シルエット6軸、層の語彙、着用役割 |
| 純粋関数として移植（テスト付き） | 冠詞・and結合・重複除去・単複・句読点正規化・複合軸の句、HEX正規化・HSV・乖離判定、装飾色の解決規則 |
| 変換アダプタが必要 | 基本衣装184（セット衣装として）、大分類のスロット適用表、プリセット210、旧JSON 0.1〜0.6、pair型競合ルール（衣装単位で評価）、装飾位置（親に応じた絞り込み） |
| 新規設計 | 状態・保存・ルーティング・UI全体、単品衣服カタログと衣服種別ごとの部位適用表、多着の組み立てと帰属、層と重ね順、左右、色・素材の継承、配置（斜め等）と「胴部」、小物カタログ、衣装間の警告、出力4形式の多着版 |
| 棚卸しのみ（初版対象外） | コンセプト471題材と関連語彙、見せ方一式、特殊パーツ、着こなし、状態・加工、主テーマ・属性・世界観等、部分ガチャ、check型ルール |
| 複製しない | 画像（初版不要）、verification/、旧UIのCSS・文言・画面構成、テストフィクスチャ（旧形式取り込みの実装時に必要分のみ） |
