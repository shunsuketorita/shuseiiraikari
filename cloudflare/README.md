# Cloudflare版(試験中)

公開先: https://shuseiiraikari.shunsuke5454.workers.dev

本体と映像読み取りを、1つの画面にまとめた版です。GitHub Pages版・Apps Script版はそのまま残っています。

画面は、`build.mjs` が元のファイル(`../index.html`、`../follow-reader.html`、`../apps-script/Code.gs`)から組み立てます。直すのは元のファイルだけです。

- 手元で動かす: このフォルダで `npx wrangler@4.152.0 dev --port 8791`
- 公開する: このフォルダで `npx wrangler@4.152.0 deploy`(初回は先に `npx wrangler@4.152.0 login`)

未対応: スプレッドシートへの直接書き込み(コピーして貼り付けてください)。
