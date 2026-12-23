'use client';

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

/** The feature list as a checklist that runs itself, one line at a time, when it scrolls in */
export default function FeatureRun({ features }: { features: string[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  // Everything is checked in the HTML, so the list is complete without JavaScript
  const [done, setDone] = useState(features.length);

  useEffect(() => {
    const list = listRef.current;
    if (!list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (list.getBoundingClientRect().top < window.innerHeight * 0.8) return;

    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return setDone((n) => (n === features.length ? 0 : n));
        observer.disconnect();
        const step = (n: number) => {
          setDone(n);
          if (n < features.length) timer = window.setTimeout(() => step(n + 1), 210);
        };
        step(0);
      },
      { rootMargin: '0px 0px -30% 0px' }
    );
    observer.observe(list);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [features.length]);

  const finished = done >= features.length;

  return (
    <div>
      <ul ref={listRef} className="grid gap-x-16 md:grid-cols-2">
        {features.map((feature, i) => (
          <li key={feature} className="flex gap-4 border-t border-line py-5 text-lg leading-snug text-fg">
            <span aria-hidden className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center">
              {i < done ? (
                <Check className="h-5 w-5 text-primary-600 dark:text-primary-400" strokeWidth={2.75} />
              ) : (
                <span className={`h-2.5 w-2.5 ${i === done ? 'bg-signal' : 'bg-line-strong'}`} />
              )}
            </span>
            <span className={`transition-opacity duration-300 ${i <= done ? '' : 'opacity-50'}`}>{feature}</span>
          </li>
        ))}
      </ul>
      <p aria-hidden className="mt-6 font-mono text-sm text-muted">
        <span className={finished ? 'text-signal-ink' : ''}>{Math.min(done, features.length)} shipped</span>, {features.length} total
      </p>
    </div>
  );
}
