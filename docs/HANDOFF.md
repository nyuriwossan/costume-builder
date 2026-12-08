# 引き継ぎ文書 — 衣装設計工房（Costume Builder）

最終更新：2026-12-08。新しい会話で作業を再開するときは、この文書を最初に読む。ほかの文書へは、必要になった時点で進めばよい。

## 1. いまの状態と次の作業

| 段階 | 状態 |
|---|---|
| Phase 0（調査・設計） | 承認済み |
| Phase 1（語彙・単品カタログ・データモデル・裁断台の基本UI） | 承認済み |
| Phase 2（小物・重ね着・確認事項・取り付け先からの継承・HSVピッカー） | 2026-12-08 に iPhone 実機で確認し、承認済み（修正版 2.1 を含む） |
| Phase 3 計画（`docs/PHASE3_PLAN.md`） | 承認済み。§9 の決定事項は本書 §3 が正。本書 §3 の追加仕様が優先する |
| Phase 3a-1（保存の窓口・保存品の形と検査・名前空間） | 2026-12-08 実装済み（§9）。UIはまだないので実機確認の対象はない |
| **次の作業** | **Phase 3a-2**（5種類の保存と、連動版・固定版の生成。`createEntry` の中身を作る側） |

- 進め方：Phase 3a（ライブラリ・再利用・保存・JSON入出力）を終えたら、非公開プレビューを更新して報告する。友里が iPhone 実機で確認してから、Phase 3b（旧工房のJSON・プリセットの取り込み）へ進む。
- 3b を終えたときも同じく、プレビュー更新と実機確認を挟む。

## 2. 守り続ける約束（変更なし）

1. **参照元には一切書き込まない**。参照元は `nyuriwossan/outfit-prompt-workshop`、語彙の取り込みは固定SHA `068b1892dc209afb300b8a4eddaa62f825f9f2e0`。リポジトリ・コード・公開サイト・保存データのどれにも変更を加えない。
2. **作業は `develop` ブランチだけ**。main の作成・マージ、GitHub Pages の設定変更、本番公開は、別途指示があるまで行わない。main への push は以前、権限の判定で拒否された。
3. **保存領域の限定**：
   - localStorage・sessionStorage は `costumeBuilder.` の名前空間に限る。`src/core/storage.js` の防壁は、名前空間外のキーの読み書き・削除を拒否する。
   - IndexedDB も新工房専用のデータベース名を使い（予定：`costumeBuilder.library`）、ほかのデータベースは開かない。
4. **ライセンスは追加しない**（保留中）。
5. **データの扱い**：
   - 未指定の値を補完しない。
   - 画面を開く・閉じる・移動するだけで設計データを変えない。
   - 意図的な創作の組み合わせを過度に制限しない。確認事項は info／warning の表示だけにする。
6. **操作思想と見た目**：裁断台（濃緑のマット・黄色い待ち針の「＋」・白い札）を維持し、パーツを足して組み立てる。
   - 操作対象は 44px 以上。
   - 375px でも横スクロールを出さない。
   - スマホは下から出るシート、PC は3列。
7. **報告の作法**：
   - テストが通ったことだけで「修正済み」と断定しない。iPhone 実機で確認できていないことは、未確認と明記する。
   - WebKit はこの環境で取得できず、Chrome でしか検証できない。

## 3. Phase 3 の決定事項と追加仕様（2026-12-08 承認）

### 3.1 継承の方式
- 保存時に「連動を維持した形（payload）」と「保存時に解決した色・素材で固定した形（resolved）」の両方を記録し、**再利用するときに選ぶ**。各保存品の既定は、保存時に選ぶ。
- 保存時点で連動先が未指定なら、固定版でも「指定なし」（キーなし）とする。
- 連動版は、新しい取り付け先の値を参照する。固定版は、保存時の値を維持する。
- HEXの既存仕様を維持する（明示したHEXだけを持ち・出力する。色名とHEXは独立）。
- 再利用時は、衣装・部位・装飾・小物・重ね着・左右の組（`g_ p_ d_ a_ l_ pair_`）のIDをすべて再発行し、内部の参照を付け替える。

