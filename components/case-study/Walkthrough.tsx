'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import Code from '@/components/ui/Code';
import type { CaseStudy } from '@/lib/caseStudies';

type Props = Pick<CaseStudy, 'decisions' | 'program'>;

/**
 * The technical decisions as a debugging session: the project's code stays on screen,
 * and reading a decision moves execution to the lines it is about.
 */
export default function Walkthrough({ decisions, program }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const lines = program.code.split('\n');
  const [from, to] = decisions[active].lines;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { rootMargin: '-45% 0px -55% 0px' }
    );
    listRef.current?.querySelectorAll('[data-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [decisions]);

  const jump = (i: number) => listRef.current?.querySelector(`[data-index="${i}"]`)?.scrollIntoView({ block: 'center' });
  const step = 'grid h-9 w-9 place-items-center rounded-md text-fg transition-colors hover:bg-surface-2 disabled:opacity-35 disabled:hover:bg-transparent';

  return (
    <div className="lg:grid lg:grid-cols-[5fr_6fr] lg:gap-16">
      <ol ref={listRef} className="space-y-16 lg:space-y-0">
        {decisions.map((decision, i) => (
          <li
            key={decision.title}
            data-index={i}
            className={`transition-opacity duration-500 lg:flex lg:min-h-[52vh] lg:flex-col lg:justify-center ${active === i ? '' : 'lg:opacity-45'}`}
          >
            <h3 className="text-2xl font-semibold leading-tight tracking-tight text-fg sm:text-3xl" style={{ textWrap: 'balance' }}>
              {decision.title}
            </h3>
            <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-muted">{decision.body}</p>
            {/* No room for a side panel on small screens: show the lines right under the text */}
            <pre aria-hidden className="mt-6 overflow-x-auto rounded-lg bg-surface px-4 py-4 font-mono text-xs leading-6 ring-1 ring-line sm:text-sm lg:hidden">
              {lines.slice(decision.lines[0] - 1, decision.lines[1]).map((line, l) => (
                <span key={l} className="block whitespace-pre">
                  <Code line={line} />
                </span>
              ))}
            </pre>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-muted lg:hidden">Code simplified to fit the page, not the production code.</p>

      <div className="hidden lg:block">
        <div className="sticky top-[14vh] flex min-h-[72vh] flex-col justify-center">
          <div className="overflow-hidden rounded-xl bg-surface shadow-2xl shadow-midnight/20 ring-1 ring-line-strong">
            <div className="flex items-center justify-between border-b border-line py-1.5 pl-5 pr-2">
              <p className="font-mono text-sm text-fg">{program.file}</p>
              <div className="flex items-center gap-1">
                <p className="mr-2 font-mono text-xs text-muted">
                  paused at {active + 1} of {decisions.length}
                </p>
                <button type="button" className={step} onClick={() => jump(active - 1)} disabled={active === 0} aria-label="Previous decision">
                  <ArrowUp className="h-4 w-4" aria-hidden />
                </button>
                <button type="button" className={step} onClick={() => jump(active + 1)} disabled={active === decisions.length - 1} aria-label="Next decision">
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
            <pre aria-hidden className="py-4 font-mono text-[13px] leading-[1.65rem] xl:text-[15px]">
              {lines.map((line, l) => {
                const n = l + 1;
                const on = n >= from && n <= to;
                const stop = decisions.findIndex((d) => d.lines[0] === n);
                return (
                  <span key={l} className={`flex whitespace-pre pr-5 transition-colors duration-300 ${on ? 'bg-primary-500/20' : ''}`}>
                    <span className="grid w-9 shrink-0 place-items-center">
                      {stop >= 0 && (
                        <span className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${stop === active ? 'bg-signal' : 'bg-line-strong'}`} />
                      )}
                    </span>
                    <span className={`mr-5 w-5 shrink-0 text-right ${on ? 'text-fg' : 'text-muted/70'}`}>{n}</span>
                    <span className={`transition-opacity duration-300 ${on ? '' : 'opacity-45'}`}>{line ? <Code line={line} /> : ' '}</span>
                  </span>
                );
              })}
            </pre>
          </div>
          <p className="mt-4 text-sm text-muted">Simplified to fit one screen, not the production code.</p>
        </div>
      </div>
    </div>
  );
}
