# データモデルと生成の仕様（Phase 1 時点）

## 1. ファイル構成

| 場所 | 役割 |
|---|---|
| `src/data/legacy/` | 旧工房の語彙スナップショット（`tools/legacy/import.cjs` が生成。手で編集しない） |
| `src/data/builder/` | 新規語彙（`cb_`）と、旧語彙の再整理（部位の軸・修飾語形） |
| `src/catalog/index.js` | 旧語彙と新規語彙を1か所で解決し、凍結して返す参照口 |
| `src/model/schema.js` | 衣装セットの形・作成・検査 |
| `src/model/ops.js` | 操作（すべて純粋関数） |
| `src/model/resolve.js` | 色・素材の継承、層、軸の有効判定 |
| `src/gen/english.js` | 冠詞・結合・単複・句読点（旧 generator.js の純粋関数を移植） |
| `src/gen/compose.js` | 英語（詳細版・短縮版・Markdown）と日本語構造一覧 |
| `src/core/storage.js` | 保存の窓口（`costumeBuilder.` 名前空間の外には触れない） |
| `src/core/store.js` | 状態と取り消し履歴 |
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
 ├ accessories[]       Phase 2
 ├ output { format, colorDisplay }
 └ ext {}

Part        { iid, type, side: both|left|right, pairId?, values { 軸キー: 値ID | 値ID[] }, color?, material?, patterns[], decorations[], ext }
Decoration  { iid, catalogId, location?, arrangement?, quantity?, size?, color?, material? }
ColorRef    指定なし＝キーなし | { mode:'inherit', scope:'set'|'garment', role } | { mode:'custom', colorId?, hex? }
MaterialRef 指定なし＝キーなし | { mode:'inherit' }（パーツ・装飾のみ） | { mode:'custom', materialId }
```

### 規則

- **未設定と「なし」**：パーツがない＝未設定（出力しない）。`sleeveless`・`no_collar`・`strapless` は明示的な「なし」で、選ぶと同じパーツのほかの軸を休止する（値は消さない）。
- **インスタンスID**：衣装 `g_`、パーツ `p_`、装飾 `d_`、重ね着 `l_`、左右の組 `pair_`。同じ辞書IDでも一つずつ発行し、複製は子要素まで新IDで作る。
- **左右**：`sideCapable` の部位（袖・肩）だけ。「左右別」は `pairId` を共有する2つのパーツ。相方を消しても残った側の設定は変えない。
- **休止**：ベース変更で付けられなくなったパーツは `dormant` へ移す。ベースを戻すと、同じ部位・同じ側が空いていれば自動で戻す。削除は利用者が選んだときだけ。
- **層と重ね着**：カタログの層（例：コート＝外層）は初期値として表示するだけで、英文の根拠にしない。英文の `worn over` は `layering` の確定した関係があり、両者の被覆範囲（上半身／下半身）が重なるときだけ書く。関係で持つので、同じ層どうしの重ね着も表せる。一覧の並べ替え（`moveGarment`）は `layering` に触れない。
- **軸の表示条件**：`showWhen`（例：段数は形状が段フリルのときだけ）。条件外の値は保持し、出力しない。
- **未知ID**：画面と生成は無視して理由を返し、データは保持する。

## 3. 色・素材の継承

| 対象 | 連動先 |
|---|---|
| 衣装の主色・副色 | セットの主色・副色・差し色・金属色・宝石色 |
| パーツ・装飾 | 衣装の主色・副色、またはセットの各色 |
| パーツ・装飾の素材 | 衣装の素材（「衣装と同じ」） |

連動先が空なら色を出力しない（補完しない）。色名とHEXは別々に保存し、HEXは「色名＋HEX」表示で、明示したものだけを出す。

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

## 5. 出力形式

| 形式 | 形 |
|---|---|
| 詳細版 | 衣装ごとに1文。`A [fit] [色] [素材] [丈] [衣服名] with [部位…], accented in [副色], adorned with [衣装の装飾…], worn over the [下の衣装].` 部位の装飾は `decorated with` で部位の句に付ける |
| 短縮版 | 衣装1着：句を並べる。複数：衣装ごとに `[核] with [最初の項目]`、続く項目は `[衣服名] with …`。同じ衣服名が複数あるときは色・素材を含む核で区別 |
| Markdown | `## Outfit` に衣装ごと1行（HEX表示時は `## Palette`） |
| 日本語構造一覧 | 衣装 → パーツ → 装飾の木構造。連動は「（セットの副色と連動）」のように由来も示す |

重複除去は同じ対象の中だけ。別の衣装の同じ装飾・色は消さない。

## 6. 保存

| キー | 内容 |
|---|---|
| `costumeBuilder.v1.draft` | 編集中の衣装セット |
| `costumeBuilder.v1.draft.unreadable` | 読み込めなかった下書きの控え |
| `costumeBuilder.v1.prefs` | 出力形式・HEX表示 |
| `costumeBuilder.v1.__probe__` | 保存可否の確認（直後に削除） |

保存の窓口は `costumeBuilder.` 以外のキーを読み書き・削除すると例外を投げ、`clear()` を持たない。`src/` の中で localStorage・sessionStorage を直接触れるのは `core/storage.js` だけ（単体テストで機械検査）。