### 3.2 分類と検索（タグ方式）
- 複数タグの付与、タグの追加と解除。
- 名称の検索と、内容に含まれる語彙の検索（保存時に `searchText` を作る）。
- 種類別の絞り込み、並べ替え、段階的な一覧表示（最初は30件、「さらに表示」で追加）。

### 3.3 単品衣装と付属小物
- 単品衣装を保存するとき、**その衣装に明示的に取り付けた小物（`attachedTo` がその衣装）を含めるかを選べる**ようにする。例：コートに付けたブローチやベルト。
- 衣装に関連付けられていない小物は対象外。
- 再利用時は、付属小物の `attachedTo` を、複製した衣装の新しいIDへ更新する。

### 3.4 保存先（IndexedDB）
- 新工房専用のデータベース名を使う。ほかの工房の IndexedDB・localStorage・sessionStorage には触れない。
- 永続化：
  - Storage API（`navigator.storage.persist()`）で永続化を要求し、状態を表示する。
  - 許可されない環境でも使えるようにする。
- 保存の失敗：
  - 失敗したときは明確なエラーを出す。
  - **失敗したのに成功したような表示をしない**（トーストや「保存しました」は書き込みの完了を確認してから出す）。
- バックアップ：
  - ライブラリ全体をJSONでバックアップし、復元できるようにする。
  - **最後にバックアップを書き出した日時**と、**書き出し後に変更があるかどうか**を表示する。
- 使用量を表示する場合は、同じ origin 全体の推定使用量（`navigator.storage.estimate()`）と、衣装設計工房自身のデータ量（自前で計算）を区別する。
- Safari の扱い：WebKit 公式の Tracking Prevention の資料では、ホーム画面に追加したWebアプリの first-party ドメインは ITP の7日間の上限の対象外とされている（https://webkit.org/tracking-prevention/）。ただし永続的な保存を保証するものではないので、画面ではJSONバックアップを勧める。

### 3.5 旧工房のデータ移行（Phase 3b）
- 旧JSON 0.1〜0.6 に対応する（旧工房の移行処理は、版の補完とスロットIDの読み替え表 `LEGACY_SLOT_IDS` による正規化だけ）。
- 変換できない値は元データとして保持し（`ext.legacyImport`）、変換結果と変換できなかった項目を利用者が確かめられるようにする。
- 着ぐるみ系など構造の大半を変換できない見本は、通常の見本一覧から外し、変換状況の一覧に載せる。
- 衣装の指定がない旧プリセット2件は、衣装を補わず、変換結果に応じて扱う。
- 変換は、各版の実データまたはテスト用フィクスチャで検証する。
- 変換できた件数だけでなく、**どの項目がどの程度維持されたか**も確かめる（項目別の維持率）。
- 旧工房の保存データは直接読まない。明示的なファイルの取り込みだけで移行する。

### 3.6 削除と復元（ゴミ箱）
- 削除は、通知の「元に戻す」に加えて、簡易的な**ゴミ箱**へ移す方式にする。
- ゴミ箱から復元できる。完全に削除するときは確認を挟む。「ゴミ箱を空にする」も置く。
- 初版では自動削除を行わない。
- ゴミ箱の中身もバックアップの対象に含める。
- 通常の検索や、衣装・部位・小物の追加候補には、ゴミ箱の中身を出さない。

