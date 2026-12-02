// Builds the Cloudflare version from the same sources as GitHub Pages / Apps Script, so there is no third copy to keep in sync:
//   ../index.html          -> public/app.html            (the right column: play list, with the correction form as a pop-up)
//   ../follow-reader.html  -> public/follow-reader.html  (the video and its reading: left column of the page)
//   shell.html             -> public/index.html          (the one page: shared header, the two columns)
//   ../apps-script/Code.gs -> src/parsers.generated.js   (the Yahoo page parsers)
// What differs from the two-window versions (wording, look) is swapped in here. A swap whose target is gone stops the build.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFileSync(here(p), 'utf8');

function swap(text, pattern, replacement, what) {
  const found = typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);
  if (!found) throw new Error('build: could not find ' + what);
  return text.replace(pattern, () => replacement);
}
// only touch files that changed: `wrangler dev` watches src/ and would otherwise rebuild forever
function emit(path, text) {
  try { if (read(path) === text) return; } catch (e) { /* not built yet */ }
  writeFileSync(here(path), text);
}
const reword = (text, pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to, '"' + from + '"'), text);

mkdirSync(here('public'), { recursive: true });

// colours and fonts come from the app, so all three parts of the page look the same
const source = read('../index.html');
const tokensFrom = source.indexOf(':root {');
const tokensTo = source.indexOf('* { box-sizing');
if (tokensFrom < 0 || tokensTo < tokensFrom) throw new Error('build: could not find the colour tokens in index.html');
const tokens = source.slice(tokensFrom, tokensTo) +
  ':root { color-scheme: dark; }\n:root[data-theme="light"] { color-scheme: light; }\n' +
  '@media (prefers-color-scheme: light) { :root:not([data-theme="dark"]) { color-scheme: light; } }\n';
const fonts = source.match(/<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/g);
if (!fonts) throw new Error('build: could not find the font links in index.html');
const themed = (html) => swap(swap(html, '/*TOKENS*/', tokens, 'TOKENS'), '<!--FONTS-->', fonts.join('\n'), 'FONTS');

// ---- the correction form ----
let app = reword(source, [
  ['<div class="foldable collapsed" id="followBody"', '<div class="foldable" id="followBody"'],
  ['映像のピリオド・時計・スコアを別ウィンドウで読み取り、その結果に合わせてこの一覧が自動で動きます。映像は外に送信されません。',
    '左の映像のピリオド・時計・スコアに合わせて、この一覧が自動で動きます。映像は外に送信されません。'],
  ['<li>(Apps Script版のみ)「試合を読み込む」', '<li>「試合を読み込む」'],
  ['クォーターを開いて該当プレーを押すだけで自動入力できます。', 'クォーターを開いて該当プレーを押すと、自動入力された入力欄がポップアップで開きます(×、外側のクリック、Escで閉じます)。試合を読み込まずに作るときは「手入力で修正を作る」を押してください。'],
  ['<li>「チーム名・背番号」に、', '<li>開いたときの画面で、書き込み先のスプレッドシート(次回も残ります)、プレイバイプレイ、YouTubeのURLを入れて「始める」を押します。後から入れ直すときは右上の「リンクを入力」です。</li>\n        <li>「チーム名・背番号」に、'],
  ['と選手の背番号を登録します(最初に一度だけ)。', 'と選手の背番号を登録します(チーム名と背番号は試合を読み込むと入ります。この版では開くたびに空になります)。'],
  [/<li>\(Apps Script版のみ・試験機能\)[^\n]*<\/li>/.exec(source)?.[0] ?? '(follow usage line)',
    '<li>左の欄にYouTubeのURLを貼って「動画を開く」を押し、確認で「このタブ」を許可すると、映像のピリオド・時計・スコアに合わせてプレー一覧が自動で追従します。ページを開き直したときは「追従を開始」を押してください。</li>'],
  ['(Apps Script版のみ)「スプレッドシートに書き込む」を押すと、貼り付け操作なしで', '「スプレッドシートに書き込む」を押すと、小さな画面が一瞬開き、貼り付け操作なしで'],
  ['読み取りウィンドウと接続しました。映像のピリオド・時計・スコアを囲んでください。', '左の欄でYouTubeの動画を開くと、一覧が映像に追従します。'],
  ['読み取りウィンドウで映像の共有がまだ始まっていません(「このタブの動画部分を読み取り対象にする」を押してください)', '追従はまだ始まっていません(左の欄で動画を開き、「追従を開始」を押してください)'],
  ['読み取りウィンドウを開きました。そこでYouTubeを埋め込み、囲む範囲を指定してください。', '左の欄でYouTubeの動画を開くと、一覧が映像に追従します。']
]);
app = swap(app, /var FOLLOW_READER_URL = '[^']*';/, "var FOLLOW_READER_URL = location.origin + '/follow-reader.html';", 'FOLLOW_READER_URL');
// last in <head>, so its rules win over the app's own
app = swap(app, '</head>', read('app-shim.html') + read('app-popup.html') + '</head>', '</head> in index.html');
emit('public/app.html', app);

// ---- the video column ----
let reader = reword(read('../follow-reader.html'), [
  ["var rememberedUrl = lsGet(URL_KEY, '');", "var rememberedUrl = ''; // this version starts blank every visit"],
  ['画面共有を停止しました', '追従を停止しました'],
  ['埋め込みました。再生できない場合は、動画の持ち主が埋め込みを許可していません。', '動画を開きました。追従していないときは「追従を開始」を押し、確認で「このタブ」を許可してください。(再生できない場合は、動画の持ち主が埋め込みを許可していません)'],
  ['ウィンドウを大きくするか、ページの一番上に戻してください。', 'ブラウザの画面を大きくするか、映像の欄を一番上に戻してください。'],
  ['動画が埋め込まれていません。読み取りウィンドウで動画を埋め込んでください。', '動画が開かれていません。左の欄でYouTubeの動画を開いてください。'],
  ['映像の読み取りが始まっていません。先に「このタブの動画部分を読み取り対象にする」を押してください。', '追従が始まっていません。先に左の欄の「追従を開始」を押してください。']
]);
// last in <head>, so these rules win over the reader's own
reader = swap(reader, '</head>', themed(read('reader-embed.html')) + '</head>', '</head> in follow-reader.html');
emit('public/follow-reader.html', reader);

emit('public/index.html', themed(read('shell.html')));

const gs = read('../apps-script/Code.gs');
const from = gs.indexOf('function decodeHtmlEntities_');
const to = gs.indexOf('function resolveDivisionAndFetchText_');
if (from < 0 || to < from) throw new Error('build: could not find the parsers in Code.gs');
emit('src/parsers.generated.js',
  '// generated by build.mjs from apps-script/Code.gs — do not edit\n' + gs.slice(from, to) +
  'export { parseGameWidgetHtml_, parseGameTeamNames_, parseGameDate_, widgetUrl_, BLEAGUE_DIVISIONS_ };\n');

console.log('built public/ and src/parsers.generated.js');
