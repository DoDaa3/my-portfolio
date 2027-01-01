'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import SectionHeading from '@/components/ui/SectionHeading';
import { projectAnchor, skillModules, THIS_SITE } from '@/lib/skillUsage';
import { wideTreemap, type Box } from '@/lib/treemap';

const GAP = 4;
const LABEL = 26;
const MIN_FONT = 10;
/** How much wider than tall tiles may get. The layout keeps the first shape where every name fits */
const SHAPES = [1, 1.3, 1.6, 2, 2.5];

// Every category is a different depth of blue
const TONES: Record<string, string> = {
  Frontend: 'bg-primary-600 text-white',
  Backend: 'bg-primary-900 text-primary-100',
  Design: 'bg-primary-200 text-midnight',
  'Tools & DevOps': 'bg-[#3a5bb5] text-white',
  'Game development': 'bg-primary-400 text-midnight',
};

const categories = [...new Set(skillModules.map((m) => m.category))];
// Where a long name may break when its tile is narrow (soft hyphens, invisible otherwise)
const breakable = (name: string) =>
  name
    .replace('Accessibility', 'Accessi\u00ADbility')
    .replace('payments', 'pay\u00ADments')
    .replace('Recharts', 'Re\u00ADcharts')
    .replace('Workers', 'Work\u00ADers')
    .replace('WebSockets', 'Web\u00ADSockets')
    .replace('Objective', 'Objec\u00ADtive');
// Rarely used tools still need a readable tile
const weight = (uses: number) => uses + 0.9;

const longest = (parts: string[]) => Math.max(...parts.map((part) => part.length));
/** Letters in the longest word of a name, and in its longest piece once words are split too */
const longestWord = new Map(skillModules.map((m) => [m.name, longest(m.name.split(/[\s/]+/))]));
const longestPiece = new Map(
  skillModules.map((m) => [m.name, longest(breakable(m.name).replace(/\u00AD/g, '- ').replace(/-(?=\w)/g, '- ').split(/[\s/]+/))])
);

interface Layout {
  tiles: Map<string, Box>;
  labels: Map<string, Box>;
}

/** On phones the categories go under each other, so every tile stays wide enough for its name */
function stack(sizes: number[], w: number, h: number): Box[] {
  const total = sizes.reduce((sum, v) => sum + v, 0);
  const room = h - sizes.length * LABEL;
  let y = 0;
  return sizes.map((size) => {
    const box = { x: 0, y, w, h: LABEL + (room * size) / total };
    y += box.h;
    return box;
  });
}

function layoutFor(alive: Set<string>, w: number, h: number): Layout {
  const groups = categories
    .map((name) => ({ name, modules: skillModules.filter((m) => m.category === name && alive.has(m.name)) }))
    .filter((g) => g.modules.length)
    .map((g) => ({ ...g, weights: g.modules.map((m) => weight(m.usedIn.length)) }));
  const sizes = groups.map((g) => g.weights.reduce((sum, v) => sum + v, 0));
  const phone = w < 560;
  const padding = phone ? 12 : 20;
  /** 1 when a name would be cut off, a little when it only fits with a split word */
  const flaw = (name: string, box: Box) => {
    const room = (box.w - GAP - padding) / (MIN_FONT * 0.6);
    const lines = name.length > room ? 2 : 1;
    if (room < longestPiece.get(name)! || box.h - GAP - padding < lines * MIN_FONT * 1.1) return 1;
    return room < longestWord.get(name)! ? 0.01 : 0;
  };

  const build = (outer: Box[]) => {
    const layout: Layout = { tiles: new Map(), labels: new Map() };
    let flaws = 0;
    groups.forEach((group, g) => {
      const box = outer[g];
      layout.labels.set(group.name, box);
      if (box.w - GAP < group.name.length * 7.3) flaws++;
      const room = { x: box.x, y: box.y + LABEL, w: box.w, h: Math.max(0, box.h - LABEL) };
      const best = fewestFlaws(SHAPES, (k) => {
        const inner = wideTreemap(group.weights, room, k);
        return { value: inner, flaws: group.modules.reduce((sum, m, i) => sum + flaw(m.name, inner[i]), 0) };
      });
      flaws += best.flaws;
      group.modules.forEach((m, i) => layout.tiles.set(m.name, best.value[i]));
    });
    return { value: layout, flaws };
  };

  if (phone) return build(stack(sizes, w, h)).value;
  return fewestFlaws(SHAPES, (k) => build(wideTreemap(sizes, { x: 0, y: 0, w, h }, k))).value;
}