### 3.7 JSON入出力の安全性
- 形式・スキーマ・ID・参照関係を検証する。
- 取り込む前に、件数と内容を確認できるようにする。
- 既存の保存品を無断で上書きしない。IDが重複するときは「別の保存品として追加（別名）・置換・スキップ」を選べるようにする。
- 不正なファイルを読み込んでも、既存データを壊さない。
- 取り込み中に失敗しても、不完全な状態を残さない（IndexedDB のトランザクションで一括確定する）。
- JSON内の自由入力の文字列を、HTMLやJavaScriptとして実行しない（`textContent` だけを使い、`innerHTML` は使わない）。
- 将来のスキーマ変更に対応できる構造にする（`format` と `schemaVersion`、版ごとの移行関数）。
- 非公開プレビューと本番サイトでは保存領域が別になるので、JSON経由でデータを移せることを重視する。

### 3.8 追加する検証（既存の単体80件・ブラウザ617項目は維持）
- 5種類の保存品の作成・再利用・編集。
- 元の保存品と再利用後のデータの独立性。
- 連動版と固定版の出力。
- 複製時のIDと参照関係。
- 付属小物の保存と再利用。
- IndexedDB の読み書き・再読み込み・保存の失敗。
- JSONの往復と、不正データの拒否。
- ゴミ箱からの復元。
- ほかの工房の保存データへの非干渉（`cpw` のキー、ほかの IndexedDB データベース）。
- 保存品が大量にあるときの検索と表示。
- 375px 幅での操作性。

## 4. 文書の地図

| 文書 | 内容 |
|---|---|
| `docs/PHASE3_PLAN.md` | Phase 3 の計画（保存品の構造・入口のUI・管理画面・JSON・旧工房の変換表・懸念）。決定事項は本書 §3 |
| `docs/PHASE2_REPORT.md` | Phase 2 の成果。§7 は実機での指摘と修正（削除後に操作不能になる件、select が二重に開く件） |
| `docs/DATA_MODEL.md` | データモデルと英文生成の仕様（Phase 2 時点） |
| `docs/PHASE1_REPORT.md` / `PHASE0_REPORT.md` | それ以前の経緯。単品カタログとセット衣装の分け方など |
| `docs/VOCABULARY_ADDITIONS.md` | 新規語彙の全件。`node tools/vocab-report.mjs` で自動生成する |
| `docs/SOURCE_INVENTORY.md`、`docs/generated/` | 旧工房の棚卸し |

## 5. コードの地図（要点）

- **起動**：`index.html` → `src/main.js` → `src/ui/app.js`（ルーター：`#start #pick #board #preview`、シートの開閉、自動保存、取り消しとやり直し、フォーカスの復元）。
- **モデル**：`src/model/`
  - `schema.js`：形と検査
  - `ops.js`：純粋な操作。追加・削除・重ね着・小物・確認事項の維持
  - `resolve.js`：色・素材の解決。`resolveColor(outfit, garment, ref, {host})`、取り付け先が空なら遡らない
  - `coverage.js`、`warnings.js`
- **語彙**：
  - `src/data/legacy/`：自動生成。編集しない
  - `src/data/builder/`：`cb_` の新規語彙。`accessories.js` など
  - `src/catalog/index.js`：両者を合成する
- **生成**：`src/gen/compose.js`（詳細版・短縮版・Markdown・日本語構造）。
- **UI**：`src/ui/`
  - `board.js`：裁断台
  - `editors.js`：編集シート。`editorAlive` は対象が消えたかを判定する
  - `widgets.js`：色・素材・HSV
  - `dom.js`：`h()`、フォーカスの復元。select へはフォーカスを戻さず label へ置く
- **保存**：`src/core/storage.js`（名前空間の防壁）、`src/core/store.js`。
- **ライブラリ**：`src/library/`（3a-1 で作成。詳細は §9）。画面は `src/ui/library.js` に置く予定（3a-4）。

## 6. 開発環境とテスト

1. `git clone https://github.com/nyuriwossan/costume-builder && git checkout develop`
2. 参照元を読み取り専用で用意する。ブラウザテストで旧工房の保存データが変わらないことを確かめるのに使う。
   - `git clone https://github.com/nyuriwossan/outfit-prompt-workshop && git -C outfit-prompt-workshop checkout 068b1892dc209afb300b8a4eddaa62f825f9f2e0`
