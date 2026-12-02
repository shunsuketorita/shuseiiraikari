# Cloudflare版(試験中)

公開先: https://shuseiiraikari.shunsuke5454.workers.dev

映像(左)と修正依頼の入力(右)を、共通の見出し・色・文字でまとめた1つのページです。YouTubeのURLを貼って「動画を開く」を押し、確認で「このタブ」を許可すると追従が始まります。開くと最初に、書き込み先シート(ブラウザに残る)、プレイバイプレイ、YouTubeのURL(毎回空)を聞きます。右の欄は、プレーを押すと入力欄がポップアップで開きます。動画と試合のURL欄は、一度入れると閉じます。動画は M で消音、↑↓ で音量、F で全画面。操作の説明文はこの版の画面には出しません。GitHub Pages版・Apps Script版はそのまま残っています。

画面は、`build.mjs` が元のファイル(`../index.html`、`../follow-reader.html`、`../apps-script/Code.gs`)から組み立てます。機能を直すのは元のファイルです。この版だけの見た目と配置は `shell.html`(共通の見出しと左右の欄)、`app-shim.html`(右の欄)、`app-popup.html`(入力欄のポップアップと試合URL欄の折りたたみ)、`reader-embed.html`(左の映像の欄)にあります。元のファイルの置き換え対象の文言が変わると、組み立てがエラーで止まります。

- 手元で動かす: このフォルダで `npx wrangler@4.152.0 dev --port 8791`
- 公開する: このフォルダで `npx wrangler@4.152.0 deploy`(初回は先に `npx wrangler@4.152.0 login`)

スプレッドシートへの書き込み: 「スプレッドシートに書き込む」を押すと、Apps Script版を小さな画面で開き、開いた人のGoogle権限で追記します(`apps-script/bridge.html`)。