/** Tries each shape and keeps the one where the names fit best. The first one wins a tie */
function fewestFlaws<T>(shapes: number[], attempt: (k: number) => { value: T; flaws: number }) {
  let best = attempt(shapes[0]);
  for (const k of shapes.slice(1)) {
    if (!best.flaws) break;
    const next = attempt(k);
    if (next.flaws < best.flaws) best = next;
  }
  return best;
}

const everything = new Set(skillModules.map((m) => m.name));
const usedBy = (project: string | null) => (project ? new Set(skillModules.filter((m) => m.usedIn.includes(project)).map((m) => m.name)) : everything);

/**
 * My skills as a bundle report. A tile's area is how many projects use that skill, and
 * picking a project tree-shakes the bundle: whatever it doesn't use falls out and the
 * rest grows to fill the space.
 */
function Skills({ projectTitles }: { projectTitles: string[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [project, setProject] = useState<string | null>(null);
  /** The set the layout is built from. It lags behind `project` while tiles fall */
  const [alive, setAlive] = useState(everything);
  const [falling, setFalling] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const timer = useRef(0);
  /** Where each tile was last placed, so a fallen tile drops from its own spot */
  const last = useRef(new Map<string, Box>());

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setSize({ w: box.clientWidth, h: box.clientHeight }));
    observer.observe(box);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer.current);
    };
  }, []);

  const layout = useMemo(() => {
    const next = layoutFor(alive, size.w, size.h);
    next.tiles.forEach((box, name) => last.current.set(name, box));
    return next;
  }, [alive, size]);

  const wanted = usedBy(project);

  const shake = (title: string | null) => {
    if (title === project) return;
    window.clearTimeout(timer.current);
    setProject(title);
    setFocus(null);
    const next = usedBy(title);
    const drops = [...alive].some((name) => !next.has(name));
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!drops || calm) {
      setFalling(false);
      setAlive(next);
      return;
    }
    setFalling(true);
    timer.current = window.setTimeout(() => {
      setAlive(next);
      setFalling(false);
    }, 620);
  };

  const focused = skillModules.find((m) => m.name === focus);
  const options = [null, ...projectTitles, THIS_SITE];

  return (
    <section id="skills" className="section-padding">
      <div className="container-max">
        <SectionHeading title="My skills" command={project ? `npx tree-shake omar --keep "${project}"` : 'npx bundle-report omar'} />

        <div role="group" aria-label="Show only the skills one project uses" className="mb-5 flex flex-wrap items-center gap-x-1 gap-y-2">
          <span className="mr-2 text-muted">Tree-shake to</span>
          {options.map((title) => (
            <button
              key={title ?? 'all'}
              type="button"
              aria-pressed={project === title}
              onClick={() => shake(title)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                project === title ? 'bg-signal text-midnight' : 'text-fg hover:bg-surface-2'
              }`}
            >
              {title ?? 'everything'}
            </button>
          ))}
        </div>

        <div ref={boxRef} onPointerLeave={() => setFocus(null)} className={`relative h-[1200px] overflow-hidden sm:h-[700px] lg:h-[620px] ${falling ? 'tree-shaking' : ''}`}>
          {categories.map((name) => {
            const box = layout.labels.get(name);
            return (
              <p
                key={name}
                className="absolute left-0 top-0 truncate font-mono text-xs leading-[26px] text-muted transition-[transform,opacity] duration-500"
                style={{ transform: `translate(${box?.x ?? 0}px, ${box?.y ?? 0}px)`, width: box ? box.w - GAP : 0, opacity: box ? 1 : 0 }}
              >
                {name}
              </p>
            );
          })}
          {skillModules.map((m, i) => {
            const box = layout.tiles.get(m.name) ?? last.current.get(m.name) ?? { x: 0, y: 0, w: 0, h: 0 };
            const gone = !wanted.has(m.name);
            const w = Math.max(0, box.w - GAP);
            const h = Math.max(0, box.h - GAP);
            const fits = (w - 22) / (longestWord.get(m.name)! * 0.62);
            const font = Math.max(MIN_FONT, Math.min(34, Math.sqrt(w * h) / 6.2, fits));
            const spin = ((i * 37) % 50) - 25;
            return (
              <button
                key={m.name}
                type="button"
                tabIndex={gone ? -1 : 0}
                aria-hidden={gone}
                aria-label={`${m.name}, used in ${m.usedIn.length} ${m.usedIn.length === 1 ? 'project' : 'projects'}: ${m.usedIn.join(', ')}`}
                onPointerEnter={() => !gone && setFocus(m.name)}
                onFocus={() => setFocus(m.name)}
                onClick={() => setFocus(m.name)}
                className={`absolute left-0 top-0 flex flex-col justify-between overflow-hidden rounded-[5px] p-1.5 text-left font-semibold leading-[1.05] tracking-tight sm:p-2.5 ${
                  focus === m.name ? 'z-10 !bg-signal !text-midnight' : TONES[m.category]
                } ${gone ? 'pointer-events-none' : ''}`}
                style={{
                  width: w,
                  height: h,
                  transform: gone
                    ? `translate(${box.x + spin}px, ${size.h + 80}px) rotate(${spin}deg)`
                    : `translate(${box.x}px, ${box.y}px)`,
                  opacity: size.w ? 1 : 0,
                  transition: gone
                    ? `transform 460ms cubic-bezier(0.55, 0, 0.9, 0.45) ${120 + ((i * 53) % 90)}ms`
                    : 'transform 620ms cubic-bezier(0.2, 0.9, 0.2, 1), width 620ms cubic-bezier(0.2, 0.9, 0.2, 1), height 620ms cubic-bezier(0.2, 0.9, 0.2, 1), background-color 160ms, color 160ms',
                }}
              >
                <span style={{ fontSize: font }}>{fits < MIN_FONT ? breakable(m.name) : m.name}</span>
                {h > 74 && w > 60 && <span className="font-mono text-xs font-normal opacity-80">×{m.usedIn.length}</span>}
              </button>
            );
          })}
        </div>

        {/* Readout. Fixed height so the page doesn't jump while pointing around */}
        <p className="mt-4 min-h-[3.5rem] text-muted sm:min-h-[1.75rem]" aria-live="polite">
          {focused ? (
            <>
              <span className="font-semibold text-fg">{focused.name}</span> is used in{' '}
              {focused.usedIn.map((title, i) => (
                <span key={title}>
                  {i > 0 && ', '}
                  {title === THIS_SITE ? (
                    title.toLowerCase()
                  ) : (
                    <a href={`#${projectAnchor(title)}`} className="text-primary-600 underline-offset-4 hover:underline dark:text-primary-300">
                      {title}
                    </a>
                  )}
                </span>
              ))}
            </>
          ) : project ? (
            <>
              <span className="font-semibold text-fg">{project === THIS_SITE ? 'This site' : project}</span> uses {wanted.size} of my {everything.size} skills. The other{' '}
              {everything.size - wanted.size} were shaken off.
            </>
          ) : (
            'The bigger the tile, the more of my projects use it. Pick one to see where, or choose a project to shake off the rest.'
          )}
        </p>
      </div>
    </section>
  );
}

export default Skills;
