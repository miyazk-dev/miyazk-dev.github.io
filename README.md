# Miyazk Dev

公開中のアプリを紹介する、日本語の静的ポートフォリオサイト。WeatherFlow Japan の配布サイトとは独立しています。

- `index.html`: アプリ一覧・開発方針・公開サポート窓口
- `releases.html`: アプリ別の公開バージョン・変更履歴
- `style.css`: モバイル対応デザイン
- `app.js`: アプリ一覧のカテゴリ表示。JavaScriptが無効でも全件表示
- 外部フォント、広告、アクセス解析タグなし

## 動作確認

このディレクトリで `python -m http.server 8000` を実行し、ブラウザーで `http://localhost:8000/` を開きます。

## GitHub Pages

WeatherFlow のリポジトリとは別に、`miyazk-dev/miyazk-dev.github.io` のルートへ配置します。Settings → Pages で `main` / `(root)` を公開元にすると、公開先は `https://miyazk-dev.github.io/` です。ファイル内の CSS、JS、アイコンへのパスは相対指定です。
