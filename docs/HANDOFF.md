# 引き継ぎ文書 — 衣装設計工房（Costume Builder）

最終更新：2026-12-08。新しい会話で作業を再開するときは、この文書を最初に読む。ほかの文書へは、必要になった時点で進めばよい。

## 1. いまの状態と次の作業

| 段階 | 状態 |
|---|---|
| Phase 0（調査・設計） | 承認済み |
| Phase 1（語彙・単品カタログ・データモデル・裁断台の基本UI） | 承認済み |
| Phase 2（小物・重ね着・確認事項・取り付け先からの継承・HSVピッカー） | 2026-12-08 に iPhone 実機で確認し、承認済み（修正版 2.1 を含む） |
| Phase 3 計画（`docs/PHASE3_PLAN.md`） | 承認済み。§9 の決定事項は本書 §3 が正。本書 §3 の追加仕様が優先する |
| Phase 3a-1（保存の窓口・保存品の形と検査・名前空間） | 2026-12-08 承認済み（§9） |
| Phase 3a-2（保存・再利用。計画の 3a-3 を含む） | 2026-12-08 実装済み（§10）。追加指示の5項目（大容量・時間切れ・一時保存の表示・テストの安定性・記録）も対応 |
| **次の作業** | **Phase 3a-4**（入口のUI：待ち針・追加画面・小物入れ・配色・メニュー、ライブラリの管理画面）。その後 3a-5（JSON入出力）、プレビュー更新と iPhone 実機確認 |

### ロードマップ（2026-12-08 変更）

衣装設計工房は、衣装プロンプト工房の後継ではなく**独立した新規ツール**として公開する。旧工房とのデータ互換は、初版（v1.0）の必須要件から外した。

| 順 | 段階 | 内容 |
|---|---|---|
| 1 | Phase 3a の残り | 3a-4（入口のUI・管理画面）、3a-5（新工房自身のJSON入出力・バックアップと復元）。品質とテストは計画どおり |
| 2 | プレビュー更新・iPhone 実機確認 | 3a の完了後 |
| 3 | **Phase 4**（3b を飛ばす） | 総合品質検証・使い方ガイド・公開準備（§11） |
| 4 | 実機での最終確認 | 公開候補の版で |
| 5 | v1.0 公開 | **友里の最終承認の後**に、main の作成・GitHub Pages の設定・公開を行う |
| — | Phase 3b（旧工房のJSON変換器・旧プリセット210件の移植） | **保留**。公開後のアップデート候補。いまは実装しない |

- 3b のための拡張性と資産は残す：調査資料（`docs/SOURCE_INVENTORY.md`・`docs/generated/`・`PHASE0_REPORT.md`）、移行計画（`PHASE3_PLAN.md` §7・本書 §3.5）、語彙資産（`src/data/legacy/`、旧プリセットのスナップショット `presets.js` を含む）、取り込みツール（`tools/legacy/`）、保存品の `vocab.legacySha` と、旧データの元値を保管する予約領域 `ext.legacyImport`。
- 旧工房と同じ origin で互いの保存領域に触れないことの検証（ブラウザテストの `--legacy`）は、公開先が同じ origin なので続ける。
- 早く使ってもらうことを優先し、初版として十分な完成度に達した時点で公開を提案する。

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

### 3.5 旧工房のデータ移行（Phase 3b）— **保留**（2026-12-08。公開後のアップデート候補。下の方針は将来の実装のために残す）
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
- **ライブラリ**：`src/library/`（3a-1・3a-2。詳細は §9・§10）。画面は `src/ui/library.js` に置く予定（3a-4）。一時保存・開けない状態の常設表示は `src/ui/app.js` の `libraryNotice()`。

## 6. 開発環境とテスト

1. `git clone https://github.com/nyuriwossan/costume-builder && git checkout develop`
2. 参照元を読み取り専用で用意する。ブラウザテストで旧工房の保存データが変わらないことを確かめるのに使う。
   - `git clone https://github.com/nyuriwossan/outfit-prompt-workshop && git -C outfit-prompt-workshop checkout 068b1892dc209afb300b8a4eddaa62f825f9f2e0`
