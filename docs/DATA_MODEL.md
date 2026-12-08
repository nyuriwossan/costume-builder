# データモデルと生成の仕様（Phase 2 時点）

## 1. ファイル構成

| 場所 | 役割 |
|---|---|
| `src/data/legacy/` | 旧工房の語彙スナップショット（`tools/legacy/import.cjs` が生成。手で編集しない） |
| `src/data/builder/` | 新規語彙（`cb_`）と、旧語彙の再整理（部位の軸・修飾語形） |
| `src/catalog/index.js` | 旧語彙と新規語彙を1か所で解決し、凍結して返す参照口 |
| `src/model/schema.js` | 衣装セットの形・作成・検査 |
| `src/model/ops.js` | 操作（すべて純粋関数） |
| `src/model/resolve.js` | 色・素材の継承（取り付け先からの継承を含む）、層、軸の有効判定 |
| `src/model/coverage.js` | 衣装の被覆範囲と重なり判定（丈・構造で範囲を変える拡張口 `COVERAGE_RULES`） |
| `src/model/warnings.js` | 確認事項（info／warning）の判定と、条件ごとの「このまま維持」 |
| `src/data/builder/accessories.js` | 小物の種類と編集軸 |
| `src/core/color.js` | HEX・RGB・HSVの変換（旧工房のピッカーから移植） |
| `src/gen/english.js` | 冠詞・結合・単複・句読点（旧 generator.js の純粋関数を移植） |
| `src/gen/compose.js` | 英語（詳細版・短縮版・Markdown）と日本語構造一覧 |
| `src/core/storage.js` | 保存の窓口（`costumeBuilder.` 名前空間の外には触れない） |
| `src/core/store.js` | 状態と取り消し履歴 |
| `src/library/` | マイライブラリ（Phase 3）。保存品の形と検査（`entry.js`）、保存の窓口（`repo.js`）、保存先（IndexedDB 版・メモリ版）。仕様は `HANDOFF.md` §9 |
| `src/ui/` | 画面 |

実行時の依存はない。ES Modules をそのまま読むため、`file://` では動かない（ローカルでは `python3 -m http.server` 等で開く）。

## 2. 衣装セット（`costume-builder.outfit` v1）

```text
Outfit
 ├ format, schemaVersion(1), id, name, createdAt, updatedAt
 ├ palette { primary, secondary, accent, metal, gem }   各 { colorId?, hex? } | null
 ├ garments[]          配列順＝一覧の表示順（重ね着の根拠にしない）
 │   ├ iid, catalogId
 │   ├ layer           ユーザーが確定した層。null＝未確定（カタログの既定値は保存せず参照時に引く）
 │   ├ color, subColor ColorRef
 │   ├ material        MaterialRef
 │   ├ patterns[], fit, length
 │   ├ parts[]         Part
 │   ├ decorations[]   衣装直下の装飾
 │   ├ dormant[]       ベース変更で適用外になり休止中の Part
 │   └ ext {}          将来の拡張（着こなし・状態加工など）
 ├ layering[]          { iid, over, under } ユーザーが確定した重ね着関係（衣装インスタンスID）
 ├ accessories[]       Accessory。配列順＝出力順
 ├ output { format, colorDisplay }
 └ ext { keptWarnings[] }   「このまま維持」した確認事項 { fp, ruleId, at }

Part        { iid, type, side: both|left|right, pairId?, values { 軸キー: 値ID | 値ID[] }, color?, material?, patterns[], decorations[], ext }
Decoration  { iid, catalogId, location?, arrangement?, quantity?, size?, color?, material? }
Accessory   { iid, category, side: null|both|left|right, values { 軸キー: 値ID | 値ID[] }, color?, color2?, material?, patterns[], decorations[], attachedTo?, location?, ext }
ColorRef    指定なし＝キーなし | { mode:'inherit', scope:'set'|'garment'|'host', role } | { mode:'custom', colorId?, hex? }
MaterialRef 指定なし＝キーなし | { mode:'inherit' }（衣装と同じ） | { mode:'inherit', scope:'host' }（取り付け先と同じ） | { mode:'custom', materialId }
```

### 規則

