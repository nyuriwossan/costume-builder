# 公開手順（v1.0.0）

本番公開は、友里の最終承認の後にだけ行う。承認の前に、この文書の 1・2 を済ませておく。

## 1. 公開前の確認

1. 自動テストがすべて通る。
   - `npm test`
   - `node tests/browser/run.mjs --browser <chrome> --legacy <outfit-prompt-workshop>`
2. 本番と同じ条件で、iPhone の Safari から確認する（§2）。とくに、JSON の書き出し（ファイル・コピー）と読み込み（ファイル・貼り付け）、バックアップの日時の記録。
3. `src/core/version.js` の `APP_VERSION` と `CHANGELOG.md` の版が一致している。
4. 公開前に決めること：ライセンス、公開する名前と説明文、公開の日。

## 2. 本番と同等の環境での確認（検証版）

claude.ai のプレビュー（アーティファクト）は、ダウンロードを許可しない埋め込み表示なので、「ファイルとして保存」は働かない（「コピー」「内容を表示」は使える）。本番と同じ条件（HTTPS・最上位の画面・GitHub Pages）で確かめるには、次のどれかを使う。

| 方法 | 本番との近さ | 必要なこと | 注意 |
|---|---|---|---|
| A. 検証用リポジトリの GitHub Pages | 同じ origin・HTTPS・最上位の画面（ほぼ同じ） | 友里が `nyuriwossan/costume-builder-staging` などを作り、Pages を有効にする。中身は `node tools/build-site.mjs --edition staging --out <dir>` で作って push する | URL を知っている人は開ける（検索には載せない：noindex）。保存領域は `costumeBuilderStaging.` で、本番と重ならない |
| B. 本番リポジトリの main を先に公開 | 本番そのもの | 公開の承認 | 確認前に公開することになる |
| C. 同じ Wi-Fi の PC で配信して iPhone から開く | HTTP（HTTPS ではない）・別の origin | PC で `python3 -m http.server` | クリップボードの API が使えず、コピーは予備の方法になる。本番との差が大きい |

推奨は A。検証版は画面上部に「検証版です」と出し、本番とは別の保存領域を使うので、確認で作ったデータが本番に混ざらない。

## 3. 公開の手順（承認の後）

1. `develop` の最新のコミットで、すべてのテストが通っていることを確かめる。
2. `main` を `develop` から作って push する（以前、この環境からの main への push は権限の判定で拒否されたので、友里が行うか、権限を確かめてから行う）。
   ```sh
   git switch -c main develop
   git push -u origin main
   ```
3. GitHub のリポジトリの Settings → Pages で、Source を「Deploy from a branch」、Branch を `main` の `/ (root)` にする。
4. 数分後に `https://nyuriwossan.github.io/costume-builder/` を開き、§4 を確かめる。
5. ポータル（Tools & Projects）への掲載は別のリポジトリなので、友里の指示を待つ。

## 4. 公開直後の確認

- はじめの画面に版（v1.0.0）が出る。「ゼロから衣装を設計」→ 部位を付ける → プロンプトをコピーできる。
- ライブラリに保存し、再読み込みしても残る。バックアップを書き出し、読み込める。
- 同じ origin の姉妹ツール（衣装プロンプト工房など）の保存データが変わっていない。
- 画面上部に「検証版」や「一時保存」の表示が出ていない（通常の Safari・Chrome で）。

## 5. 戻し方

- 公開を止める：Settings → Pages で配信を止める（保存データは利用者の端末に残る）。
- 直前の版に戻す：`main` で問題のコミットを `git revert` して push する。保存データの形（`costume-builder.outfit` v1・`costume-builder.library-entry` v1）は変えていないので、版を戻しても保存品は読める。

## 6. 次の版を出すとき

1. `src/core/version.js` と `CHANGELOG.md` を更新する。
2. 保存データの形を変えるときは、`schemaVersion` を上げ、版ごとの移行関数（`src/library/entry.js` の `MIGRATIONS`）を足す。古い版のデータを読めなくしない。語彙の ID は名前を変えず、廃止するときは印を付ける。
3. 検証版で確かめてから、`develop` → `main` へ反映する。
