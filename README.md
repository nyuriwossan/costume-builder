# 衣装設計工房 — Costume Builder

AI画像生成向けの衣装プロンプトを、ベース衣装にパーツを一つずつ取り付けて設計する静的Webツール（開発中）。

姉妹ツール「衣装プロンプト工房」（`nyuriwossan/outfit-prompt-workshop`）の語彙資産を複製・再構成して使いますが、アプリ・保存領域・公開先は完全に独立しています。参照元には一切書き込みません。

## 現在の状態

Phase 0（既存資産の調査と設計）のみ完了。アプリ本体は未実装です。

- [Phase 0 報告](docs/PHASE0_REPORT.md)
- [参照元資産の棚卸し](docs/SOURCE_INVENTORY.md)
- [実測結果（自動生成）](docs/generated/legacy-inventory.md)
- [設計台の見た目の提案（静的モックアップ）](docs/mockup/index.html)

## 参照元の再計測

```sh
git clone https://github.com/nyuriwossan/outfit-prompt-workshop /tmp/opw
git -C /tmp/opw checkout 068b1892dc209afb300b8a4eddaa62f825f9f2e0
node tools/legacy/inventory.cjs /tmp/opw
```

## ブランチ

- `develop`：開発ブランチ。
- `main`：まだ作成していません。公開とmainへの反映はユーザーの承認後に行います。
