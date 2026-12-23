'use client';

import Image from 'next/image';
import { useRef, useState, type ReactNode } from 'react';
import { CornerDownRight } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import GlyphImage, { type GlyphImageHandle } from '@/components/ui/GlyphImage';
import { shotPosition } from '@/components/ProjectStage';
import CountUp from '@/components/ui/CountUp';
import Reveal from '@/components/ui/Reveal';
import { profile } from '@/lib/profile';
import { projectAnchor } from '@/lib/skillUsage';
import type { Project } from '@/lib/projects';

const stats = [
  { value: 3, suffix: '+', label: 'years of experience' },
  { value: 10, suffix: '+', label: 'projects completed' },
  { value: 5, suffix: '+', label: 'happy clients' },
  { value: 2, suffix: '+', label: 'open source' },
];

// The wall behind the portrait is typed out of this, on repeat
const WALL = `const omar={role:"${profile.title}",city:"${profile.location}",speaks:${JSON.stringify(profile.languages)}};export default omar;`.replace(/\s/g, '');
// The portrait has no frame: its edges dissolve into the page
const FADE = 'linear-gradient(to bottom, transparent, black 8%, black 84%, transparent), linear-gradient(to right, transparent, black 14%, black 86%, transparent)';
const PORTRAIT_CELL = { w: 4, h: 7, font: 7.5 };

function About({ projects }: { projects: Project[] }) {
  const portrait = useRef<GlyphImageHandle>(null);
  const [photo, setPhoto] = useState(false);

  const toggle = (at?: { x: number; y: number }) => {
    portrait.current?.show(!photo, at);
    setPhoto(!photo);
  };

  const define = (title: string, children: ReactNode) => (
    <Definition project={projects.find((p) => p.title === title)}>{children}</Definition>
  );

  return (
    <section id="about" className="section-padding">
      <div className="container-max grid items-start gap-12 lg:grid-cols-[27rem_1fr] lg:gap-20">
        <Reveal className="mx-auto w-full max-w-[27rem]">
          {/* Clicking the portrait is a mouse shortcut for the button below it */}
          <div onClick={(e) => toggle({ x: e.clientX, y: e.clientY })} className="cursor-pointer" style={{ maskImage: FADE, maskComposite: 'intersect' }}>
            <GlyphImage
              ref={portrait}
              src="/images/profile.png"
              alt="Portrait of Omar Amine"
              sizes="(min-width: 1024px) 432px, 100vw"
              look="portrait"
              position="50% 11.5%"
              zoom={1.26}
              cell={PORTRAIT_CELL}
              start="code"
              filler={WALL}
              eager
              className="aspect-[3/4] w-full"
            />
          </div>
          <button
            type="button"
            onClick={() => toggle()}
            className="mt-2 inline-flex items-center gap-2 font-mono text-sm text-muted transition-colors hover:text-fg"
          >
            <span className="text-signal-ink">{photo ? '</>' : '▶'}</span>
            {photo ? 'Back to source' : 'Compile me into a photo'}
          </button>
        </Reveal>

        <div>
          <SectionHeading title="About me" command="whoami --verbose" />
          <Reveal className="-mt-4 max-w-[62ch] space-y-5 text-lg leading-relaxed text-muted">
            <p className="text-2xl font-medium leading-snug tracking-tight text-fg" style={{ textWrap: 'balance' }}>
              A frontend engineer based in Casablanca, Morocco
            </p>
            <p>
              I&apos;m a frontend engineer with 3+ years of experience building modern web applications. I specialize in React.js,
              Next.js, and Tailwind CSS, turning Figma designs into responsive, accessible, and performant interfaces.
            </p>
            <p>
              I&apos;ve worked on diverse projects, from {define('BimoHealth', 'healthcare platforms')} and{' '}
              {define('AI Content Studio', 'content creation tools')} to {define('Ummaty', 'nonprofit websites')} and{' '}
              {define('Hey Tajine', 'Slack bot dashboards')}. Whether full-time or freelance, I focus on writing clean code and
              delivering great user experiences.
            </p>
          </Reveal>

          <Reveal className="mt-10">
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:max-w-xl">
              {stats.map((s) => (
                <div key={s.label} className="flex items-baseline gap-3">
                  <dd className="order-1 w-[3.2ch] font-mono text-3xl font-medium tracking-tight text-primary-600 dark:text-primary-300">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </dd>
                  <dt className="order-2 text-muted">{s.label}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-10 max-w-[62ch] text-fg">
              <span className="mr-3 inline-block h-2.5 w-2.5 bg-signal" aria-hidden />
              Right now: Frontend Engineer at {define('Ummaty', 'UMMATY')}, founder of {define('Liftlisted', 'Liftlisted')}, and open to
              new opportunities.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** "Go to definition" for a claim: hovering peeks at the project behind it, clicking jumps there */
function Definition({ project, children }: { project?: Project; children: ReactNode }) {
  if (!project) return <>{children}</>;
  return (
    <span className="group/def relative inline-block">
      <a
        href={`#${projectAnchor(project.title)}`}
        className="font-medium text-fg underline decoration-primary-500 decoration-2 underline-offset-4 transition-colors hover:text-signal-ink hover:decoration-signal"
      >
        {children}
      </a>
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-3 hidden w-72 -translate-x-1/2 translate-y-1 overflow-hidden rounded-lg border border-line-strong bg-surface text-left opacity-0 shadow-2xl shadow-midnight/40 transition duration-200 group-hover/def:translate-y-0 group-hover/def:opacity-100 group-has-[:focus-visible]/def:translate-y-0 group-has-[:focus-visible]/def:opacity-100 md:block"
      >
        {project.image && (
          <span className="relative block aspect-[48/25] w-full">
            <Image src={project.image} alt="" fill sizes="288px" className="object-cover" style={{ objectPosition: shotPosition(project) }} />
          </span>
        )}
        <span className="flex items-center gap-2 px-3 py-2.5 font-mono text-xs text-muted">
          <CornerDownRight className="h-3.5 w-3.5 text-signal-ink" />
          Go to definition: <span className="text-fg">{project.title}</span>
        </span>
      </span>
    </span>
  );
}

export default About;
