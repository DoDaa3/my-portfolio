'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Command, Download, Pause, Play, Sparkles } from 'lucide-react';
import MaskedReveal from '@/components/ui/MaskedReveal';
import Magnetic from '@/components/ui/Magnetic';
import CodeField from '@/components/ui/CodeField';
import CodeSculpture, { type SculptureHandle } from '@/components/ui/CodeSculpture';
import { openChat, openCommandMenu, startWave } from '@/lib/events';
import { rippleElements } from '@/lib/ripple';
import { SHAPES, type ShapeId } from '@/lib/sculpture/shapes';

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView();

/** Code-character backdrop with soft edges and a blue wash behind the content */
function Backdrop({ onWave }: { onWave: (x: number, y: number) => void }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_90%_80%_at_50%_45%,black_35%,transparent_85%)]">
        <CodeField onWave={onWave} />
      </div>
      <div className="absolute left-1/2 top-0 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-primary-500/15 blur-3xl" />
    </div>
  );
}

const STACK: { label: string; shape: ShapeId }[] = [
  { label: 'React', shape: 'react' },
  { label: 'Next.js', shape: 'next' },
  { label: 'TypeScript', shape: 'typescript' },
];

interface StatusCardProps {
  /** The skill the 3D object shows right now */
  shape: ShapeId;
  onPick: (shape: ShapeId) => void;
  playing: boolean;
  onTogglePlaying: () => void;
}

