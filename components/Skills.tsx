'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Code2, Palette, Server, Wrench } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import SpotlightCard from '@/components/ui/SpotlightCard';
import Reveal from '@/components/ui/Reveal';
import { skillCategories } from '@/lib/profile';

const ICONS: Record<string, typeof Code2> = {
  Frontend: Code2,
  Backend: Server,
  Design: Palette,
  'Tools & DevOps': Wrench,
};

function Skills() {
  // The category in focus: from hovering a cluster or a tab, or pinned by clicking a tab
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const active = hovered ?? pinned;

  return (
    <section id="skills" className="section-padding">
      <div className="container-max">
        <SectionHeading
          index="03"
          label="skills"
          title={
            <>
              My <span className="text-muted">Skills</span>
            </>
          }
        />

        {/* Filter tabs */}
        <Reveal className="mb-6">
          <div role="group" aria-label="Highlight a skill category" className="flex flex-wrap gap-2 font-mono text-xs">
            {[null, ...skillCategories.map((c) => c.title)].map((title) => {
              const selected = pinned === title;
              return (
                <button
                  key={title ?? 'all'}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPinned(title)}
                  onPointerEnter={() => title && setHovered(title)}
                  onPointerLeave={() => setHovered(null)}
                  className={`relative rounded-lg border px-3 py-1.5 transition-colors ${
                    selected ? 'border-transparent text-canvas' : 'border-line text-muted hover:text-fg'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="skills-tab"
                      className="absolute inset-0 rounded-lg bg-fg"
                      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="relative">{title ?? 'All'}</span>
                </button>
              );
            })}
          </div>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2">
          {skillCategories.map((category, ci) => {
            const Icon = ICONS[category.title] ?? Code2;
            const dimmed = active !== null && active !== category.title;
            return (
              <Reveal key={category.title} delay={ci * 0.05}>
                <div
                  onPointerEnter={() => setHovered(category.title)}
                  onPointerLeave={() => setHovered(null)}
                  className={`h-full transition-opacity duration-300 ${dimmed ? 'opacity-40' : 'opacity-100'}`}
                >
                  <SpotlightCard className="h-full" innerClassName="p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <span
                        className={`grid h-9 w-9 place-items-center rounded-lg border transition-colors duration-300 ${
                          active === category.title
                            ? 'border-primary-500/40 bg-primary-500/10 text-primary-500'
                            : 'border-line bg-surface-2 text-muted'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <h3 className="font-semibold text-fg">{category.title}</h3>
                      <span className="ml-auto font-mono text-[11px] text-gray-500">{category.skills.length.toString().padStart(2, '0')}</span>
                    </div>
                    <ul className="flex flex-wrap gap-2">
                      {category.skills.map((skill) => (
                        <li
                          key={skill.name}
                          className={`rounded-lg border px-3 py-1.5 text-sm transition-colors duration-300 ${
                            active === category.title
                              ? 'border-primary-500/30 bg-primary-500/[0.08] text-fg'
                              : 'border-line bg-surface-2/60 text-muted hover:border-line-strong hover:text-fg'
                          }`}
                        >
                          {skill.name}
                        </li>
                      ))}
                    </ul>
                  </SpotlightCard>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Skills;
