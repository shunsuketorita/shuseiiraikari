// Serves /api/game (the part that needs a server: Yahoo does not allow the browser to read its pages). Everything else is static.
import { parseGameWidgetHtml_, parseGameTeamNames_, parseGameDate_, widgetUrl_, BLEAGUE_DIVISIONS_ } from './parsers.generated.js';

const DIVISION_LABELS = { premier: 'B.PREMIER', one: 'B.ONE', next: 'B.NEXT' };

class UserError extends Error {}

async function fetchGameText(input) {
  const m = /(\d{5,7})/.exec(input);
  if (!m) throw new UserError('試合IDが見つかりませんでした。試合ページのURL、または試合IDを入力してください。');
  const gameId = m[1];
  const divM = /\/bleague\/(premier|one|next)\//.exec(input);
  let division = null, textRes = null, lastCode = null;
  for (const d of divM ? [divM[1]] : BLEAGUE_DIVISIONS_) {
    const res = await fetch(widgetUrl_(d, gameId, 'text_live'));
    if (res.status === 200) { division = d; textRes = res; break; }
    lastCode = res.status;
  }
  if (!textRes) throw new UserError('読み込みに失敗しました(HTTP ' + lastCode + ')。試合IDを確認してください。');
  const quarters = parseGameWidgetHtml_(await textRes.text());
  if (!quarters.length) throw new UserError('プレーが見つかりませんでした。試合開始前か、ページの形式が変わった可能性があります。');

  let teams = null, gameDate = null;
  try {
    const sb = await fetch(widgetUrl_(division, gameId, 'scoreboard'));
    if (sb.status === 200) {
      const html = await sb.text();
      teams = parseGameTeamNames_(html);
      gameDate = parseGameDate_(html);
    }
  } catch (e) { teams = null; gameDate = null; }

  const nums = { home: new Set(), away: new Set() };
  if (teams) {
    for (const q of quarters) {
      for (const p of q.plays) {
        const pm = /^#(\d+)\s/.exec(p.desc);
        if (!pm) continue;
        if (p.team === teams.home) nums.home.add(pm[1]);
        else if (p.team === teams.away) nums.away.add(pm[1]);
      }
    }
  }
  const sorted = (set) => [...set].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  return { quarters, teams, gameDate, division: DIVISION_LABELS[division] || division, homeRoster: sorted(nums.home), awayRoster: sorted(nums.away) };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/game') return env.ASSETS.fetch(request);
    // keeps other websites from using this through their visitors' browsers (someone with the URL can still call it directly)
    const site = request.headers.get('Sec-Fetch-Site');
    if (request.method !== 'GET' || (site && site !== 'same-origin')) return Response.json({ error: 'forbidden' }, { status: 403 });
    try {
      return Response.json(await fetchGameText(url.searchParams.get('input') || ''));
    } catch (e) {
      const known = e instanceof UserError;
      if (!known) console.error(e);
      return Response.json({ error: known ? e.message : '試合データの取得に失敗しました。' }, { status: known ? 400 : 502 });
    }
  }
};