function StatusCard({ shape, onPick, playing, onTogglePlaying }: StatusCardProps) {
  const lines: { key: string; value: ReactNode }[] = [
    {
      key: 'status',
      value: (
        <span className="inline-flex items-center gap-2 text-signal-ink">
          &quot;Open to opportunities&quot;
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-signal opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-signal" />
          </span>
        </span>
      ),
    },
    { key: 'location', value: <span className="text-signal-ink">&quot;Casablanca, MA&quot;</span> },
    { key: 'remote', value: <span className="text-primary-600 dark:text-primary-400">true</span> },
    {
      key: 'stack',
      value: (
        <span className="text-muted">
          [
          {STACK.map((s, i) => (
            <span key={s.label}>
              <button
                type="button"
                onClick={() => onPick(s.shape)}
                aria-label={`Show ${s.label} in 3D`}
                aria-pressed={shape === s.shape}
                className={`rounded px-0.5 leading-[22px] underline decoration-dotted underline-offset-4 transition-colors duration-300 ${
                  shape === s.shape ? 'bg-signal text-midnight decoration-transparent' : 'text-signal-ink decoration-signal-ink/50 hover:bg-signal/20'
                }`}
              >
                &quot;{s.label}&quot;
              </button>
              {i < STACK.length - 1 && ', '}
            </span>
          ))}
          ]
        </span>
      ),
    },
  ];

  return (
    <div className="fade-up glass relative overflow-hidden rounded-2xl shadow-2xl shadow-black/10 dark:shadow-black/50" style={{ ['--d' as string]: '450ms' }}>
      {/* Title bar */}
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
        <span className="ml-2 font-mono text-[11px] text-muted">~/omar/profile.ts</span>
        <button
          type="button"
          onClick={onTogglePlaying}
          aria-label={playing ? 'Pause the 3D animation' : 'Play the 3D animation'}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-primary-500/30 bg-primary-500/10 px-2.5 py-1 font-mono text-[10px] text-primary-600 transition-colors hover:bg-primary-500/20 motion-reduce:hidden dark:text-primary-300"
        >
          {playing ? <Pause className="h-2.5 w-2.5 fill-current" aria-hidden /> : <Play className="h-2.5 w-2.5 fill-current" aria-hidden />}
          {playing ? 'live' : 'paused'}
        </button>
      </div>

      {/* Code */}
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[10.5px] leading-6 min-[400px]:text-[11.5px] sm:text-[13px]">
        <code>
          <Line n={1}>
            <span className="text-primary-600 dark:text-primary-400">export const</span> <span className="text-fg">omar</span>{' '}
            <span className="text-muted">=</span> <span className="text-muted">{'{'}</span>
          </Line>
          {lines.map((l, i) => (
            <Line key={l.key} n={i + 2}>
              {'  '}
              <span className="text-fg">{l.key}</span>
              <span className="text-muted">: </span>
              {l.value}
              <span className="text-muted">,</span>
            </Line>
          ))}
          <Line n={lines.length + 2}>
            <span className="text-muted">{'}'}</span>
            <span className="text-muted">;</span>
            <span className="caret ml-0.5 inline-block h-4 w-[7px] translate-y-[3px] bg-signal" aria-hidden data-wave-origin />
          </Line>
        </code>
      </pre>

      {/* Command bar */}
      <div className="grid grid-cols-2 border-t border-line font-mono text-[11px]">
        <button
          type="button"
          onClick={openCommandMenu}
          className="flex items-center gap-2 px-4 py-3 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <Command className="h-3.5 w-3.5" aria-hidden />
          Command menu
          <span className="ml-auto hidden items-center gap-1 sm:flex">
            <span className="kbd">⌘</span>
            <span className="kbd">K</span>
          </span>
        </button>
        <button
          type="button"
          onClick={openChat}
          className="flex items-center gap-2 border-l border-line px-4 py-3 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary-500" aria-hidden />
          Ask my AI
          <ArrowRight className="ml-auto h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

function Line({ n, children }: { n: number; children: ReactNode }) {
  return (
    <span className="block whitespace-pre" data-ripple>
      <span className="mr-3 inline-block w-3 select-none text-right text-gray-400 dark:text-gray-600 sm:mr-4 sm:w-4" aria-hidden>
        {n}
      </span>
      {children}
    </span>
  );
}

function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const sculptureRef = useRef<SculptureHandle>(null);
  const [shape, setShape] = useState<ShapeId>('code');
  const [playing, setPlaying] = useState(true);

  const ripple = useCallback((x: number, y: number) => {
    rippleElements(sectionRef.current, x, y);
    sculptureRef.current?.wave(x, y);
  }, []);
  const nextShape = useCallback(() => setShape((s) => SHAPES[(SHAPES.indexOf(s) + 1) % SHAPES.length]), []);

  // One wave from the caret after the intro, so visitors discover the background reacts
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const caret = sectionRef.current?.querySelector('[data-wave-origin]')?.getBoundingClientRect();
      if (caret && window.scrollY < 80) startWave(caret.left, caret.top);
    }, 1900);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative flex min-h-[100svh] items-center overflow-hidden px-4 pb-16 pt-28 sm:px-6 lg:px-8"
    >
      <Backdrop onWave={ripple} />

      <div className="container-max relative z-10 grid w-full items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div>
          <p className="fade-up mb-5 text-lg text-muted" style={{ ['--d' as string]: '0ms' }}>
            Hello, I&apos;m
          </p>

          <MaskedReveal
            as="h1"
            text="Omar Amine"
            className="text-5xl font-semibold tracking-[-0.04em] text-fg sm:text-7xl lg:text-8xl"
            delay={80}
            stagger={90}
            ripple
          />

          <MaskedReveal
            as="p"
            text="Frontend Engineer building fast, accessible web apps"
            className="mt-5 max-w-xl text-xl font-medium tracking-tight text-fg/90 sm:text-2xl"
            delay={260}
            stagger={35}
          />

          <p
            className="fade-up mt-6 max-w-xl leading-relaxed text-muted"
            style={{ ['--d' as string]: '600ms', textWrap: 'pretty' }}
          >
            3+ years shipping React and Next.js products, from healthcare platforms and AI tools to nonprofit websites. I turn
            Figma designs into polished, performant interfaces.
          </p>

          <div className="fade-up mt-9 flex flex-wrap items-center gap-3" style={{ ['--d' as string]: '720ms' }}>
            <Magnetic>
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo('projects');
                }}
                className="btn-primary group"
              >
                View My Work
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
              </a>
            </Magnetic>
            <Magnetic>
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo('contact');
                }}
                className="btn-ghost"
              >
                Contact Me
              </a>
            </Magnetic>
            <Magnetic>
              <a href="/Omar-Amine-CV.pdf" download="Omar-Amine-CV.pdf" className="btn-ghost group">
                Download CV
                <Download className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
              </a>
            </Magnetic>
          </div>

          <p className="fade-up mt-8 hidden items-center gap-2 font-mono text-xs text-muted sm:flex" style={{ ['--d' as string]: '850ms' }}>
            Drag the 3D shape, click to make waves, or press <span className="kbd">⌘</span>
            <span className="kbd">K</span>
          </p>
        </div>

        <div className="min-w-0">
          <CodeSculpture ref={sculptureRef} shape={shape} playing={playing} onNext={nextShape} className="h-[290px] sm:h-[360px] lg:h-[clamp(250px,calc(100svh-30rem),460px)]" />
          <div className="relative mt-2">
            <StatusCard shape={shape} onPick={setShape} playing={playing} onTogglePlaying={() => setPlaying((p) => !p)} />
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
