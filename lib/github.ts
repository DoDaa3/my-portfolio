import 'server-only';
import { profile } from './profile';

export interface ContributionDay {
  /** YYYY-MM-DD */
  date: string;
  count: number;
}

const DAYS = 60;
/** Below this the chart says nothing useful, so it isn't shown */
const MIN_ACTIVE_DAYS = 15;

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/**
 * The last 60 days of the public contribution calendar on GitHub, oldest first.
 * It reads the same HTML the profile page loads, which needs no token. Returns null
 * if GitHub doesn't answer, changes its markup, or there is too little to show.
 */
export async function getRecentContributions(): Promise<ContributionDay[] | null> {
  try {
    const user = new URL(profile.links.github).pathname.slice(1);
    const res = await fetch(`https://github.com/users/${user}/contributions`, {
      next: { revalidate: 6 * 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const html = await res.text();

    // "12 contributions on November 3rd." is linked to its day through the cell's id
    const counts = new Map<string, number>();
    for (const [, tag, text] of html.matchAll(/(<tool-tip[^>]*>)([^<]*)/g)) {
      const cell = attribute(tag, 'for');
      if (cell) counts.set(cell, parseInt(text.replace(/,/g, ''), 10) || 0);
    }
    const days: ContributionDay[] = [];
    for (const [tag] of html.matchAll(/<td[^>]*data-date="[^>]*>/g)) {
      const date = attribute(tag, 'data-date');
      const id = attribute(tag, 'id');
      if (date && id && counts.has(id)) days.push({ date, count: counts.get(id)! });
    }

    const recent = days.sort((a, b) => a.date.localeCompare(b.date)).slice(-DAYS);
    const active = recent.filter((day) => day.count > 0).length;
    return recent.length === DAYS && active >= MIN_ACTIVE_DAYS ? recent : null;
  } catch {
    return null;
  }
}
