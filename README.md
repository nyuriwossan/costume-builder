# 衣装設計工房 — Costume Builder

ベース衣装を裁断台に置き、襟・袖・裾などの部位と装飾を一つずつ取り付けて、AI画像生成向けの英語の衣装プロンプトを仕立てる静的Webツール（開発中）。

姉妹ツール「衣装プロンプト工房」（`nyuriwossan/outfit-prompt-workshop`）の語彙を複製・再構成して使いますが、アプリ・保存領域・公開先は独立しています。参照元には書き込みません。

## 現在の状態

Phase 2（小物・重ね着の確認と解除・確認事項・取り付け先からの色と素材の継承・HSVピッカー）まで実装済み。Phase 3a（マイライブラリ・保存品の再利用・JSON入出力・バックアップ）まで実装済みで、iPhone 実機での確認待ちです。公開・mainへの反映はしていません。

衣装プロンプト工房の後継ではなく、独立した新規ツールとして公開する予定です。旧工房のデータの取り込み（Phase 3b）は初版には含めず、公開後の候補として保留しています。予定：Phase 3a → 実機確認 → Phase 4（総合品質検証・使い方ガイド・公開準備）→ 最終確認 → v1.0。

- [引き継ぎ文書](docs/HANDOFF.md)（作業の再開はここから）
- [Phase 3 計画](docs/PHASE3_PLAN.md)
- [Phase 2 報告](docs/PHASE2_REPORT.md)／[Phase 1 報告](docs/PHASE1_REPORT.md)／[Phase 0 報告](docs/PHASE0_REPORT.md)
- [データモデルと生成の仕様](docs/DATA_MODEL.md)
- [追加語彙一覧（自動生成）](docs/VOCABULARY_ADDITIONS.md)
- [参照元資産の棚卸し](docs/SOURCE_INVENTORY.md)
- [画面のスクリーンショット](docs/screenshots/phase2/)（[Phase 1](docs/screenshots/phase1/)）

## 使い方（開発中の確認）

ビルドは不要です。ES Modules を使うため、ファイルを直接開くのではなくHTTPサーバー経由で開いてください。

```sh
python3 -m http.server 8000
# → http://localhost:8000/
```

1. 「ゼロから衣装を設計」でベース衣装を選びます（日本語・英語で検索、分類・様式で絞り込み）。
2. 裁断台の黄色い待ち針「＋ 部位名」から襟・袖・裾などを付けます。設定した部位は白い札になり、押すと編集できます。
3. 部位の編集画面から、その部位に装飾を付けられます。衣装全体の装飾は「＋ この衣装に装飾」から付けます。
4. 中央のベース札から、衣装の色・素材・柄・シルエット・丈を設定します。「セットの配色」で決めた色に連動させることもできます。
5. 裁断台の下の「小物」から、靴・指輪・ネックレスなどを追加します。同じ種類をいくつでも追加でき、左右や指、衣装への取り付けも選べます。
6. 衣装の「…」メニューの「重ね着を設定」で、どの衣装の上に重ねるかを決めます。裁断台の「重ね着の確認」で全体の重ね順を見て解除できます。
7. 「確認事項」には組み合わせの注意が出ます。禁止ではないので、意図した組み合わせなら「このまま維持」を選べます。
8. 「プロンプトを確認」で詳細版・短縮版・Markdown・日本語構造を切り替えてコピーします。
9. 衣装セット・衣装・部位・小物・配色は「ライブラリに保存」して、別の設計で使えます。使うときに「連動のまま（使った先の色に合わせる）」か「保存時の色」かを選べます。
10. ライブラリ画面から、検索・タグでの整理・ゴミ箱・バックアップの書き出しと読み込みができます。

設計とライブラリは、この端末のブラウザ内（`costumeBuilder.` で始まる localStorage のキーと、IndexedDB の `costumeBuilder.library`）にだけ保存されます。別の端末へ移すときや控えを取るときは、ライブラリのバックアップ（JSON）を使ってください。

## テスト

```sh
npm test                      # 単体テスト（Node.js のみ）
npm install                   # 初回のみ。開発用の Playwright を入れる
node tests/browser/run.mjs --browser /path/to/chrome --legacy /path/to/outfit-prompt-workshop --shots ./shots
```

ブラウザテストは `/costume-builder/` のサブパスで配信して実行します。`--legacy` を渡すと同じoriginに旧工房を置き、旧工房の保存データが変わらないことを確かめます。

## 語彙の取り込み

```sh
git clone https://github.com/nyuriwossan/outfit-prompt-workshop /tmp/opw
git -C /tmp/opw checkout 068b1892dc209afb300b8a4eddaa62f825f9f2e0
node tools/legacy/import.cjs /tmp/opw        # src/data/legacy/ を生成（固定SHA以外は拒否）
node tools/legacy/inventory.cjs /tmp/opw     # docs/generated/ の実測を更新
node tools/vocab-report.mjs                  # docs/VOCABULARY_ADDITIONS.md を更新
```

## ブランチとライセンス

- `develop`：開発ブランチ。`main` はまだ作成していません。
- ライセンスは未設定です（参照元にもLICENSEはありません）。
