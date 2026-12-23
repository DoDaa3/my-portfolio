'use client';

import Link from 'next/link';
import { useCallback, useRef, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import CodeField from '@/components/ui/CodeField';
import MaskedReveal from '@/components/ui/MaskedReveal';
import { GithubIcon } from '@/components/ui/BrandIcons';
import { rippleElements } from '@/lib/ripple';
import type { CaseStudy } from '@/lib/caseStudies';

type Props = Pick<CaseStudy, 'slug' | 'title' | 'tagline' | 'meta' | 'stack' | 'liveUrl' | 'githubUrl'>;

/** Project title on the same character field as the home page, next to the project's package.json */
export default function CaseHero({ slug, title, tagline, meta, stack, liveUrl, githubUrl }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const ripple = useCallback((x: number, y: number) => rippleElements(sectionRef.current, x, y), []);

  return (
    <section ref={sectionRef} className="relative overflow-hidden px-4 pb-16 pt-32 sm:px-6 sm:pb-20 sm:pt-40 lg:px-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
        <CodeField onWave={ripple} />
      </div>

      <div className="container-max relative grid items-start gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div>
          <Link href="/#projects" className="fade-up group inline-flex items-center gap-2 text-muted transition-colors hover:text-fg">
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
            All projects
          </Link>
          <MaskedReveal
            as="h1"
            text={title}
            className="mt-6 block text-5xl font-semibold leading-[1.02] tracking-[-0.04em] text-fg sm:text-7xl xl:text-8xl"
            delay={60}
            stagger={80}
            ripple
          />
          <p className="fade-up mt-6 max-w-[34ch] text-xl font-medium leading-snug tracking-tight text-fg/90 sm:text-2xl" style={{ ['--d' as string]: '220ms', textWrap: 'pretty' }}>
            {tagline}
          </p>
          {(liveUrl || githubUrl) && (
            <div className="fade-up mt-9 flex flex-wrap gap-3" style={{ ['--d' as string]: '320ms' }}>
              {liveUrl && (
                <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  Live demo
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </a>
              )}
              {githubUrl && (
                <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost bg-canvas/60">
                  <GithubIcon />
                  Source on GitHub
                </a>
              )}
            </div>
          )}
        </div>

        <div className="fade-up overflow-hidden rounded-xl bg-surface/90 shadow-2xl shadow-midnight/20 ring-1 ring-line-strong" style={{ ['--d' as string]: '380ms' }}>
          <p className="border-b border-line px-5 py-3 font-mono text-xs text-muted">{slug}/package.json</p>
          <div className="p-5 font-mono text-[13px] leading-7 sm:text-sm sm:leading-7">
            <Mark>{'{'}</Mark>
            <dl className="pl-[2ch]">
              <Entry name="role">{meta.role}</Entry>
              <Entry name="timeline">{meta.timeline}</Entry>
              <Entry name="type">{meta.type}</Entry>
              {meta.team && <Entry name="team">{meta.team}</Entry>}
              <div data-ripple>
                <dt className="inline text-fg">
                  <Mark>&quot;</Mark>stack<Mark>&quot;: [</Mark>
                </dt>
                <dd className="pl-[2ch]">
                  <ul className="flex flex-wrap gap-x-[1ch]">
                    {stack.map((tech, i) => (
                      <li key={tech} className="text-signal-ink">
                        <Quoted>{tech}</Quoted>
                        {i < stack.length - 1 && <Mark>,</Mark>}
                      </li>
                    ))}
                  </ul>
                </dd>
                <Mark>]</Mark>
              </div>
            </dl>
            <Mark>{'}'}</Mark>
          </div>
        </div>
      </div>
    </section>
  );
}

const Mark = ({ children }: { children: ReactNode }) => (
  <span aria-hidden className="text-muted">
    {children}
  </span>
);

const Quoted = ({ children }: { children: ReactNode }) => (
  <>
    <span aria-hidden>&quot;</span>
    {children}
    <span aria-hidden>&quot;</span>
  </>
);

function Entry({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div data-ripple className="pl-[2ch] -indent-[2ch]">
      <dt className="inline text-fg">
        <Mark>&quot;</Mark>
        {name}
        <Mark>&quot;: </Mark>
      </dt>
      <dd className="inline text-signal-ink">
        <Quoted>{children}</Quoted>
        <Mark>,</Mark>
      </dd>
    </div>
  );
}