3. `npm install`（devDependency は playwright 1.65.2 だけ）。ブラウザ本体はダウンロードが拒否されるため、システムの Chrome（`/usr/bin/google-chrome`）を使う。
4. 単体テスト：`npm test`（node:test。現在 136/136）。
5. ブラウザテスト：`node tests/browser/run.mjs --browser /usr/bin/google-chrome --legacy <参照元のパス> [--shots <dir>]`
   - 375・390・430・1280px で実行する。現在 758/758（うちライブラリ 66。`tests/browser/library-checks.mjs`）。
   - 合否ではない観測（大きな保存品の所要時間など）は `ℹ` で出力し、`test-results/browser.json` の `notes` に残す。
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
  3. `src/data/legacy/presets.js` と `reserve.js` は、読み込まれていないので除く（リポジトリには残す。3b を再開するときに使う）。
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
- **【訂正 2026-12-08】** 3a-1 の報告で「約190KB以上の書き込みが完了しない」としたのは、**検証用スクリプトの誤り**だった。乱数を作る `crypto.getRandomValues` は1回に 65,536 バイトまでしか扱えず、それを超える指定で例外が出て、書き込み自体が始まっていなかった（IndexedDB の不具合ではない）。乱数を分けて作り直すと、60KB〜3MB の値も、圧縮の効かない値も Blob も、この環境の Chrome で数ms〜十数msで完了した。§10.3 の大きさの検証で確かめ直している。
- WebKit（iPhone の Safari）での IndexedDB の挙動は未確認。3a-4 で画面ができてから実機で確かめる。

## 10. Phase 3a-2 の実装メモ（2026-12-08）

### 10.1 ファイルと入口
| ファイル | 役割 |
|---|---|
| `src/library/save.js` | 保存品を作る純粋関数。`makeOutfitEntry` / `makeGarmentEntry(…, { includeAccessories })` / `makePartEntry` / `makeAccessoryEntry` / `makePaletteEntry`。固定版の生成（`fixedColorRef` / `fixedMaterialRef`）、`meta`・色見本・検索用の文字列（`buildSearchText`）・既定の名前 |
| `src/library/reuse.js` | 再利用の純粋関数。`materialize`（複製とID振り直し）、`useOutfitEntry`（`replace` / `merge`）、`useGarmentEntry`、`planPartUse` / `usePartEntry`、`planAccessoryUse` / `useAccessoryEntry`、`usePaletteEntry`、`partEntryFits`、`partSideChoices`、`vocabularyIssues` |
| `src/library/index.js` | `openLibrary()` に状態（persistent / temporary / unavailable）と印の規則を追加 |

UIはまだ呼んでいない（3a-4 で、`repo.create(make…Entry(…))` と `app.commit(use…Entry(…).outfit, …)` の形でつなぐ）。

### 10.2 決めたこと
- **固定版**：`resolveColor` / `resolveMaterial` と同じ規則で連動をたどり、行き着いた明示の値をそのまま写す（語彙にない色IDも落とさない）。結果が空ならキーを消す。HEX は明示されたものだけ。単体テストで `resolveColor` の結果と一致することを確かめている。
- **保存品の中身**には `ext.fromLibrary` を持ち込まない。再利用した実体には `ext.fromLibrary = { id, savedAt, form }` を付ける（同期はしない）。
- **ID の振り直し**：`g_ p_ d_ a_ l_ pair_` をすべて新しくし、重ね着の相手・小物の取り付け先・左右の組・維持した確認事項（`keptWarnings` の対象と指紋）を付け替える。付け替えられない取り付け先は外す。
- **衣装セットの追加（merge）**：配色は今のものを残す。連動版でセットの配色に連動している数を `setLinks` で返す（画面で「今の配色で色が決まる」と知らせる用）。
- **部位**：付けられない衣装の種類には候補に出さない（`partEntryFits`）。左右は使う側で `both / pair / left / right` を選び直せる（左右を分けられない部位は `both` だけ）。同じ部位がある場合は `replace:true` のときだけ置き換え、残る相方は印（pairId）だけ外して設定を変えない。
- **使えない値**（今の定義にない軸の値・その部位で選べない装飾の位置）は `plan…` で一覧にし、`acceptDrop:true` のときだけ外す。黙って落とさない。
- **小物**：取り付け先・位置は使うときに選び直す（前の位置は `prevLocation` として示す）。左右・取り付けの可否は `commitAccessory` と同じ規則で検査する。
- **単品衣装**：付属小物を含めるかを保存時に選び、使うときも `includeAccessories:false` で外せる。付属小物の `attachedTo` は複製した衣装の新しいIDになる。

### 10.3 保存基盤への追加（指示の1〜3）
- **時間切れ**：書き込みの上限は既定20秒（`writeTimeoutMs` で変えられる）。時間切れのときはトランザクションを取り消し、取り消しが成立したときだけ `reason:'timeout'` を返す（取り消しが成立すれば後から確定しない）。ブラウザテストでは、別の接続が読み書きのトランザクションを保ち続けて実際に待たせ、①失敗として返る ②開き直しても書かれていない ③既存の保存品が変わらない ④バックアップ後の変更に数えず通知もしない ⑤再試行できる、を確かめている。
- **一時保存（メモリ版）**：画面上部に常設の表示を出す（閉じるボタンなし、画面を移っても残る）。再読み込み・画面を閉じると消えること、JSONへの書き出しが必要なことを書く。JSONの書き出しの画面は 3a-5 で作るので、それまでは文言だけ。
- **無断で切り替えない**：一度でも IndexedDB を開けたら localStorage に印（`costumeBuilder.v1.libraryMarker`）を残す。印があるのに開けないときは `unavailable` とし、一時保存には切り替えない（読み書きは理由つきで失敗）。表示に「再読み込み」と「一時保存で続ける」を出し、後者を選んだときだけ一時保存で動く。開いた後の書き込みの失敗・容量不足・時間切れで保存先を切り替えることはない。
- 起動時にライブラリを開く（非同期）。そのため、初めて開いた時点で `costumeBuilder.library` のデータベースと印ができる。

