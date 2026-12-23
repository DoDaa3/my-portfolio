'use client';

import { useRef } from 'react';
import { useInView } from 'motion/react';

interface Props {
  title: string;
  /** The command that would print this section. It types itself when it scrolls in */
  command: string;
}

/** Section title with the command that "produced" the section under it. */
export default function SectionHeading({ title, command }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });

  return (
    <div ref={ref} className="mb-12 sm:mb-16">
      <h2 className="text-4xl font-semibold tracking-[-0.03em] text-fg sm:text-6xl">{title}</h2>
      <p className={`typed mt-4 flex items-center font-mono text-sm text-muted ${seen ? 'typed-run' : ''}`} style={{ ['--n' as string]: command.length }} aria-hidden>
        <span className="mr-[1ch] text-signal-ink">❯</span>
        <span className="typed-text whitespace-pre">{command}</span>
        <span className="typed-caret ml-1">
          <span className="caret block h-4 w-2 bg-signal" />
        </span>
      </p>
    </div>
  );
}
