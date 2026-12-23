/**
 * The last year of GitHub contributions, ready to draw. The build puts a first
 * version in the page and the browser asks again, so it never looks out of date.
 * The API keeps each answer for an hour: github.com/grubersjoe/github-contributions-api
 */
const API = 'https://github-contributions-api.jogruber.de/v4/elena-cabrera?y=last';
const CELL = 7;
const STEP = 9;

interface Answer {
  total: { lastYear: number };
  contributions: { date: string; level: number }[];
}

export interface Graph {
  caption: string;
  width: number;
  height: number;
  /** One path per level, 0 to 4, instead of 365 squares. */
  levels: string[];
}

/** Returns null if the API can't be read. */
export async function loadGraph(): Promise<Graph | null> {
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`The API answered ${response.status}`);
    const { total, contributions }: Answer = await response.json();

    // Columns are weeks, starting on Sunday.
    const offset = new Date(contributions[0].date).getUTCDay();
    const levels = ['', '', '', '', ''];
    contributions.forEach(({ level }, i) => {
      const x = Math.floor((i + offset) / 7) * STEP + 1;
      const y = ((i + offset) % 7) * STEP + 1;
      levels[level] += `M${x} ${y}h5v5h-5z`;
    });

    return {
      caption: `${total.lastYear.toLocaleString('en-US')} contributions in the last year`,
      width: Math.ceil((contributions.length + offset) / 7) * STEP - (STEP - CELL),
      height: 7 * STEP - (STEP - CELL),
      levels,
    };
  } catch (error) {
    console.warn('No contribution graph:', error);
    return null;
  }
}
