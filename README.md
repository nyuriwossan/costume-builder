# 衣装設計工房 — Costume Builder

画像生成AI向けの衣装プロンプトを、服を仕立てるような感覚で組み立てられる無料Webツールです。衣装・パーツ・装飾・小物を自由に組み合わせ、作成したデザインを保存・再利用できます。

- 版：v1.1.1（2026-12-09 公開。ホーム画面用のアイコンを追加）
- 利用料金：無料（登録不要。データはサーバーに送りません）
- 公開先：https://nyuriwossan.github.io/costume-builder/

## できること

- ベース衣装（単品・セット衣装）を選び、黄色い待ち針「＋」から襟・袖・裾などの部位を取り付ける。部位ごとに形・長さ・幅・構造・左右を分けて設定できる。
- 部位・衣装・小物に装飾を付け、色・素材・柄を決める。色は「セットの配色」や衣装・取り付け先の色に連動させられる。
- 衣装を重ね着として組み合わせ、靴・手袋・指輪などの小物を足す。組み合わせの注意（確認事項）を表示する。
- 英語のプロンプト（詳細版・短縮版・Markdown）と、日本語の構造一覧を出力してコピーする。
- 出力目的（通常のイラスト・全身表示・三面図・立ち絵）を選び、背景・ポーズ・構図などの見せ方の指定を、衣装プロンプトの前か後ろに加える。衣装プロンプトだけをコピーすることもできる。
- 衣装セット・衣装・部位・小物・配色をライブラリに保存し、別の設計で使う（連動のまま／保存時の色）。検索・タグ・ゴミ箱つき。
- ライブラリをJSONでバックアップし、別の端末やブラウザへ移す。
- ホーム画面に追加すると、専用のアイコンと「衣装設計工房」の名前で並ぶ。開くとブラウザ（iPhone では Safari）で表示されるので、保存データは Safari で使っているものと同じ。

詳しい操作は、画面の「使い方」（`#guide`）にまとめています。

## 保存について

設計とライブラリは、使っている端末のブラウザの中にだけ保存されます（サーバーには送りません）。

- 保存先：localStorage の `costumeBuilder.` で始まるキーと、IndexedDB の `costumeBuilder.library`。同じサイトにある姉妹ツールの保存データには触れません。
- 出力形式・出力目的・表示の補助は、この端末の表示設定として保存します。衣装セット・保存品・JSON には含まれません。
- ブラウザのデータ消去や、Safari の保存データの整理で消えることがあります。大切な保存品は、ライブラリの「バックアップを書き出す」でJSONに保存してください。
- 姉妹ツール「衣装プロンプト工房」のデータは、この版では取り込めません。

## 動作環境

ES Modules と IndexedDB に対応した、現在のブラウザ。確かめているのは、iPhone の Safari（実機）と Chrome（自動テスト）です。ビルドは不要ですが、ファイルを直接開くのではなく、HTTP サーバー経由で開いてください。

```sh
python3 -m http.server 8000
# → http://localhost:8000/
```

## 開発

```sh
npm test                      # 単体テスト（Node.js のみ）
npm install                   # 初回のみ。開発用の Playwright を入れる
node tests/browser/run.mjs --browser /path/to/chrome --legacy /path/to/outfit-prompt-workshop --shots ./shots
node tools/build-site.mjs --edition staging --out ./staging   # 検証版（別の保存領域・noindex）
```

- ブラウザテストは `/costume-builder/` のサブパスで配信して実行します。`--legacy` を渡すと同じ origin に旧工房を置き、旧工房の保存データが変わらないことを確かめます。
- 作業の再開は [引き継ぎ文書](docs/HANDOFF.md) から。公開の手順は [公開手順](docs/RELEASE.md)、変更の記録は [CHANGELOG](CHANGELOG.md)。
- 設計資料：[データモデルと生成の仕様](docs/DATA_MODEL.md)／[Phase 3 計画](docs/PHASE3_PLAN.md)／[Phase 2 報告](docs/PHASE2_REPORT.md)／[Phase 1 報告](docs/PHASE1_REPORT.md)／[Phase 0 報告](docs/PHASE0_REPORT.md)／[追加語彙一覧](docs/VOCABULARY_ADDITIONS.md)／[参照元資産の棚卸し](docs/SOURCE_INVENTORY.md)

### 語彙の取り込み

姉妹ツール「衣装プロンプト工房」（`nyuriwossan/outfit-prompt-workshop`）の語彙を、固定した版から複製・再構成して使っています。参照元には書き込みません。

```sh
git clone https://github.com/nyuriwossan/outfit-prompt-workshop /tmp/opw
git -C /tmp/opw checkout 068b1892dc209afb300b8a4eddaa62f825f9f2e0
node tools/legacy/import.cjs /tmp/opw        # src/data/legacy/ を生成（固定SHA以外は拒否）
node tools/legacy/inventory.cjs /tmp/opw     # docs/generated/ の実測を更新
node tools/vocab-report.mjs                  # docs/VOCABULARY_ADDITIONS.md を更新
```

## ブランチ

- `main`：公開している版（GitHub Pages で配信）。`develop`：開発ブランチ。検証してから `main` へ反映します。

## 利用条件

- 個人・商用を問わず無料で利用できます。
- 通常の操作で得たプロンプト・文章等の出力物は、自由に編集・加工・公開・配布・再配布・販売・商用利用できます。出力物をもとに制作した作品も公開・販売できます。
- 利用報告・許可申請・クレジット表記は不要です。
- ツールの紹介・公式URLの共有は自由です。
- ツール本体の無断改変・転載・再配布・販売・有料提供、ソースコードの無断転用、内蔵辞書やデータベースの一括抽出・無断転載・転用、内蔵画像・デザイン素材等の無断転用は禁止します。

既存の許諾や第三者の権利・ライセンスについては、それぞれの条件に従ってください。詳細は [LICENSE](./LICENSE) を参照してください。
