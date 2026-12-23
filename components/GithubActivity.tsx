'use client';

import { useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { profile } from '@/lib/profile';
import type { ContributionDay } from '@/lib/github';

/** From a quiet day to a very busy one: darker in the light theme, brighter in the dark one */
const LEVELS = [
  { from: 0, fill: 'border border-line bg-surface' },
  { from: 1, fill: 'bg-primary-200 dark:bg-primary-900' },
  { from: 5, fill: 'bg-primary-400 dark:bg-primary-700' },
  { from: 10, fill: 'bg-primary-600 dark:bg-primary-500' },
  { from: 20, fill: 'bg-primary-900 dark:bg-primary-200' },
];
const fillOf = (count: number) => LEVELS.findLast((level) => count >= level.from)!.fill;

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const format = (date: string, options: Intl.DateTimeFormatOptions) => at(date).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });

/** The last weeks on GitHub as the calendar people know from there: one square per day, one column per week */
export default function GithubActivity({ days }: { days: ContributionDay[] }) {
  const calendarRef = useRef<HTMLDivElement>(null);
  const seen = useInView(calendarRef, { once: true, amount: 0.3 });
  const [pointed, setPointed] = useState<number | null>(null);

  const total = days.reduce((sum, day) => sum + day.count, 0);
  const active = days.filter((day) => day.count > 0).length;
  const max = Math.max(...days.map((day) => day.count));
  const busiest = days.findIndex((day) => day.count === max);
  const shown = days[pointed ?? busiest];

  // Weeks start on Sunday, like on GitHub
  const offset = at(days[0].date).getUTCDay();
  const weeks = Math.ceil((offset + days.length) / 7);
  const months = Array.from({ length: weeks }, (_, week) => format(days[Math.max(0, week * 7 - offset)].date, { month: 'short' }));

  return (
    <section aria-labelledby="github-activity" className="section-padding !pt-0">
      <div className="container-max grid items-center gap-x-16 gap-y-10 md:grid-cols-[1fr_auto]">
        <div>
          <h3 id="github-activity" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl" style={{ textWrap: 'balance' }}>
            {total} GitHub contributions in the last {days.length} days
          </h3>
          <p className="mt-4 max-w-[46ch] text-muted">
            Each square is one day. The stronger the blue, the more I did that day: commits, pull requests and reviews. I was active on {active} of the {days.length} days.
          </p>
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-6">
            See my GitHub
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>

        <div className="w-full md:w-auto">
          <div
            ref={calendarRef}
            aria-hidden
            onPointerLeave={() => setPointed(null)}
            className="grid select-none gap-1.5 text-xs text-muted"
            style={{ gridTemplateColumns: `2rem repeat(${weeks}, minmax(0, 2.5rem))` }}
          >
            {months.map((month, week) =>
              month !== months[week - 1] ? (
                <span key={month} style={{ gridRow: 1, gridColumn: week + 2 }}>
                  {month}
                </span>
              ) : null,
            )}
            {['Mon', 'Wed', 'Fri'].map((name, i) => (
              <span key={name} className="self-center" style={{ gridRow: i * 2 + 3, gridColumn: 1 }}>
                {name}
              </span>
            ))}
            {days.map((day, i) => {
              const week = Math.floor((i + offset) / 7);
              return (
                <span
                  key={day.date}
                  data-day={day.date}
                  onPointerEnter={() => setPointed(i)}
                  onPointerDown={() => setPointed(i)}
                  className={`aspect-square rounded-md outline-offset-2 transition-[opacity,transform] duration-300 ${i === busiest ? 'bg-signal' : fillOf(day.count)} ${
                    i === pointed ? 'outline outline-2 outline-signal' : ''
                  } ${seen ? '' : 'scale-50 opacity-0'}`}
                  style={{ gridRow: ((i + offset) % 7) + 2, gridColumn: week + 2, transitionDelay: `${week * 45 + ((i + offset) % 7) * 20}ms` }}
                />
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pl-[2.375rem] text-sm">
            <p className="text-fg" data-readout>
              {shown === days[busiest] ? 'Busiest day: ' : ''}
              {format(shown.date, { month: 'short', day: 'numeric' })}, <span className="font-medium text-signal-ink">{shown.count || 'no'} contribution{shown.count === 1 ? '' : 's'}</span>
            </p>
            <p aria-hidden className="flex items-center gap-1 text-xs text-muted">
              <span className="mr-1">Less</span>
              {LEVELS.map((level) => (
                <span key={level.from} className={`h-3 w-3 rounded-sm ${level.fill}`} />
              ))}
              <span className="ml-1">More</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
