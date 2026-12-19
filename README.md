# Miyazk Dev

公開中のアプリを紹介する、日本語の静的ポートフォリオサイト。WeatherFlow Japan の配布サイトとは独立しています。

- `index.html`: アプリ案内のトップ・公開サポート窓口
- `apps.html`: 対応端末、起動リンク、用途別の絞り込み
- `releases.html`: アプリ別の公開バージョン・変更履歴
- `style.css`: モバイル対応デザイン
- `opening.js`: ページの準備段階に合わせて表示する短いオープニング。縮小モーションでは非表示
- `app.js`: アプリ一覧のカテゴリ表示。JavaScriptが無効でも全件表示
- 外部フォント、広告、アクセス解析タグなし

## 動作確認

このディレクトリで `python -m http.server 8000` を実行し、ブラウザーで `http://localhost:8000/` を開きます。

## GitHub Pages

WeatherFlow のリポジトリとは別に、`miyazk-dev/miyazk-dev.github.io` のルートへ配置します。Settings → Pages で `main` / `(root)` を公開元にすると、公開先は `https://miyazk-dev.github.io/` です。ファイル内の CSS、JS、アイコンへのパスは相対指定です。

## キャッシュ更新

見た目や操作コードの更新時は、3ページの該当CSS・JS（`opening.js`含む）・アイコンのURLに付けた版番号を更新します。他のアプリの端末内保存・共有キャッシュ・サービスワーカーには触れません。
