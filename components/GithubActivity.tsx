'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { useInView } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { CHARSET } from '@/lib/glyphs';
import { profile } from '@/lib/profile';
import type { ContributionDay } from '@/lib/github';

const ROWS = 10;

const nameOf = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const plural = (n: number) => `${n} contribution${n === 1 ? '' : 's'}`;

/** The same day always gets the same characters, on the server and in the browser */
function column(day: ContributionDay, index: number, perChar: number) {
  if (!day.count) return '·';
  return Array.from({ length: Math.ceil(day.count / perChar) }, (_, row) => {
    const mix = Math.imul(index * 31 + row * 7 + day.count, 2654435761) >>> 9;
    return CHARSET[mix % CHARSET.length];
  }).join('\n');
}

/** The last weeks on GitHub as a skyline of code: one column per day, taller on busier days */
export default function GithubActivity({ days }: { days: ContributionDay[] }) {
  const chartRef = useRef<HTMLDivElement>(null);
  const seen = useInView(chartRef, { once: true, amount: 0.4 });
  const [pointed, setPointed] = useState<number | null>(null);

  const total = days.reduce((sum, day) => sum + day.count, 0);
  const active = days.filter((day) => day.count > 0).length;
  const max = Math.max(...days.map((day) => day.count));
  const busiest = days.findIndex((day) => day.count === max);
  const perChar = Math.max(1, Math.ceil(max / ROWS));
  const selected = pointed ?? busiest;

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientX - box.left) / box.width) * days.length);
    setPointed(Math.min(days.length - 1, Math.max(0, i)));
  };

  return (
    <section aria-labelledby="github-activity" className="section-padding !pt-0">
      <div className="container-max">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <h3 id="github-activity" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl" style={{ textWrap: 'balance' }}>
              {total} contributions in the last {days.length} days
            </h3>
            <p className="mt-2 text-muted">Active on {active} of them. Counted from my public GitHub profile.</p>
          </div>
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            See my GitHub
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>

        <div aria-hidden className="mt-10" style={{ containerType: 'inline-size' }}>
          <div
            ref={chartRef}
            onPointerMove={point}
            onPointerDown={point}
            onPointerLeave={() => setPointed(null)}
            className="grid cursor-crosshair touch-pan-y select-none items-end border-b border-line-strong pb-1 font-mono font-medium"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, fontSize: '2.6cqw', lineHeight: 1, minHeight: `${ROWS}em` }}
          >
            {days.map((day, i) => (
              <span
                key={day.date}
                className={`flex h-full items-end justify-center whitespace-pre text-center ${
                  i === selected ? 'bg-signal/10 text-signal-ink' : day.count ? 'text-primary-600 dark:text-primary-400' : 'text-muted/60'
                }`}
              >
                <span
                  className="block"
                  style={{
                    clipPath: seen ? 'inset(0)' : 'inset(100% 0 0 0)',
                    transition: `clip-path 420ms steps(${Math.max(1, Math.ceil(day.count / perChar))}) ${i * 14}ms`,
                  }}
                >
                  {column(day, i, perChar)}
                </span>
              </span>
            ))}
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-3 whitespace-nowrap font-mono text-xs text-muted sm:text-sm">
            <span>{nameOf(days[0].date)}</span>
            <span className="text-center text-fg">
              {pointed === null && <span className="hidden sm:inline">Busiest: </span>}
              {nameOf(days[selected].date)}, <span className="text-signal-ink">{plural(days[selected].count)}</span>
            </span>
            <span>{nameOf(days[days.length - 1].date)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
