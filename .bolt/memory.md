# Project memory

## Product intent & audience

- 連絡用掲示板（チャット風UI）。小規模グループ向けのシンプルな情報共有が主目的と推察。
- 技術スタックは意図的に最小構成：React・ビルドツール・Node.js を使わず `index.html` / `style.css` / `script.js` の3ファイルのみ。

## Brand personality & voice

- シンプル・親しみやすいチャット風トーン。装飾より可読性を優先する方針と推察。

## Visual design & UX direction

- チャット形式の吹き出しでメッセージを表示。
- 入力欄はニックネーム（送信者名）と本文のみのシンプル構成。
- 自分の投稿は色を変えて即時表示（オプティミスティック反映）。
- スマホ対応のレスポンシブデザイン。
- URL未設定時は画面上に「設定してください」案内を表示するフォールバックUI。

## Decisions, constraints & rationale

- 書き込み: Googleフォームの formResponse URL へ POST。`script.js` 冒頭に `FORM_RESPONSE_URL` / `ENTRY_NAME` / `ENTRY_MESSAGE` を設定箇所として明示的なコメント付きで集約。
- 読み込み: ウェブ公開した Google スプレッドシートの CSV URL を `SHEET_CSV_URL` として fetch（gviz/tq JSON も選択肢だったが CSV を採用）。
- スプレッドシートの想定構造: 1行目に見出し（ニックネーム/メッセージ/タイムスタンプ）、2行目以降にデータ。
- 古いスターターファイル（main.js、counter.js、javascript.svg）は削除済み。
- ポーリング等は未実装。メッセージ一覧はページ読み込み時に取得。

## Open questions & assumptions

- タイムスタンプ列の表示・整形が必要かどうか未確認。
- 投稿後の自動再取得（ポーリング）が要望される可能性あり。
- XSS 対策（本文のエスケープ）や表示件数上限の扱いは未確認。
- Googleフォームの CORS 制約（no-cors POST になる点）をユーザーが認識しているか未確認。