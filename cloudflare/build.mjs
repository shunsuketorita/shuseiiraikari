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
// (the how-to texts are hidden by app-shim.html; here only states and field hints are shortened)
let app = reword(source, [
  ['<div class="foldable collapsed" id="followBody"', '<div class="foldable" id="followBody"'],
  ['読み取りウィンドウと接続しました。映像のピリオド・時計・スコアを囲んでください。', ''],
  ['読み取りウィンドウで映像の共有がまだ始まっていません(「このタブの動画部分を読み取り対象にする」を押してください)', '追従はまだ始まっていません'],
  ['読み取りウィンドウを開きました。そこでYouTubeを埋め込み、囲む範囲を指定してください。', ''],
  ['フォームを入力して「スプレッドシート用に生成してコピー」を押してください。', 'まだ生成していません'],
  // the one-line follow status and the narrow column: short words
  ["followSetStatus('読み取り: ' + reading + ' → ' + p.time.replace('残り', '') + ' ' + p.team + ' ' + p.desc + note);", 'followSetStatus(reading + note);'],
  ["followSetStatus('読み取り: ' + reading + '(位置を特定できませんでした)');", "followSetStatus(reading + ' 位置不明');"],
  ["note = '(大きく離れた読み取りです' + (chk && chk.contradicts ? '。映像の流れと合わないため慎重に' : (strong || supported ? '' : '。得点が合わないため慎重に')) + '。確認中 ' + g.have + '/' + g.need + ')';", "note = ' 確認中 ' + g.have + '/' + g.need;"],
  ["'映像が一時停止中のため、読み取りを止めています'", "'一時停止中'"],
  ["'映像にスコアボードが映っていません(リプレイ・CMなど)。映ったら追従を続けます'", "'スコアボードなし'"],
  ["'休憩中(ハーフタイムなど)のため、一覧は動かしません'", "'休憩中'"],
  ["[followHeld ? '追従を一時停止中(プレーを選んだため)' : '', followSeekMsg, followStateMsg].filter(Boolean).join(' / ')", "followSeekMsg || (followHeld ? '追従を止めています' : followStateMsg)"],
  ['先に上の「読み込む」で試合を読み込んでください。', '試合を読み込んでください'],
  ['> プレーをクリックで映像を移動(試験)</label>', '> クリックで映像移動</label>'],
  ['>選んだプレーの修正へ進む</button>', '>修正へ進む</button>'],
  ["toggle.textContent = q.name + '(' + q.plays.length + '件)';", "toggle.textContent = q.name.replace(/第(\\d+)クォーター/, '$1Q');"],
  ['<p class="section-sub" style="margin:0;">このプレーを消す指摘を「', '<p class="section-sub" style="display:none">このプレーを消す指摘を「'],
  ['<p class="section-sub" style="margin:0;">上のピリオド・クロックの交代をまとめて削除します。', '<p class="section-sub" style="display:none">上のピリオド・クロックの交代をまとめて削除します。']
]);
for (const [from, to] of [
  ['背番号をまとめて貼り付け(スプレッドシートの列やカンマ区切りなどそのままでOK)', '背番号をまとめて貼り付け'],
  ['FLSのACTION LOGなどからコピーした、対象プレーを含む部分をそのまま貼り付け', 'コピーしたプレーを貼り付け']
]) {
  if (!app.includes(from)) throw new Error('build: could not find "' + from + '"');
  app = app.split(from).join(to); // each appears in two places
}
app = swap(app, /var FOLLOW_READER_URL = '[^']*';/, "var FOLLOW_READER_URL = location.origin + '/follow-reader.html';", 'FOLLOW_READER_URL');
// last in <head>, so its rules win over the app's own
app = swap(app, '</head>', read('app-shim.html') + read('app-popup.html') + '</head>', '</head> in index.html');
emit('public/app.html', app);

// ---- the video column ----
let reader = reword(read('../follow-reader.html'), [
  ["var rememberedUrl = lsGet(URL_KEY, '');", "var rememberedUrl = ''; // this version starts blank every visit"],
  ['画面共有を停止しました', '追従を停止しました'],
  ['埋め込みました。再生できない場合は、動画の持ち主が埋め込みを許可していません。', ''],
  // the follow state is told once, in the line above the play list
  ['一時停止中は読み取りを止めています(再生・コマ送り・移動で再開します)', ''],
  ['function seekSay(text, done) { setStatus(text);', "function seekSay(text, done) { setStatus('');"],
  ["setStatus(label + ': ' + video.videoWidth + '×' + video.videoHeight);", "setStatus(cropTab ? '' : label);"],
  ['読み取りの詳細・範囲の調整(通常は不要)', '読み取りの詳細'],
  [' ※音は切ってあります(「音」ボタンで戻せます)', '(消音中)'],
  ['ウィンドウを大きくするか、ページの一番上に戻してください。', 'ブラウザの画面を大きくするか、映像の欄を一番上に戻してください。'],
  ['動画が埋め込まれていません。読み取りウィンドウで動画を埋め込んでください。', '動画が開かれていません。左の欄でYouTubeの動画を開いてください。'],
  ['映像の読み取りが始まっていません。先に「このタブの動画部分を読み取り対象にする」を押してください。', '追従が始まっていません。']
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
