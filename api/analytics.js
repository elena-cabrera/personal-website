/**
 * Visits to every site, for /analytics. Runs on Vercel, where VERCEL_API_TOKEN
 * is set, so the token never reaches the browser.
 */
const API = 'https://api.vercel.com/v1/query/web-analytics/visits';
const TEAM = 'elena-cabreras-projects';
// Vercel project → name on the page. Web Analytics has to be on for each one.
const PROJECTS = {
  'personal-website': 'elenacabrera.xyz',
  guarana: 'guarana',
  semafor: 'semafor',
  'markdown-os': 'markdown-os',
};
const RANGES = [7, 30];
const DAY = 86_400_000;

async function query(path, params) {
  const url = `${API}/${path}?${new URLSearchParams({ slug: TEAM, ...params })}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`${path} ${response.status}: ${await response.text()}`);
  return (await response.json()).data;
}

async function visits(projectId, days) {
  const isoDate = (time) => new Date(time).toISOString().slice(0, 10);
  const today = isoDate(Date.now());
  const first = Date.parse(today) - (days - 1) * DAY;
  // To include today, totals want its date and top lists want the time it is now.
  const range = { projectId, since: isoDate(first), until: today };
  const now = new Date().toISOString();
  const top = async (by) =>
    (await query('aggregate', { ...range, until: now, by, limit: '8' })).map((row) => ({
      label: row[by] ?? '',
      visitors: row.visitors,
    }));

  const [total, daily, pages, referrers, countries] = await Promise.all([
    query('count', range),
    query('aggregate', { ...range, by: 'day', limit: '100' }),
    top('requestPath'),
    top('referrerHostname'),
    top('country'),
  ]);

  // Days without visits may be missing from the answer.
  const byDay = new Map(daily.map((row) => [row.timestamp.slice(0, 10), row.visitors]));
  return {
    visitors: total.visitors,
    pageviews: total.pageviews,
    days: Array.from({ length: days }, (_, i) => {
      const date = isoDate(first + i * DAY);
      return { date, visitors: byDay.get(date) ?? 0 };
    }),
    pages,
    referrers,
    countries,
  };
}

export async function GET(request) {
  const asked = Number(new URL(request.url).searchParams.get('days'));
  const days = RANGES.includes(asked) ? asked : 30;
  const headers = { 'X-Robots-Tag': 'noindex' };
  if (!process.env.VERCEL_API_TOKEN) {
    return Response.json({ error: 'VERCEL_API_TOKEN is not set' }, { status: 503, headers });
  }

  const projects = await Promise.all(
    Object.entries(PROJECTS).map(async ([id, name]) => {
      try {
        return { name, ...(await visits(id, days)) };
      } catch (error) {
        console.error(id, error);
        return { name, failed: true };
      }
    })
  );
  const complete = projects.every((project) => !project.failed);
  headers['Cache-Control'] = complete ? 'public, s-maxage=600' : 'no-store';
  return Response.json({ days, projects }, { headers });
}
