'use client';

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useSpring, type MotionValue } from 'motion/react';
import { ArrowRight, Command, Download, Sparkles } from 'lucide-react';
import MaskedReveal from '@/components/ui/MaskedReveal';
import Magnetic from '@/components/ui/Magnetic';
import { useFinePointer } from '@/hooks/useFinePointer';
import { openChat, openCommandMenu } from '@/lib/events';

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView();

/**
 * Dot grid that lights up around the cursor. A canvas-colored sheet with transparent
 * holes sits over a moving glow, so only the dots near the glow brighten. The glow
 * moves with transforms only, so it stays on the GPU.
 */
function SpotlightGrid({ x, y }: { x: MotionValue<number>; y: MotionValue<number> }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,black_30%,transparent_80%)]"
    >
      {/* Faint base so every dot is slightly visible */}
      <div className="absolute inset-0 bg-gray-950/[0.12] dark:bg-white/[0.12]" />
      <motion.div
        className="absolute left-0 top-0 -ml-[300px] -mt-[300px] h-[600px] w-[600px] rounded-full"
        style={{
          x,
          y,
          background: 'radial-gradient(closest-side, rgba(16,185,129,0.95), rgba(34,211,238,0.45) 55%, transparent)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(circle at center, transparent 1.15px, rgb(var(--canvas)) 1.65px)',
          backgroundSize: '22px 22px',
        }}
      />
      {/* Soft ambient wash behind the content */}
      <div className="absolute left-1/2 top-0 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-primary-500/10 blur-3xl dark:bg-primary-500/[0.07]" />
    </div>
  );
}

function StatusCard() {
  const lines: { key: string; value: ReactNode }[] = [
    { key: 'name', value: <span className="text-amber-600 dark:text-amber-300">&quot;Omar Amine&quot;</span> },
    { key: 'role', value: <span className="text-amber-600 dark:text-amber-300">&quot;Frontend Engineer&quot;</span> },
    {
      key: 'status',
      value: (
        <span className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-300">
          &quot;Open to opportunities&quot;
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-500" />
          </span>
        </span>
      ),
    },
    { key: 'location', value: <span className="text-amber-600 dark:text-amber-300">&quot;Casablanca, MA&quot;</span> },
    { key: 'remote', value: <span className="text-violet-600 dark:text-violet-300">true</span> },
    {
      key: 'stack',
      value: (
        <span className="text-muted">
          [
          {['React', 'Next.js', 'TypeScript'].map((s, i, all) => (
            <span key={s}>
              <span className="text-amber-600 dark:text-amber-300">&quot;{s}&quot;</span>
              {i < all.length - 1 && ', '}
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
        <span className="ml-2 font-mono text-[11px] text-gray-500">~/omar/profile.ts</span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-primary-500/30 bg-primary-500/10 px-2 py-0.5 font-mono text-[10px] text-primary-600 dark:text-primary-300">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
          live
        </span>
      </div>

      {/* Code */}
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[10.5px] leading-6 min-[400px]:text-[11.5px] sm:text-[13px]">
        <code>
          <Line n={1}>
            <span className="text-violet-600 dark:text-violet-300">export const</span> <span className="text-syntax">omar</span>{' '}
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
            <span className="caret ml-0.5 inline-block h-4 w-[7px] translate-y-[3px] bg-primary-500" aria-hidden />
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
    <span className="block whitespace-pre">
      <span className="mr-3 inline-block w-3 select-none text-right text-gray-400 dark:text-gray-600 sm:mr-4 sm:w-4" aria-hidden>
        {n}
      </span>
      {children}
    </span>
  );
}

function Hero() {
  const fine = useFinePointer();
  const sectionRef = useRef<HTMLElement>(null);
  const spring = { stiffness: 120, damping: 24, mass: 0.6 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);

  // Rest the glow behind the status card until the cursor moves
  useEffect(() => {
    const place = () => {
      const el = sectionRef.current;
      if (!el) return;
      const wide = window.innerWidth >= 1024;
      // On phones the glow sits low, behind the status card, so the text stays clean
      x.jump(el.clientWidth * (wide ? 0.72 : 0.75));
      y.jump(el.clientHeight * (wide ? 0.48 : 0.82));
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [x, y]);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      onPointerMove={fine ? onMove : undefined}
      className="relative flex min-h-[100svh] items-center overflow-hidden px-4 pb-16 pt-28 sm:px-6 lg:px-8"
    >
      <SpotlightGrid x={x} y={y} />

      <div className="container-max relative z-10 grid w-full items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div>
          <p className="fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1 font-mono text-[11px] text-muted backdrop-blur" style={{ ['--d' as string]: '0ms' }}>
            <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
            Hello, I&apos;m
          </p>

          <MaskedReveal
            as="h1"
            text="Omar Amine"
            className="text-5xl font-semibold tracking-[-0.04em] text-fg sm:text-7xl lg:text-8xl"
            delay={80}
            stagger={90}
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

          <p className="fade-up mt-8 hidden items-center gap-2 font-mono text-[11px] text-gray-500 sm:flex" style={{ ['--d' as string]: '850ms' }}>
            Press <span className="kbd">⌘</span>
            <span className="kbd">K</span> or <span className="kbd">/</span> to navigate
          </p>
        </div>

        <StatusCard />
      </div>
    </section>
  );
}

export default Hero;