3. `npm install`（devDependency は playwright 1.65.2 だけ）。ブラウザ本体はダウンロードが拒否されるため、システムの Chrome（`/usr/bin/google-chrome`）を使う。
4. 単体テスト：`npm test`（node:test。現在 109/109）。
5. ブラウザテスト：`node tests/browser/run.mjs --browser /usr/bin/google-chrome --legacy <参照元のパス> [--shots <dir>]`
   - 375・390・430・1280px で実行する。現在 635/635（うちライブラリ 18）。
   - `--only library` でライブラリの検証だけを実行できる（開発中の確認用）。
   - `/costume-builder/` のサブパスで配信し、旧工房を同じ origin に置く。
6. コミットするときの注意：
   - `node_modules` を symlink で置いた場合は、コミット前に消す。
   - 一時ファイルは `.tmp-*` にする（`.gitignore` 済み）。
   - コミットメッセージの末尾に次の2行を付ける。
     ```
     Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
     Claude-Session: https://claude.ai/code/session_0137U42TvMTKVGCs7iADF5wy
     ```
     （新しい会話では、そのセッションで指定された帰属表示に従う。）

### これまでの教訓
- 「操作した直後に取り消す」だけでなく、「操作のあとも続けて使える」ことまでテストする。削除後に暗転が残った不具合は、これで見逃した。
- 再描画のあとに select（や色・日付の入力）へ `focus()` すると、iPhone の Safari は選択UIを開き直す。フォーカスは label へ置く。
- スクロール位置の保持は、実際にスクロールする要素（`.editor`）に付ける。

## 7. 非公開プレビュー

- claude.ai の非公開アーティファクトで提供している（GitHub Pages とは無関係）。
  - URL：https://claude.ai/artifact/EWkG5kqjDgJswQmFHHXDiq
  - slug：`6d6e0827-8a1d-4614-9de0-d96e2575db5a`
  - 最新の版：`1796726238-37d7`（Phase 2.1）
  - 閲覧範囲：所有者のみ
- 更新の手順：
  1. 作業用フォルダに `index.html`、`styles/`、`src/` をコピーする。
  2. `index.html` は、`<title>` を「衣装設計工房（プレビュー）」にし、`<meta name="claude:search">` を加える。
  3. `src/data/legacy/presets.js` と `reserve.js` は、読み込まれていないので除く。3b で見本を作るときに必要なら見直す。
  4. `list_files` で今の中身を見てから、`publish_files` で同じ slug に、`base_version` を指定して出す。
- プレビューの保存領域は、本番（GitHub Pages）と別になる。だから JSON での移行が重要になる（§3.7）。

## 8. 友里への報告の作法

- 日本語で、一人称は「僕」。落ち着いた先輩の口調で、結論を先に、簡潔に書く。呼び方は「友里」。
- 事実・推測・未確認を分けて書く。実機で確認していないことは、確認してほしい項目として挙げる。
- 各段の終わりには、次の3つを報告する。
  - 成果
  - テストの件数
  - 既知の問題と、実機で確かめてほしいこと

## 9. Phase 3a-1 の実装メモ（2026-12-08）

