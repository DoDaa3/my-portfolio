'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'motion/react';
import SectionHeading from '@/components/ui/SectionHeading';
import { experiences, profile, type ExperienceItem } from '@/lib/profile';

/** Seven stable characters per entry, the way git names a commit */
const hashOf = (text: string) => {
  let h = 0x811c9dc5;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0').slice(0, 7);
};

// Walk from the oldest job to the newest and note which tools each one added
const seen = new Set<string>();
const added = new Map<string, Set<string>>();
for (const exp of [...experiences].reverse()) {
  added.set(exp.company, new Set(exp.skills.filter((s) => !seen.has(s))));
  exp.skills.forEach((s) => seen.add(s));
}

const school = profile.education[0];
const MAIN = 0;
const FREELANCE = 1;
const laneOf = (exp: ExperienceItem) => (exp.type === 'Freelance' ? FREELANCE : MAIN);

interface Graph {
  height: number;
  /** x of each lane */
  lanes: [number, number];
  /** Center of every node: "next", each job, then school */
  nodes: { x: number; y: number }[];
  path: string;
  intern: string | null;
  internNode: { x: number; y: number } | null;
}

/**
 * Work history as a git graph: full-time jobs are commits on main, freelance work is a
 * branch, and the internship is a branch that got merged. HEAD travels down it on scroll.
 */
function Experience() {
  const reduced = useReducedMotion();
  const listRef = useRef<HTMLOListElement>(null);
  const litRef = useRef<SVGPathElement>(null);
  const headRef = useRef<SVGGElement>(null);
  /** y → distance along the path and x there, so HEAD can follow the curves */
  const tableRef = useRef<{ y: number; len: number; x: number }[]>([]);
  const [graph, setGraph] = useState<Graph | null>(null);
  const [current, setCurrent] = useState(0);

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const wide = list.clientWidth > 640;
    const lanes: [number, number] = wide ? [20, 62] : [9, 29];
    const top = list.getBoundingClientRect().top;
    const nodes = [...list.querySelectorAll<HTMLElement>('[data-node]')].map((el) => {
      const rect = el.getBoundingClientRect();
      return { x: lanes[Number(el.dataset.lane)], y: rect.top - top + rect.height / 2 };
    });

    // HEAD starts at the newest job and walks back to the first commit
    let path = `M${nodes[1].x} ${nodes[1].y}`;
    for (let i = 2; i < nodes.length; i++) {
      const a = nodes[i - 1];
      const b = nodes[i];
      if (a.x === b.x) path += ` L${b.x} ${b.y}`;
      else path += ` L${a.x} ${b.y - 90} C${a.x} ${b.y - 40} ${b.x} ${b.y - 60} ${b.x} ${b.y}`;
    }

    // The internship leaves main and is merged back into the job it turned into
    const at = experiences.findIndex((e) => e.promotedFrom);
    let intern: string | null = null;
    let internNode: Graph['internNode'] = null;
    if (at >= 0 && nodes[at + 2]) {
      const start = nodes[at + 1].y;
      const end = nodes[at + 2].y;
      const [m, f] = lanes;
      intern = `M${m} ${start} C${m} ${start + 50} ${f} ${start + 30} ${f} ${start + 80} L${f} ${end - 90} C${f} ${end - 40} ${m} ${end - 60} ${m} ${end - 14}`;
      internNode = { x: f, y: start + (end - start) * 0.5 };
    }
    setGraph({ height: list.offsetHeight, lanes, nodes, path, intern, internNode });
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (listRef.current) observer.observe(listRef.current);
    return () => observer.disconnect();
  }, [measure]);

  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 55%', 'end 55%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 170, damping: 30, mass: 0.35 });

  const place = useCallback(
    (p: number) => {
      const lit = litRef.current;
      const table = tableRef.current;
      if (!graph || !lit || !table.length) return;
      const y = Math.min(table[table.length - 1].y, Math.max(table[0].y, p * graph.height));
      const i = Math.max(1, table.findIndex((s) => s.y >= y));
      const a = table[i - 1];
      const b = table[i];
      const t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
      const len = a.len + (b.len - a.len) * t;
      lit.style.strokeDashoffset = String(table[table.length - 1].len - len);
      headRef.current?.setAttribute('transform', `translate(${a.x + (b.x - a.x) * t} ${y})`);
      const reachedNode = graph.nodes.slice(1).filter((n) => n.y <= y + 6).length - 1;
      setCurrent(Math.max(0, reachedNode));
    },
    [graph]
  );

  useEffect(() => {
    const lit = litRef.current;
    if (!lit || !graph) return;
    const total = lit.getTotalLength();
    lit.style.strokeDasharray = String(total);
    const steps = 240;
    tableRef.current = Array.from({ length: steps + 1 }, (_, i) => {
      const len = (total * i) / steps;
      const point = lit.getPointAtLength(len);
      return { len, x: point.x, y: point.y };
    });
    place(reduced ? 1 : progress.get());
  }, [graph, place, progress, reduced]);

  useMotionValueEvent(progress, 'change', (p) => {
    if (!reduced) place(p);
  });

  const row = 'relative grid grid-cols-[2.75rem_1fr] sm:grid-cols-[7rem_1fr]';

  return (
    <section id="experience" className="section-padding">
      <div className="container-max">
        <SectionHeading title="Work experience" command="git log --graph --all --author=omar" />

        <ol ref={listRef} className="relative">
          {graph && (
            <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={90} height={graph.height} aria-hidden fill="none">
              {/* main keeps going up to the next job, which hasn't been committed yet */}
              <path
                d={`M${graph.lanes[MAIN]} ${graph.nodes[0].y + 10} V${graph.nodes[experiences.findIndex((e) => laneOf(e) === MAIN) + 1]?.y ?? 0}`}
                stroke="var(--line-strong)"
                strokeWidth={2.5}
                strokeDasharray="2 9"
                strokeLinecap="round"
              />
              {graph.intern && <path d={graph.intern} stroke="var(--line-strong)" strokeWidth={2.5} />}
              <path d={graph.path} stroke="var(--line-strong)" strokeWidth={2.5} />
              <path ref={litRef} d={graph.path} stroke="var(--accent)" strokeWidth={3.5} strokeLinecap="round" />

              {graph.internNode && (
                <circle cx={graph.internNode.x} cy={graph.internNode.y} r={5} fill="rgb(var(--canvas))" stroke="var(--line-strong)" strokeWidth={2.5} />
              )}
              <circle cx={graph.nodes[0].x} cy={graph.nodes[0].y} r={8} fill="rgb(var(--canvas))" stroke="rgb(var(--signal))" strokeWidth={2.5} strokeDasharray="4 4" />
              {graph.nodes.slice(1).map((n, i) => (
                <circle
                  key={i}
                  cx={n.x}
                  cy={n.y}
                  r={7}
                  className="transition-[fill,stroke] duration-300"
                  fill={i <= current ? 'var(--accent)' : 'rgb(var(--canvas))'}
                  stroke={i <= current ? 'var(--accent)' : 'var(--line-strong)'}
                  strokeWidth={2.5}
                />
              ))}
              <g ref={headRef}>
                <circle r={13} fill="rgb(var(--signal) / 0.25)" />
                <circle r={6.5} fill="rgb(var(--signal))" />
              </g>
            </svg>
          )}

          <li className={`${row} pb-16`}>
            <span />
            <div>
              <p data-node data-lane={MAIN} className="font-mono text-sm text-signal-ink">
                (uncommitted) main
              </p>
              <p className="mt-2 max-w-[46ch] text-2xl font-medium leading-snug tracking-tight text-fg sm:text-3xl" style={{ textWrap: 'balance' }}>
                The next full-time commit could be with your team.{' '}
                <a href="#contact" className="text-signal-ink underline decoration-2 underline-offset-[6px] hover:no-underline">
                  Write it with me
                </a>
              </p>
            </div>
          </li>

          {experiences.map((exp, i) => (
            <Commit
              key={exp.company}
              row={row}
              lane={laneOf(exp)}
              active={current === i}
              hash={hashOf(exp.company + exp.period)}
              refs={i === 0 ? `HEAD -> ${exp.type.toLowerCase()}` : exp.promotedFrom ? 'merge: internship' : undefined}
              period={exp.period}
              title={exp.role}
              place={exp.company}
              meta={[exp.type, exp.location].filter(Boolean).join(', ')}
            >
              {exp.promotedFrom && (
                <p className="mt-3 text-fg">
                  Promoted from {exp.promotedFrom.role} ({exp.promotedFrom.period})
                </p>
              )}
              {exp.description && <p className="mt-4 max-w-[68ch] leading-relaxed text-muted">{exp.description}</p>}
              {exp.projects && (
                <div className="mt-5 grid gap-x-10 gap-y-6 md:grid-cols-2">
                  {exp.projects.map((project) => (
                    <div key={project.name}>
                      <h4 className="font-semibold text-fg">{project.name}</h4>
                      <p className="mt-1.5 leading-relaxed text-muted">{project.description}</p>
                    </div>
                  ))}
                </div>
              )}
              <StackDiff skills={exp.skills} fresh={added.get(exp.company)!} />
            </Commit>
          ))}

          <Commit
            row={row}
            lane={MAIN}
            active={current === experiences.length}
            hash={hashOf(school.school)}
            refs="initial commit"
            period={school.years}
            title={school.degree}
            place={school.school}
            meta="Education"
            last
          />
        </ol>
      </div>
    </section>
  );
}

