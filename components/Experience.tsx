'use client';

import { useRef } from 'react';
import { motion, useInView, useScroll, useSpring } from 'motion/react';
import SectionHeading from '@/components/ui/SectionHeading';
import SpotlightCard from '@/components/ui/SpotlightCard';
import { experiences, type ExperienceItem } from '@/lib/profile';

function TimelineItem({ experience, index }: { experience: ExperienceItem; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  // A node lights up once the progress line reaches it (about 55% down the viewport)
  const reached = useInView(ref, { margin: '0px 0px -45% 0px', once: true });

  return (
    <div ref={ref} className="relative pl-10 sm:pl-14">
      {/* Node */}
      <div className="absolute left-[11px] top-7 sm:left-[19px]" aria-hidden>
        <span className="relative flex h-[11px] w-[11px] items-center justify-center">
          {experience.current && (
            <span className="absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-60 motion-safe:animate-ping" />
          )}
          <span
            className={`relative h-[11px] w-[11px] rounded-full border-2 transition-colors duration-500 ${
              reached ? 'border-primary-500 bg-primary-500 shadow-[0_0_12px_rgba(16,185,129,0.7)]' : 'border-line-strong bg-canvas'
            }`}
          />
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '0px 0px -12% 0px' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <SpotlightCard innerClassName="p-6 sm:p-7">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="mb-2 font-mono text-[11px] text-gray-500">
                {String(index + 1).padStart(2, '0')} · {experience.period}
              </p>
              <h3 className="text-lg font-semibold tracking-tight text-fg sm:text-xl">{experience.role}</h3>
              <p className="mt-0.5 font-medium text-primary-600 dark:text-primary-400">{experience.company}</p>
              {experience.promotedFrom && (
                <p className="mt-1 text-sm text-muted">
                  Promoted from {experience.promotedFrom.role} ({experience.promotedFrom.period})
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
              {experience.current && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/30 bg-primary-500/10 px-2.5 py-0.5 font-mono text-[11px] text-primary-600 dark:text-primary-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-500 motion-safe:animate-pulse" />
                  Current
                </span>
              )}
              {experience.type && <span className="pill">{experience.type}</span>}
              {experience.location && <span className="font-mono text-[11px] text-gray-500">{experience.location}</span>}
            </div>
          </div>

          {experience.description && <p className="mt-4 leading-relaxed text-muted">{experience.description}</p>}

          {experience.projects && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {experience.projects.map((project) => (
                <div key={project.name} className="rounded-xl border border-line bg-surface-2/60 p-4">
                  <h4 className="flex items-center gap-2 font-semibold text-fg">
                    <span className="font-mono text-xs text-syntax">▸</span>
                    {project.name}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{project.description}</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-1.5">
            {experience.skills.map((skill) => (
              <span key={skill} className="pill">
                {skill}
              </span>
            ))}
          </div>
        </SpotlightCard>
      </motion.div>
    </div>
  );
}

function Experience() {
  const listRef = useRef<HTMLDivElement>(null);
  // Progress of the timeline through the viewport, from the first node to the last card
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 55%', 'end 55%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });

  return (
    <section id="experience" className="section-padding">
      <div className="container-max">
        <SectionHeading
          index="02"
          label="experience"
          title={
            <>
              Work <span className="text-muted">Experience</span>
            </>
          }
        />

        <div ref={listRef} className="relative mx-auto max-w-4xl space-y-6">
          {/* Track and its illuminated fill (scaled, never resized, so it stays on the GPU) */}
          <div className="absolute bottom-4 left-4 top-8 w-px bg-line sm:left-6" aria-hidden />
          <motion.div
            className="absolute bottom-4 left-4 top-8 w-px origin-top bg-gradient-to-b from-primary-400 via-primary-500 to-syntax sm:left-6"
            style={{ scaleY: progress }}
            aria-hidden
          />

          {experiences.map((exp, i) => (
            <TimelineItem key={exp.company} experience={exp} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Experience;