- **未設定と「なし」**：パーツがない＝未設定（出力しない）。`sleeveless`・`no_collar`・`strapless` は明示的な「なし」で、選ぶと同じパーツのほかの軸を休止する（値は消さない）。
- **インスタンスID**：衣装 `g_`、パーツ `p_`、装飾 `d_`、小物 `a_`、重ね着 `l_`、左右の組 `pair_`。同じ辞書IDでも一つずつ発行し、複製は子要素まで新IDで作る。
- **左右**：`sideCapable` の部位（袖・肩）だけ。「左右別」は `pairId` を共有する2つのパーツ。相方を消しても残った側の設定は変えない。
- **休止**：ベース変更で付けられなくなったパーツは `dormant` へ移す。ベースを戻すと、同じ部位・同じ側が空いていれば自動で戻す。削除は利用者が選んだときだけ。
- **層と重ね着**：カタログの層（例：コート＝外層）は初期値として表示するだけで、英文の根拠にしない。英文の `worn over` は `layering` の確定した関係があり、両者の被覆範囲（上半身／下半身）が重なるときだけ書く。関係で持つので、同じ層どうしの重ね着も表せる。一覧の並べ替え（`moveGarment`）は `layering` に触れない。
- **重ね着の検査**（`layeringCheck`）：自分自身・被覆範囲が重ならない組（候補に出さない。一部でも重なれば候補）・循環（経路を示して拒否）を退ける。逆向きの関係がすでにあるときは「向きを入れ替える」操作で置き換える。衣装を消すと関係も消え、取り消しで関係ごと戻る。
- **小物**：種類（`category`）ごとに軸を持ち、パーツと同じ役割（noun／mod／suffix）に加えて position（`on the {side}ring finger` のように左右が入る）と gem（`set with a ruby`）を持つ。左右は種類ごとに「左右一組（既定は両方）」か「片方」。同じ種類をいくつでも追加でき、それぞれ独立に編集する。ブローチ・ベルトなどは衣装に取り付けられ（`attachedTo`）、英文で所属を書く（`pinned to the collar of the blouse`、`a belt over the dress`）。衣装付属の帯（ウエスト部位）と小物のベルトは併存できる。
- **確認事項**：禁止ではなく info／warning の表示だけ。「このまま維持」は規則IDではなく、指紋 `規則ID|対象インスタンスID（整列）|判定に使った値` で保存する。同じ条件なら非表示のまま、無関係な変更でも非表示のまま、関係する値が変われば指紋が変わって再表示される。別の衣装・小物の同じ規則は別の指紋になる。維持した一覧から再表示できる。
- **軸の表示条件**：`showWhen`（例：段数は形状が段フリルのときだけ）。条件外の値は保持し、出力しない。
- **未知ID**：画面と生成は無視して理由を返し、データは保持する。

## 3. 色・素材の継承

| 対象 | 連動先 |
|---|---|
| 衣装の主色・副色 | セットの主色・副色・差し色・金属色・宝石色 |
| パーツ・装飾 | 衣装の主色・副色、またはセットの各色 |
| パーツ・装飾の素材 | 衣装の素材（「衣装と同じ」） |
| 小物の色 | セットの各色（金属を使う小物は金属色が既定の連動先） |
| 部位・小物に付けた装飾 | 取り付け先（その部位・小物）の色・素材 |

「取り付け先と同じ」は取り付け先の**解決後の値**を使う（取り付け先がセットに連動していれば、その色。HEXも含む）。取り付け先が未指定なら、別の階層（衣装・セット）へ遡らずに出力しない。連動先が空なら色を出力しない（補完しない）。色名とHEXは別々に保存し、HEXは「色名＋HEX」表示で、明示したものだけを出す。HEXはHSVピッカー（色相・彩度・明度、テキスト入力、端末の色選択）で調整でき、色名の見本色へ合わせる操作もある。

## 4. 部位の軸と英語の組み立て

各部位タイプの軸は役割を持つ。

| 役割 | 例 | 英語での位置 |
|---|---|---|
| noun（形状） | パフスリーブ → `puff sleeves` | 部位の芯 |
| mod（修飾語） | 半袖 → `short`、体に沿う → `fitted` | 芯の前 |
| feature（独立句） | プリンセスライン → `princess seams` | 芯と並べる |
| sub（下位の部位） | 袖口：レース → `with lace-trimmed cuffs` | 芯の後ろ |
| suffix（後置句） | 3段 → `with three tiers` | 芯の後ろ |

組み立て順：`[色] [素材] [修飾語…] [形状 or 部位名] [後置句] [with 下位の部位]`。左右が片側なら単数形にして `on the left side` を付ける。

パンツの形・スカート形状（衣服名がスカートのとき）は衣服名へ統合する（`wide-leg trousers`, `pleated skirt`）。

小物の組み立て順：`[冠詞] [修飾語…] [色] [素材] [種類] [後置句] [set with 宝石] [位置] [取り付け]`。例：`a signet ring set with a ruby on the left ring finger`、`a drop earring on the left ear`、`a bright gold chain necklace decorated with bright gold pearl details`。

## 5. 出力形式

| 形式 | 形 |
|---|---|
| 詳細版 | 小物は最後に1文で `Paired with …`（衣装がないときは小物だけを並べる）。衣装ごとに1文。`A [fit] [色] [素材] [丈] [衣服名] with [部位…], accented in [副色], adorned with [衣装の装飾…], worn over the [下の衣装].` 部位の装飾は `decorated with` で部位の句に付ける |
| 短縮版 | 小物は1つずつ句にする。衣装1着：句を並べる。複数：衣装ごとに `[核] with [最初の項目]`、続く項目は `[衣服名] with …`。同じ衣服名が複数あるときは色・素材を含む核で区別 |
| Markdown | `## Outfit` に衣装ごと1行、`## Accessories` に小物ごと1行（HEX表示時は `## Palette`） |
| 日本語構造一覧 | 衣装 → パーツ → 装飾、小物 → 装飾の木構造。連動は「（セットの副色と連動）」のように由来も示す |

重複除去は同じ対象の中だけ。別の衣装の同じ装飾・色は消さない。

## 6. 保存

| キー | 内容 |
|---|---|
| `costumeBuilder.v1.draft` | 編集中の衣装セット |
| `costumeBuilder.v1.draft.unreadable` | 読み込めなかった下書きの控え |
| `costumeBuilder.v1.prefs` | 出力形式・HEX表示 |
| `costumeBuilder.v1.__probe__` | 保存可否の確認（直後に削除） |

保存の窓口は `costumeBuilder.` 以外のキーを読み書き・削除すると例外を投げ、`clear()` を持たない。`src/` の中で localStorage・sessionStorage を直接触れるのは `core/storage.js` だけ（単体テストで機械検査）。