### ファイル
| ファイル | 役割 |
|---|---|
| `src/library/entry.js` | 保存品の形（`costume-builder.library-entry` v1）、`createEntry`（殻だけ）、`validateEntry`、`migrateEntry`（版ごとの移行関数 `MIGRATIONS`。今は空）、名前・タグ・メモの正規化、`entryBytes` |
| `src/library/repo.js` | 保存の窓口 `createLibraryRepo(backend)`。保存品の規則はすべてここ |
| `src/library/backend-idb.js` / `backend-memory.js` | 保存先。同じ約束（一括確定・`add` は上書きしない・読み出しは毎回新しいオブジェクト） |
| `src/library/errors.js` | 失敗の分類（quota / conflict / invalid / unavailable / closed / failed / notFound / notTrashed）と文言 |
| `src/library/persist.js` | `requestPersistence`・`persistenceState`・`originEstimate`（origin 全体の推定値。自前の量は `repo.usage()`） |
| `src/library/index.js` | `openLibrary()`。IndexedDB を開けなければメモリ版で動き、`fallbackReason` と文言を返す |
| `src/model/schema.js` | 形の検査の部品を `createShapeChecker()` として切り出した（`validateOutfit` の判定は従来どおり） |
| `src/catalog/index.js` | 語彙の版 `VOCAB_STAMP`（`cbVocab: 1` と旧語彙のSHA）を追加 |

### 保存品の形で決めたこと（計画 §1 からの具体化）
- 保存品ごとに `format`・`schemaVersion` を持つ。ゴミ箱は `trashedAt`（null＝通常）。再利用の既定は `reuseForm: 'payload'（連動版）| 'resolved'（固定版）`。配色セットは `resolved: null`、`reuseForm: 'payload'`。
- payload の形：outfit＝衣装セット全体／garment＝`{ garment, accessories[] }`（付属小物は `attachedTo` がその衣装のものだけ）／part＝`{ parts[] }`（1つ、または同じ部位の left・right の組。1つのときは `pairId` を持たない）／accessory＝`{ accessory }`（`attachedTo`・`location` を持たない。前の位置は `meta.prevLocation`）／palette＝`{ palette }`。
- 検査で拒否するもの：危険なキー（`__proto__` など）、深すぎる入れ子、長すぎる文字列、非有限数、IDの重複・使えない文字、存在しない衣装を指す重ね着・取り付け先、左右の組の崩れ、固定版に残った連動、連動版と固定版のインスタンスIDの不一致、1件約1MB超。
- **3a-2 への引き継ぎ**：保存処理は、payload から resolved を作ること（`resolveColor` / `resolveMaterial`。空ならキーを消す）、`meta`・`swatches`（最大5）・`searchText` を作ることを担う。検査はそのまま関門になる。

### 窓口の約束
- 書き込みの戻り値は `{ ok:true, revision }` か `{ ok:false, reason, messageJa, errors }`。IndexedDB 版は `durability: 'strict'` のトランザクションの complete を受け取ってから ok を返す。20秒で終わらなければ取り消して失敗を返す。
- 読むだけでは書き換えない（古い版は読み出し時に移行するが書き戻さない）。壊れた保存品は一覧から外し、`scan()` で報告する。消さない。
- 変更ごとに `revision` を進める。`markBackedUp()` の時点の revision と比べて `backupStatus().changedSinceBackup` を出す。
- 別のタブへは `BroadcastChannel('costumeBuilder.library')` で知らせ、受け手には `{ type:'remote' }` が届く。
- IndexedDB を開くのは `backend-idb.js` だけで、名前は `costumeBuilder.` で始まるものに限る（`open` の前に防壁）。`deleteDatabase`・`databases()` は使わない（単体テストでソースを検査）。

### 検証の環境について（事実と未確認）
- Chrome の容量不足は、CDP の `Storage.overrideQuotaForOrigin` で実際に `QuotaExceededError` を起こして確かめた。Chrome はその保存領域を最初に使う時点の上限を使い続けるので、上書きは新しいコンテキストで IndexedDB を使う前に行う。
- この環境の Chrome では、圧縮の効かない約190KB以上の値の書き込みが完了しなかった（約78KBまでは完了）。環境固有の現象か未確認。通常の保存品は数KBなので影響しない見込みだが、上の書き込みの時間切れはこの備え。
- WebKit（iPhone の Safari）での IndexedDB の挙動は未確認。3a-4 で画面ができてから実機で確かめる。