interface CommitProps {
  row: string;
  lane: number;
  active: boolean;
  hash: string;
  refs?: string;
  period: string;
  title: string;
  place: string;
  meta: string;
  last?: boolean;
  children?: ReactNode;
}

function Commit({ row, lane, active, hash, refs, period, title, place, meta, last, children }: CommitProps) {
  return (
    <li className={`${row} ${last ? '' : 'pb-20'}`}>
      <span />
      <div className="min-w-0">
        <p data-node data-lane={lane} className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-sm">
          <span className={`transition-colors duration-300 ${active ? 'text-signal-ink' : 'text-muted'}`}>{hash}</span>
          <span className="text-fg">{period}</span>
          {refs && <span className="hidden text-primary-600 dark:text-primary-300 sm:inline">({refs})</span>}
        </p>
        <h3 className="mt-2 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
          {title} <span className="text-primary-600 dark:text-primary-400">@ {place}</span>
        </h3>
        <p className="mt-1 text-muted">{meta}</p>
        {children}
      </div>
    </li>
  );
}

/** The job's tools as a diff: "+" marks what it added to everything used before */
function StackDiff({ skills, fresh }: { skills: string[]; fresh: Set<string> }) {
  const sorted = [...skills].sort((a, b) => Number(fresh.has(b)) - Number(fresh.has(a)));
  return (
    <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-sm" aria-label="Tools used">
      {sorted.map((skill) =>
        fresh.has(skill) ? (
          <li key={skill} className="text-fg" title="New in my stack with this job">
            <span className="text-signal-ink" aria-hidden>
              +{' '}
            </span>
            {skill}
          </li>
        ) : (
          <li key={skill} className="text-muted" title="Carried over from an earlier job">
            {skill}
          </li>
        )
      )}
    </ul>
  );
}

export default Experience;