### 10.4 大きさの検証の記録（この環境の Chrome 158、ヘッドレス）
| 対象 | 大きさ | 結果 |
|---|---|---|
| 単一の保存品（圧縮の効かない乱数） | 約40KB・90KB・240KB・490KB・980KB | すべて完了（数ms〜10ms程度）。読み戻すと一致 |
| 単一の保存品 | 約1.1MB | 検査で拒否（1件あたり約1MBまで）。書き込まない |
| 一括書き込み | 600件・約1.0MB | 1回のトランザクションで完了（約70ms）。600件の一覧の読み出しは約80ms |
| 複雑な衣装セット | 衣装6・部位54・装飾多数、約87KB（連動版40KB・固定版45KB） | 完了。両方の形から元と同じ英文に戻る |
| 旧データを含む保存品 | 旧プリセット60件を `ext.legacyImport` に入れて約107KB | 完了。読み戻すと一致 |

- 実際の数値は実行ごとに `test-results/browser.json` の `notes` に残る。
- iPhone の Safari（WebKit）では未確認。3a-4 の実機確認の項目に入れる。

### 10.5 テストの安定性（指示の4）
- 3a-1 の作業の最初（変更を加える前の状態）に、ブラウザテストが一度だけ「element is not stable」（要素が動き続けている）の待ち時間切れで止まった。どの操作だったかは記録が残っていない（出力の末尾しか見ていなかった）。
- その後、全体（旧工房と同じ origin、617〜758項目）を計11回実行し、すべて通った（再発なし）。内訳は、直後の再実行1回、3a-1 の完了時1回、3a-2 の作業中に連続4回、3a-2 の変更後に5回。
- 再発したときに原因を絞れるよう、テストの「押す」操作が失敗したら、操作の名前・画面・要素の位置（2フレーム分）・動いているアニメーション・通知の有無・スクロール位置を `test-results/browser-click-failure.json` に、画面を `browser-click-failure-*.png` に残して止まるようにした。待ち時間は延ばしていない。
- 推測（未確認）：テストの環境は `reducedMotion: 'reduce'` で、CSS のアニメーションは止まっている。そのため、動いていた原因はアニメーション以外（再描画による要素の差し替え、通知の出入りによる位置のずれなど）の可能性が高い。

### 10.6 ついでに直したもの
- はじめの画面の上部に「nullnull」という文字が出ていた（Phase 1 からの不具合。`replaceChildren` が null を文字列にしていた）。上部・通知・一時保存の表示・構成の描画で null を飛ばすようにし、ブラウザテストの画面検査に「null」「undefined」の文字が出ていないことの確認を加えた。

## 11. v1.0 に向けて（2026-12-08 のロードマップ変更を受けて）

### 11.1 3a の中で合わせて直すこと
- **はじめの画面の文言**：「衣装見本からの設計・保存済み一覧・JSONの書き出しは今後追加します」から、見本（3b の旧プリセット）の予告を外す。3a-4 で、ライブラリの入口を足すときに直す。
- **旧工房のJSONを読み込まれたとき**（3a-5）：変換はしない。ただし、旧工房の形式（`type: 'cpw-outfit'` / `'cpw-library'`、包みのない旧衣装）だと判別できる場合は、一般的な「形式が違います」ではなく「衣装プロンプト工房のデータは、この版では取り込めません」と具体的に示す。既存データには触れない。判別だけなので、3b の変換器とは別の小さな処理にする。

### 11.2 Phase 4 の範囲（案。着手時に確定する）
- **総合品質検証**：全画面を 375・390・430・1280px で通し操作。キーボード操作と読み上げ（見出し・ラベル・状態の通知）。代表的な衣装の英文の見直し。長く使ったとき（保存品が数百件）の操作感。
- **使い方ガイド**：画面内の短い案内と README。保存はこの端末のブラウザの中だけであること、JSONでのバックアップの勧め、Safari ではホーム画面に追加すると保存が消えにくいこと（保証ではない）、旧工房のデータはこの版では取り込めないこと。
- **公開準備**：本番用の `index.html`（タイトル・説明・アイコン）、`main` の作成と GitHub Pages の設定（友里の承認後）、本番URLでの保存領域の確認、ポータル（Tools & Projects）への掲載は別リポジトリなので友里の指示を待つ。
- **公開前に友里に決めてもらうこと**：ライセンス（いまは未設定。参照元にもない）、公開する名前と説明文、公開の日。

